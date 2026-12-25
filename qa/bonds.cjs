const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const {H,D,B}=vm.runInNewContext(['duty.js','history.js','bonds.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n')+';({H:History,D:Duty,B:Bonds})');
const same=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
// 历史现场里做过的事，各记在该记的人心里。
const front=B.fromCase('fat','',['hedge','deny']);same([front.沈青.code,front.小麦.code,front.林宁.code],['front','deny','breach']);
assert.equal(B.fromCase('margin','',['client']).林宁.code,'client');assert.equal(B.fromCase('margin','',['client']).沈青.code,'borrow');
assert.equal(B.fromCase('ghost','',['wait','rollback']).阿诚.code,'blind');
assert.notEqual(B.fromCase('ghost','',['kill','rollback']).阿诚?.code,'blind');
same(B.fromCase('fat','',[]),{});
// 坏存档：未知同事、代码、案例都不进入记忆。
same(B.clean({past:{阿诚:{code:'toString',id:'fat'},沈青:{code:'front',id:'nope'},路人:{code:'x'}},week:{小麦:'constructor',林宁:7}}),{past:{},week:{}});
same(B.clean('x'),{past:{},week:{}});
// 随机周：台词可重放、不改局势、不剧透；同一位同事每周至多提一次旧事。
const ids=Object.keys(H.cases);let seed=71,lines=new Set(),echoes=new Set(),codes=new Set();
const pick=n=>{seed=(Math.imul(seed,1103515245)+12345)>>>0;return (seed>>>8)%n};
for(let n=1;n<=400;n++){
  const s=D.scenario(n%4,n*977),plans=[],told=[];let a=D.start(s),past={};
  while(Object.keys(past).length<2){const id=ids[pick(3)],plan=[];let h=H.start(id);for(let i=0;i<1+pick(5);i++){const l=H.cases[id].actions.filter(x=>!H.blocked(h,x));if(!l.length)break;const k=l[pick(l.length)].id;h=H.step(h,k);plan.push(k)}past={...past,...B.fromCase(id,'',plan)}}
  const mem=B.clean({past,week:{}});same(mem.past,Object.fromEntries(B.cast.filter(k=>past[k]).map(k=>[k,past[k]])));
  for(const k of Object.values(past))codes.add(k.code);
  while(!a.reason&&a.day<5){
    const plan={},list=D.tasks(s,a);for(const t of list){plan[t.id]=pick(t.options.length);if(D.used(list,plan)>3)plan[t.id]=0}
    plans.push(plan);a=D.commit(s,a,plan);
    const mark=JSON.stringify([s,plans,mem]),v=B.night(s,plans,mem);same(v,B.night(s,plans,mem));assert.equal(JSON.stringify([s,plans,mem]),mark);
    if(v){assert(B.cast.includes(v.name));assert(!/undefined|\{x\}/.test(v.line+v.echo));lines.add(v.line);if(v.echo){echoes.add(v.echo);told.push(v.name)}}
    if(a.day<5&&!a.reason)same(B.fromWeek(s,a),{});
  }
  assert.equal(new Set(told).size,told.length,'同一周重复提旧事');
  const week=B.fromWeek(s,a);assert(Object.keys(week).length);same(B.clean({week}).week,Object.fromEntries(B.cast.filter(k=>week[k]).map(k=>[k,week[k]])));
  for(const id of ids){const o=B.opening(id,{past:{},week});assert(o&&o.line&&week[o.name])}
}
assert.equal(B.opening('fat',{past:{},week:{}}),null);
const calm=B.night(D.scenario(0),[{fund:1}],B.clean(null));assert.equal(calm.name,'小麦');assert.equal(calm.echo,'');
console.log(`PASS 跨模式记忆：${codes.size} 种往事、${lines.size} 句夜谈、${echoes.size} 句旧事，可重放、不改账、不重复`);
if(process.argv.includes('--rules'))process.exit(0);
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{for(const [width,colorScheme] of [[1440,'light'],[390,'dark']]){
  const p=await b.newPage({viewport:{width,height:930},offline:true,colorScheme,reducedMotion:'reduce'}),errors=[];p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())});p.on('dialog',d=>d.accept());
  const snap=async t=>{await p.screenshot({path:path.join(__dirname,`bonds-${width}-${t}.png`),fullPage:true});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),t+' 溢出')};
  const click=c=>p.click(`[data-game="${c}"]`),choose=(id,i)=>require('./select-job.cjs')(p,id,i);
  // 在光大现场否认传闻，小麦会在值班夜里提起。
  await p.goto(pathToFileURL(path.join(root,'index.html')).href+'#history');await p.click('[data-case="fat"]');await p.click('[data-echo="skip"]');await p.click('[data-echo="enter"]');await p.waitForSelector('.war-bar');
  assert.match(await p.innerText('.war-bar'),/大家都看着你/,'初次见面不应有旧事');
  await p.click('.more summary');await p.click('.all-acts [data-act="deny"]');await p.click('[data-echo="end"]');await p.waitForSelector('.versus');
  await p.click('nav a:text-is("值班游戏")');await p.waitForSelector('.hall');await p.click('.history-door[href="#game"]');await p.click('[data-mode="0"]');await choose('fund',1);await click('commit');
  assert.match(await p.innerText('.murmur'),/小麦[\s\S]*七十二亿的回车键/);assert(await p.locator('.murmur').isVisible());await snap('night');
  for(let i=1;i<5;i++){await click('next');await click('commit')}
  assert.match(await p.innerText('.murmur'),/林宁/);
  // 值班周的结局，会在下一次历史现场开场时被提起。
  await p.goto(pathToFileURL(path.join(root,'index.html')).href+'#history');await p.click('[data-case="ghost"]');await p.click('[data-echo="skip"]');await p.click('[data-echo="enter"]');await p.waitForSelector('.war-bar');
  assert.match(await p.innerText('.war-bar'),/阿诚[\s\S]*没人来机房/);await snap('opening');
  await p.click('.war-actions a[href="#history"]');await p.waitForSelector('.hall-mind');await p.click('[data-echo="forget"]');
  assert(!/也记得你/.test(await p.innerText('.hall-mind')));same(await p.evaluate(()=>JSON.parse(localStorage.getItem('broker-lab-bonds-v1'))),{past:{},week:{}});
  assert(await p.evaluate(()=>localStorage.getItem('broker-lab-game-v1')),'忘记不应删除值班存档');
  same(errors,[]);console.log('PASS',width,colorScheme,'历史→值班→历史互相记得，忘记后清空且存档保留');await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
