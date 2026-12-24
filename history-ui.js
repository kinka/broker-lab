'use strict';
const historyGame=(()=>{
  const H=History,E=Echo,key='broker-lab-history-v1';
  let store={run:null,profile:E.blank(),best:{}},storeOK=true;
  let draft=null,hint='',debrief='',live=false,busy=false,opening='';
  // 只存案例、变奏与行动序列；局势每次由引擎重放得出。
  function validRun(r){
    if(!r||!Object.hasOwn(H.cases,r.id)||!Array.isArray(r.plan)||r.plan.length>40)return false;
    H.play(r.id,r.twist,r.plan);
    const whole=o=>o==null||typeof o==='object'&&!Array.isArray(o)&&Object.values(o).every(n=>Number.isInteger(n)&&n>=0&&n<=40);
    return whole(r.limits)&&whole(r.asks);
  }
  try{
    const x=JSON.parse(localStorage.getItem(key));
    if(x){
      const p=x.profile,good=o=>o&&typeof o==='object'&&Object.values(o).every(Number.isFinite);
      if(p&&Number.isInteger(p.runs)&&p.runs>=0&&good(p.first)&&good(p.traps)&&good(p.heeded)&&good(p.ignored))store.profile=p;
      if(good(x.best))store.best=x.best;
      try{if(validRun(x.run))store.run=x.run}catch{}
    }
  }catch{storeOK=false}
  function keep(){try{localStorage.setItem(key,JSON.stringify(store));storeOK=true}catch{storeOK=false}}
  const btn=(cmd,text,style='secondary',attrs='')=>`<button type="button" class="${style}" data-echo="${cmd}" ${attrs}>${text}</button>`;
  const link=k=>`<a href="${H.src[k][1]}" target="_blank" rel="noopener">${H.src[k][0]}</a>`;
  const num=n=>n>=100?Math.round(n).toLocaleString('zh-CN'):n.toFixed(n>=10?1:2);
  const nameOf=(id,k)=>H.find(id,k).name;
  function gallery(){
    const p=store.profile,r=store.run;
    const habits=Object.entries(p.first).filter(([t])=>E.tags[t]&&t!=='care').sort((a,b)=>b[1]-a[1]);
    return `<div class="hall-cover"><div class="shift-kicker">历史现场　/　真实事件 · 推演参数</div><h1>如果那天是你值班</h1>
      <p>三起真实发生过的事故，换你来处理。</p></div>
    ${r&&!r.over?`<div class="hall-resume"><span>未完成：${H.cases[r.id].name} · ${H.clock(H.play(r.id,r.twist,r.plan).t)}</span><a class="primary" href="#history/${r.id}">回到现场 ${icon('arrow')}</a></div>`:''}
    <div class="hall">${Object.entries(H.cases).map(([id,c])=>`<section><small>${c.date} · ${c.place}</small><h2>${c.name}</h2><strong class="hall-num">${c.num}</strong><b>${c.real}</b><p class="hall-q">${c.gist}</p>
      <div>${btn('begin',`进入 ${H.clock(c.start)} ${icon('arrow')}`,'primary',`data-case="${id}"`)}${store.best[id]!=null?`<small>最好 ${store.best[id]} 分</small>`:''}</div></section>`).join('')}</div>
    <section class="hall-mind"><h2>导演眼里的你</h2>${p.runs?`<p>看过 ${p.runs} 局。你习惯先「${E.tags[habits[0][0]]}」，最容易拖延的是「${E.tags[habits.filter(([t])=>t!=='hush').at(-1)[0]]}」。下一局会照着这一点出题，但保证存在 75 分以上的走法。</p>`:'<p>还不认识你。打完第一局后，它会按你的行动次序挑选变奏。记录只留在这台设备。</p>'}${Bonds.known.length?`<p>${Bonds.known.join('、')}也记得你。历史现场和五日值班里，是同一群人。</p>`:''}${p.runs||Bonds.known.length?btn('forget','让他们忘记我','text-link'):''}</section>
    <p class="micro">事件经过摘自监管文件或当事公司证词，并附原文。时钟推进、信任、传闻和损失是教学推演，不代表真实机构的内部情况。${live?'　Claude 已接入。':''}</p>`;
  }
  function meter(name,value,note,level,bad){
    return `<div class="${bad?'bad':''}"><small>${name}</small><strong>${value}</strong><i><u style="width:${Math.round(level)}%"></u></i><span>${bad?'⚠ ':''}${note}</span></div>`;
  }
  function meters(s,c){
    const cap=s.id==='ghost'?9000:c.init.exp;
    return `<div class="war-meters">${meter(c.expName,`${num(s.exp)}`,`${c.unit} · ${c.expPlain}`,Math.min(100,s.exp/cap*100),s.exp/cap>.6)}
      ${meter(c.lossName,num(s.loss),`${c.unit}${s.t>=c.end?'':H.burn(s)>=.0005?` · 每分钟约 +${H.burn(s)<.1?H.burn(s).toFixed(3):num(H.burn(s))}`:' · 眼下不再增加'}`,Math.min(100,s.loss/c.lossRef*100),s.loss/c.lossRef>.5)}
      ${meter('传闻热度',Math.round(s.heat),s.open?'公司已公开说明':'公司还没公开说明',s.heat,s.heat>=60)}
      ${meter('信任',Math.round(s.trust),`${s.breach.length?`${s.breach.length} 条违规留痕`:'无违规留痕'}${s.top<100?` · 最高只能回到 ${s.top}`:''}`,s.trust,s.trust<45)}</div>`;
  }
  // 两条时间线：上为史实，下为玩家。只展示已经到来的时刻。
  function river(s,c,all){
    const span=c.end-c.start,x=t=>Math.max(1.5,Math.min(98.5,(Math.max(c.start,t)-c.start)/span*100));
    const d=H.drift(s),now=all?c.end:s.t;
    const past=c.facts.filter(f=>f[0]<=now),mine=s.log.filter(l=>l.act&&l.act!=='wait');
    return `<div class="river" role="img" aria-label="时间线：史实节点 ${past.length} 个，你的行动 ${mine.length} 次，偏离史实 ${d}%">
      <div class="lane"><b>史实</b><div>${past.map(f=>`<i style="left:${x(f[0])}%"></i>`).join('')}</div></div>
      <div class="lane mine" style="--gap:${Math.round(d/4)}px"><b>你</b><div>${mine.map(l=>`<i style="left:${x(l.t)}%"></i>`).join('')}<em style="left:${x(s.t)}%"></em></div></div>
      <p><span>${H.clock(c.start)}</span><strong>偏离史实 ${d}%</strong><span>${H.clock(c.end)}</span></p></div>`;
  }
  function feed(s,c,all){
    const now=all?c.end:s.t;
    const items=[...c.facts.filter(f=>f[0]<=now).map(([t,text,k])=>({t,text,who:'史实 · 当年',k})),...s.log].map((e,i)=>({...e,i})).sort((a,b)=>b.t-a.t||b.i-a.i);
    return `<ol class="war-feed">${items.map(e=>`<li class="${e.k?'fact':e.act?'mine':e.bad?'bad':'world'}"><time>${H.clock(e.t)}</time><div><b>${e.who}</b>${e.act&&e.act!=='wait'?` · ${nameOf(s.id,e.act)}`:''}<p>${e.text}${e.k?` <small>${link(e.k)}</small>`:''}</p></div></li>`).join('')}</ol>`;
  }
  const seats=run=>E.table(run.id,run.twist,run.plan,{limits:run.limits,asks:run.asks,profile:store.profile});
  const back={阿诚:'……你终于问了。',沈青:'我以为你不想听。',小麦:'等一下，我把电话放下。',林宁:'我说过的话都记着，再说一遍也行。'};
  const room={阿诚:0,沈青:2,小麦:3,林宁:4};
  let beat=0,sel='',at=-1,recall=false;
  const face=n=>`<span class="face">${n.slice(-1)}</span>`;
  const todo=(list,done)=>`<ul class="todo">${list.map(g=>`<li class="${g.ok?'ok':done?'miss':''}" title="${g.text}"><i aria-hidden="true">${g.ok?'✓':done?'✗':''}</i>${g.short}<span class="sr">${g.text}，${g.ok?'办妥了':done?'没办妥':'还没办'}</span></li>`).join('')}</ul>`;
  const gauge=(name,v,bad,tip)=>`<div class="gauge ${bad?'bad':''}" title="${tip}"><small>${name}</small><i role="img" aria-label="${name} ${Math.round(v)}%"><u style="width:${Math.max(2,Math.round(v))}%"></u></i></div>`;
  function hud(run,c,s){
    const cap=s.id==='ghost'?9000:c.init.exp,from=run.plan.length?H.play(run.id,run.twist,run.plan.slice(0,-1)).t:s.t;
    return `<div class="hud"><time data-from="${from}" data-to="${s.t}"><b>${H.clock(s.t)}</b><small>到 ${c.stop}为止</small></time>${todo(H.goals(s))}
      <div class="gauges">${gauge('信任',s.trust,s.trust<45,`信任 ${Math.round(s.trust)}/100`)}${gauge('风险',Math.min(100,s.exp/cap*100),s.exp/cap>.6,`${c.expName} ${num(s.exp)} ${c.unit}`)}</div></div>`;
  }
  // 传闻越热，空中的问号越多。
  const rumor=s=>`<div class="rumor" aria-hidden="true">${Array.from({length:Math.round(s.heat/9)},(_,i)=>`<i style="left:${4+(i*37)%92}%;top:${5+(i*23)%38}%;animation-delay:${-(i*.7)%4}s;font-size:${18+(i*11)%20}px">?</i>`).join('')}</div>`;
  // 一次只说一句：点了谁就听谁说；没点人时，说刚才那一步的结果。
  function bar(run,s,voices){
    const v=voices.find(x=>x.name===sel);
    if(v&&!v.quiet){
      const a=H.find(run.id,v.act);
      return `${face(v.name)}<div><small>${v.name} · ${v.post}</small><p>${run.asks?.[v.name]===run.plan.length?back[v.name]:''}${v.line}${v.retort}</p>${v.answer?`<p class="answer"><b>${v.answer.name}</b>　${v.answer.line}</p>`:''}<em>${a.plain}</em></div>
        ${btn('do',`${a.name}<small>${span(s,a)}</small>`,'primary',`data-act="${v.act}" data-who="${v.name}"`)}`;
    }
    if(hint)return `<span class="face">谋</span><div><small>参谋</small><p role="status">${hint}</p></div>`;
    const done=voices.length?'':btn('end','看结局','primary');
    if(!run.plan.length){const o=Bonds.opening(run.id);return `${o?face(o.name):'<span class="face">你</span>'}<div>${o?`<small>${o.name} · ${E.post(o.name)}</small><p>${o.line}</p>`:'<p>大家都看着你。点一个人，听听怎么说。</p>'}</div>`}
    const fresh=s.log.slice(H.play(run.id,run.twist,run.plan.slice(0,-1)).log.length),said=E.murmur(run.id,run.twist,run.plan);
    const mine=fresh.find(l=>l.act),world=fresh.filter(l=>!l.act).slice(-2);
    return `${said?face(said.name):'<span class="face">你</span>'}<div>${mine?`<p>${mine.text}</p>`:''}${world.map(l=>`<p class="alarm"><b>${l.who}</b>　${l.text}</p>`).join('')}${said?`<p class="aside"><b>${said.name}</b>　${said.line}</p>`:''}<em>${voices.length?'再点一个人，继续。':'没有人再催你了。'}</em></div>${done}`;
  }
  const bubble=(run,c,v)=>`<button type="button" class="room-pin say ${v.quiet?'quiet':''}" data-echo="${v.quiet?'ask':'talk'}" data-who="${v.name}" data-room="${room[v.name]}" aria-label="${v.name}：${v.quiet?'不再说话，问一句':c.tips[v.act]}"><i>${v.name.slice(-1)}</i>${v.quiet?'……':c.tips[v.act]}</button>`;
  // 开场镜头：一次一个大数字，点一下往下走。
  function intro(run,c,s){
    const tw=c.twists[run.twist],shots=[...c.beats,...(tw?[[null,`这次还有个意外：${tw.name}`,tw.text]]:[])],last=beat>=shots.length;
    return `<div class="shot" aria-live="polite">${last?`<h1>${c.stop}前，办妥这几件事</h1><ul class="aims">${H.goals(s).map(g=>`<li><b>${g.short}</b>${g.text}</li>`).join('')}</ul>${btn('enter',`${recall?'回到现场':'进场'} ${icon('arrow')}`,'primary big')}`
      :`<small>${beat?'':`${c.date} · ${c.real}`}</small>${shots[beat][0]?historyArt.draw(shots[beat][0],shots[beat][1]):''}<h1>${shots[beat][1]}</h1><p>${shots[beat][2]}</p>${btn('beat',`继续 ${icon('arrow')}`,'primary big')}`}
      <div class="dots" aria-hidden="true">${[...shots,0].map((_,i)=>`<i class="${i===Math.min(beat,shots.length)?'on':''}"></i>`).join('')}</div>${last?'':btn('skip','跳过','text-link')}</div>`;
  }
  function stage(run){
    const c=H.cases[run.id],s=H.play(run.id,run.twist,run.plan);
    if(run.over)return ending(run,c);
    const opened=!recall&&(!!run.met||run.plan.length>0),voices=opened?seats(run):[],tw=c.twists[run.twist];
    const tail=run.plan.length?s.log.slice(H.play(run.id,run.twist,run.plan.slice(0,-1)).log.length):[];
    const night=s.t<390||s.dark,shaken=tail.some(l=>l.bad||(!l.act&&l.who!=='你'))||s.heat>=70;
    const beside=opened?E.nearby(run.id,run.twist,run.plan,[]):[];
    return `<h1 class="sr">${c.name}</h1><div class="war-stage ${night?'is-night':''} ${shaken?'shaken':''} ${opened?'':'is-intro'}">
      ${opened?hud(run,c,s):''}
      <div class="office-view">${opened?rumor(s)+voices.map(v=>bubble(run,c,v)).join(''):intro(run,c,s)}</div>
      ${opened?`<div class="war-bar" aria-live="polite" tabindex="-1">${bar(run,s,voices)}</div>`:''}
    </div>
    ${opened?`${tw?`<p class="director"><b>${tw.name}</b>${tw.text}</p>`:''}
    <div class="war-actions">${btn('story','到底怎么回事？重看开头')}${btn('hint','不知道做什么？问参谋')}${btn('end','看结局','text-link')}<a class="text-link" href="#history">离开现场</a></div>
    <details class="more" ${opening}><summary>更多：自己下令、数字、记录</summary><div class="war-desk"><section>
      <form class="order"><label for="order-text">直接下令${live?' · Claude 在听':' · 本机理解'}</label><div><input id="order-text" maxlength="160" autocomplete="off" placeholder="${{fat:'先停掉策略，查清原因，再公告',ghost:'先看告警邮件，再核对服务器版本',margin:'先拆解通知，再找清算所谈'}[run.id]}"><button class="primary" ${busy?'disabled':''}>${busy?'正在听…':'下令'}</button></div></form>
      <div id="order-reply" aria-live="polite">${reply(run,s)}</div>
      <h2>全部行动</h2><div class="all-acts">${c.actions.concat(H.wait).map(a=>{const why=H.blocked(s,a);return btn('do',`${a.name}<small>${why||span(s,a)}</small><em>${a.plain}</em>`,'duty-pick',`data-act="${a.id}" ${why?'disabled':''}`)}).join('')}</div>
      <h2>背景</h2>${c.before.map(t=>`<p>${t}</p>`).join('')}<p class="micro">事件是真的，来源：${link(c.facts[0][2])}。你和四位同事都是虚构的。</p>
    </section><aside><h2>数字</h2>${meters(s,c)}<h2>现场记录</h2><p class="micro">灰底的「史实 · 当年」是那天真正发生的事，和你的局并行，不是你的同事做的。</p>${river(s,c)}${feed(s,c)}
      ${beside.length?`<ul class="nearby" aria-label="其他同事">${beside.map(v=>`<li><b>${v.name} · ${v.post}</b>${v.line||`<i>${v.busy}</i>`}</li>`).join('')}</ul>`:''}</aside></div></details>`:''}`;
  }
  // 把楼层装进画面；没有 3D 时，气泡按普通按钮排列。
  function mount(){
    const run=store.run,view=main.querySelector('#history .office-view');if(!view)return;
    const world=officeUI.borrow(),box=view.closest('.war-stage');
    if(!world)box.classList.add('flat');
    else{
      const pins=[...view.querySelectorAll('.say')];
      world.control('reset');
      world.attach(view,{night:box.classList.contains('is-night')||box.classList.contains('is-intro'),active:at,rooms:pins.map(p=>({room:+p.dataset.room})),cash:1200,warning:box.classList.contains('shaken')},r=>view.querySelector(`.say[data-room="${r}"]`)?.click());
      view.addEventListener('webglcontextlost',()=>{if(view.isConnected){officeUI.lost();draw()}},{capture:true,once:true});
    }
    const clock=main.querySelector('.hud time');
    if(clock&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
      const a=+clock.dataset.from,b=+clock.dataset.to,t0=performance.now(),face=clock.firstElementChild;
      if(b>a){clock.classList.add('run');const tick=t=>{const k=Math.min(1,(t-t0)/900);face.textContent=H.clock(Math.round(a+(b-a)*k));if(k<1&&face.isConnected)requestAnimationFrame(tick);else clock.classList.remove('run')};requestAnimationFrame(tick)}
    }
  }
  function reply(run,s){
    if(!draft)return '';
    const {ok,no}=E.vet(s,draft.keys);
    return `<div class="heard">${draft.say?`<p><b>${esc(draft.who)}</b>　${esc(draft.say)}</p>`:''}
      ${ok.length?`<p>听到的指令：${ok.map(k=>nameOf(run.id,k)).join(' → ')}</p>${btn('obey','照此执行','primary')}`:draft.say?'':'<p>没听出可以执行的动作。换个说法，或从「全部行动」里选。</p>'}
      ${no.map(([n,why])=>`<p class="micro">${n}：${why}</p>`).join('')}</div>`;
  }
  function curve(rv,c){
    const W=640,Hh=190,x=i=>38+i/Math.max(1,rv.line.length-1)*(W-62),y=v=>16+(100-v)/100*(Hh-46);
    const pts=rv.line,path=pts.map((p,i)=>i?`H${x(i).toFixed(1)}V${y(p.best).toFixed(1)}`:`M${x(0)} ${y(p.best)}`).join('');
    const w=rv.worst,at=w?rv.moves.indexOf(w)+1:0;
    return `<figure class="curve"><figcaption>每一步之后，仍可能达到的最高分（横轴为决策次序）</figcaption><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="从 ${pts[0].best} 分的可能性，到最终 ${rv.final.points} 分">
      ${[0,50,100].map(v=>`<path class="grid" d="M38 ${y(v)}H${W-24}"/><text x="30" y="${y(v)+4}" text-anchor="end">${v}</text>`).join('')}
      <text x="38" y="${Hh-6}">${H.clock(c.start)}</text><text x="${W-24}" y="${Hh-6}" text-anchor="end">${H.clock(c.end)}</text>
      <path class="line" d="${path}"/>${pts.map((p,i)=>`<g class="pt" tabindex="0"><circle class="hit" cx="${x(i)}" cy="${y(p.best)}" r="13"/><circle cx="${x(i)}" cy="${y(p.best)}" r="4.5"/><title>${H.clock(p.t)} · ${i?rv.moves[i-1]?nameOf(rv.id,rv.moves[i-1].key):'停手':'开局'} · ${p.best} 分</title></g>`).join('')}
      ${at?`<text class="turn" x="${x(at)>W-170?x(at)-12:x(at)+12}" y="${Math.max(18,y(pts[at].best)-12)}" ${x(at)>W-170?'text-anchor="end"':''}>转折 −${w.lost}</text>`:''}</svg><p class="micro" id="curve-tip">选中圆点查看每一步。</p></figure>`;
  }
  let memo='',memoised=null;
  function reviewed(run){
    const k=JSON.stringify([run.id,run.twist,run.plan]);
    if(k!==memo){memo=k;memoised={...E.review(run.id,run.twist,run.plan),id:run.id}}
    return memoised;
  }
  function otherRoad(run,rv,w){
    const {steps,spared}=E.detour(run.id,run.twist,run.plan,rv.moves.indexOf(w));
    if(!steps.length)return '';
    return `<p class="note">另一条路：${steps.slice(0,4).map(x=>`${H.clock(x.t)} 办完「${nameOf(run.id,x.key)}」`).join(' → ')}。${spared.length?`这样走，${spared.map(x=>`${H.clock(x.t)} 的${x.who}`).join('、')}就不会找上门。`:''}</p>`;
  }
  // 分数从哪来：数字全部取自引擎，这里只负责说清楚。
  function account(run,c){
    const {score:f,top,time,paid,rushed,dips,lure}=E.ledger(run.id,run.twist,run.plan);
    const versus=(mine,best)=>best>mine?(f.points<top.points?`总分最高的走法，这一项拿到 ${best} 分，差的 ${best-mine} 分可以避免。`:`AI 的走法这一项是 ${best} 分，总分并不比你高，是取舍，不是失误。`):best===mine?'总分最高的走法，这一项也是这么多。':`比总分最高的走法还多 ${mine-best} 分。`;
    const parts=[[time,`${c.expName}没了结时，随时间增加 ${num(time)}`],[paid,`你的行动直接花掉 ${num(paid)}`],[rushed,`对手盘抢跑造成 ${num(rushed)}`]].filter(x=>x[0]>=.005).map(x=>x[1]);
    const rows=[
      ['止损',f.loss,35,f.loss===35?'几乎没有损失。':`${c.lossName} ${num(f.state.loss)} ${c.unit}：${parts.join('，')}。${versus(f.loss,top.loss)}`],
      ['信任',f.trust,35,f.trust===35?'没有丢分。':`最终信任 ${Math.round(f.state.trust)}。${dips.length?`掉得最多的是${dips.map(d=>`「${nameOf(run.id,d.key)}」期间，−${Math.round(-d.by)}`).join('；')}。`:''}${versus(f.trust,top.trust)}`],
      ['合规',f.rule,30,f.state.breach.length?`留痕：${f.state.breach.join('、')}。`:'没有越线。'],
      ...f.due.map(([t,n])=>['欠账',-n,0,`${t}。`])
    ];
    const price=lure&&lure.loss>f.loss?`<p class="price"><strong>守规矩的代价</strong>　一开场就「${nameOf(run.id,lure.key)}」，止损能拿 ${lure.loss} 分，比你多 ${lure.loss-f.loss} 分；可合规只剩 ${lure.rule} 分，总分最多 ${lure.points}。这 ${lure.loss-f.loss} 分，是你没走那条近路付出的。</p>`:'';
    return `<h2>分数从哪来</h2><dl class="account">${rows.map(([n,v,of,t])=>`<div><dt>${n}<b>${v<0?`−${-v}`:v}${of?`<small>/${of}</small>`:''}</b></dt><dd>${t}</dd></div>`).join('')}</dl>${price}`;
  }
  // 休市时下单要先等开盘，把等的那段说出来。
  const span=(s,a)=>{const m=H.cost(s,a);return `${m} 分钟${a.id==='hedge'&&!s.live?'（含等待开盘）':''}`};
  function ending(run,c){
    const rv=reviewed(run),f=rv.final,past=H.score(H.play(run.id,'',c.history)),w=rv.worst;
    const ideal=rv.line[0].best;
    const title=f.state.breach.length?'你保住了一些东西，也留下了记录':f.points>=88?'后来的教科书，会换一种写法':f.points>=58?'你走出了另一条路':'历史换了个样子，重演了一遍';
    return `<div class="war-head"><div><div class="shift-kicker">${H.clock(c.end)} · 终局${run.asked?` · 问过参谋 ${run.asked} 次`:''}</div><h1>${title}</h1><p>${c.name} · 偏离史实 ${H.drift(f.state)}%</p></div><time>${f.points}<small>${f.grade} 级</small></time></div>
    <div class="versus"><section><small>你</small><strong>办妥 ${H.goals(f.state).filter(g=>g.ok).length}/${H.goals(f.state).length}</strong>${todo(H.goals(f.state),true)}${f.state.breach.length?`<p class="broke">违规：${f.state.breach.join('、')}</p>`:''}</section><section><small>当年</small><strong>${c.cost[0]}</strong><p>${c.cost[1]}</p></section></div>
    <p class="take">${c.take}</p>
    <div class="war-actions">${btn('begin','再来一次，让导演出题','primary',`data-case="${run.id}"`)}${btn('same','同一局重来')}<a class="text-link" href="#history">换一个早晨</a></div>
    <details class="deep" ${opening}><summary>看细账：当年经过、转折、分数从哪来</summary>
    <div class="war-desk"><section><h2>你这一局</h2>
      <p>${(g=>`${g.length} 件事，你办妥了 ${g.filter(x=>x.ok).length} 件。`)(H.goals(f.state))}${f.state.breach.length?`但留下了违规记录：${f.state.breach.join('、')}。`:'没有留下违规记录。'}</p>
      <div class="then"><h2>当年他们怎么做的</h2><p>${c.then}</p><p>${c.verdict} <small>${link(c.verdictSrc)}</small></p></div>
      <h2>转折在哪里</h2>
      ${w?`<p>${H.clock(w.t)}，你选择「${nameOf(run.id,w.key)}」，可能性从此少了 ${w.lost} 分。${w.better&&w.better!==w.key?`同一刻，搜索更看好「${nameOf(run.id,w.better)}」。`:''}</p>${otherRoad(run,rv,w)}`:'<p>没有哪一步造成明显失误。</p>'}
      ${rv.left>=3?`<p>收手时仍有 ${rv.left} 分没拿：${rv.missed.map(k=>nameOf(run.id,k)).join(' → ')}。</p>`:''}
      ${curve(rv,c)}
      ${account(run,c)}
      <table class="three"><caption>同一套推演规则下的三条路</caption><thead><tr><th></th><th>你</th><th>史实次序</th><th>AI 最优</th></tr></thead><tbody>
        <tr><th>总分</th><td>${f.points}</td><td>${past.points}</td><td>${ideal}</td></tr>
        <tr><th>违规留痕</th><td>${f.state.breach.length}</td><td>${past.state.breach.length}</td><td>${bestState(run).breach.length}</td></tr>
        <tr><th>最终信任</th><td>${Math.round(f.state.trust)}</td><td>${Math.round(past.state.trust)}</td><td>${Math.round(bestState(run).trust)}</td></tr></tbody></table>
      <p class="micro">以上分数和损失都是推演参数。史实次序是按公开材料近似排出的行动，得分只反映本推演的规则，不是对当事机构的评级。</p>
      ${live?`<div id="debrief" aria-live="polite">${debrief||btn('debrief',busy?'正在写…':'请 Claude 写一封复盘信','secondary',busy?'disabled':'')}</div>`:''}
    </section><aside><h2>想多懂一点</h2><p><a href="#lesson/${c.lesson[0]}">${c.lesson[1]} ${icon('arrow',16)}</a></p><h2>两条时间线</h2>${meters(f.state,c)}${river(f.state,c,true)}${feed(f.state,c,true)}</aside></div></details>`;
  }
  function bestState(run){return H.finish(H.play(run.id,run.twist,E.solve(H.start(run.id,run.twist)).path))}
  function page(id){
    const run=store.run;
    return `<div id="history">${storeOK?'':'<p class="warning">当前无法读取或保存本机记录，刷新后本局会丢失。</p>'}${run&&run.id===id?stage(run):gallery()}</div>`;
  }
  function draw(focus,top){
    officeUI.stop();main.innerHTML=page(current()[1]);mount();
    const el=focus&&main.querySelector(focus);
    if(el)el.focus({preventScroll:true});else main.focus({preventScroll:true});
    if(top){const box=main.querySelector('.war-stage');if(box)box.scrollIntoView({block:'start'});else window.scrollTo(0,0)}
  }
  function over(run){
    run.over=true;
    const points=H.score(H.play(run.id,run.twist,run.plan)).points;
    store.profile=E.learn(store.profile,run.id,run.plan);
    Bonds.afterCase(run.id,run.twist,run.plan);
    if(!run.asked)store.best[run.id]=Math.max(points,store.best[run.id]??0);
  }
  function go(run,keys){
    let s=H.play(run.id,run.twist,run.plan);
    keys.forEach((k,i)=>{
      if(hint||H.blocked(s,H.find(run.id,k)))return;
      // 没开口的人不算被你无视。
      if(k!=='wait')store.profile=E.bond(store.profile,seats(run).filter(v=>!v.quiet),k);
      const n=s.moved.length;
      s=H.step(s,k);run.plan.push(k);
      if(s.moved.length>n&&i<keys.length-1)hint=`局势有变：${s.log.filter(l=>!l.act&&!l.bad).at(-1).who}有动作。余下的指令已暂停，请重新判断。`;
    });
    if(!E.usable(s).length)over(run);
  }
  async function ask(path,body){
    const res=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    if(!res.ok)throw Error((await res.json().catch(()=>({}))).error||'Claude 暂时没有回应');
    return res.json();
  }
  async function order(text){
    const run=store.run,mark=JSON.stringify(run);
    hint='';opening='open';
    if(live){
      busy=true;draft=null;draw('#order-reply');
      try{
        const x=await ask('api/command',{id:run.id,twist:run.twist,plan:run.plan,text});
        // 等待期间局势若已改变，旧提议作废。
        if(JSON.stringify(store.run)===mark)draft={keys:x.actions,who:x.speaker,say:x.reply};
      }catch(e){draft={keys:E.parse(run.id,text),who:'系统',say:`${e.message}，已改用本机理解。`}}
      busy=false;
    }else draft={keys:E.parse(run.id,text)};
    if(current()[0]==='history'&&JSON.stringify(store.run)===mark)draw('[data-echo="obey"]');
  }
  function click(el){
    const cmd=el.dataset.echo,run=store.run;
    if(el.disabled||(busy&&cmd!=='begin'))return;
    const act=el.dataset.act;opening=main.querySelector('.more,.deep')?.open?'open':'';
    if(cmd==='begin'||cmd==='same'){
      const id=cmd==='same'?run.id:el.dataset.case;
      if(run&&!run.over&&run.plan.length&&!confirm('当前这一局还没结束，放弃并重新开始？'))return;
      const d=cmd==='same'?{twist:run.twist,why:run.why}:E.direct(store.profile,id);
      store.run={id,twist:d.twist,why:d.why,plan:[],over:false,met:!!run?.over&&run.id===id&&current()[1]===id,asked:0,limits:E.patience(store.profile),asks:{}};
      draft=null;hint='';debrief='';busy=false;beat=0;sel='';at=-1;opening='';recall=false;keep();
      if(current()[1]!==id){location.hash=`history/${id}`;return}
      return draw('',true);
    }
    if(cmd==='forget'){if(confirm('清除导演和同事对你的记忆？最好成绩和值班存档会保留。')){store.profile=E.blank();Bonds.forget();keep();draw()}return}
    if(!run)return;
    if(cmd==='ask'){
      const who=el.dataset.who;sel=who;at=room[who];run.asks={...run.asks,[who]:run.plan.length};
      keep();return draw(`[data-echo="do"][data-who="${who}"]`);
    }
    if(cmd==='story'){recall=true;beat=0;return draw('.shot .primary',true)}
    if(cmd==='beat'){beat++;return draw('.shot .primary')}
    if(cmd==='skip'){beat=99;return draw('.shot .primary')}
    if(cmd==='talk'){
      sel=el.dataset.who;at=room[sel];hint='';
      const s=H.play(run.id,run.twist,run.plan),box=main.querySelector('.war-bar');
      box.innerHTML=bar(run,s,seats(run));officeUI.borrow()?.choose(at);
      main.querySelectorAll('.say').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.who===sel)));
      box.querySelector('.primary')?.focus({preventScroll:true});box.scrollIntoView({block:'nearest'});return;
    }
    if(cmd==='hint'){
      sel='';
      const s=H.play(run.id,run.twist,run.plan),best=E.solve(s);
      run.asked=(run.asked||0)+1;
      hint=best.path.length?`搜索了剩余的可行次序：现在做「${nameOf(run.id,best.path[0])}」，最高仍可到 ${best.points} 分。问过参谋的局不计入最好成绩。`:'没有能继续加分的行动，可以收手了。';
      keep();return draw('[data-echo="hint"]');
    }
    if(cmd==='debrief'){
      const mark=JSON.stringify(run);busy=true;draw('#debrief');
      ask('api/debrief',{id:run.id,twist:run.twist,plan:run.plan}).then(x=>{if(JSON.stringify(store.run)===mark)debrief=`<div class="letter"><h3>${esc(x.title)}</h3>${x.paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}<p><b>${esc(x.question)}</b></p><small>由 Claude 依据推演日志撰写，请以左侧数字与原文为准</small></div>`})
        .catch(e=>{debrief=`<p class="warning">${esc(e.message)}</p>`}).finally(()=>{busy=false;if(current()[0]==='history')draw()});
      return;
    }
    if(cmd==='enter'){recall=false;run.met=true;keep();return draw('',true)}
    hint='';sel='';if(cmd==='do')at=room[el.dataset.who]??-1;
    if(cmd==='do')go(run,[act]);
    if(cmd==='obey'&&draft)go(run,E.vet(H.play(run.id,run.twist,run.plan),draft.keys).ok);
    if(cmd==='end'){if(!confirm('时间将直接走到终局，确定收手？'))return;over(run)}
    if(run.over)opening='';
    draft=null;keep();draw('',true);
  }
  function init(){
    main.addEventListener('click',e=>{const el=e.target.closest('#history [data-echo]');if(el)click(el)});
    main.addEventListener('submit',e=>{if(!e.target.matches('#history .order'))return;e.preventDefault();const text=$('#order-text').value.trim();if(text&&!busy)order(text)});
    const tip=e=>{const g=e.target.closest?.('.curve .pt');if(g)$('#curve-tip').textContent=g.querySelector('title').textContent};
    main.addEventListener('pointerover',tip);main.addEventListener('focusin',tip);
    // 只有从本机服务打开时才探测 Claude；file:// 与 GitHub Pages 始终离线运行。
    if(location.protocol==='http:'&&['localhost','127.0.0.1'].includes(location.hostname))
      fetch('api/status').then(r=>r.ok?r.json():null).then(x=>{if(x?.claude){live=true;if(current()[0]==='history')draw()}}).catch(()=>{});
  }
  return {page,mount,init};
})();
