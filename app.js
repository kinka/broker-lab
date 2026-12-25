'use strict';
const $ = s=>document.querySelector(s);
const main=$('#main');
const reports=window.REPORTS || {};
const lessons=Array.isArray(window.LESSONS)?window.LESSONS:[];
const topics={
  '财富管理':'个人与家庭如何交易、借款和配置资产？',
  '投资银行':'企业如何发行股票和债券、完成重组？',
  '交易及机构':'机构如何执行订单、管理头寸和托管资产？',
  '投资管理':'谁替客户管理资产、计算净值和分配收益？',
  '运营支撑':'谁把账对平、守住风险边界、保障系统连续？'
};
const groups=Object.keys(topics);
const nav={home:'学习首页',game:'值班游戏',map:'业务地图',retail:'零售专题',lab:'推演实验',ai:'AI 场景',quiz:'情景练习',terms:'术语表'};
const storeKey='broker-lab-progress-v1';
const pad=n=>String(n).padStart(2,'0');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const contains=(values,q)=>values.join(' ').toLowerCase().includes(q.trim().toLowerCase());
const empty=msg=>`<p class="empty" role="status">${msg}</p>`;
function options(entries,selected) {
  return entries.map(([k,t])=>`<option value="${esc(k)}" ${k===selected?'selected':''}>${esc(t)}</option>`).join('');
}
function searchBox(id,placeholder,value) {
  return `<label class="search">${icon('search',21)}<input type="search" id="${id}" aria-label="${placeholder}" placeholder="${placeholder}" value="${esc(value)}"></label>`;
}
function pageTitle(title,sub) {
  return `<div class="page-title"><a class="crumb" href="#home">${icon('back',16)} 学习首页</a><h1>${title}</h1><p>${sub}</p></div>`;
}
function blank() { return {learned:[],answers:{},labs:{},last:'',question:0,retail:{},retailStep:1}; }
let progress=blank(), persistent=true, noteTimer;
try {
  const record=JSON.parse(localStorage.getItem(storeKey));
  if (record && Array.isArray(record.learned) && record.answers && record.labs) progress={...progress,...record};
} catch { persistent=false; }
function save() {
  try {localStorage.setItem(storeKey,JSON.stringify(progress));} catch { persistent=false; }
}
function notify(message) {
  clearTimeout(noteTimer);
  $('#notice').textContent=message;
  noteTimer=setTimeout(()=>$('#notice').textContent='',3000);
}
function current() {
  const [route,id]=location.hash.slice(1).split('/');
  return [route||'home',id];
}
let period=Object.keys(reports).at(-1), tableOpen=false;
let courseQuery='', courseGroup='', aiGroup='', aiValue='', aiDifficulty='';
let expanded=new Set();
let lastList='', returnFocus='', lessonOrigin='#map';
const complete=l=>progress.learned.includes(l.id);
const learnedCount=()=>lessons.filter(complete).length;
const loadHint=()=>empty('未读到课程。请确认 data.js 已放在 index.html 同一目录，再刷新页面。实验、财报和练习可独立使用。');

