const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(__dirname,'../index.html')).href+'#game';
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 for(const [width,disable] of [[1440,false],[390,false],[1024,true]]){
  const p=await b.newPage({viewport:{width,height:width===390?850:960},offline:true,hasTouch:width===390,colorScheme:width===390?'dark':'light'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
  p.setDefaultTimeout(8000);
  if(disable)await p.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(name,...args){return name.startsWith('webgl')?null:get.call(this,name,...args)}});
  const click=async sel=>{if(width===390)await p.locator(sel).first().tap();else await p.locator(sel).first().click()};
  const game=cmd=>click(`[data-game="${cmd}"]`),control=cmd=>click(`[data-camera="${cmd}"]`),room=n=>click(`[data-room="${n}"]`);
  const choice=(id,num)=>click(`[data-id="${id}"][data-choice="${num}"]`);
  const shot=async name=>{await p.waitForTimeout(300);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${name} overflow`);await p.screenshot({path:path.join(__dirname,`floor-${width}-${name}.png`),animations:'disabled'})};
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('broker-lab-game-v1')));
  await p.goto(url);
  if(!disable){
   await p.waitForSelector('.office-view canvas');await p.evaluate(()=>{window.canvas1=document.querySelector('canvas');window.gl1=canvas1.getContext('webgl2')});
   await shot('lobby');assert.equal(await p.locator('[data-room]').count(),6);
   await room(1);assert.match(await p.innerText('.duty-person'),/投行/);
   const loc=()=>p.locator('[data-room="1"]').boundingBox();const before=await loc();await control('right');await p.waitForTimeout(350);assert.notEqual(before.x,(await loc()).x);
   await control('focus');await control('reset');await control('pause');await control('pause');
   const r=await p.locator('canvas').boundingBox();await p.mouse.move(r.x+r.width*.5,r.y+r.height*.62);await p.mouse.down();await p.mouse.move(r.x+r.width*.64,r.y+r.height*.5,{steps:5});await p.mouse.up();await p.waitForTimeout(350);assert.notEqual(before.x,(await loc()).x);
   await control('reset');await p.waitForTimeout(350);
  }else assert.match(await p.innerText('#duty'),/清单/);
  await game('train');
  if(!disable)await room(2);await choice('loan',2);
  if(!disable){
   await room(3);await p.waitForTimeout(600);
   assert.match(await p.innerText('.duty-person'),/客户服务/);
   assert(await p.evaluate(()=>{const c=document.querySelector('.room-cards');return [...c.children].some(x=>Math.abs(x.getBoundingClientRect().x-c.getBoundingClientRect().x)<4&&x.innerText.includes('小林'))}));
  }
  await choice('fund',1);await shot('assigned');
  if(!disable){
   assert.equal(await p.locator('.room-pin.assigned').count(),2);
   assert.match(await p.innerText('.duty-person'),/客户服务/);
   await control('in');await control('focus');await p.waitForTimeout(350);await room(1);await p.waitForTimeout(650);
   assert.match(await p.innerText('.duty-person'),/投行/);assert.match(await p.innerText('.room-cards article:visible h3'),/余股/);
   assert(await p.isDisabled('[data-id="survey"][data-choice="1"]'));await shot('no-points');await control('reset');
   await control('toggle');assert.equal(await p.locator('canvas').count(),0);await control('toggle');await p.waitForSelector('canvas');
  }
  assert.deepEqual((await state()).draft,{loan:2,fund:1});await game('commit');await shot('night');
  if(!disable)assert(await p.locator('.office-deck.is-night').count());
  await game('next');if(!disable)await room(1);await choice('issue',2);await game('commit');assert.match(await p.innerText('.duty-night'),/600 万/);
  if(!disable){
   await p.evaluate(async()=>{for(let i=0;i<50;i++){location.hash='terms';await new Promise(r=>window.addEventListener('hashchange',r,{once:true}));location.hash='game';await new Promise(r=>window.addEventListener('hashchange',r,{once:true}));if(document.querySelector('canvas')!==canvas1||document.querySelectorAll('canvas').length!==1||gl1.isContextLost())throw Error('画布未复用')}});
   await p.reload();assert.equal((await state()).plans.length,2);await p.waitForSelector('canvas');
  }
  if(width===1440){
   await game('menu');p.once('dialog',d=>d.accept());await click('[data-mode="1"]');await choice('loan',2);await game('commit');await game('next');await choice('issue',2);await game('commit');await game('next');
   assert.match(await p.innerText('.payment-alert'),/缺 200 万/);await game('guidance');assert.match(await p.innerText('.payment-alert'),/最后筹资日/);
   p.once('dialog',d=>d.dismiss());await game('commit');assert.equal((await state()).plans.length,2);
   for(const cmd of ['commit','next','commit']){if(cmd==='commit')p.once('dialog',d=>d.accept());await game(cmd)}
   assert.match(await p.innerText('.duty-person'),/资金与信用/);assert.doesNotMatch(await p.innerText('.office-voice'),/差错待处理/);
   assert.match(await p.innerText('.duty-night'),/信任变化 0/);
   await p.selectOption('#duty-fork','1:issue:1');await game('fork');const result=await p.innerText('#replay-result');
   assert.match(result,/尚未评分/);assert.match(result,/回报积压/);assert.match(result,/2,000 元 → 试算贡献 1,002,000 元/);await shot('replay');
  }
  assert.deepEqual(errors,[]);console.log('PASS',width,disable?'WebGL 禁用时清单放款日结成功':'离线 WebGL、选席、缩放、旋转、派工、清单往返、日夜、50次切页复用同一画布、续档');await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
