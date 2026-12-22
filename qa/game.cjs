const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const D=vm.runInNewContext(fs.readFileSync(path.join(root,'duty.js'),'utf8')+';Duty');
const s=D.scenario(0),cold=D.scenario(1);
const plans=[{loan:2,fund:1},{issue:2},{},{},{}];
const a=D.play(s,plans);
assert.equal(a.cash,100);assert.equal(a.warnings,2);assert.equal(a.reason,'');assert.equal(a.receivable,200);assert.equal(a.mark,-500000);
assert.equal(a.interest,2667);assert.equal(D.profit(a),1502667);
assert.equal(D.play(s,plans.slice(0,2)).cash,600);assert.equal(D.play(s,plans.slice(0,2)).fees,0);
assert.throws(()=>D.commit(s,a,{}));assert.throws(()=>D.commit(s,D.start(s),{loan:2,patch:1,fund:1}));
assert.equal(D.replay(s,plans,0,'loan',1).state.cash,200);
const bridge=D.replay(s,plans,1,'reserve1',1);
assert.equal(bridge.state.cash,200);assert.equal(bridge.state.warnings,0);assert.equal(bridge.state.logs[1].cash,600);assert.equal(bridge.state.logs[2].cash,700);assert.equal(bridge.state.cost,250);
assert.equal(D.replay(s,[...plans.slice(0,2),{reserve2:1},{},{}],1,'reserve1',1).skipped.length,1);
const fail=D.play(cold,plans.slice(0,4));assert.equal(fail.missing,200);assert.equal(fail.stock,0);assert.equal(fail.receivable,0);assert.equal(fail.cash,600);assert.equal(fail.reason,'到期支付失败');
assert.equal(D.play(D.scenario(2),[{},{},{},{}]).reason,'客户信任耗尽');
const optimal=D.play(s,[{loan:1,fund:1},{issue:2,call:1},{limit:1,pb:1},{repair:1,check:1},{close_price:1,renew:1}]);assert.equal(D.score(optimal).grade,'S');
assert.notEqual(D.score(D.play(s,[{},{},{},{},{}])).grade,'S');
// 随机行动测试：每个日结都核对现金守恒、选择重放与不串客户资金。
let seed=71;
function pick(n){seed=(Math.imul(seed,1103515245)+12345)>>>0;return seed%n}
for(let n=1;n<=120;n++){
 const scene=D.scenario(3,n*977),log=[];let v=D.start(scene);
 while(!v.reason&&v.day<5){const plan={},tasks=D.tasks(scene,v);for(const t of tasks){plan[t.id]=pick(t.options.length);if(D.used(tasks,plan)>3)plan[t.id]=0}log.push(plan);v=D.commit(scene,v,plan);assert.equal(v.cash+v.loan+v.stock,1000+v.debt);assert(v.cash>=0&&v.trust>=0&&v.trust<=100)}
 assert.deepEqual(D.play(D.scenario(3,n*977),log),v);
}
console.log('PASS 100 万预警、200 万守线、付不出与信任归零、S 级和全拒、应收及估值、利息、借款时序、120 个随机周资金守恒与重演');
if(process.argv.includes('--rules'))process.exit(0);
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{for(const [width,theme] of [[1440,'light'],[390,'dark']]){
  const p=await b.newPage({viewport:{width,height:930},offline:true,colorScheme:theme,reducedMotion:'reduce'});p.setDefaultTimeout(3600);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())});p.on('dialog',d=>d.accept());
  const click=cmd=>p.click(`[data-game="${cmd}"]`),choose=async(id,i)=>{await require('./select-job.cjs')(p,id);await p.click(`[data-id="${id}"][data-choice="${i}"]`)};
  const snap=async title=>{await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:path.join(__dirname,`game-${width}-${title}.png`),fullPage:true});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),title+' 溢出')};
  const stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('broker-lab-game-v1')));
  await p.goto(pathToFileURL(path.join(root,'index.html')).href);await p.click('nav a[href="#game"]');await p.waitForSelector('.shift-cover');await snap('menu');
  await p.evaluate(()=>localStorage.setItem('broker-lab-progress-v1',JSON.stringify({learned:['wm-margin'],labs:{},answers:{}})));
  await p.click('[data-mode="0"]');await choose('loan',2);await choose('fund',1);assert(await p.isDisabled('[data-id="survey"][data-choice="1"]'));await p.reload();assert.equal(await p.getAttribute('[data-id="fund"][data-choice="1"]','aria-pressed'),'true');await snap('desk');
  for(let i=0;i<5;i++){
   if(i===1)await choose('issue',2);
   await click('commit');assert.equal((await stored()).plans.length,i+1);await p.reload();assert.equal((await stored()).plans.length,i+1);assert.equal(await p.locator('[data-game="commit"]').count(),0);
   await snap('night'+i);if(i<4)await click('next');
  }
  await p.selectOption('#duty-fork','0:loan:1');await click('fork');assert.match(await p.innerText('#replay-result'),/200 万/);assert.equal((await stored()).plans[0].loan,2);await snap('compare');
  await p.click('.reading a[href="#lesson/wm-margin"]');await p.click('.reader-top a');await p.waitForSelector('#duty-fork');
  await click('menu');await p.click('[data-mode="1"]');await choose('loan',2);await click('commit');await click('next');await choose('issue',2);await click('commit');await click('next');await click('commit');await click('next');await click('commit');assert.match(await p.innerText('.duty-night'),/支付失败/);
  await p.selectOption('#duty-fork','1:issue:1');await click('fork');await click('adopt');await p.waitForSelector('[data-day="4"]');await click('commit');assert.equal((await stored()).plans.length,5);
  await click('menu');await p.click('[data-mode="3"]');const week=(await stored()).seed;await click('commit');await click('menu');await click('resume');assert.equal((await stored()).seed,week);
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('broker-lab-progress-v1')).learned),['wm-margin']);assert.deepEqual(errors,[]);console.log('PASS',width,theme,'排班上限、跨夜续玩、试算不覆盖、课程返回、失败分支继续、随机周、旧学习记录隔离');await p.close();
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
