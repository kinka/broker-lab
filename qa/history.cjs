const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const site=require('./site.cjs');
const root=path.resolve(__dirname,'..');
const {H,E}=vm.runInNewContext(['history.js','echo.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n')+';({H:History,E:Echo})');
const lessons=vm.runInNewContext('const window={};'+fs.readFileSync(path.join(root,'data.js'),'utf8')+';window.LESSONS').map(l=>l.id);
const same=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
for(const [id,c] of Object.entries(H.cases)){
  assert(lessons.includes(c.lesson[0]),c.lesson[0]);
  for(const a of [...c.actions,H.wait])assert(a.plain&&!/违规|违法|应该|最好|不要|风险很/.test(a.plain),a.name+' 说明缺失或带提示');
  for(const f of c.facts)assert(H.src[f[2]],'史实缺出处');
  const past=H.score(H.play(id,'',c.history));
  same(past,H.score(H.play(id,'',c.history)));
  assert(past.points<E.solve(H.start(id)).points-25,'史实次序不应接近最优');
  for(const twist of ['',...Object.keys(c.twists)]){
    const from=H.start(id,twist),before=JSON.stringify(from),best=E.solve(from);
    assert.equal(JSON.stringify(from),before,'搜索不得改动局势');
    assert(best.points>=75,`${id}/${twist} 没有公平解`);
    assert.equal(H.score(H.play(id,twist,best.path)).points,best.points);
    // 随机走子：状态有界、已完成不可重复、可能性只减不增。
    for(let n=1;n<=40;n++){
      let s=H.start(id,twist),k=n*9973;
      for(;;){const list=E.usable(s);if(!list.length)break;k=(Math.imul(k,1103515245)+12345)>>>0;s=H.step(s,list[(k>>>8)%list.length].id);
        assert(s.trust>=0&&s.trust<=100&&s.heat>=0&&s.heat<=100&&s.exp>=0&&s.loss>=0&&s.t<=c.end)}
      assert(H.score(s).points<=best.points,'搜索漏掉更好的次序');
      assert.throws(()=>H.step(s,s.done[0]));
    }
  }
  // 变奏要真考到人：照搬普通局的最优打法至少丢 4 分，而换一套次序就能补回来；时限必须事先写明。
  const usual=E.solve(H.start(id)).path;
  for(const [twist,t] of Object.entries(c.twists)){
    let s=H.start(id,twist);for(const k of usual)if(!H.blocked(s,H.find(id,k)))s=H.step(s,k);
    assert(E.solve(H.start(id,twist)).points-H.score(s).points>=4,`${id}/${twist} 只是吓唬人`);
    if(t.due){
      assert(t.text.includes(H.clock(t.due.at).replace(/^0/,'')),`${id}/${twist} 没写明时限`);
      // 听懂提示、第一步就照做的人，必须赶得上。
      assert(c.actions.some(a=>{const s=H.start(id,twist);if(a.tag!==(twist==='oncall'?'open':t.tag)&&id!=='margin'||H.blocked(s,a))return false;const n=H.step(s,a.id);return n.t<t.due.at&&(!t.due.miss(n)||id==='margin')}),`${id}/${twist} 时限是陷阱`);
      let late=H.start(id,twist);while(late.t<t.due.at)late=H.step(late,'wait');
      assert(late.moved.includes('due')&&late.top===t.due.top);
      const n=Math.ceil((t.due.at-H.start(id,twist).t)/15);assert(E.murmur(id,twist,Array(n).fill('wait')));
      assert(H.finish(late).trust<=late.top,'伤痕不该补满');
    }
  }
  const rv=E.review(id,'',c.history);assert.equal(rv.final.points,past.points);assert(rv.worst);
  const p=E.learn(E.blank(),id,c.history),d=E.direct(p,id);assert(d.best>=75&&d.habit<=d.best);assert(d.twist);same(d,E.direct(p,id));
  assert.equal(E.direct(E.blank(),id).twist,'');
}
// 公告前对冲违规，公告后不违规；挪用客户资金有代价；回滚正确的服务器会加速错单。
assert.equal(H.play('fat','',['hedge']).breach.length,1);assert.equal(H.score(H.play('fat','',['hedge'])).rule,0);
assert.equal(H.play('fat','',['halt','trace','disclose','hedge']).breach.length,0);
assert(H.score(H.play('margin','',['client'])).points<60);
assert(H.play('ghost','',['wait','rollback','wait']).exp>H.play('ghost','',['wait','audit','wait']).exp*1.4);
same(E.parse('fat','先停掉策略，查清原因，再公告'),['halt','trace','disclose']);
same(E.parse('fat','不要对冲，先打电话给上交所'),['report']);
same(E.parse('fat','别否认，直接公告'),['disclose']);
same(E.parse('ghost','不要回滚！先切断路由，然后核对版本'),['kill','audit']);
same(E.parse('margin','限制买入，然后和清算所谈'),['restrict','call']);
same(E.parse('margin','今天天气不错'),[]);
same(E.parse('fat','不要观望，先停用策略'),['halt']);
// 出题理由必须对应所选变奏；没踩过的坑不能算作玩家的习惯。
for(const [id,c] of Object.entries(H.cases)){const p=E.learn(E.blank(),id,c.actions.filter(a=>!H.traps.includes(a.id)).slice(0,3).map(a=>a.id)),d=E.direct(p,id);assert(d.why.includes(E.tags[c.twists[d.twist].tag]));same(p.traps,{})}
assert.equal(E.murmur('fat','',[]),null);assert.match(E.murmur('margin','',['client']).line,/不是我们的钱/);assert.match(E.murmur('ghost','',['wait','rollback']).line,/更快/);
// 沉默：同一条建议白说三遍才闭口；问过就重新开口；常被采纳的人多一分耐心。
same(E.silent('margin','',['wait','wait']),[]);
const hushed=E.silent('margin','',['wait','wait','wait']);assert(hushed.length);same(hushed,E.silent('margin','',['wait','wait','wait']));
same(E.silent('margin','',['wait','wait','wait'],{},Object.fromEntries(hushed.map(n=>[n,3]))),[]);
same(E.silent('margin','',['wait','wait','wait','wait','wait','wait'],{},{[hushed[0]]:3}).includes(hushed[0]),true);
for(const id of Object.keys(H.cases)){const best=E.solve(H.start(id)).path;let worst=0;for(let i=0;i<=best.length;i++)worst=Math.max(worst,E.silent(id,'',best.slice(0,i)).length);assert(worst<=1,id+' 打得好也被冷落')}
// 不复读：连等时同一人不会把同一句话说两遍；交情只在开场由一个人提；反驳不连说。
for(const id of Object.keys(H.cases))for(const profile of [E.blank(),{...E.blank(),heeded:{阿诚:9},ignored:{阿诚:3,沈青:20,小麦:20,林宁:20}}]){
  const heard={},base=E.council(H.start(id)),open=E.table(id,'',[],{profile});
  assert(open.filter((v,i)=>v.line!==base[i].line).length<=1);
  for(let n=0;n<=3;n++)for(const v of E.table(id,'',Array(n).fill('wait'),{profile}))if(!v.quiet){const key=v.name+v.act;(heard[key]??=[]).push(v.line);assert(!/undefined|\{n\}/.test(v.line))}
  for(const [k,l] of Object.entries(heard))assert.equal(new Set(l).size,l.length,k+' 复读');
}
{const s=H.play('fat','',['wait','wait','wait']);assert(s.moved.includes('ask'));for(const v of E.council({...s,open:true}))assert(!/迟早会打/.test(v.line))}
assert(!E.council(H.play('fat','',['disclose'])).some(v=>/只能写/.test(v.line)));
// 台词随局势走：停了全部交易就没有“保留卖出”；溢价豁免后不再催着去谈；否认之后不说“真话”。
assert(H.blocked(H.play('margin','',['freeze']),H.find('margin','restrict')));
for(const v of E.council(H.play('margin','',['verify','call','restrict'])))if(v.act==='draw')assert.match(v.line,/谈下来了/);
for(const v of E.council(H.play('fat','',['deny'])))assert(!/真话/.test(v.line));
assert.equal(E.murmur('ghost','',['wait','kill']).name,'阿诚');
// 挪用的念头只出自沈青，只在开场最慌时；林宁当面拦下；动手做正事后自己收回，不再回头。
{const who=p=>E.table('margin','',p).find(v=>v.act==='client')?.name,first=E.table('margin','',[]);
assert.equal(who([]),'沈青');assert.match(first.find(v=>v.name==='林宁').retort,/^沈青，那不是我们的钱/);assert(first.every(v=>v.name!=='小麦'||v.act!=='client'));
const after=E.table('margin','',['verify']).find(v=>v.name==='沈青');assert.equal(after.act,'restrict');assert.match(after.line,/^刚才那句，当我没说/);
for(const a of H.cases.margin.actions)if(a.id!=='client'&&!H.blocked(H.start('margin'),a))assert.equal(who([a.id]),undefined);
assert.equal(who(['wait']),'沈青');assert.match(E.table('margin','',['client']).find(v=>v.name==='沈青').line,/我认/);assert.equal(who(['wait','wait']),undefined);assert(!E.table('margin','',['wait']).some(v=>v.act==='client'&&v.retort))}
// 台词必须对得上局面：任意走子下，查明后不催回滚，谈妥后不催拆账，收回的话不再挂着，没开盘不说窟窿。
for(const id of Object.keys(H.cases))for(let n=1;n<=60;n++){
  let s=H.start(id),k=n*7919;const plan=[],spoke={},snapped=new Set;
  for(let i=0;i<9;i++){
    const said=E.table(id,'',plan);
    for(const v of said){
      const at=`${id} ${plan} ${v.name}：${v.line}`;
      if(!v.quiet){assert((spoke[v.line]??=v.name)===v.name,at+' 串了 '+spoke[v.line]+' 的台词');if(v.retort){assert(!snapped.has(v.retort),at+' 反驳复读');snapped.add(v.retort)}}
      assert(!(v.act==='rollback'&&s.known),at);assert(!(v.act==='verify'&&(s.waived||!s.exp)),at);
      assert(!(v.act==='client'&&/我不再提|没有过/.test(v.line)),at);
      assert(!(v.act==='capital'&&s.halted&&s.loss<=100&&s.exp<=1000),at);
      if(id==='ghost'&&!s.live)assert(!/窟窿|正常在走|外面还没/.test(v.line),at);
      if(s.known)assert(!/没人说得清|不知道哪里/.test(v.line),at);
    }
    const list=[...E.usable(s),H.wait].filter(a=>!H.blocked(s,a));if(!list.length)break;
    k=(Math.imul(k,1103515245)+12345)>>>0;const key=list[(k>>>8)%list.length].id;s=H.step(s,key);plan.push(key);
  }
}
{const p=['mail','audit','kill','patch'],l=p.map((_,i)=>E.murmur('ghost','',p.slice(0,i+1))?.line);assert.equal(new Set(l).size,l.length,'反应复读')}
{const a=H.play('margin','',['explain']),b=H.play('margin','',['verify','explain']);assert(b.heat<a.heat&&b.trust>a.trust+10,'含糊的公告不该和说清楚一样管用')}
assert.match(E.table('ghost','',['mail','audit','kill','patch']).find(v=>v.name==='林宁').line,/09:50/);
assert(!E.table('margin','',['verify','call']).some(v=>v.act==='client'),'改过口的人又回头提挪用');
// 没有建议的人也在场：四个人每一刻都看得见，话不重复，不提行动名、不报数字，动卖出之门时说的是真话。
for(const [id,c] of Object.entries(H.cases))for(let n=1;n<=25;n++){
  let s=H.start(id),k=n*6311;const plan=[],heard=new Set;
  for(let i=0;i<9;i++){
    const near=E.nearby(id,'',plan),here=[...E.table(id,'',plan),...near].map(v=>v.name).concat(E.murmur(id,'',plan)?.name||[]);
    assert.equal(new Set(here).size,4,`${id} ${plan} 有人凭空消失`);
    for(const v of near)if(v.line){assert(!heard.has(v.line),v.line+' 复读');heard.add(v.line);assert(!/\d/.test(v.line)&&!c.actions.some(a=>v.line.includes(a.name)));if(/门是开着/.test(v.line))assert(!s.done.includes('freeze'))}
    const list=[...E.usable(s),H.wait].filter(a=>!H.blocked(s,a));if(!list.length)break;
    k=(Math.imul(k,1103515245)+12345)>>>0;const key=list[(k>>>8)%list.length].id;s=H.step(s,key);plan.push(key);
  }
}
for(const v of E.nearby('ghost','',['mail','audit']))assert(!/接电话|写满/.test(v.line+v.busy),'没开盘就在接电话');
for(const v of E.council(H.play('ghost','',['mail','audit','kill','patch'])))assert(!/正常在走/.test(v.line));
assert(!/何时解除/.test(H.play('margin','',['verify','explain']).log.at(-1).text));assert.match(H.play('margin','',['verify','restrict','explain']).log.at(-1).text,/何时解除/);
// 听进去的人会改主意；还在坚持的人，回应的是你刚做的事，不是报时。
const says=(id,p,n)=>E.table(id,'',p).find(v=>v.name===n);
assert.equal(says('margin',[],'阿诚').act,'freeze');assert.equal(says('margin',['call'],'阿诚')?.act==='freeze',false);
assert(E.nearby('margin','',['verify','call']).some(v=>v.name==='阿诚'&&/我收回/.test(v.line)));
assert.equal(says('fat',[],'小麦').act,'deny');assert.notEqual(says('fat',['halt','trace'],'小麦')?.act,'deny');
assert.match(says('fat',['halt','trace'],'小麦').line,/^原因都查到了.*说不出口/);assert.match(says('fat',['report'],'小麦').line,/^交易所都知道了/);
assert.match(says('margin',['verify','call'],'沈青').line,/清算所把话说明白了/);
for(const id of Object.keys(H.cases)){const best=E.solve(H.start(id)).path;for(let i=1;i<best.length;i++)for(const v of E.table(id,'',best.slice(0,i))){assert(!/^又?过?了? ?\d+ 分钟/.test(v.line),`${id} ${best.slice(0,i)} ${v.name} 还在报时：${v.line}`);assert(v.name!=='沈青'||H.find(id,v.act).tag!=='stop','沈青不管机器')}}
// 目标清单：开局都没办妥；最优走法全部办妥；没有欠账就没有漏项。
for(const [id,c] of Object.entries(H.cases)){assert(H.goals(H.start(id)).every(g=>!g.ok),id);const g=H.goals(H.finish(H.play(id,'',E.solve(H.start(id)).path)));assert(g.every(x=>x.ok),id+JSON.stringify(g));assert(c.before.length===3&&c.then&&c.take&&c.stop)}
// 每分钟的速率与实际推进一分钟的损失一致。
for(const id of Object.keys(H.cases)){const s=H.start(id),w=H.step(s,'wait');if(H.cases[id].open(s.t))assert(w.loss>=H.burn(s)*(w.t-s.t)*.999,id);else assert.equal(H.burn(s),0)}
// 分数账本：三种损失加起来等于总损失，四项加减等于总分；近路确实更省钱，却总分更低。
for(const [id,c] of Object.entries(H.cases))for(const plan of [[],c.history,E.solve(H.start(id)).path]){
  const l=E.ledger(id,'',plan),f=l.score;
  assert(Math.abs(l.time+l.paid+l.rushed-f.state.loss)<1e-6&&l.time>=-1e-9&&l.paid>=0);
  assert.equal(Math.max(0,Math.min(100,f.loss+f.trust+f.rule-f.due.reduce((n,[,x])=>n+x,0))),f.points);
  if(l.lure)assert(l.lure.loss>l.top.loss&&l.lure.points<l.top.points-10,`${id} 近路 ${JSON.stringify(l.lure)}`);
}
// 监管来电不是暗雷：林宁事先说出时刻，而且只在还赶得上时说；听了就真能避开。
for(const [id,plan] of [['ghost',['mail','audit','kill','patch']],['fat',['halt','trace']],['margin',['verify']]]){
  const s=H.play(id,'',plan),v=E.council(s).find(v=>v.name==='林宁'),by=H.cases[id].start+30;
  assert(v.line.includes(H.clock(by)),id+' 没有预警');
  assert(!H.finish(H.step(s,v.act)).moved.includes('ask'));
  let late=s;while(late.t<by)late=H.step(late,'wait');assert(late.moved.includes('ask'),id+' 预警落空');
}
for(const id of Object.keys(H.cases))for(const twist of ['',...Object.keys(H.cases[id].twists)])for(let n=0,s=H.start(id,twist);n<5;n++,s=H.step(s,'wait'))
  for(const v of E.council(s))if(/就会打/.test(v.line))assert(!H.step(s,v.act).moved.includes('ask'),`${id}/${twist} 照做也来不及`);
