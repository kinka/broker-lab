const {chromium}=require('playwright');
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try {
  const p=await b.newPage({viewport:{width:1366,height:900},offline:true,reducedMotion:'reduce'}), errors=[];p.setDefaultTimeout(3500);
  p.on('pageerror',e=>errors.push(e.message));
  const route=async r=>{await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href+'#'+r);await p.waitForTimeout(120)};
  await route('home');await p.click('[data-start]');await p.waitForSelector('[data-lab-id="order"]');
  await route('map'); const course=p.locator('[data-lesson]');const count=await p.evaluate(()=>window.LESSONS.length);assert.equal(await course.count(),count);
  for(const [period,total] of [['2025','354.93'],['2026H1','268.83']]){
   await p.click(`[data-period="${period}"]`);await p.locator('[data-segment]').first().focus();
   if(!await p.locator('#financial-table').evaluate(d=>d.open))await p.click('#financial-table summary');
   assert((await p.innerText('#report')).includes(total));assert.equal(await p.locator('[data-segment]').count(),5);
  }
  await p.fill('#lesson-search','融资融券信用交易');assert.equal(await course.count(),1);await course.first().click();
  await p.locator('[data-learn]').first().click();await p.reload();await p.waitForSelector('[data-learn]');
  assert.equal(await p.locator('[data-learn]').first().getAttribute('aria-pressed'),'true');
  await route('ai');const ai=p.locator('[data-ai-lesson]');assert.equal(await ai.count(),count);
  const {group,value,difficulty}=await p.evaluate(()=>{const l=window.LESSONS[0];return {group:l.group,value:l.ai.value,difficulty:l.ai.difficulty}});
  for(const [k,v] of Object.entries({group,value,difficulty}))await p.selectOption('#ai-'+k,v);
  const n=await p.evaluate(([g,v,d])=>window.LESSONS.filter(l=>l.group===g&&l.ai.value===v&&l.ai.difficulty===d).length,[group,value,difficulty]);assert.equal(await ai.count(),n);
  await ai.first().click();await p.waitForSelector('#proposal');assert((await p.innerText('#proposal')).length>50);
  await route('terms');await p.fill('#term-search','TA');assert((await p.innerText('#definitions')).includes('TA'));
  await route('quiz');await p.click('[data-answer="0"]');assert.match(await p.innerText('#explanation'),/有误/);await p.reload();await p.waitForSelector('#explanation');assert.match(await p.innerText('#explanation'),/有误/);
  await p.click('[data-review]');await p.click('[data-answer="1"]');assert.match(await p.innerText('#explanation'),/正确/);
  await route('home');await p.locator('[data-reset-progress]').last().click();await p.click('#confirm-reset [value=cancel]');await route('quiz');assert.match(await p.innerText('#explanation'),/正确/);
  await p.locator('[data-reset-progress]').last().click();await p.click('[data-confirm-reset]');await p.waitForSelector('[data-start]');await route('quiz');assert.equal((await p.innerText('#explanation')).trim(),'');
  assert.deepEqual(errors,[]);console.log('PASS 首页启动、分部两期及收支表、课程搜索与已学持久化、AI三项联筛、术语、答题反馈、错题复习、刷新保留、重置取消/确认');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
