// 用假模型检查本机 Claude 服务，不需要密钥、不产生费用。
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
  const {createServer}=await import(pathToFileURL(path.join(__dirname,'../ai/server.mjs')).href);
  const seen=[];
  const ai=async(kind,x)=>{seen.push([kind,x]);return kind==='command'?{speaker:'阿诚',reply:'<b>收到</b>，这就拔线。',actions:['halt','bogus','trace']}:{title:'信',paragraphs:['一','二'],question:'下次呢？'}};
  const open=async a=>{const s=createServer(a);await new Promise(r=>s.listen(0,'127.0.0.1',r));return [s,s.address().port]};
  const [s,port]=await open(ai),[off,offPort]=await open(null),at=`http://127.0.0.1:${port}`;
  const call=(p,{method='GET',url,headers={},data}={})=>new Promise((ok,bad)=>{const r=http.request({host:'127.0.0.1',port:p,method,path:url,headers},res=>{let t='';res.on('data',d=>t+=d);res.on('end',()=>ok([res.statusCode,t]))});r.on('error',bad);r.end(data)});
  const post=(url,x,headers={})=>call(port,{method:'POST',url,headers:{origin:at,'content-type':'application/json',...headers},data:typeof x==='string'?x:JSON.stringify(x)});
  const run={id:'fat',twist:'',plan:[]};
  try{
    assert.equal((await call(port,{url:'/'}))[0],200);
    for(const url of ['/.git/config','/.env','/ai/server.mjs','/ai/package.json','/../etc/passwd','/%2e%2e/x.js','/research/2025.txt','/README.md'])assert.equal((await call(port,{url}))[0],404,url);
    assert.equal((await call(port,{url:'/api/status',headers:{host:'evil.test'}}))[0],403);
    assert.equal((await post('/api/command',{...run,text:'停'},{origin:'http://evil.test'}))[0],403);
    assert.equal((await post('/api/command',{...run,text:'停'},{'content-type':'text/plain'}))[0],403);
    assert.equal((await post('/api/command','{'))[0],400);
    assert.equal((await post('/api/command',{...run,text:'x'.repeat(161)}))[0],400);
    assert.equal((await post('/api/command',{...run,id:'__proto__',text:'停'}))[0],400);
    assert.equal((await post('/api/command',{...run,plan:['halt','halt'],text:'停'}))[0],400);
    assert.equal(seen.length,0,'无效请求不得触发模型');
    const [code,text]=await post('/api/command',{...run,text:'先拔线'});assert.equal(code,200);assert.deepEqual(JSON.parse(text).actions,['halt','trace']);
    assert(!seen[0][1].user.includes('子虚乌有')&&!seen[0][1].user.includes('6,240'),'不得把未来史实交给角色');
    assert.equal((await post('/api/debrief',{...run,plan:['halt']}))[0],200);assert.match(seen[1][1].user,/6,240/);
    assert.equal((await call(offPort,{url:'/api/status'}))[1],'{"claude":false}');
    const {chromium}=require('playwright');const b=await chromium.launch({channel:'chrome'});
    try{
      const p=await b.newPage({viewport:{width:1280,height:900}});p.setDefaultTimeout(6000);p.on('dialog',d=>d.accept());const errors=[];p.on('pageerror',e=>errors.push(e.message));
      await p.goto(at+'/#history');await p.click('[data-case="fat"]');await p.click('[data-echo="skip"]');await p.click('[data-echo="enter"]');await p.click('.more summary');await p.getByText('Claude 在听').waitFor();
      await p.fill('#order-text','拔线');await p.press('#order-text','Enter');await p.waitForSelector('[data-echo="obey"]');
      assert.match(await p.innerText('.heard'),/<b>收到<\/b>/,'模型文字必须转义');
      await p.click('[data-echo="obey"]');await p.click('[data-echo="end"]');await p.click('.deep summary');await p.click('[data-echo="debrief"]');await p.waitForSelector('.letter');assert.deepEqual(errors,[]);
    }finally{await b.close()}
    console.log('PASS 本机限制、文件白名单、来源校验、无效输入、未来史实隔离、模型提议过滤与页面联动');
  }finally{s.close();off.close();s.closeAllConnections();off.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
