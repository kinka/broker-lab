'use strict';
const dutyGame=(()=>{
  const D=Duty,S=Shift,key='broker-lab-game-v1',dailyKey='broker-lab-daily-v1';
  let slot=null,menu=false,storeOK=true,preview=null;
  // 画面状态，不进存档：开场第几格、正在听谁、刚办完的事、抽屉开合。
  let beat=0,sel='',said='',opening='',recall=false,shown='';
  let diary={};
  // 存档只有剧本、排班和结算进度，不保存可漂移的余额。
  function validate(x){
    if(!x||!Number.isInteger(x.mode)||!D.weeks[x.mode]||!Number.isInteger(x.seed)||x.seed<1||x.seed>999999||!Array.isArray(x.plans)||x.plans.length>5||typeof x.night!=='boolean')return false;
    if(x.rank&&(!Ladder.levels[x.rank-1]||Ladder.levels[x.rank-1].mode!==x.mode||!x.career))return false;
    if(x.career&&(!Number.isInteger(x.career.level)||x.career.level<1||x.career.level>5||![0,1,2].includes(x.career.streak)))return false;
    const s=D.scenario(x.mode,x.seed),a=D.play(s,x.plans);
    if(!x.draft||!Object.values(x.draft).every(Number.isInteger))return false;
    if(x.daily&&(x.mode!==3||typeof x.daily!=='string'||!/^\d{8}$/.test(x.daily)||S.seedOf(x.daily)!==x.seed))return false;
    if(x.rival!=null&&!(Number.isInteger(x.rival)&&x.rival>=0&&x.rival<=100))return false;
    if(x.met===undefined)x.met=true;
    if(x.night)return a.day>0;
    D.commit(s,a,x.draft);return true;
  }
  try{const x=JSON.parse(localStorage.getItem(key));if(validate(x))slot=x}catch{storeOK=false}
  function saveSlot(){try{localStorage.setItem(key,JSON.stringify(slot));storeOK=true}catch{storeOK=false}}
  // 每日一局只认第一次的成绩；最多留 60 天。
  try{const x=JSON.parse(localStorage.getItem(dailyKey));if(x&&typeof x==='object'&&!Array.isArray(x))for(const [d,v] of Object.entries(x))if(/^\d{8}$/.test(d)&&v&&Number.isInteger(v.points)&&v.points>=0&&v.points<=100&&['S','A','B','C','×'].includes(v.grade))diary[d]={points:v.points,grade:v.grade}}catch{}
  function logDaily(a){
    if(!slot.daily||diary[slot.daily]||!done(a))return;
    diary[slot.daily]={points:S.worth(a),grade:a.reason?'×':D.score(a).grade};
    diary=Object.fromEntries(Object.entries(diary).sort().slice(-60));
    try{localStorage.setItem(dailyKey,JSON.stringify(diary))}catch{}
  }
  function streak(){
    let n=0,t=Date.now();if(!diary[S.today(t)])t-=864e5;
    while(diary[S.today(t)]){n++;t-=864e5}return n;
  }
  const number=n=>fmt(n);
  const signed=n=>`${n>0?'+':''}${number(n)}`;
  const money=n=>`${number(n)} 万`;
  const unitProfit=n=>Math.abs(n)>=10000?`${fmt(n/10000,4)} 万`:`${number(n)} 元`;
  const costs=n=>n?`${n} 点`:'不耗点';
  const done=a=>a.reason||a.day===5;
  const btn=(cmd,text,style='secondary',attrs='')=>`<button class="${style}" data-game="${cmd}" ${attrs}>${text}</button>`;
  function rules(){return `<details class="shift-help"><summary>值班手册 · 怎么赢，怎么记账？</summary>${textData([
    ['排班','每项默认暂缓，选项花费 0–2 点。可在日结前改派，未用点数不结转。线索不保证结果；每晚看回执，周末可以固定剧本只改一个决定。'],
    ['胜负','周五日终仍可支付、信任大于零就通关。日终自有现金低于 200 万是内部预警，不是违约。到期包销款不足按整笔支付失败处理，或信任降到零，则提前结束。客户资金永远不能调用。'],
    ['评分','经营：每 4 万元贡献折 1 分，四舍五入，限 0–40；服务：信任 × 35% 取整；控制：25 分起，每晚低于线扣 9，遗留每项扣 7，支付失败清零，最低 0。通关后 90 分起 S、76 起 A、60 起 B，其余 C。'],
    ['经营贡献','服务报酬在履约后按本局简化确认，次周收取。加融出利息、余股估值损益，减借款利息。以元计，不是法定利润。放款、包销和拆借本金本身均不算收入或费用。'],
    ['计息','按 360 天简单计息，放款或借入当天起算，周内按累计天数四舍五入至元。拆借 7 天，周内只计已发生利息，下周还本付息；不模拟周末、税费和信用减值。'],
    ['职责边界','玩家统筹多个有权岗位，假定各业务已满足准入、审批和合规要求。暂缓选项代表例行流程，不是跳过法定核查。金额、时点、阈值、费率均为教学假设，不是广发证券制度或实盘指令。']
  ])}</details>`}
  function forecast(s,a){
    const p={...a.p,...slot.draft},d=a.day,loan=D.amount(p,'loan'),share=D.share(p);
    const reserve=D.amount(p,'reserve1')||D.amount(p,'reserve2');
    const low=p.survey&&d>=1?s.range[0]:200,high=p.survey&&d>=1?s.range[1]:800;
    const known=d>=2||!share,before=1000-loan+reserve;
    const min=before-share*(known?s.allot:high),max=before-share*(known?s.allot:low);
    let alert='';
    if(known&&min<0&&d>=2&&d<=3&&!(slot.rank>=3)){
      const gap=slot.rank===2||slot.silent?'周四的钱可能不够，再算一遍':`${d===3?'今天':'周四'}还差 ${money(-min)}`;
      alert=`${gap}。${d===3?'现在借，已经来不及了。':reserve?'这周已经借过一次，不能再借。':'今天是最后的借钱机会，去找沈青。'}`;
    }
    return {p,d,loan,share,reserve,low,high,min,max,alert};
  }
  function schedule(s,a){
    const {p,d,loan,share,reserve,low,high,min,max,alert}=forecast(s,a);
    const entries=[['周一','排定融资',loan?`承诺 ${money(loan)}`:'无放款承诺'],['周二','融资放款',loan?`−${money(loan)}`:'—'],['周三','拆借到账',p.reserve1?`+${money(reserve)}`:'—'],['周四','拆借 / 包销',[p.reserve2?`+${money(reserve)}`:'',share?(d>=2?`−${money(share*s.allot)}`:`需 ${low*share}–${high*share} 万`):''].filter(Boolean).join('；')||'—'],['周五','头寸估值',p.issue?'非现金变动':'—']];
    if(slot.silent||slot.rank===4)return `<section class="duty-book"><h3>${icon('ledger')} 自主核账</h3><p>本班不提供承诺汇总。请依据晨会、排班与往日流水核对待付款。</p></section>`;
    if(slot.rank===3)return `<section class="duty-book"><h3>本周截止清单</h3><ol><li>周三 · TA 确认差异</li><li>周四 · 回报与承销款</li><li>周五 · 机构续签交付</li></ol><p>错过核对可能造成投诉，差错未清会影响续签。</p></section>`;
    if(slot.rank===2)return `<section class="duty-book"><h3>自己算一遍</h3><p>已安排放款 ${loan} 万 · 预约拆借 ${reserve} 万</p><p>周四承销付款：${d<2&&share?`${low*share}–${high*share} 万（估计）`:money(s.allot*share)}</p><p class="micro">不提供余款预测。周内应收、客户资金和担保品都不是公司的可用现金。</p></section>`;
    return `<section class="duty-book"><h3>${icon('route')} 五日资金承诺</h3><p class="micro">含今日拟选，未接业务不计。未来数字是按期支付后的估算。</p><ol>${entries.map(([name,title,v],i)=>`<li ${i===d?'aria-current="step"':''}><span>${name}</span><span>${title}</span><b>${v}</b></li>`).join('')}</ol>
    <div class="duty-projection"><small>${d>3?'周四实际余款':'周四预计余款 · 负数表示未筹足'}</small><b>${min===max?money(min):`${min} 至 ${max} 万`}</b><span>${alert?'⚠ 支付不足':min<0?'⚠ 支付可能不足':min<200?'△ 留意内部缓冲':'按当前安排可守线'}</span></div>
    <p class="micro">下周才收：${money(a.receivable+(d<=3?share*200:0))} 服务费${d<=3?'（含预计承销，不含待验收服务）':''}。${reserve?`另需归还拆借本金 ${reserve} 万，7 天利息约 ${number(Math.round(reserve*10000*.03*7/360))} 元。`:''}</p></section>`;
  }
  function balance(a){return `<details class="duty-ledger"><summary>查账 · 资产、负债和损益</summary>${textData([
    ['自有现金',money(a.cash)],['已融出本金',money(a.loan)],['拆借负债',money(a.debt)],['余股市值',unitProfit(a.stock*10000+a.mark)],['服务费应收',money(a.receivable)],['融出利息',`${number(a.interest)} 元`],['拆借利息',`${number(a.cost)} 元`],['余股浮盈亏',`${signed(a.mark)} 元`],['经营贡献',`${number(a.fees)} + ${number(a.interest)} − ${number(a.cost)} + (${signed(a.mark)}) = ${number(D.profit(a))} 元`],['遗留差错',a.errors.map(id=>D.issues[id]).join('、')||'无']
  ])}</details>`}
  function historyList(a){return a.logs.length?`<details class="duty-ledger"><summary>回查往日流水 · ${a.logs.length} 天</summary>${a.logs.map(log=>`<h3>${D.days[log.day]} · 结余 ${money(log.cash)}</h3><ul>${log.events.map(t=>`<li>${t}</li>`).join('')}</ul>`).join('')}</details>`:''}
  function grade(a){
    if(!done(a))return `<div class="duty-grade"><strong>危机暂缓 · 尚未评分</strong><small>仅推演至${D.days[a.day-1]}，周五持仓估值和续签尚未结算。继续值班后再看最终成绩。</small></div>`;
    const g=D.score(a);return `<div class="duty-grade"><b>${g.grade}</b><div><strong>${a.reason||(g.grade==='C'?'勉强守住 · 经营待改善':'本周通关')} · ${g.points} 分</strong><small>经营 ${g.business}/40　服务 ${g.service}/35　控制 ${g.control}/25</small></div></div>`}
  function trace(s,a){
    const p=a.p,bill=s.allot*D.share(p);
    const lines=[['周一 → 周二','信用放款',a.loan?`现金减少 ${money(a.loan)}，形成债权，周内不回款。`:'未放款，没有占用现金，也没有利息。'],
      ['周二 → 周四','包销履约',bill?`余股 ${money(s.allot)} × ${D.share(p)*100}% = 应付 ${money(bill)}。${a.missing?'未完成履约，不确认承销费。':'报酬在下周收取，不能抵今天的付款。'}`:'未参与发行，回避了余股风险，也放弃了报酬。'],
      ['预约 → 到账','司库调度',a.debt?`借入 ${money(a.debt)}，带来等额负债。本周已计 ${number(a.cost)} 元利息。`:'本周未拆借。周四才发现缺口，已经来不及约次日款。'],
      ['周四','资金核对',`1,000 − ${a.loan} + ${a.debt} − ${bill} = ${money(1000-a.loan+a.debt-bill)}。${a.missing?'负数是缺口，不是实际负余额。':a.warnings?'到期已付，但没有留足 200 万内部缓冲。':'守住了内部线。'}`]];
    if(s.ta)lines.push(['周一 → 周三','小林的份额',p.fund?'提前比对 TA 文件，渠道恢复显示。':p.fix?'第一天没查，周三补回映射花了两个行动点。':'两次错过核对窗口。即使事后销项，投诉造成的信任损失也不会自动恢复。']);
    if(s.lag)lines.push(['周一 → 周四','回报链路',p.patch||p.feed?'提前处理了压测信号，周四有备线保障。':a.missing?'支付失败，本次模拟终止。':p.repair?'周初没演练，周四用两个行动点补回成交记录。':'未处理回报积压。交易状态不明不代表没有成交。']);
    return `<section class="trace"><h2>沿时间倒查</h2><ol>${lines.map(([day,label,text])=>`<li><small>${day}</small><b>${label}</b><p>${text}</p></li>`).join('')}</ol></section>`;
  }
  function replayForm(s){
    const list=[];
    slot.plans.forEach((plan,day)=>{
      const jobs=D.tasks(s,D.play(s,slot.plans.slice(0,day)));
      for(const t of jobs)t.options.forEach((o,k)=>{
        const was=plan[t.id]||0;
        if(k!==was&&D.used(jobs,{...plan,[t.id]:k})<=3)list.push([`${day}:${t.id}:${k}`,`${D.days[day]} · ${t.dept}　${t.options[was].label} → ${o.label}`]);
      });
    });
    const priorities=['1:issue:1','0:loan:1','2:reserve2:2','1:reserve1:2','0:fund:1','3:repair:1','4:renew:1'];
    const picks=priorities.map(key=>list.find(([v])=>key===v)).filter(Boolean).slice(0,3);
    const others=list.filter(item=>!picks.includes(item));
    return `<div class="fork"><label>替换一项（保留其余安排，仍需满足当天 3 点预算）<select id="duty-fork">${picks.length?`<optgroup label="优先复盘 · 关键取舍">${options(picks,preview?.value)}</optgroup>`:''}<optgroup label="其他可改决定">${options(others,preview?.value)}</optgroup></select></label>${btn('fork','试算另一条路','primary')}</div>`;
  }
  function allowAdopt(alt){
    if(slot.passed||alt.reason||(slot.rank===3&&slot.changed))return false;
    return !done(alt)||(slot.rank>0&&slot.rank<4&&!slot.practice);
  }
  // 真的回到那一天：改掉那个决定，后面的日子重新过。
  const canRewind=()=>!(slot.rank&&slot.passed)&&!(slot.rank===3&&slot.changed);
  function rewind(value){
    const [d,task,k]=value.split(':');
    slot.draft={...slot.plans[d],[task]:Number(k)};slot.plans=slot.plans.slice(0,d);
    slot.night=false;slot.changed=true;if(slot.rank===4)slot.practice=true;
    preview=null;sel='';said='';
  }
  function comparison(a){
    if(!preview)return `<p class="note">${a.missing?`周四付款缺 ${money(a.missing)}，从周一授信与周二承销开始倒查。`:a.warnings?'试试减少早先的资金承诺，或在付款日前预约资金。':'试试交换业务规模和客户服务，看看哪一天的结余与信任会改变。'}</p>`;
    const alt=preview.state;
    const line=log=>log?`${money(log.cash)}${log.warning?' △预警':''}${log.missing?' · 未付':''} / ${log.trust}`:'—';
    const trustChanges=alt.logs.flatMap((log,i)=>{
      const before=a.logs[i];
      if(!before||before.delta===log.delta)return [];
      const reasons=log.trustEvents.map(e=>`${signed(e.change)}：${e.text}`).join(' ')||'当日没有信任变动。';
      return [`<p><b>${D.days[i]}信任变化 ${signed(before.delta)} → ${signed(log.delta)}</b>　${reasons}</p>`];
    });
    return `${grade(alt)}<p>原局贡献 ${number(D.profit(a))} 元 → 试算贡献 ${number(D.profit(alt))} 元；资金预警 ${a.warnings} → ${alt.warnings} 次。</p>
    ${trustChanges.length?`<div class="note">${trustChanges.join('')}</div>`:''}
    <table><caption>每日结余 / 信任　·　— 表示未运行</caption><thead><tr><th>日期</th><th>原来</th><th>重演</th></tr></thead><tbody>${D.days.map((d,i)=>`<tr><th>${d}</th><td>${line(a.logs[i])}</td><td>${line(alt.logs[i])}</td></tr>`).join('')}</tbody></table>
    ${preview.skipped.map(t=>`<p>${t}</p>`).join('')}
    <details><summary>重演流水与原因</summary>${alt.logs.map(log=>`<p><b>${D.days[log.day]}</b>　${log.events.join(' ')}</p>`).join('')}</details>
    ${allowAdopt(alt)?btn('adopt',slot.rank===4?'仅练习 · 继续值班':done(alt)?'采用新排班并核对晋级':'采用重演结果，继续值班'):'<small>本次只供试算，不覆盖原局或改变段位。</small>'}`;
  }
  const {face,todo,gauge}=officeUI;
  const roomOf=id=>tradingFloor.jobRoom[id];
  const hidden=()=>slot.silent||slot.rank>=2;
  const weekName=s=>slot.daily?`每日一局 · ${S.label(slot.daily)}`:s.title;
  function lobby(id){
    const invite=S.parse(id),today=S.today(),mine=diary[today],days=streak(),c=slot?.career||Ladder.fresh(),next=Ladder.levels[c.level-1];
    const resume=slot&&D.play(D.scenario(slot.mode,slot.seed),slot.plans);
    const hero=invite&&id!=='daily'?`<small>${invite.daily?`每日一局 · ${S.label(invite.daily)}`:'朋友发来的一局'}</small><h1>${invite.rival==null?'这一局，你能撑到周五吗？':`对方说，这一局拿了 ${invite.rival} 分`}</h1><p>同一家公司，同样的五天。${invite.rival==null?'':'你呢？'}</p>${btn('invite',`接受挑战 ${icon('arrow')}`,'primary big',`data-link="${esc(id)}"`)}`
      :`<small>澄川证券 · 值班经理</small><h1>今晚能平吗？</h1><p>1,000 万，五个晚上。<br>今天答应的事，过几天才来敲门。</p>
      <div class="hero-go">${resume?btn('resume',done(resume)?'看上一局结果':`继续 · ${D.days[resume.day-(slot.night?1:0)]}`,id==='daily'?'secondary':'primary big'):btn('train',`开始值班 ${icon('arrow')}`,id==='daily'?'secondary':'primary big')}
      ${btn('daily',`今日之局<small>${S.label(today)} · ${mine?`你的成绩 ${mine.grade==='×'?'没撑过去':`${mine.points} 分`}`:'所有人同题'}</small>`,id==='daily'?'primary big':'secondary')}</div>${days>1?`<small>已经连续值班 ${days} 天</small>`:''}`;
    return `<div class="war-stage is-intro is-lobby"><div class="office-view"><div class="shot hero">${hero}</div></div></div>
    <section class="duty-ranks"><div class="section-h"><h2>一步步升职</h2><small>${next?`现在是第 ${c.level} 阶 · ${next.name}`:'四阶全过 · 当家'}${c.level>=4?`　连胜 ${c.streak}/2`:''}</small></div>
      <ol class="rank-track">${Ladder.levels.map((l,i)=>`<li ${i+1===c.level?'aria-current="step"':''}><small>${i+1<c.level?'✓ 已通过':i+1===c.level?'现在考这一阶':'还没解锁'}</small><h3>${l.name}</h3><p>${l.goal}</p></li>`).join('')}</ol>
      ${next?`<div class="train-go">${btn('train',`${c.streak?'挑战第二周':'去考'} · ${next.name} ${icon('arrow')}`,'primary')}<p>${next.guide}</p></div>`:''}</section>
    <div class="section-h free-heading"><h2>随便挑一周</h2></div>
    <div class="shift-scenarios">${D.weeks.map(([name],i)=>`<section><h3>${name}</h3><p>${['一笔借款，撞上一笔冷门新股。','没人要新股，要付的钱最多。','客户还在生气，差错又多。','什么都可能发生。'][i]}</p>${btn('start',`开始 ${icon('arrow')}`,'secondary',`data-mode="${i}"`)}</section>`).join('')}</div>
    <a class="history-door" href="#history"><span>历史现场</span><b>如果那天是你值班？三起真实发生过的事故。</b><span>进入现场 ${icon('arrow',18)}</span></a>`;
  }
  const frames=[
    [['dutyFirm'],'这五天，公司的钱归你管','公司自己有 1,000 万现金。借给谁、付给谁，你来定。'],
    [['dutyAsk'],'有人来借钱','老周想借钱买股票。借给他，有利息，客户也高兴；可这笔钱，这周回不来。'],
    [['dutyIssue'],'有人请你兜底','一家公司要卖新股。帮它卖，有报酬；可卖不掉的，得你们自己掏钱买下。'],
    [['dutyLate'],'麻烦在于，钱总是晚到','周四就要付钱，报酬下周才收得到。缺钱得提前一天去借。'],
    [['fork','多接生意','周四可能付不出钱','少接生意','客户会一个个走掉'],'难就难在这里','而且每天只有 3 份人手，不可能每件事都管。']
  ];
  function intro(){
    const last=beat>=frames.length,f=frames[beat];
    return `<div class="shot" aria-live="polite">${last?`<h1>到周五，办妥这几件事</h1><ul class="aims">${S.goals(D.start(D.scenario(slot.mode,slot.seed))).map(g=>`<li><b>${g.short}</b>${g.text}</li>`).join('')}</ul>${btn('enter',`${recall?'回到值班室':'开始值班'} ${icon('arrow')}`,'primary big')}`
      :`<small>${beat?'':'澄川证券 · 虚构的公司，真实的难处'}</small>${historyArt.draw(f[0],f[1])}<h1>${f[1]}</h1><p>${f[2]}</p>${btn('beat',`继续 ${icon('arrow')}`,'primary big')}`}
      <div class="dots" aria-hidden="true">${[...frames,0].map((_,i)=>`<i class="${i===Math.min(beat,frames.length)?'on':''}"></i>`).join('')}</div>${last?'':btn('skip','跳过','text-link')}</div>`;
  }
  const hands=n=>`<span class="hands" role="img" aria-label="剩 ${n} 份人手">${[0,1,2].map(i=>`<i class="${i<n?'on':''}"></i>`).join('')}</span>`;
  // 金库水位：实心是现在的钱，浅色是周四付完之后；红线是 200 万。
  function tank(s,a){
    const f=forecast(s,a),show=!hidden()&&a.day<4,pct=n=>Math.max(0,Math.min(100,n/12));
    const rest=f.min===f.max?`${number(f.min)} 万`:`${number(f.min)} 到 ${number(f.max)} 万`;
    const bad=show&&f.min<0,thin=show&&f.min<200;
    return `<div class="tank ${bad?'bad':thin?'thin':''}"><b>金库 <span data-roll="cash">${number(a.cash)}</span> 万</b><div class="pool" role="img" aria-label="金库 ${a.cash} 万${show?`，周四付完剩 ${rest}`:''}"><u style="width:${pct(a.cash)}%"></u>${show?`<s style="width:${pct(f.min)}%"></s>`:''}<em style="left:${pct(200)}%"></em></div>
      <span>${!show?'红线是 200 万':a.day===3?(f.min<0?`今天还差 ${number(-f.min)} 万`:`今天付完，剩 ${rest}`):f.max<0?`照现在的安排，周四差 ${number(-f.max)} 万`:f.min<0?'照现在的安排，周四可能不够付':`照现在的安排，周四付完剩 ${rest}`}</span></div>`;
  }
  const cost=n=>n?`${n} 份人手`:'不用人手';
  function bar(s,a){
    const list=D.tasks(s,a),plan=slot.draft,ap=3-D.used(list,plan),t=list.find(x=>x.id===sel),alert=forecast(s,a).alert;
    const warn=alert?`<p class="payment-alert" role="alert">${alert}</p>`:'';
    const news=said?`<p class="aside">${said}</p>`:'';
    if(t){
      const q=S.ask(s,a,t),who=S.crew[roomOf(t.id)],k=plan[t.id];
      return `${face(who[0])}<div>${news}<small>${who[0]} · ${who[1]}</small><p>${q.line}</p>${warn}</div>
        <div class="choices" role="group" aria-label="${q.tip}">${t.options.map((o,i)=>btn('pick',`<b>${q.opts[i][0]}</b>${slot.rank===4?'':`<span>${q.opts[i][1]}</span>`}<small>${cost(o.cost)}</small>`,'deal',`data-id="${t.id}" data-choice="${i}" aria-pressed="${k===i}" ${o.cost>ap+t.options[plan[t.id]||0].cost?'disabled':''}`)).join('')}</div>`;
    }
    const wait=list.filter(x=>plan[x.id]===undefined).length;
    const words=!Object.keys(plan).length?S.dawn(s,a):!ap?`3 份人手都派出去了。${wait?`还有 ${wait} 个人，今天只能等。`:''}`:wait?`还有 ${wait} 个人在等你。`:'该听的都听了。';
    return `<span class="face">你</span><div>${news}<p>${words}</p>${warn}</div>${Object.keys(plan).length?btn('commit',`收工，看今晚 ${icon('arrow')}`,'primary',`data-day="${a.day}"`):''}`;
  }
  function stage(s,a){
    const list=D.tasks(s,a),ap=3-D.used(list,slot.draft),danger=forecast(s,a).alert;
    return `<h1 class="sr">今晚能平吗？${D.days[a.day]}</h1><div class="war-stage duty-stage ${danger?'shaken':''}">
      <div class="hud"><time><b>${D.days[a.day]}</b><small>${hands(ap)}剩 ${ap} 份人手</small></time>${todo(S.goals(a))}<div class="gauges">${gauge('信任',a.trust,a.trust<45,`客户信任 ${a.trust}/100`)}</div></div>
      ${tank(s,a)}
      <div class="office-view">${list.map(t=>{const k=slot.draft[t.id],q=S.ask(s,a,t),r=roomOf(t.id);return `<button type="button" class="room-pin say ${k===undefined?'':k?'assigned':'quiet'}" data-game="talk" data-task="${t.id}" data-room="${r}" aria-label="${S.crew[r][0]}：${q.tip}${k===undefined?'':`，已选${q.opts[k][0]}`}"><i>${k?'✓':S.crew[r][0].slice(-1)}</i>${k===undefined?q.tip:q.opts[k][0]}</button>`}).join('')}</div>
      <div class="war-bar" aria-live="polite" tabindex="-1">${bar(s,a)}</div></div>
    ${mission(s,a)}
    <div class="war-actions">${btn('story','到底怎么玩？重看开头')}${Object.keys(slot.draft).length&&!sel?'':btn('commit',Object.keys(slot.draft).length?'不等别人了，收工':'今天谁也不见，直接收工','secondary',`data-day="${a.day}"`)}${btn('boss','老板来了','text-link','title="快捷键 B"')}${btn('menu','离开','text-link')}</div>
    <details class="more" ${opening}><summary>更多：账本、业务原文、规则</summary><div class="duty-desk"><section><h2>他们说的，用行话怎么讲</h2>${list.map(t=>`<h3>${t.title}</h3><p>${t.body}</p>${D.plain(t.id)?`<p class="micro">${D.plain(t.id)}</p>`:''}`).join('')}${rules()}</section>
      <aside>${slot.rank?'':btn('guidance',slot.silent?'显示周四余款':'隐藏周四余款，自己算','text-link')}${schedule(s,a)}${balance(a)}${historyList(a)}</aside></div></details>`;
  }
  function mission(s,a){
    if(!slot.rank)return slot.rival==null||done(a)?'':`<p class="mission">对方说自己拿了 <b>${slot.rival} 分</b>。</p>`;
    const r=slot.rank,c=slot.career,l=Ladder.levels[r-1];
    const verdict=!done(a)?'':slot.passed?(r===4&&c.level===4?'第一周过了，再过一个随机周':'这一阶，通过'):slot.practice?'这局是练习，不算升职':'这次没通过';
    return `<div class="mission"><b>${l.name}考核</b>　${l.goal} ${verdict?`<strong>${verdict}</strong>`:''}
      ${verdict?`<p>${Ladder.objectives(r,s,a).map(([name,pass])=>`${pass?'✓':'×'} ${name}`).join('　')}</p>`:''}
      ${verdict&&!slot.passed&&c.misses>=2&&c.clue?`<p>带教复盘：${esc(c.clue)}</p>`:''}
      ${verdict&&c.level<=4?btn('train',slot.passed?'继续升职 →':'再考一次 →','text-link'):''}</div>`;
  }
  function voice(s){
    const v=Bonds.night(s,slot.plans);
    return v?`<p class="murmur"><b>${v.name}</b>${v.line}${v.echo?`<span>${v.echo}</span>`:''}</p>`:'';
  }
  function night(s,a){
    const log=a.logs.at(-1),n=S.night(s,a),was=a.logs.at(-2)?.trust??s.trust,delta=(x,unit)=>x?`<em class="${x<0?'down':'up'}">${signed(x)}${unit}</em>`:'<em>没变</em>';
    return `<div class="war-stage is-intro is-dusk"><div class="office-view"><div class="shot tonight" aria-live="polite"><small>${D.days[log.day]} · 晚上</small>${n.pic?historyArt.draw(n.pic,n.title):''}<h1>${n.title}</h1>${n.text?`<p>${n.text}</p>`:''}
      <div class="tally"><div><small>金库</small><b><span data-roll="cash">${number(a.cash)}</span> 万</b>${delta(a.cash-log.opening,' 万')}</div><div><small>客户信任</small><b><span data-roll="trust">${a.trust}</span></b>${delta(a.trust-was,'')}</div></div>
      ${voice(s)}${btn('next',`${D.days[a.day]}，继续 ${icon('arrow')}`,'primary big')}</div></div></div>
    <div class="war-actions">${btn('boss','老板来了','text-link','title="快捷键 B"')}${btn('menu','离开','text-link')}</div>
    <details class="more" ${opening}><summary>更多：今晚的流水</summary>${receipt(log)}${balance(a)}</details>`;
  }
  const receipt=log=>`<ul class="duty-receipt">${log.events.map(e=>`<li>${e}</li>`).join('')}</ul>`;
  function ending(s,a){
    const g=D.score(a),[name,note]=S.style(s,a,slot.plans),t=S.turn(s,slot.plans),points=S.worth(a),n=S.night(s,a),tiles=S.tiles(a);
    const icons={good:'✓',warn:'!',bad:'✗',gone:''},words={good:'平安',warn:'有险情',bad:'出事了',gone:'没走到'};
    const causes=[['wm-margin','为什么客户押的股票不能拿来付款？'],['ib-equity-a','卖剩的新股和报酬，怎么分开算？'],['ops-treasury-liquidity','到期的钱，专业的人怎么安排？'],['wm-product-sales','扣了款，为什么份额还没到？'],['ops-clearing','成交消息少了一条，能重发吗？']];
    return `<div class="finale ${a.reason?'lost':''}"><small>${weekName(s)}</small>
      ${a.reason?`<h1>${n.title}</h1><p>倒在${D.days[a.day-1]}。${n.text}</p>`:`<h1 class="stamp" aria-label="${g.grade} 级，${g.points} 分"><b>${g.grade}</b><span>${g.points}<small>分</small></span></h1>`}
      <h2>「${name}」</h2><p>${note}</p>
      <ol class="tiles">${tiles.map((k,i)=>`<li class="${k}"><i aria-hidden="true">${icons[k]}</i>${D.days[i]}<span class="sr">${words[k]}</span></li>`).join('')}</ol>
      ${a.reason?'':`<p>胜过 <b>${S.beat(s,points)}%</b> 的随机值班<small>同一周，让电脑乱点 300 次</small></p>`}
      ${slot.rival==null?'':`<p class="duel">${a.reason||points<slot.rival?`对方说的 ${slot.rival} 分，还没追上`:points===slot.rival?`和对方说的一样，${points} 分`:`赢了。对方说的是 ${slot.rival} 分`}</p>`}
      ${todo(S.goals(a),true)}
      <div class="hero-go">${btn('share','晒战绩','primary big')}${btn('again','同一局再来','secondary')}${btn('menu','换一局','text-link')}</div></div>
    ${t?`<div class="turning"><p>${D.days[t.day]}，${t.who}问你「${t.tip}」。你选了「${t.from}」。<br>${t.saved?`如果选「${t.to}」，就不会倒在${D.days[a.day-1]}。`:`如果选「${t.to}」，能多拿 ${t.gain} 分。`}</p>${canRewind()?btn('rewind',`回到${D.days[t.day]}，改成「${t.to}」`,'primary',`data-key="${t.day}:${t.id}:${t.k}"`):btn('road','看看那条路','secondary',`data-key="${t.day}:${t.id}:${t.k}"`)}</div>`:'<div class="turning"><p>一步一步倒回去试过了：没有哪个决定，单独改掉就能更好。</p></div>'}
    ${voice(s)}${mission(s,a)}
    <details class="deep" ${opening}><summary>看细账：分数、流水、改一步重演</summary>
    ${grade(a)}${trace(s,a)}<section class="postmortem"><div class="section-h"><h2>改一步重演</h2><small>行情和事件不变，只换一个决定</small></div>${replayForm(s)}<div id="replay-result" aria-live="polite">${comparison(a)}</div></section>
    <section><h2>最后一晚的流水</h2>${receipt(a.logs.at(-1))}${balance(a)}${historyList(a)}</section></details>
    <section class="reading"><h3>想多懂一点</h3>${causes.map(([id,label])=>`<a href="#lesson/${id}">${label} ${icon('arrow',16)}</a>`).join('')}</section>`;
  }
  function page(id){
    const s=slot&&D.scenario(slot.mode,slot.seed),a=s&&D.play(s,slot.plans);
    const body=!a||menu||id?lobby(id):!slot.met||recall?`<div class="war-stage is-intro"><div class="office-view">${intro()}</div></div>`:!slot.night?stage(s,a):done(a)?ending(s,a):night(s,a);
    return `<div id="duty">${storeOK?'':'<p class="warning">当前无法读取或保存本机游戏记录，请勿刷新。</p>'}${body}<p class="micro duty-footer">虚构的公司和人物，纯教学模拟，不连接真实账户。</p></div>`;
  }
  function mount(){
    const box=main.querySelector('#duty .war-stage');if(!box||!slot&&!box.classList.contains('is-lobby'))return;
    const s=slot&&D.scenario(slot.mode,slot.seed),a=s&&D.play(s,slot.plans),work=box.classList.contains('duty-stage');
    const mark=work?`${slot.seed}/${a.day}`:'';
    officeUI.host(box,{night:!work,active:work&&sel?roomOf(sel):-1,cash:a?.cash??1000,warning:!!a&&(a.cash<200||box.classList.contains('shaken')),keepView:work&&shown===mark,redraw:()=>draw()});
    shown=mark;
    if(box.classList.contains('is-dusk')){
      const log=a.logs.at(-1);
      officeUI.count(box.querySelector('[data-roll=cash]'),log.opening,a.cash,number);
      officeUI.count(box.querySelector('[data-roll=trust]'),a.trust-log.delta,a.trust,number);
    }
  }
  function draw(focus,top){
    officeUI.stop();main.innerHTML=page(current()[1]);mount();
    const el=focus&&main.querySelector(focus);
    (el||main).focus({preventScroll:true});
    const table=main.querySelector('.duty-stage');
    if(table)table.scrollIntoView({block:'start'});else if(top)window.scrollTo(0,0);
  }
  // 换局。会覆盖没打完的一局时先问一声。
  function begin(next){
    const career=slot?.career||Ladder.fresh(),live=slot&&!done(D.play(D.scenario(slot.mode,slot.seed),slot.plans));
    const abandon=slot?.rank===4&&!slot.practice&&!slot.passed&&!slot.missed;
    if((live&&(slot.plans.length||Object.keys(slot.draft).length)||abandon)&&!confirm(abandon?'这一局还没结束，放弃会中断连胜。确定换一局？':'上一局还没打完，换一局就不能继续了。确定？'))return false;
    if(abandon){career.streak=0;career.lastSeed=null}
    slot={rank:0,practice:false,daily:'',rival:null,met:!!slot?.met,plans:[],draft:{},night:false,career,...next};
    menu=false;preview=null;beat=0;sel='';said='';recall=false;opening='';
    if(current()[1])window.history.replaceState(null,'','#game');
    return true;
  }
  const fresh=()=>1+Math.floor(Math.random()*999999);
  function adopt(s){
    slot.plans=preview.plans;slot.night=!!done(preview.state);slot.changed=true;
    if(slot.rank===4)slot.practice=true;
    Ladder.settle(slot);Bonds.afterWeek(s,preview.state);preview=null;sel='';said='';
  }
  function show(s,value){
    const [d,task,k]=value.split(':');
    preview={value,...D.replay(s,slot.plans,Number(d),task,Number(k))};
  }
  function dialog(cls,html){
    main.querySelector('dialog.'+cls)?.remove();
    const d=document.createElement('dialog');d.className=cls;d.innerHTML=html;
    d.addEventListener('close',()=>d.remove());d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close()});
    main.querySelector('#duty').append(d);d.showModal();return d;
  }
  function share(s,a){
    const text=S.brag(slot,s,a),url=shareCard.draw(slot,s,a),src=url.toDataURL('image/png');
    const d=dialog('share',`<img src="${src}" alt="战绩卡"><div><pre>${esc(text)}</pre><div class="war-actions"><a class="primary" download="今晚能平吗-战绩.png" href="${src}">保存图片</a><button type="button" class="secondary" data-copy>复制文字</button><button type="button" class="secondary" data-send hidden>发给朋友</button><button type="button" class="text-link" data-close>关闭</button></div><p class="micro" role="status">图片在你的设备上生成。链接里只有这一局的题目和你的分数。</p></div>`);
    const tip=d.querySelector('[role=status]');
    d.querySelector('[data-copy]').onclick=async()=>{
      try{await navigator.clipboard.writeText(text);tip.textContent='已复制，去粘贴吧。'}
      catch{getSelection().selectAllChildren(d.querySelector('pre'));tip.textContent='浏览器不让自动复制，已替你选中，请手动复制。'}
    };
    url.toBlob(blob=>{
      const file=blob&&new File([blob],'duty.png',{type:'image/png'}),send=d.querySelector('[data-send]');
      if(!file||!navigator.canShare?.({files:[file]}))return;
      send.hidden=false;send.onclick=()=>navigator.share({files:[file],text}).catch(()=>{});
    });
  }
  // 老板键：把这一局的真实账目，换成一张看着很认真的表。
  function boss(){
    const s=slot&&D.scenario(slot.mode,slot.seed),a=s&&D.play(s,slot.plans),logs=a?.logs||[];
    const rows=[['日期','期初头寸','期末头寸','净变动','服务指数','备注'],...logs.map(l=>[D.days[l.day],l.opening,l.cash,l.cash-l.opening,l.trust,l.warning?'低于内部线':'已核对']),...Array.from({length:16-logs.length},()=>Array(6).fill(''))];
    dialog('boss',`<header>头寸日报_最终版_v7（改）.xlsx<button type="button" data-close>✕</button></header><p>文件　开始　插入　页面布局　公式　数据　审阅　视图</p><p class="fx">fx　=SUM(C2:C6)</p><table><thead><tr><th></th>${'ABCDEF'.split('').map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map((r,i)=>`<tr><th>${i+1}</th>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table><footer>就绪　　按 Esc 回去</footer>`);
  }
  function click(el){
    const {game:cmd,id,choice,mode,day,task,key:road,link}=el.dataset;
    if(!el.isConnected||el.disabled)return;
    opening=main.querySelector('.more,.deep')?.open?'open':'';
    if(cmd==='boss')return boss();
    if(cmd==='menu'){menu=true;recall=false;return draw('',true)}
    if(cmd==='resume'){menu=false;if(current()[1])window.history.replaceState(null,'','#game');return draw('',true)}
    if(['start','train','again','daily','invite'].includes(cmd)){
      const career=slot?.career||Ladder.fresh();let next;
      if(cmd==='start')next={mode:Number(mode),seed:fresh()};
      if(cmd==='daily')next=S.parse('daily');
      if(cmd==='invite')next=S.parse(link);
      if(cmd==='again')next={mode:slot.mode,seed:slot.seed,daily:slot.daily,rival:slot.rival,rank:slot.rank,practice:slot.rank>0&&(slot.rank===4||slot.rank<career.level)};
      if(cmd==='train'){let seed=fresh();if(seed===career.lastSeed)seed=seed%999999+1;next={mode:Ladder.levels[career.level-1].mode,seed,rank:career.level}}
      if(!next||!begin(next))return;
      saveSlot();return draw('',true);
    }
    if(!slot)return;
    const s=D.scenario(slot.mode,slot.seed),a=D.play(s,slot.plans);
    let focus='',top=false;
    if(cmd==='story'){recall=true;beat=0;focus='.shot .primary';top=true}
    if(cmd==='beat'){beat++;focus='.shot .primary'}
    if(cmd==='skip'){beat=99;focus='.shot .primary'}
    if(cmd==='enter'){recall=false;slot.met=true;focus='.war-bar';top=true}
    if(cmd==='guidance')slot.silent=!slot.silent;
    if(cmd==='talk'){sel=task;said='';focus='.war-bar'}
    if(cmd==='pick'){
      const list=D.tasks(s,a),t=list.find(x=>x.id===id),q=S.ask(s,a,t);
      slot.draft[id]=Number(choice);
      said=`✓ ${S.crew[roomOf(id)][0]}：${q.opts[choice][0]}。${slot.rank===4?'':q.opts[choice][1]+'。'}`;
      // 办完一件，自动换下一位还没听过、也还派得出人手的同事。
      const ap=3-D.used(list,slot.draft);
      sel=list.find(x=>slot.draft[x.id]===undefined&&x.options.some(o=>o.cost&&o.cost<=ap))?.id||'';
      focus='.war-bar';
    }
    if(cmd==='commit'){
      if(slot.night||a.day!==Number(day))return;
      const alert=forecast(s,a).alert;
      if(alert&&!confirm(`${alert}\n仍要收工吗？取消可以回去改。`))return;
      D.commit(s,a,slot.draft);
      slot.plans.push(slot.draft);slot.draft={};slot.night=true;sel='';said='';
      const b=D.play(s,slot.plans);
      Ladder.settle(slot);Bonds.afterWeek(s,b);logDaily(b);opening='';top=true;focus='.shot .primary';
    }
    if(cmd==='next'&&slot.night&&!done(a)){slot.night=false;opening='';focus='.war-bar';top=true}
    if(cmd==='share')return share(s,a);
    if(cmd==='fork'||cmd==='road'){
      show(s,cmd==='road'?road:$('#duty-fork').value);opening='open';
      if(cmd==='road')draw();else $('#replay-result').innerHTML=comparison(a);
      $('#replay-result').tabIndex=-1;jumpTo($('#replay-result'));return;
    }
    if(cmd==='rewind'){if(!canRewind())return;rewind(road);opening='';top=true;focus='.war-bar'}
    if(cmd==='adopt'&&preview&&allowAdopt(preview.state)){adopt(s);opening='';top=true}
    saveSlot();draw(focus,top);
    if(focus==='.war-bar'&&!top)main.querySelector('.war-bar')?.scrollIntoView({block:'nearest'});
  }
  function init(){
    main.addEventListener('click',e=>{const control=e.target.closest('#duty [data-game]');if(control)click(control)});
    main.addEventListener('change',e=>{if(e.target.id==='duty-fork'){preview=null;$('#replay-result').replaceChildren()}});
    document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='b'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.isComposing&&current()[0]==='game'&&!document.querySelector('dialog[open]')&&!e.target.closest?.('input,select,textarea'))boss()});
  }
  return {page,init,mount};
})();
