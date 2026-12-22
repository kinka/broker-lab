const { chromium }=require('playwright');
const path=require('node:path'), {pathToFileURL}=require('node:url'), assert=require('node:assert/strict');
const app=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try {
 for(const w of [1440,390]) {
 const p=await b.newPage({offline:true,viewport:{width:w,height:w>500?960:844},reducedMotion:'reduce'});p.setDefaultTimeout(3000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const results={};
 const expand=async()=>{await p.waitForSelector('.settings summary');if(!await p.locator('.settings').evaluate(x=>x.open))await p.click('.settings summary')};
 for(const [lab,paths] of Object.entries({order:['partial','none','full'],margin:['drop','rise','flat'],fund:['ok','reject','delay'],ipo:['success','stop']})){
  await p.goto(app+'#lab/'+lab); await p.waitForSelector(`[data-lab-id="${lab}"]`);
  await expand();const input=p.locator('#settings input:visible').first();const old=await input.inputValue();await input.fill(String(+old+100));await input.blur();
  await p.locator('[data-lab-reset]').click();assert.equal(await input.inputValue(),old);
  for(const route of paths){
   await p.selectOption('[data-path]',route);const tabs=p.locator('.timeline [data-step]');const frames=await tabs.count(); assert(frames>=3);
   const values=[];
   for(let i=0;i<frames;i++){
    if(i)await p.click('[data-next]');assert.equal(await p.locator('#simulation').getAttribute('data-position'),String(i));
    assert((await p.evaluate(()=>document.documentElement.scrollWidth))<=w+1,`overflow ${lab}/${route} ${i} ${w}`);
    const ledger=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('[data-balance]')].map(x=>[x.dataset.balance,x.innerText])));
    assert(Object.keys(ledger).length>=5);const n=k=>Number(ledger[k].replace(/[^.\d-]+/g,''));
    if(lab==='order')assert.equal(n('可用资金')+n('委托冻结')+n('成交待付')+n('已交付资金'),20000);
    if(lab==='order'&&route==='partial'&&i===4)assert.equal(n('委托冻结'),6000);
    if(lab==='margin'&&i===4){assert.equal(ledger['风险判断'],route==='drop'?'低于预警线':'未低于线');assert.equal(n('应计利息'),49.32)}
    if(i===frames-1){
     if(lab==='order'){assert.equal(n('可用资金'),{partial:16080,none:20000,full:10200}[route]);assert.equal(n('已交收证券'),{partial:400,none:0,full:1000}[route]);}
     if(lab==='fund'){assert.equal(n('累计到账'),route==='reject'?10000:6000);assert.equal(n('登记份额'),route==='reject'?0:4000)}
     if(lab==='ipo'){assert.equal(n('公司净入账'),route==='stop'?0:28800);assert.equal(n('二级流入公司'),0);assert.equal(n('卖方收款'),route==='stop'?0:440)}
    }
    values.push(ledger);
   }
   if(route===paths[0]){await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await p.screenshot({path:path.join(__dirname,`sim-${w}-${lab}.png`),animations:'disabled',fullPage:true});}
   results[lab+'/'+route]=values;
   await p.click('[data-prev]');assert.equal(await p.locator('#simulation').getAttribute('data-position'),String(frames-2));
   await p.click('[data-lab-reset]');await expand();assert.equal(await p.locator('#simulation').getAttribute('data-position'),'0');
  }
 }
 await p.goto(app+'#lab/order');await expand();await p.fill('[name="balance"]','10000');await p.fill('[name="qty"]','600');await p.fill('[name="filled"]','200');await p.fill('[name="price"]','10');await p.click('.timeline [data-step="7"]');
 assert.match(await p.locator('[data-balance="可用资金"]').innerText(),/8,?000/);
 await p.reload();await expand();await p.waitForSelector('[name="balance"]');assert.equal(await p.inputValue('[name="balance"]'),'10000');
 await p.fill('[name="price"]','11');await p.waitForSelector('text=限价买单不能');
 assert.deepEqual(errors,[]);console.log('PASS',w,'px，11 条分支、账本守恒、预警、净值、募资、参数持久化、非法成交价、重置；共',Object.values(results).flat().length,'个快照');
 if(w>500)require('node:fs').writeFileSync(path.join(__dirname,'ledger.json'),JSON.stringify(results,null,2));await p.close();
 }
 } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