// 沈青点名问林宁，林宁要接话，且只接一次。
{const p=['halt','trace','report','disclose','brief','fund'],v=E.table('fat','',p).find(v=>v.act==='hedge');assert.equal(v.answer.name,'林宁');assert(!E.table('fat','',[...p,'wait']).some(v=>v.answer))}
// 复盘讲得清差在哪：另一条路在时限前公告，避开头条；休市时不催下单。
{const p=['disclose','halt','wait','wait','wait'],x=E.detour('fat','leak',p,0);assert(x.steps.find(v=>v.key==='disclose').t<702);same(E.detour('fat','leak',['wait','wait','wait','disclose'],0).spared.some(v=>v.who==='财经头条'),true)}
{const p=['halt','trace','report','disclose','brief'],v=E.table('fat','',[...p,'fund','wait']).find(v=>v.act==='hedge');assert.match(v.line,/休市/)}
same(Object.values(E.patience(E.blank())),[3,3,3,3]);
const mood=E.patience({...E.blank(),heeded:{阿诚:6,沈青:0},ignored:{阿诚:4,沈青:12}});same([mood.阿诚,mood.沈青],[4,2]);
same(E.vet(H.start('ghost'),['patch','kill','kill']).ok,['kill']);
console.log('PASS 三案十二局均有公平解、搜索胜过随机走子、史实重放、违规时点、导演出题与中文指令');
if(process.argv.includes('--rules'))process.exit(0);
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{for(const [width,colorScheme] of [[1440,'light'],[390,'dark']]){
  const p=await b.newPage({viewport:{width,height:930},offline:true,colorScheme,reducedMotion:'reduce'}),errors=[];await site.open(p);p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(site.outside(r.url()))errors.push(r.url())});p.on('dialog',d=>d.accept());
  const snap=async t=>{await p.screenshot({path:path.join(__dirname,`history-${width}-${t}.png`),fullPage:true});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),t+' 溢出')};
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('broker-lab-history-v1')));
  await p.goto(site.home+'#game');await p.click('.history-door');await p.waitForSelector('.hall');await snap('hall');
  // 进场前先交代：出了什么事、你是谁、要做什么、怎么玩；刷新后仍在，按钮进场。
  await p.click('[data-case="fat"]');await p.waitForSelector('.shot');await snap('brief');
  // 开场是一次一屏的镜头，最后一屏交代要办的事；刷新后仍能进场。
  let shots=0;while(await p.locator('[data-echo="beat"]').count()){await p.click('[data-echo="beat"]');shots++}
  assert.equal(shots,5);assert.equal(await p.locator('.shot .aims li').count(),4);assert.match(await p.innerText('.shot'),/15:00 收盘/);
  await p.reload();await p.click('[data-echo="skip"]');await p.click('[data-echo="enter"]');await p.waitForSelector('.war-bar');assert.equal(await p.locator('.hud .ok').count(),0);
  // 点人只听话，不耗时间；画面上同时只有一句话；没点人时没有执行按钮。
  assert.equal(await p.locator('.war-bar [data-echo="do"]').count(),0);const t0=await p.innerText('.hud time b');
  await p.click('.say[data-who="阿诚"]');assert.equal(await p.locator('.war-bar [data-echo="do"]').count(),1);assert.equal(await p.innerText('.hud time b'),t0);await snap('start');
  assert((await p.innerText('.war-stage')).replace(/\s/g,'').length<190,'首屏文字太多');
  // 随时能重看开头，回来时局势不变。
  await p.click('[data-echo="story"]');await p.waitForSelector('.comic');await p.click('[data-echo="skip"]');await p.click('[data-echo="enter"]');assert.equal(await p.innerText('.hud time b'),t0);
  await p.click('.more summary');
  assert(!/否认“乌龙指”/.test(await p.innerText('#history')),'不应提前透露史实');
  await p.fill('#order-text','先停掉策略，查清原因，不要对冲');await p.press('#order-text','Enter');
  assert.match(await p.innerText('.heard'),/停用策略.*→.*查清/);await p.click('[data-echo="obey"]');
  same((await saved()).run.plan,['halt','trace']);assert.equal(await p.locator('.hud .ok').count(),1);
  await p.click('[data-echo="hint"]');assert.match(await p.innerText('#history'),/搜索了剩余/);
  await p.reload();same((await saved()).run.plan,['halt','trace']);
  await p.click('.more summary');await p.click('.all-acts [data-act="hedge"]');assert(await p.locator('.war-stage.shaken').count(),'违规时画面应有反应');assert.match(await p.innerText('.war-feed'),/留痕/);await snap('mid');
  await p.click('[data-echo="end"]');await p.waitForSelector('.versus');await snap('end');assert.match(await p.innerText('.versus'),/办妥 \d\/4[^]*违规[^]*5\.23 亿元/);await p.click('.deep summary');await p.waitForSelector('.curve');
  assert.equal((await saved()).best.fat,undefined,'问过参谋不计最好成绩');
  assert.equal(await p.locator('.war-feed .fact').count(),5);
  await p.click('.war-desk a[href^="#lesson/"]');await p.click('.reader-top a');await p.waitForSelector('.versus');
  await p.click('[data-echo="begin"]');await p.waitForSelector('.war-bar');assert(await p.locator('.director').count());assert((await saved()).run.twist);await snap('twist');
  // 连等三次，有人不再开口；刷新后仍沉默；问一句才说，且不耗时间。
  await p.click('.war-actions a[href="#history"]');await p.click('[data-case="margin"]');await p.click('[data-echo="skip"]');await p.click('[data-echo="enter"]');await p.waitForSelector('.war-bar');
  await p.click('.more summary');for(let i=0;i<3;i++)await p.click('.all-acts [data-act="wait"]');
  const n=await p.locator('.say.quiet').count();assert(n>0,'应有人沉默');await snap('quiet');
  const clock=await p.innerText('.hud time b'),who=await p.locator('.say.quiet').first().getAttribute('data-who');
  await p.click(`.say.quiet[data-who="${who}"]`);assert.equal(await p.locator('.say.quiet').count(),n-1);
  assert.equal(await p.innerText('.hud time b'),clock);assert.equal(await p.evaluate(()=>document.activeElement.dataset.who),who);assert.equal(await p.locator('.war-bar [data-echo="do"]').count(),1);
  await p.evaluate(()=>localStorage.setItem('broker-lab-history-v1','{"run":{"id":"fat","twist":"x","plan":["boom"]},"profile":null}'));
  await p.reload();await p.waitForSelector('.hall');
  // 没有 3D 时仍能完整操作。
  const flat=await p.context().browser().newPage({viewport:{width,height:930},offline:true,colorScheme});await site.open(flat);flat.setDefaultTimeout(6000);
  await flat.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:g.call(this,t,...a)}});
  await flat.goto(site.home+'#history');await flat.click('[data-case="margin"]');await flat.click('[data-echo="skip"]');await flat.click('[data-echo="enter"]');
  assert.equal(await flat.locator('.flat').count(),1);for(const who of ['阿诚','沈青','林宁'])await flat.click(`.say[data-who="${who}"]`);
  await flat.click('.war-bar [data-echo="do"]');await flat.waitForSelector('.hud .ok');await flat.close();
  same(errors,[]);console.log('PASS',width,colorScheme,'下令、参谋、违规、终局曲线、续玩、导演变奏与坏档恢复');await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
