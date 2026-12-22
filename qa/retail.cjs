// 在离线浏览器中验证地图关联、零售账本、键盘操作及旧进度兼容。
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const base=pathToFileURL(path.join(__dirname,'../index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try {
  for(const [width,theme] of [[1440,'light'],[390,'dark']]){
   const p=await browser.newPage({offline:true,colorScheme:theme,viewport:{width,height:900},reducedMotion:'reduce'});
   p.setDefaultTimeout(3500);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   const go=async hash=>{await p.goto(base+'#'+hash);await p.waitForFunction(h=>location.hash==='#'+h,hash);await p.waitForTimeout(70)};
   const fits=async()=>assert((await p.evaluate(()=>document.documentElement.scrollWidth))<=width+1,`${p.url()} 溢出`);
   await go('map');
   await p.evaluate(()=>localStorage.setItem('broker-lab-progress-v1',JSON.stringify({learned:['wm-margin'],answers:{0:1},labs:{},question:0,last:'quiz'})));
   await p.reload();await p.fill('#lesson-search','零售');
   assert.match(await p.innerText('.retail-answer'),/财富管理/);assert(await p.locator('[data-lesson="wm-margin"]').count());
   const cases=await p.evaluate(()=>{
    if(questions.length!==21||lessons.length!==40||lensKeys.length!==8)throw Error('课程或测验数量异常');
    for(const l of lessons)for(const k of lensKeys){const keys=tagsFor(l,k);if(!keys.length||keys.some(t=>!lenses[k][3][t]))throw Error(l.id+' '+k)}
    for(const s of retailSteps)for(const id of s.links)if(!lessons.some(l=>l.id===id))throw Error(id);
    return Object.entries(lenses).map(([k,a])=>[k,Object.keys(a[3])]);
   });
   let total=0;
   for(const [view,nodes] of cases){
    await go('map/'+view);assert(await p.locator('[data-lesson="wm-product-sales"]').count(),view);
    for(const key of nodes){
     const button=p.locator(`[data-node="${key}"]`);await button.focus();await p.keyboard.press('Enter');
     assert.equal(await button.getAttribute('aria-pressed'),'true');
     assert(await p.locator('.related-row').count());await fits();total++;
    }
   }
   await go('map/line/retail');await p.click('[data-node="credit"]');await p.reload();await p.waitForSelector('[data-node="credit"][aria-pressed=true]');
   await p.goBack();await p.waitForSelector('[data-node="retail"][aria-pressed=true]');
   await p.click('[data-lesson="wm-margin"]');await p.click('.perspectives summary');assert.equal(await p.locator('.perspectives>div').count(),8);
   await p.click('.reader-top a');await p.waitForSelector('[data-node="retail"][aria-pressed=true]');
   const answers=[1,0,1,0,1,0,1,0];
   for(let i=0;i<8;i++){
    await go('retail/'+(i+1));await p.click(`[data-pick="${1-answers[i]}"]`);assert.match(await p.innerText('#verdict'),/再想/);
    await p.click(`[data-pick="${answers[i]}"]`);assert.match(await p.innerText('#verdict'),/正确/);await fits();
    const ledger=()=>p.locator('.retail-book dd').evaluateAll(ns=>ns.map(n=>Number(n.innerText.replace(/[^0-9.]/g,''))));
    const [cash,stock,fund,returned,due,fee,tax]=await ledger();
    assert.equal(Math.round((cash+stock*9.8+fund*1.25+returned+due+fee+tax)*100),i<2?0:2000000);
    if(i===7){
     assert.deepEqual(await ledger(),[0,0,0,19988.04,0,10,1.96]);await p.click('[data-exit="wait"]');assert.deepEqual(await ledger(),[11075,0,0,0,8913.04,10,1.96]);await p.click('[data-exit="done"]');
    }
    if(i===4){await p.click('.case-file a[href="#lesson/wm-product-sales"]');await p.click('.reader-top a');await p.waitForSelector('.journey [aria-current="step"][href="#retail/5"]')}
   }
   await p.reload();assert.match(await p.innerText('.checkpoint .kicker'),/8 \/ 8/);
   await p.screenshot({path:path.join(__dirname,`retail-${width}-exit.png`),fullPage:true});
   await p.click('.checkpoint a[href="#reclass"]');
   const keys=['财富管理','非集团收入','非集团收入','财富管理','投资管理','交易及机构','财富管理'];
   for(let i=0;i<keys.length;i++)await p.selectOption('#ticket-'+i,i===0?'投资银行':keys[i]);
   await p.click('#sorter [type=submit]');assert.match(await p.innerText('#sorted h2'),/6 \/ 7/);
   await p.selectOption('#ticket-0',keys[0]);await p.click('#sorter [type=submit]');await p.reload();assert.match(await p.innerText('#sorted h2'),/7 \/ 7/);
   assert.equal(await p.locator('#buckets>div').count(),4);await fits();await p.click('[data-axis="0"]');assert.equal(await p.locator('#buckets>div').count(),3);await fits();
   await p.screenshot({path:path.join(__dirname,`retail-${width}-compare.png`),fullPage:true});await go('retail/8');
   p.once('dialog',d=>d.accept());await p.click('[data-restart-retail]');await p.waitForSelector('.journey [aria-current="step"][href="#retail/1"]');
   assert.match(await p.innerText('.checkpoint .kicker'),/0 \/ 8/);
   assert.deepEqual(await p.evaluate(()=>[progress.learned,progress.answers]),[['wm-margin'],{0:1}]);
   await go('quiz');for(let i=16;i<21;i++){await p.locator(`[data-question="${i}"]`).first().click();await p.click(`[data-answer="${[2,0,1,2,0][i-16]}"]`);assert.match(await p.innerText('#explanation'),/正确/)}
   assert.deepEqual(errors,[]);console.log('PASS',width,theme,`8视角 ${total}节点 40课 8步金额与错对反馈 5道新题 旧进度兼容 单独重做 深链与返回`);await p.close();
  }
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
