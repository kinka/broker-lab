const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const site=require('./site.cjs');
const root=path.resolve(__dirname,'..');
const {Duty:D,Ladder:L}=vm.runInNewContext(['duty.js','ladder.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n')+';({Duty,Ladder})');
// 每种随机周都能以半额承销、300 万融资、准时核验走通；不靠重抽规避坏局面。
const steady=[{loan:1,fund:1},{issue:1,feed:1},{limit:1,pb:1},{review:1,check:1},{renew:1,visit:1}];
for(let n=1;n<=500;n++){
 const s=D.scenario(3,1903*n),a=D.play(s,steady);assert(L.objectives(4,s,a).every(x=>x[1]));
}
const slot={career:{...L.fresh(),level:4},rank:4,mode:3,seed:91,plans:steady};
L.settle(slot);L.settle(slot);assert.equal(slot.career.streak,1);L.settle({...slot,passed:false});assert.equal(slot.career.streak,1);
L.settle({...slot,passed:false,seed:92,plans:[{},{},{},{},{}]});assert.equal(slot.career.streak,0);
console.log('PASS 500 个随机周可通关，重复种子/刷新不计双胜，失败中断连胜');
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
 for(const width of [1440,390]){
  const p=await b.newPage({offline:true,viewport:{width,height:940},colorScheme:width>400?'light':'dark'}),errors=[];await site.open(p);
  p.setDefaultTimeout(4000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  const load=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('broker-lab-game-v1')));
  const click=cmd=>p.locator(`[data-game="${cmd}"]`).first().click();
  const snap=async label=>{await p.screenshot({path:path.join(__dirname,`ladder-${width}-${label}.png`),fullPage:true});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))};
  await p.goto(site.home+'#game');await snap('lobby');
  assert.equal(await p.locator('[data-mode]').count(),4);
  const week=async(plans,rank)=>{
   await click('train');assert.equal((await load()).rank,rank);
   if(await p.locator('[data-game="skip"]').count()){await click('skip');await click('enter')}if(rank===1)await snap('first');assert.equal(/周四付完/.test(await p.innerText('.tank')),rank===1,'只有见习显示余款');if(rank===4){await p.click('[data-task="loan"]');assert.equal(await p.locator('.deal span').count(),0);await p.click('.more summary');assert.match(await p.innerText('.duty-book'),/自主核账/);await snap('expert')}
   for(let d=0;d<plans.length;d++){
    for(const [key,v] of Object.entries(plans[d])){await require('./select-job.cjs')(p,key,v)}
    await click('commit');if(d<plans.length-1)await click('next');
   }
   await p.reload();assert.deepEqual(errors,[]);return load();
  };
  const reject=[{},{},{},{},{}];
  assert.equal((await week(reject,1)).career.level,1);assert.equal((await week(reject,1)).career.misses,2);assert.match(await p.innerText('.mission'),/带教复盘/);
  await p.click('.deep summary');await p.selectOption('#duty-fork','0:loan:1');await click('fork');assert.equal((await load()).career.level,1);await click('adopt');assert.equal((await load()).career.level,2);
  const two=await week([{loan:2,fund:1},{issue:2},{reserve2:2},{repair:1,check:1},{}],2);assert.equal(two.career.level,3);
  const three=await week(steady,3);assert.equal(three.career.level,4);
  const win=await week(steady,4);assert.equal(win.career.streak,1);await p.reload();assert.equal((await load()).career.streak,1);
  const second=await week(steady,4);assert.notEqual(second.seed,win.seed);assert.equal(second.career.level,5);await click('menu');await snap('won');
  await p.click('[data-mode="0"]');await p.click('.more summary');await click('guidance');assert.match(await p.innerText('.duty-book'),/自主核账/);assert(!/周四付完/.test(await p.innerText('.tank')));assert.equal((await load()).career.level,5);
  assert.deepEqual(errors,[]);console.log('PASS',width,'连败带教、重演采用、四阶晋级、两个不同随机周、自由模式、刷新保级');await p.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
