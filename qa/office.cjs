// 3D 舞台：点工位、转视角、昼夜、复用同一画布；没有 WebGL 时退回按钮也能打完一天。
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),site=require('./site.cjs');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
 for(const [width,disable] of [[1440,false],[390,false],[1024,true]]){
  const p=await b.newPage({viewport:{width,height:width===390?850:960},offline:true,hasTouch:width===390,colorScheme:width===390?'dark':'light'}),errors=[];await site.open(p);p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(site.outside(r.url()))errors.push(r.url())});p.on('dialog',d=>d.accept());
  if(disable)await p.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(name,...args){return name.startsWith('webgl')?null:get.call(this,name,...args)}});
  const click=async sel=>{const el=p.locator(sel).first();if(width===390)await el.tap();else await el.click()},game=cmd=>click(`[data-game="${cmd}"]`);
  const shot=async name=>{await p.waitForTimeout(400);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${name} overflow`);await p.screenshot({path:path.join(__dirname,`floor-${width}-${name}.png`),animations:'disabled'})};
  await p.goto(site.home+'#game');
  if(disable){await p.waitForSelector('.war-stage.flat');assert.equal(await p.locator('canvas').count(),0)}
  else{await p.waitForSelector('.office-view canvas');await p.evaluate(()=>{window.canvas1=document.querySelector('canvas');window.gl1=canvas1.getContext('webgl2')})}
  await shot('lobby');await game('train');await game('skip');await game('enter');await p.waitForSelector('.duty-stage');assert.equal(await p.locator('.say').count(),4);
  if(!disable){
   const loc=()=>p.locator('[data-room="1"]').boundingBox();await p.waitForTimeout(500);const before=await loc();
   const r=await p.locator('canvas').boundingBox();await p.mouse.move(r.x+r.width*.2,r.y+r.height*.85);await p.mouse.down();await p.mouse.move(r.x+r.width*.4,r.y+r.height*.7,{steps:5});await p.mouse.up();await p.waitForTimeout(350);
   const turned=await loc();assert(Math.abs(before.x-turned.x)+Math.abs(before.y-turned.y)>2,'拖动应转动视角');
   await click('[data-room="2"]');await p.waitForTimeout(350);const kept=await loc();assert(Math.abs(kept.x-turned.x)<2,'点人不应把视角弹回去');
   const bubbles=await p.locator('.say').evaluateAll(l=>l.map(e=>{const r=e.getBoundingClientRect(),v=e.parentElement.getBoundingClientRect();return r.left>=v.left-1&&r.right<=v.right+1&&r.top>=v.top-1&&r.bottom<=v.bottom+1}));assert(bubbles.every(Boolean),'气泡出界');
  }else await click('[data-task="loan"]');
  assert.match(await p.innerText('.war-bar'),/沈青/);await click('.deal[data-id="loan"][data-choice="2"]');await shot('assigned');
  assert.equal(await p.locator('.say.assigned').count(),1);await game('commit');await shot('night');assert(await p.locator('.is-dusk').count());await game('next');
  await click('[data-task="issue"]');await click('.deal[data-id="issue"][data-choice="2"]');await game('commit');await p.waitForFunction(()=>document.querySelector('[data-roll=cash]').textContent==='600');await shot('night2');
  if(!disable)await p.evaluate(async()=>{for(let i=0;i<50;i++){for(const h of ['terms','game']){location.hash=h;await new Promise(r=>window.addEventListener('hashchange',r,{once:true}))}if(document.querySelector('canvas')!==canvas1||document.querySelectorAll('canvas').length!==1||gl1.isContextLost())throw Error('画布未复用')}});
  assert.deepEqual(errors,[]);console.log('PASS',width,disable?'没有 WebGL 也能办事收工':'点工位、转视角不回弹、气泡不出界、昼夜、50 次切页复用同一画布');await p.close();
 }}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