// 页面间只用片段导航，本地打开不依赖服务器的路由规则。
function render() {
  const [r,id]=current();
  const isLesson=r==='lesson'||r==='ai-lesson';
  const section=r==='ai-lesson'?'ai':r==='lesson'?'map':r==='reclass'?'retail':r==='history'?'game':r;
  const lesson=isLesson?lessons.find(l=>l.id===id):null;
  const key=Object.hasOwn(labs,id)?id:'order';
  const lastLab=progress.last.split('/')[1];
  const navLab='lab/'+(r==='lab'?key:Object.hasOwn(labs,lastLab)?lastLab:'order');
  const step=retailIndex(r==='retail'?id:progress.retailStep);
  const links={game:'history',lab:navLab,retail:`retail/${step+1}`};
  $('#nav').innerHTML=Object.entries(nav).map(([k,n])=>`<a href="#${links[k]||k}" ${section===k?'aria-current="page"':''}>${n}</a>`).join('');
  $('#refs').toggleAttribute('data-active',r==='sources');
  main.className=r==='home'?'':isLesson||r==='lab'?'':'wrap page';
  let body;
  if (isLesson) {
    body=lesson?lessonPage(lesson,r==='ai-lesson'):empty('当前课程不可用，请回到 <a href="#map">业务地图</a>。');
    if (lesson) {
      returnFocus=lesson.id;
      lastList=section;
      if (section==='map') expanded.add(lesson.group);
      progress.last=`${r}/${lesson.id}`;
    }
  } else if (r==='lab') {
    body=laboratory(key);
    progress.last=`lab/${key}`;
  } else if (r==='quiz') {
    quizIndex=questions[progress.question]?Number(progress.question):0;
    reviewIds=null;
    retry=false;
    progress.last='quiz';
    body=quizPage();
  } else if (r==='reclass') {
    progress.last='reclass';
    save();
    body=reclassPage();
  } else if (r==='retail') {
    progress.retailStep=step+1;
    progress.last=`retail/${step+1}`;
    save();
    body=retailPage(step);
  } else if (r==='map') body=Object.hasOwn(lenses,id)?atlasPage(id):mapPage();
  else if (r==='game') body=dutyGame.page(id);
  else if (r==='history') body=historyGame.page(id);
  else if (r==='terms') body=termsPage();
  else if (r==='sources') body=sourcesPage();
  else if (r==='ai') body=aiPage();
  else body=homePage();
  officeUI.stop();
  main.innerHTML=body;
  if(r==='game')dutyGame.mount();
  if(r==='history')historyGame.mount();
  document.title=`${lesson?.name || (r==='history'?'历史现场':r==='game'?'今晚能平吗？':r==='lab'?labs[key].title:nav[section]) || '资料与口径'} · 券商业务实验室`;
  if (r==='lab') simulate();
  if (lesson) learnButtons();
  if (lesson || r==='quiz') save();
  main.focus({preventScroll:true});
  window.scrollTo(0,0);
  if (r==='ai-lesson' && lesson) jumpTo($('#proposal'));
  if (!isLesson && returnFocus) {
    if (r===lastList) {
      const link=[...main.querySelectorAll('[data-lesson],[data-ai-lesson]')].find(a=>(a.dataset.lesson||a.dataset.aiLesson)===returnFocus);
      if (link) jumpTo(link,'center');
    }
    returnFocus='';
  }
}
function jumpTo(el,block='start') {
  el.focus({preventScroll:true});
  el.scrollIntoView({block});
}
function redrawQuiz(action) {
  progress.question=quizIndex;
  save();
  main.innerHTML=quizPage();
  if (action==='answer') jumpTo($('#explanation'),'nearest');
  else if (action==='retry') jumpTo($('.choice'),'nearest');
  else {
    $('.question').tabIndex=-1;
    jumpTo($('.question'),'nearest');
  }
}
function plateState(el) {
  const caption=$('#plate-caption');
  if (!caption) return;
  main.querySelectorAll('.station').forEach(node=>node.classList.toggle('selected',node===el));
  caption.textContent=el?plateNotes[el.dataset.station]:'虚线箭头表示信息流 · 选择节点查看职责';
}
function setThemeIcon() {
  const dark=getComputedStyle(document.documentElement).getPropertyValue('--scheme').trim()==='dark';
  const label=dark?'切换至亮色':'切换至暗色';
  $('#theme').innerHTML=icon(dark?'sun':'moon',21);
  $('#theme').title=label;
  $('#theme').setAttribute('aria-label',label);
  return dark;
}
function init() {
  dutyGame.init();
  historyGame.init();
  $('#refs').insertAdjacentHTML('afterbegin',icon('book'));
  setThemeIcon();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',setThemeIcon);
  $('#theme').addEventListener('click',()=>{
    const next=setThemeIcon()?'light':'dark';
    document.documentElement.dataset.theme=next;
    try { localStorage.setItem('broker-theme',next); } catch {}
    setThemeIcon();
  });
  document.addEventListener('click',event=>{
    const button=event.target.closest('button, a, [data-station]');
    if (!button) return;
    const d=button.dataset;
    if (button.hash?.startsWith('#lesson/')) {
      lessonOrigin=['map','retail','game','history'].includes(current()[0])?location.hash:'#map';
    }
    if (d.node) {
      const hash=`#map/${current()[1]}/${d.node}`;
      if (location.hash!==hash) history.pushState(null,'',hash);
      main.innerHTML=atlasPage(current()[1]);
      $('.nodes [aria-pressed=true]').focus({preventScroll:true});
      if (matchMedia('(max-width: 730px)').matches) $('.node-detail').scrollIntoView({block:'nearest'});
    } else if (d.exit) {
      $('.retail-book').innerHTML=customerBook(7,d.exit==='wait');
      $('.retail-book [aria-pressed=true]').focus({preventScroll:true});
    } else if ('axis' in d) {
      $('#buckets').innerHTML=reclassBuckets(Number(d.axis));
      document.querySelectorAll('[data-axis]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
    } else if ('pick' in d) {
      const step=retailIndex(current()[1]);
      progress.retail[step]=Number(d.pick);
      save();
      const s=retailSteps[step], correct=s.answer===progress.retail[step];
      document.querySelectorAll('[data-pick]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
      $('#verdict').innerHTML=retailFeedback(step);
      $('.checkpoint .kicker').textContent=retailCount();
      $('.journey [aria-current] small').textContent=correct?'已掌握':'待复习';
      $('#verdict').scrollIntoView({block:'nearest'});
    } else if ('restartRetail' in d) {
      if (!confirm('只清空零售专题的八步判断并回到获客？其他进度保留。')) return;
      progress.retail={};
      progress.retailStep=1;
      if (location.hash==='#retail/1') render(); else location.hash='retail/1';
    } else if (button.classList.contains('skip')) {
      event.preventDefault();
      jumpTo(main);
    } else if (button.hasAttribute('href') && button.getAttribute('href')===location.hash) {
      event.preventDefault();
      jumpTo(main);
      window.scrollTo(0,0);
    } else if ('station' in d) plateState(button);
    else if ('resetProgress' in d) $('#confirm-reset').showModal();
    else if ('pathLink' in d) jumpTo($('#path'));
    else if (d.period) {
      period=d.period;
      $('#report').innerHTML=reportBody();
      $('#report [aria-pressed="true"]').focus({preventScroll:true});
    } else if ('labReset' in d) {
      const key=$('#simulation').dataset.labId;
      const open=$('.settings').open;
      delete progress.labs[key];
      main.innerHTML=laboratory(key);
      $('.settings').open=open;
      simulate(0);
      $('[data-lab-reset]').focus({preventScroll:true});
      notify('已恢复本实验的初始参数');
    } else if ('step' in d) {
      simulate(Number(d.step),'next' in d?'[data-next]':'prev' in d?'[data-prev]':'.timeline [aria-current]');
    } else if ('learn' in d) {
      const i=progress.learned.indexOf(d.learn);
      if (i<0) progress.learned.push(d.learn); else progress.learned.splice(i,1);
      save();
      learnButtons();
      notify(i<0?'本课已标记为已学':'已取消本课的已学标记');
    } else if (d.jump) jumpTo(document.getElementById(d.jump));
    else if ('clearAi' in d) {
      aiGroup=aiValue=aiDifficulty='';
      main.innerHTML=aiPage();
      $('#ai-group').focus({preventScroll:true});
    } else if ('answer' in d) {
      progress.answers[quizIndex]=Number(d.answer);
      retry=false;
      redrawQuiz('answer');
    } else if ('question' in d) {
      quizIndex=Number(d.question);
      retry=Boolean(reviewIds && wrongIds().includes(quizIndex));
      redrawQuiz();
    } else if ('retry' in d) {
      retry=true;
      redrawQuiz('retry');
    } else if ('review' in d) {
      reviewIds=reviewIds?null:wrongIds();
      if (reviewIds) quizIndex=reviewIds[0];
      retry=Boolean(reviewIds);
      redrawQuiz();
    }
  });
  $('#confirm-reset').addEventListener('close',event=>{
    if (event.target.returnValue!=='reset') return;
    event.target.returnValue='';
    progress=blank();
    save();
    courseQuery=courseGroup=aiGroup=aiValue=aiDifficulty=termGroup=termQuery=returnFocus='';
    expanded=new Set();
    if (location.hash==='#home') render(); else location.hash='home';
    notify('学习进度已清空');
  });
  main.addEventListener('submit',e=>{
    e.preventDefault();
    if (e.target.id!=='sorter') return;
    progress.classify=Array.from(e.target.querySelectorAll('select'),el=>el.value);
    save();
    main.innerHTML=reclassPage();
    jumpTo($('#sorted'));
  });
  main.addEventListener('input',({target:t})=>{
    if (t.id==='term-search') {termQuery=t.value; $('#definitions').innerHTML=definitions();}
    if (t.id==='lesson-search') {courseQuery=t.value; $('#directory').innerHTML=directory();}
    if (t.type==='number' && t.closest('#settings')) simulate();
  });
  main.addEventListener('change',({target:t})=>{
    if (t.closest('#sorter')) {
      t.parentElement.querySelector('p')?.remove();
      $('#sorted')?.remove();
    }
    if (t.id==='course-group') {courseGroup=t.value; $('#directory').innerHTML=directory();}
    if (t.id==='term-group') {termGroup=t.value; $('#definitions').innerHTML=definitions();}
    if (t.hasAttribute('data-path')) simulate(0);
    if (t.closest('.ai-filters')) {
      aiGroup=$('#ai-group').value;
      aiValue=$('#ai-value').value;
      aiDifficulty=$('#ai-difficulty').value;
      $('#ai-list').innerHTML=aiList();
    }
  });
  main.addEventListener('toggle',({target:t})=>{
    if (t.id==='financial-table') tableOpen=t.open;
    if (t.dataset.group && !courseQuery.trim() && !courseGroup) {
      if (t.open) expanded.add(t.dataset.group); else expanded.delete(t.dataset.group);
    }
  },true);
  main.addEventListener('keydown',e=>{
    if (e.target.matches('.station') && (e.key==='Enter'||e.key===' ')) {
      e.preventDefault();
      plateState(e.target);
    }
  });
  for (const type of ['focusin','pointerover']) main.addEventListener(type,e=>{
    const node=e.target.closest('.station');
    if (node) plateState(node);
  });
  for (const type of ['focusout','pointerout']) main.addEventListener(type,e=>{
    const node=e.target.closest('.station');
    if (node && !node.contains(e.relatedTarget) && e.pointerType!=='touch') plateState(null);
  });
  if ('scrollRestoration' in history) history.scrollRestoration='manual';
  window.addEventListener('hashchange',render);
  render();
}

// 条形图只比较同一期分部金额。最大条占满绘图区，其余按原始分值等比缩放。
const localReports=location.protocol==='file:';
function reportLink(r, page=r.pages[0], text=`第 ${r.pages.join('–')} 页`) {
  const source=localReports?r.local:r.url;
  return `<a class="source-link" target="_blank" rel="noopener noreferrer" href="${esc(source)}#page=${page}">${text} ↗</a>`;
}
function reportBody() {
  const r=reports[period];
  if (!r) return empty('未读到 reports.js。');
  const items=Object.entries(r.items).sort((a,b)=>b[1][0]-a[1][0]);
  const amount=n=>fmt(n/1e10,2);
  const pct=n=>`${fmt(n/r.total[0]*100,2)}%`;
  const row=([k,[a,b]])=>`<tr><th scope="row">${esc(k)}</th><td>${amount(a)}</td><td>${amount(b)}</td><td>${amount(a-b)}</td></tr>`;
  return `<div class="report-h"><h2>分部收入</h2><div class="switch" aria-label="报告期">${Object.keys(reports).map(k=>`<button data-period="${k}" aria-pressed="${k===period}" title="${reports[k].title}">${k.endsWith('H1')?k.slice(0,4)+' 半年':k+' 全年'}</button>`).join('')}</div></div>
    <p class="total">广发证券集团 · 营业总收入 <strong>${amount(r.total[0])}</strong> 亿元</p>
    <figure aria-label="${r.title}分部营业总收入，由高到低，零基线">
      <div class="bar-row bar-head"><span>分部</span><span>0 起 · 单位亿元</span><span>收入</span><span>占比</span></div>
      ${items.map(([k,[a,b]])=>{
        const tip=`${k} · 收入 ${amount(a)} 亿，支出 ${amount(b)} 亿，差额 ${amount(a-b)} 亿`;
        return `<div tabindex="0" class="bar-row bar" data-segment="${k}" aria-label="${tip}，收入占比 ${pct(a)}"><span>${k}</span><span class="track"><i style="width:${100*a/items[0][1][0]}%"></i></span><b>${amount(a)}</b><span>${pct(a)}</span><span class="tip">${tip}</span></div>`;
      }).join('')}
    </figure>
    <details id="financial-table" ${tableOpen?'open':''}><summary>${icon('table',16)} 查看收支表</summary>
      <table><caption>${r.title} · 单位：亿元</caption><thead><tr><th>分部</th><th>收入</th><th>支出</th><th>差额</th></tr></thead><tbody>${items.map(row).join('')}</tbody><tfoot>${row(['合计',r.total])}</tfoot></table>
      <p class="micro">差额为营业总收入减营业支出，不是净利润。按原始金额计算后四舍五入，分项相加可能有尾差。</p></details>
    <div class="report-note">${r.title} ${reportLink(r)} · <a href="#sources">统计口径</a><br>占比以当期集团营业总收入为分母。“其他”不是运营支撑。半年与全年不作增速比较。</div>`;
}
function report() { return `<section id="report">${reportBody()}</section>`; }
function recent() {
  const [r,id]=progress.last.split('/');
  if (r==='lab' && labs[id]) return [progress.last,`${labs[id].title} · 第 ${(progress.labs[id]?.step??0)+1} 步`];
  if (r==='lesson' || r==='ai-lesson') {
    const l=lessons.find(x=>x.id===id);
    if (l) return [progress.last,l.name+(r==='ai-lesson'?' · AI 设想':'')];
  }
  if (r==='retail') return [`retail/${retailIndex(id)+1}`,`零售 · ${retailSteps[retailIndex(id)].name}`];
  if (r==='reclass') return ['reclass','零售 · 收入归类挑战'];
  if (r==='quiz') return ['quiz',`情景练习 · 第 ${progress.question+1} 题`];
}
function homePage() {
  const resume=recent();
  const route=[['lab/order','先核一笔账','在「已报」停一下，预测哪笔钱会解冻。'],['map','沿客户找业务','对照四个分部，找出谁付钱、谁担风险。'],['lab/margin','改变一个条件','依次试融资、申赎、发行，比较异常路径。'],['ai','回到系统现场','从异常和证据出发，判断 AI 能帮到哪一步。'],['quiz','用错题复盘','先回答，再核对证据；不熟的词回术语表查。']];
  return `<section class="cover"><div class="wrap cover-inner"><div class="cover-text">
    <div class="kicker">入门案例　 /　 A 股限价买单</div>
    <h1>已报 <em>≠</em> 成交 <em>≠</em> 交收</h1>
    <p>下单后，钱少了，股票却没到账。<br>跟着一笔买单，看懂每一步谁在记账、该查什么。</p>
    <div class="actions"><a href="#lab/order" class="primary big" data-start>开始推演 ${icon('arrow',21)}</a><button class="text-link" data-path-link>学习路径 ${icon('down',17)}</button></div>
    ${resume?`<a class="resume" href="#${esc(resume[0])}">继续上次：${esc(resume[1])} ${icon('chevron',15)}</a>`:''}
    </div>${frontPlate()}</div></section>
    <div class="wrap"><a class="retail-intro game-intro" href="#game"><span>值班游戏</span><b>今晚能平吗？1,000 万，五个晚上。每天一局，所有人同题。</b><span>去值班 ${icon('arrow',18)}</span></a><a class="retail-intro" href="#retail/1"><span>零售专题</span><b>小林买了一只基金。为什么这笔业务既讲财富管理，又讲投资管理？</b><span>从获客到销户 ${icon('arrow',18)}</span></a><div class="home-split">
      <section class="lab-list"><div class="section-h"><h2>推演实验</h2><small>教学模拟 · 可调参数</small></div>
      ${Object.entries(labs).map(([key,l],i)=>`<a class="lab-row" data-lab="${key}" href="#lab/${key}"><span class="row-number">${pad(i+1)}</span><span class="lab-icon">${icon(key,29)}</span><span><b>${l.title}</b><small>${l.subtitle}</small></span>${icon('arrow',21)}</a>`).join('')}</section>
      ${report()}</div>
      <section class="route" id="path" tabindex="-1"><div class="section-h"><h2>学习路径</h2><a href="#map">${lessons.length?`已学 ${learnedCount()} / ${lessons.length} 课`:'业务地图'} ${icon('arrow')}</a></div>
      <ol>${route.map(([url,name,text],i)=>`<li><a href="#${url}"><span>${pad(i+1)}</span><b>${name}</b>${text}</a></li>`).join('')}</ol>
      <p class="micro">${persistent?'学习记录保存在当前浏览器中，移动文件或更换浏览器后可能无法读取。':'浏览器未开放本地存储，本次进度仅在当前页面保留。'} <a href="#terms">查术语</a></p></section>
    </div>`;
}
function groupChoices(all) { return [['',all],...groups.map(g=>[g,g])]; }
function lessonMatches(l) {
  return (!courseGroup || l.group===courseGroup) && contains([l.group,l.name,l.who,l.question,l.summary,l.income,...l.steps,l.flow,l.it,l.incident,l.risk,l.source,...Object.values(l.ai),...atlasKeywords(l)],courseQuery);
}
function directory() {
  if (!lessons.length) return loadHint();
  const matches=lessons.filter(lessonMatches);
  const answer=courseQuery.includes('零售')?retailAnswer():'';
  if (!matches.length) return answer+empty('没有匹配的课程。可缩短关键词或切换分组。');
  return `${answer}<p class="micro" role="status">找到 ${matches.length} 课 · 已学 ${learnedCount()} / ${lessons.length} 课</p>
    ${groups.map((g,i)=>{
      const list=matches.filter(l=>l.group===g);
      if (!list.length) return '';
      const support=g==='运营支撑';
      return `${support?'<p class="support-line">跨板块支撑域 · 非财报分部</p>':''}
      <details data-group="${g}" class="group ${support?'support':''}" ${expanded.has(g)||courseQuery.trim()||courseGroup?'open':''}>
        <summary><span class="row-number">${support?'＋':pad(i+1)}</span><span><b>${g}</b><small>${topics[g]}</small></span><small>${list.length} 课</small></summary>
        ${list.map(l=>`<a href="#lesson/${l.id}" class="course-link" data-lesson="${l.id}"><span class="mark ${complete(l)?'done':''}" aria-label="${complete(l)?'已学':'未学'}">${complete(l)?icon('check',14):''}</span><span><b>${esc(l.name)}</b><small>${esc(l.question)}</small></span>${icon('chevron')}</a>`).join('')}
      </details>`;
    }).join('')}`;
}
function mapPage() {
  return `${mapHeader()}
    <div class="map-grid"><section><div class="filters">${searchBox('lesson-search','试试零售、信用、TA 或做市',courseQuery)}<label>分组<select id="course-group">${options(groupChoices('全部分组'),courseGroup)}</select></label></div>
      <div id="directory">${directory()}</div></section>${report()}</div>`;
}
function textData(pairs) {
  return `<dl class="data-list">${pairs.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
}
function citations(source) {
  return source.split('；').map(part=>{
    const r=part.startsWith('2026半年报')?reports['2026H1']:part.startsWith('2025年报')?reports['2025']:null;
    return r?esc(part).replace(/p\.(\d+)(?:-\d+)?/g,(ref,page)=>reportLink(r,page,ref)):esc(part);
  }).join('；');
}
function relatedLab(l) {
  if (/融资融券|信用交易/.test(l.name)) return 'margin';
  if (/公募基金|代销/.test(l.name)) return 'fund';
  if (/IPO|再融资|股权融资/.test(l.name)) return 'ipo';
  if (/证券经纪|清算交收/.test(l.name)) return 'order';
}
function lessonPage(l,fromAI) {
  const list=lessons.filter(x=>x.group===l.group), next=list[list.indexOf(l)+1];
  const back=fromAI?'#ai':esc(lessonOrigin), label=fromAI?'返回 AI 场景':back==='#game'?'返回值班复盘':back.startsWith('#history')?'返回历史现场':back.startsWith('#retail')?'返回零售专题':'返回业务地图';
  const ai=l.ai;
  const labKey=relatedLab(l);
  return `<article class="reader">
    <div class="reader-top"><a class="text-link" href="${back}">${icon('back')} ${label}</a><button class="secondary" data-learn="${l.id}"></button></div>
    <div class="kicker">${l.group}　/　${pad(list.indexOf(l)+1)} · ${pad(list.length)}</div><h1>${esc(l.name)}</h1><p class="lead">${esc(l.question)}</p>
    ${lensLinks(l)}
    <nav class="inside" aria-label="本课章节">${[['case','客户与收入'],['chain','业务动作'],['diagnose','排障与风控'],['proposal','AI 设想'],['citation','来源']].map(([id,t])=>`<button data-jump="${id}">${t}</button>`).join('')}</nav>
    <section id="case" tabindex="-1"><h2>客户与收入</h2><p>${esc(l.summary)}</p>${textData([['服务对象',l.who],['收入机制',l.income]])}</section>
    <section id="chain" tabindex="-1"><h2>一笔业务如何完成</h2><ol class="chain">${l.steps.map((s,i)=>`<li><span>${pad(i+1)}</span>${esc(s)}</li>`).join('')}</ol>
    ${textData([['钱与券',l.flow],['系统协作',l.it]])}${labKey?`<a class="text-link" href="#lab/${labKey}">动手推演：${labs[labKey].title} ${icon('arrow')}</a>`:''}</section>
    <section id="diagnose" tabindex="-1"><h2>故障与风控</h2>${textData([['异常排查',l.incident],['风险控制',l.risk]])}</section>
    <section id="proposal" tabindex="-1"><div class="kicker">AI 场景设想 · 非落地声明</div><h2>${esc(ai.use)}</h2>
    <p>预期价值：${esc(ai.value)}　实施难度：${esc(ai.difficulty)}</p>${textData([['输入',ai.input],['输出',ai.output],['验证指标',ai.metric],['安全边界',ai.guard]])}</section>
    <section id="citation" tabindex="-1"><h2>本课来源</h2><p>${citations(l.source)}</p><p class="micro">${Object.values(reports).map(r=>reportLink(r,1,r.title)).join('　')}　<a href="#sources">事实与教学的边界</a></p>
    <p class="micro">动作链、系统与排障为行业教学示意，不代表广发证券内部流程。AI 为建议场景，并非已部署或已取得相应成效。</p></section>
    <div class="reader-bottom actions"><button class="primary" data-learn="${l.id}"></button><a href="${back}">${label}</a>${next?`<a class="text-link" href="#lesson/${next.id}">下一课：${esc(next.name)} ${icon('arrow')}</a>`:''}</div>
  </article>`;
}
function learnButtons() {
  document.querySelectorAll('[data-learn]').forEach(b=>{
    const done=progress.learned.includes(b.dataset.learn);
    b.innerHTML=done?`${icon('check')} 已学 · 取消`:'标记已学';
    b.setAttribute('aria-pressed',String(done));
  });
}
function aiList() {
  if (!lessons.length) return loadHint();
  const matches=lessons.filter(({group,ai})=>(!aiGroup||group===aiGroup)&&(!aiValue||ai.value===aiValue)&&(!aiDifficulty||ai.difficulty===aiDifficulty));
  if (!matches.length) return empty('无匹配场景，请放宽筛选条件。');
  return `<p class="micro" role="status">${matches.length} 个建议场景 · 选择场景查看课程中的输入、输出、指标与安全边界</p>
    ${matches.map(l=>`<a class="ai-row" href="#ai-lesson/${l.id}" data-ai-lesson="${l.id}"><span class="ai-group">${l.group}</span><span><b>${esc(l.ai.use)}</b><small>${esc(l.name)}</small></span><span class="grades">价值 ${esc(l.ai.value)}　难度 ${esc(l.ai.difficulty)}</span>${icon('arrow')}</a>`).join('')}`;
}
function aiPage() {
  const levels=[['','全部'],['高','高'],['中','中'],['低','低']];
  return `${pageTitle('AI 场景索引','以下均为建议方案，不代表公司已上线。价值与难度为教学定性判断，不是实际收益或项目评级。')}
    <div class="filters ai-filters"><label>板块<select id="ai-group">${options(groupChoices('全部分组'),aiGroup)}</select></label><label>预期价值<select id="ai-value">${options(levels,aiValue)}</select></label><label>实施难度<select id="ai-difficulty">${options(levels,aiDifficulty)}</select></label><button class="secondary" data-clear-ai>清空筛选</button></div>
    <div id="ai-list">${aiList()}</div>`;
}
function sourcesPage() {
  return `<article class="reader sources">${pageTitle('资料与口径','非官方交互教材。以广发证券集团公开披露为样本，不提供投资建议，不连接交易系统。')}
    <h2>公开报告 · ${localReports?'本地 PDF':'巨潮资讯网'}</h2><p>${localReports?'点击页码读取 research 目录内的 PDF。若未下载，请使用下方联网链接。':'点击页码联网查看披露原文。'}若阅读器未定位，请在 PDF 中手动跳转。</p>
    ${Object.entries(reports).map(([k,r])=>`<section><h3>广发证券 · ${r.title}</h3><p>业务分类　${reportLink(r,k==='2025'?26:12,`第 ${k==='2025'?26:12} 页`)}<br>主营业务分业务情况　${r.pages.map(p=>reportLink(r,p,`第 ${p} 页`)).join('　')}</p><p class="micro">${localReports?reportLink(r,1,'本地全文')+'　':''}<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">巨潮资讯原文（联网）↗</a></p></section>`).join('')}
    <section><h2>如何阅读数字</h2>${textData([
      ['分部口径','使用各期“主营业务分业务情况”的营业总收入与营业支出。原始金额按分保存，除以 10¹⁰ 转为亿元。占比分母为同一报告期的集团营业总收入，差额不等于净利润。'],
      ['时间口径','半年与全年覆盖时长不同，切换仅为分别阅读各期结构，不直接计算两期增速。成交额、管理规模、客户资产与收入也不可相加。'],
      ['合并范围','集团合并口径不等于母公司单体。控制的子公司如广发基金纳入合并并按规则抵销内部交易；参股的易方达基金按权益法核算，不能将其营业收入整笔相加。参见 2026 半年报第 32 页及 2025 年报第 48 页。'],
      ['其他','“其他”是披露表中的项目。课程将中后台与风控另列为运营支撑，仅用于理解协作关系，不分配“其他”收入。']
    ])}<p>${Object.entries(reports).map(([k,r])=>{const p=k==='2025'?48:32;return reportLink(r,p,`${r.title}第 ${p} 页`);}).join('　')}</p></section>
    <section><h2>三种不同的证据</h2>${textData([['公开事实','经营分部、财报数字、主体关系与业务资格以所引报告为准。具备资格不等于实际开展业务或取得收入。'],['行业教学','案例、流程、系统、故障、实验参数和阈值为解释机制而简化，不代表任何机构内部实现。实务以法规、合同、公告和正式记录为准。'],['AI 设想','应用场景、评估指标和控制措施是供讨论的设计假设。指标需验证，关键决策须授权并由人复核。']])}</section>
    <section><h2>本地学习记录</h2><p>${persistent?'记录保存在当前浏览器的本地存储中，不会上传。':'当前无法写入本地存储，关闭页面后进度可能丢失。'} 浏览器对本地文件的存储隔离规则可能不同。</p><button class="secondary" data-reset-progress>重置进度</button></section></article>`;
}

init();
