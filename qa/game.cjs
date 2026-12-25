const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const site=require('./site.cjs');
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
// 人话层：每种局面都有话说；后果里的数字与引擎一致；链接、每日题目与战绩可重放。
const jobRoom=vm.runInNewContext(fs.readFileSync(path.join(root,'office.js'),'utf8').match(/const jobRoom=(\{[^}]+\})/)[1].replace(/^/,'(')+')');
const S=vm.runInNewContext(['duty.js','shift.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n')+';Shift',{tradingFloor:{jobRoom}});
let styles=new Set(),turns=0;
for(let n=1;n<=160;n++){
 const scene=D.scenario(n%4,n*977),plans=[];let v=D.start(scene);
 while(!v.reason&&v.day<5){
  const list=D.tasks(scene,v),plan={};assert(!/undefined|NaN/.test(S.dawn(scene,v)));
  assert.equal(new Set(list.map(t=>jobRoom[t.id])).size,list.length,'同一工位同一天只能有一个人开口');
  for(const t of list){const q=S.ask(scene,v,t);assert.equal(q.opts.length,t.options.length);assert(q.tip.length<=12&&q.line.length<=100&&q.opts.every(o=>o[0]&&o[1]),t.id);assert(!/undefined/.test(q.line));plan[t.id]=pick(t.options.length);if(D.used(list,plan)>3)plan[t.id]=0}
  plans.push(plan);v=D.commit(scene,v,plan);const w=S.night(scene,v);assert(w.title&&!/undefined|NaN/.test(w.title+w.text));
 }
 const slot={mode:scene.mode,seed:scene.seed,plans},text=S.brag(slot,scene,v);styles.add(S.style(scene,v,plans)[0]);
 assert.equal(S.tiles(v).length,5);assert(!/undefined|NaN/.test(text));
 const back=S.parse(S.link(slot,v).split('#game/')[1]);assert.equal(back.mode,scene.mode);assert.equal(back.rival,v.reason?null:D.score(v).points);
 if(n%8===0){const t=S.turn(scene,plans);if(t){turns++;const alt=D.replay(scene,plans,t.day,t.id,t.k).state;if(t.saved)assert(v.reason&&!alt.reason);else assert(D.score(alt).points>D.score(v).points||v.reason&&!alt.reason)}}
}
const gain=(day,plan,id,k,pre=[])=>{const st=D.play(s,pre),base=D.commit(s,st,plan),alt=D.commit(s,st,{...plan,[id]:k});return alt.trust-base.trust};
assert.equal(D.commit(s,D.start(s),{}).trust,s.trust-7);assert.equal(gain(0,{},'loan',1),10);assert.equal(gain(0,{},'loan',2),15);assert.equal(gain(0,{},'fund',1),6);assert.equal(gain(2,{},'fix',1,[{},{}]),25);
assert.equal(S.seedOf('20261225'),S.seedOf('20261225'));assert.equal(new Set(Array.from({length:28},(_,d)=>S.seedOf('202612'+String(d+1).padStart(2,'0')))).size,28);
assert.equal(S.today(Date.UTC(2026,11,24,16,0)),'20261225');assert.equal(S.today(Date.UTC(2026,11,24,15,59)),'20261224');
for(const x of ['20261232','20270101','20261201-101','4-1-3','0-0-3','0-1-999','<b>','toString','2026'])assert.equal(S.parse(x,'20261225'),null,x);
assert.equal(S.parse('20261201-82','20261225').rival,82);assert.equal(S.beat(s,101),100);assert.equal(S.beat(s,0),0);
console.log(`PASS 人话层 160 周、${styles.size} 种打法、${turns} 处转折可复算、每日同题、坏链接一律拒绝`);
if(process.argv.includes('--rules'))process.exit(0);
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{for(const [width,theme] of [[1440,'light'],[390,'dark']]){
  const p=await b.newPage({viewport:{width,height:930},offline:true,colorScheme:theme,reducedMotion:'reduce'});await site.open(p);p.setDefaultTimeout(3600);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(site.outside(r.url()))errors.push(r.url())});p.on('dialog',d=>d.accept());
  const click=cmd=>p.click(`[data-game="${cmd}"]`),choose=(id,i)=>require('./select-job.cjs')(p,id,i);
  const snap=async title=>{await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:path.join(__dirname,`game-${width}-${title}.png`),fullPage:true});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),title+' 溢出')};
  const stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('broker-lab-game-v1')));
  await p.goto(site.home);await p.click('nav a:text-is("值班游戏")');await p.waitForSelector('.hall');await p.click('.history-door[href="#game"]');await p.waitForSelector('.hero');await snap('menu');
  await p.evaluate(()=>localStorage.setItem('broker-lab-progress-v1',JSON.stringify({learned:['wm-margin'],labs:{},answers:{}})));
  // 新手先看开场：五格漫画、四个目标，刷新后仍在。
  await p.click('[data-mode="0"]');for(let i=0;i<5;i++){assert(await p.locator('.shot .comic').count());await click('beat')}
  assert.equal(await p.locator('.aims li').count(),4);await p.reload();await p.waitForSelector('.shot');await click('skip');await click('enter');
  assert((await p.innerText('.duty-stage')).length<260,'第一屏字太多');
  await choose('loan',2);assert.equal(await p.locator('.say.assigned').count(),1);assert.match(await p.innerText('.war-bar'),/小麦/,'选完应自动换下一位');
  await choose('fund',1);assert.match(await p.innerText('.war-bar'),/3 份人手都派出去了/);await p.click('[data-task="survey"]');assert(await p.isDisabled('.deal[data-id="survey"][data-choice="1"]'));
  await p.reload();await p.click('[data-task="fund"]');assert.equal(await p.getAttribute('.deal[data-id="fund"][data-choice="1"]','aria-pressed'),'true');await snap('desk');
  await click('story');await p.waitForSelector('.shot');await click('skip');await click('enter');assert.equal((await stored()).draft.loan,2,'重看开头不应动排班');
  for(let i=0;i<5;i++){
   if(i===1)await choose('issue',2);
   await click('commit');assert.equal((await stored()).plans.length,i+1);await p.reload();assert.equal((await stored()).plans.length,i+1);assert.equal(await p.locator('[data-game="commit"]').count(),0);
   await snap('night'+i);if(i===3)assert.match(await p.innerText('.shot'),/500 万，付出去了[\s\S]*只剩 100 万/);if(i<4)await click('next');
  }
  assert.equal(await p.locator('.tiles li').count(),5);await click('share');assert.match(await p.getAttribute('dialog.share img','src'),/^data:image\/png/);assert.match(await p.innerText('dialog.share pre'),/#game\/0-\d+-\d+$/);await p.click('dialog [data-close]');
  await p.keyboard.press('b');assert.match(await p.innerText('dialog.boss'),/头寸日报/);await p.keyboard.press('Escape');await p.waitForSelector('dialog.boss',{state:'detached'});
  await p.click('.deep summary');await p.selectOption('#duty-fork','0:loan:1');await click('fork');assert.match(await p.innerText('#replay-result'),/200 万/);assert.equal((await stored()).plans[0].loan,2);await snap('compare');
  await p.click('.reading a[href="#lesson/wm-margin"]');await p.click('.reader-top a');await p.waitForSelector('.finale');
  // 付不出钱：一键回到那一天，改掉再过一遍。
  await click('menu');await p.click('[data-mode="1"]');assert.equal(await p.locator('.shot').count(),0,'看过开场就不再重复');
  await choose('loan',2);await click('commit');await click('next');await choose('issue',2);await click('commit');await click('next');await click('commit');await click('next');await click('commit');assert.match(await p.innerText('.finale'),/还差 200 万，付不出去/);await snap('lost');
  await click('rewind');assert((await stored()).plans.length<4);assert(!(await stored()).night);while((await stored()).plans.length<5){await click('commit');if((await stored()).plans.length<5)await click('next')}assert(await p.locator('.finale:not(.lost)').count());
  // 每日一局：同题，只认第一次成绩；再来不覆盖。
  await click('menu');await click('daily');const day=await stored();assert.equal(day.mode,3);assert.match(day.daily,/^\d{8}$/);
  await choose('fund',1);const week=day.seed;await click('commit');await click('menu');await click('resume');assert.equal((await stored()).seed,week);await click('next');
  while(!await p.locator('.finale').count()){await click('commit');if(await p.locator('[data-game="next"]').count())await click('next')}
  const diary=()=>p.evaluate(()=>localStorage.getItem('broker-lab-daily-v1')),first=await diary();assert(first.includes(day.daily));
  await click('again');await choose('loan',1);while(!await p.locator('.finale').count()){await click('commit');if(await p.locator('[data-game="next"]').count())await click('next')}assert.equal(await diary(),first);
  // 朋友的链接：题目相同，比分写明是对方自报；坏链接回到大厅。
  await p.goto(site.home+'#game/0-1-82');assert.match(await p.innerText('.hero'),/对方说，这一局拿了 82 分/);await snap('invite');await click('invite');assert.equal((await stored()).rival,82);assert.equal(await p.evaluate(()=>location.hash),'#game');
  await p.goto(site.home+'#game/20269999-7');await p.waitForSelector('.hero');assert.match(await p.innerText('.hero'),/今晚能平吗/);
  // 改坏的存档不进入游戏。
  await p.evaluate(()=>{const x=JSON.parse(localStorage.getItem('broker-lab-game-v1'));x.rival='<img>';localStorage.setItem('broker-lab-game-v1',JSON.stringify(x))});await p.goto(site.home+'#game');await p.reload();assert.equal(await p.locator('[data-game="resume"]').count(),0);
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('broker-lab-progress-v1')).learned),['wm-margin']);assert.deepEqual(errors,[]);console.log('PASS',width,theme,'开场、自动换人、人手上限、跨夜续玩、付款夜、战绩卡、老板键、试算不覆盖、回到那一天、每日首局、挑战链接、坏存档');await p.close();
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
