// 调用前将 NODE_PATH 设为已安装 playwright 的 node_modules 目录。
const { chromium } = require('playwright');
const fs=require('node:fs'), path=require('node:path'), {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const base=pathToFileURL(path.join(root,'index.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try {
  const failures=[];
  for(const [mode,width,height] of [['desktop',1440,960],['mobile',390,844]]){
   const ctx=await b.newContext({viewport:{width,height},offline:true, colorScheme:'light',reducedMotion:'reduce'});
   const page=await ctx.newPage(); const visited=new Set(); const learn=new Set();
   page.on('pageerror',err=>failures.push(`${mode}: ${page.url()} ${err.message}`));
   page.on('console',msg=>{if(msg.type()==='error')failures.push(`${mode}: ${msg.text()}`)});
   page.on('request',req=>{if(/^https?:/i.test(req.url()))failures.push(`非离线资源 ${req.url()}`)});
   await page.goto(base); await page.waitForTimeout(200);
   const lessons=await page.evaluate(()=>window.LESSONS.map(({id,name,summary,question,ai})=>({id,name,summary,question,use:ai.use})));
   const links=new Set(['#home','#sources']);let pic=0;
   for(const hash of links){
    if(visited.size>180)throw Error('意外的路由数量');
    await page.evaluate(h=>{location.hash=h},hash);await page.waitForTimeout(70);
    const result=await page.evaluate(()=>{
     const main=document.querySelector('main');return {text:main.innerText, width:document.documentElement.scrollWidth,links:Array.from(document.querySelectorAll('a[href^="#"]'),a=>a.hash).filter(h=>h&&h!=='#main'),title:main.querySelector('h1')?.textContent || ''};
    });
    if(result.width>width+1)failures.push(`${mode}: ${hash} 页面宽 ${result.width} > ${width}`);
    if(result.text.length<40 || /\bundefined\b|\bNaN\b|\[object Object\]/.test(result.text)) failures.push(`${mode}: ${hash} 内容异常 ${result.text.slice(0,72)}`);
    const hit=lessons.find(l=>result.text.includes(l.summary)&&result.text.includes(l.use)); if(hit) learn.add(hit.id);
    for(const h of result.links)links.add(h);visited.add(hash);
    if(hash==='#home'||(hit&&learn.size===1)||(!hit&&pic<12&&!hash.includes('?'))){
     const name=hash.slice(1).replace(/[^\w-]/g,'-').slice(0,30);pic++;
     await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.waitForTimeout(130);
     await page.screenshot({path:path.join(__dirname,`${mode}-${name}.png`),animations:'disabled'});
    }
   }
   await page.click('#theme');await page.waitForTimeout(300); await page.goto(base+'#home');await page.waitForTimeout(300);
   await page.screenshot({path:path.join(__dirname,`${mode}-theme.png`),animations:'disabled'});
   console.log(mode,'访问链接数',visited.size,'正文及 AI 场景同时可读的独立课程',learn.size+'/'+lessons.length,'路由',Array.from(visited).slice(0,15));
   if(learn.size!==lessons.length)failures.push(`${mode} 需复核未直达：${lessons.filter(l=>!learn.has(l.id)).map(l=>l.id).join(',')}`);
   await ctx.close();
  }
  if(failures.length)console.log(failures);assert.equal(failures.length,0);console.log('PASS 离线遍历，无页面溢出、外部资源或控制台错误');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
