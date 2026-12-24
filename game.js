'use strict';
const dutyGame=(()=>{
  const D=Duty,key='broker-lab-game-v1';
  let slot=null,menu=false,storeOK=true,preview=null;
  // 存档只有剧本、排班和结算进度，不保存可漂移的余额。
  function validate(x){
    if(!x||!Number.isInteger(x.mode)||!D.weeks[x.mode]||!Number.isInteger(x.seed)||x.seed<1||x.seed>999999||!Array.isArray(x.plans)||x.plans.length>5||typeof x.night!=='boolean')return false;
    if(x.rank&&(!Ladder.levels[x.rank-1]||Ladder.levels[x.rank-1].mode!==x.mode||!x.career))return false;
    if(x.career&&(!Number.isInteger(x.career.level)||x.career.level<1||x.career.level>5||![0,1,2].includes(x.career.streak)))return false;
    const s=D.scenario(x.mode,x.seed),a=D.play(s,x.plans);
    if(!x.draft||!Object.values(x.draft).every(Number.isInteger))return false;
    if(x.night)return a.day>0;
    D.commit(s,a,x.draft);return true;
  }
  try{const x=JSON.parse(localStorage.getItem(key));if(validate(x))slot=x}catch{storeOK=false}
  function saveSlot(){try{localStorage.setItem(key,JSON.stringify(slot));storeOK=true}catch{storeOK=false}}
  const number=n=>fmt(n);
  const signed=n=>`${n>0?'+':''}${number(n)}`;
  const money=n=>`${number(n)} 万`;
  const unitProfit=n=>Math.abs(n)>=10000?`${fmt(n/10000,4)} 万`:`${number(n)} 元`;
  const costs=n=>n?`${n} 点`:'不耗点';
  const done=a=>a.reason||a.day===5;
  const btn=(cmd,text,style='secondary',attrs='')=>`<button class="${style}" data-game="${cmd}" ${attrs}>${text}</button>`;
  function skyline(night){
    const towers=[[0,90,52],[50,58,60],[109,112,59],[165,30,72],[237,78,64],[300,48,51],[352,110,55],[399,64,65]];
    return `<svg class="duty-city" viewBox="0 0 450 166" aria-hidden="true"><circle cx="346" cy="56" r="37" fill="${night?'#faf3ca':'#f9ad6f'}"/>${night?'<circle cx="362" cy="45" r="31" fill="#153737"/>':''}
    <path d="M0 111L98 77l60 24 95-42 61 32 136-17v92H0" fill="#275454"/>
    ${towers.map(([x,y,w],i)=>`<g transform="translate(${x} ${y})"><path d="M0 168V0h${w}v168" fill="${i%2?'#0d2a2a':'#173e3e'}" stroke="#51817a"/><path d="M${w-14} 1v160" stroke="#39655e" stroke-width="12"/>${Array.from({length:Math.floor((w-19)/10)*Math.floor((161-y)/13)},(_,j)=>`<rect x="${6+(j%Math.floor((w-19)/10))*10}" y="${7+Math.floor(j/Math.floor((w-19)/10))*13}" width="5" height="7" fill="${(i*3+j*7)%11<(night?5:2)?'#ffc078':'#35625c'}"/>`).join('')}</g>`).join('')}
    <path d="M190 30v-18m-8 18V20M0 162h450" stroke="#8cb4a4" stroke-width="2"/><circle cx="190" cy="10" r="3" fill="#fe9060"/></svg>`;
  }
  function ladder(){
    const c=slot?.career||Ladder.fresh(),next=Ladder.levels[c.level-1];
    return `<div class="section-h"><h2>训练晋级</h2><small>${next?`当前第 ${c.level} 阶 · ${next.name}`:'四阶达成 · 运营当家'}${c.level>=4?`　连胜 ${c.streak}/2`:''}</small></div>
      <ol class="rank-track">${Ladder.levels.map((l,i)=>`<li ${i+1===c.level?'aria-current="step"':''}><small>${pad(i+1)}　${i+1<c.level?'✓ 已通过':i+1===c.level?'本阶任务':'通过前阶解锁'}</small><h3>${l.name}</h3><b>${l.skill}</b><p>${l.goal}</p></li>`).join('')}</ol>
      ${next?`<div class="train-go">${btn('train',`${c.streak?'挑战第二周':'开始训练'} · ${next.name} ${icon('arrow')}`,'primary')}<p>${next.guide}</p></div>`:'<p class="note">四阶毕业。可在自由值班中关闭辅助，再挑战不同的随机周。</p>'}
      <div class="section-h free-heading"><h2>自由值班</h2><small>剧本全开 · 不计段位 · 重演不限</small></div>`;
  }
  function mission(s,a){
    if(!slot.rank)return `<div class="duty-mode">自由值班　${btn('guidance',slot.silent?'显示预测':'收起预测','text-link')}</div>`;
    const r=slot.rank,c=slot.career,l=Ladder.levels[r-1];
    const text=slot.night?'':Ladder.brief(r,a);
    const verdict=!done(a)?'':slot.passed?(r===4&&c.level===4?'首周达标，换一个随机周继续':'本阶通过'):slot.practice?'练习重演 · 不计晋级':'本次未达晋级条件';
    return `<div class="mission"><div><b>训练 ${pad(r)} · ${l.name}${r===4?'　连胜 '+c.streak+'/2':''}</b>　${l.goal} ${verdict?`<strong>${verdict}</strong>`:''}</div>
      ${text?`<p>${text}</p>`:''}
      ${verdict?`<p>${Ladder.objectives(r,s,a).map(([name,pass])=>`${pass?'✓':'×'} ${name}`).join('　')}</p>`:''}
      ${c.misses>=2&&c.clue?`<p>带教复盘：${esc(c.clue)}</p>`:''}
      ${verdict&&c.level<=4?btn('train',slot.passed?'继续训练 →':'再考一次 →','text-link'):''}</div>`;
  }
  function cover(){
    const resume=slot&&D.play(D.scenario(slot.mode,slot.seed),slot.plans);
    return `<div class="shift-cover"><div><div class="shift-kicker">澄川证券　/　运营总值班 · 虚构模拟</div><h1>今晚能平吗？</h1><p>你有 1,000 万自有现金，五个交易日。<br>今天答应客户的事，几天后才会来敲门。</p></div>${skyline(true)}</div>
    <div class="shift-intro"><b>每天只有 3 个行动点。</b>决定谁先用钱、谁去核账。别让到期款落空，也别耗尽客户信任。${resume?btn('resume',`继续 · ${D.weeks[slot.mode][0]} / ${done(resume)?'复盘':D.days[resume.day-(slot.night?1:0)]}`,'primary'):''}</div>
    <a class="history-door" href="#history"><span>历史现场</span><b>如果那天是你值班？三起真实事件，会记住你习惯的 AI 导演。</b><span>进入现场 ${icon('arrow',18)}</span></a>
    ${ladder()}<div class="shift-scenarios">${D.weeks.map(([name,type,desc],i)=>`<section><span class="shift-index">${pad(i+1)}　/　${type}</span><h2>${name}</h2><p>${desc}</p>${btn('start',`${i===3?'抽取新一周':'开始值班'} ${icon('arrow')}`,i===0?'primary':'secondary',`data-mode="${i}"`)}</section>`).join('')}</div>
    <p class="micro">建议先玩「暗流初现」。单人回合制 · 无倒计时 · 约 10–15 分钟。只有一个独立存档，开新局前会确认。</p>${rules()}`;
  }
  function rules(){return `<details class="shift-help"><summary>值班手册 · 怎么赢，怎么记账？</summary>${textData([
    ['排班','每项默认暂缓，选项花费 0–2 点。可在日结前改派，未用点数不结转。线索不保证结果；每晚看回执，周末可以固定剧本只改一个决定。'],
    ['胜负','周五日终仍可支付、信任大于零就通关。日终自有现金低于 200 万是内部预警，不是违约。到期包销款不足按整笔支付失败处理，或信任降到零，则提前结束。客户资金永远不能调用。'],
    ['评分','经营：每 4 万元贡献折 1 分，四舍五入，限 0–40；服务：信任 × 35% 取整；控制：25 分起，每晚低于线扣 9，遗留每项扣 7，支付失败清零，最低 0。通关后 90 分起 S、76 起 A、60 起 B，其余 C。'],
    ['经营贡献','服务报酬在履约后按本局简化确认，次周收取。加融出利息、余股估值损益，减借款利息。以元计，不是法定利润。放款、包销和拆借本金本身均不算收入或费用。'],
    ['计息','按 360 天简单计息，放款或借入当天起算，周内按累计天数四舍五入至元。拆借 7 天，周内只计已发生利息，下周还本付息；不模拟周末、税费和信用减值。'],
    ['职责边界','玩家统筹多个有权岗位，假定各业务已满足准入、审批和合规要求。暂缓选项代表例行流程，不是跳过法定核查。金额、时点、阈值、费率均为教学假设，不是广发证券制度或实盘指令。']
  ])}</details>`}
  function heading(s,a){
    const day=a.day-(slot.night?1:0);
    return `<div class="duty-head"><div><p class="kicker"><span class="company-prefix">澄川证券 · 虚构模拟　/　</span>${s.title}${s.mode===3?' #'+s.seed:''}</p><h1>今晚能平吗？</h1></div><div class="duty-days">${D.days.map((dayName,i)=>`<span ${day===i?'aria-current="step"':''} class="${i<day?'closed':''}">${i<day?'✓ ':''}${dayName}</span>`).join('')}</div>${btn('menu','切换剧本','text-link')}</div>`;
  }
  function stats(a){
    const v=[['自有现金',money(a.cash),a.cash<200?'⚠ 低于内部线':'内部缓冲线 200 万'],['客户结算资金','3,200 万','独立存管 · 不可动用'],['经营贡献',unitProfit(D.profit(a)),`其中服务费应收 ${money(a.receivable)}`],['客户信任',`${a.trust} / 100`,`${a.errors.length} 项未结 · ${a.warnings} 次预警`]];
    return `<div class="duty-stats">${v.map(([t,n,m],i)=>`<div><small>${t}</small><strong>${n}</strong><span ${i===0&&a.cash<200?'class="duty-alert"':''}>${m}</span></div>`).join('')}</div>`;
  }
  function forecast(s,a){
    const p={...a.p,...slot.draft},d=a.day,loan=D.amount(p,'loan'),share=D.share(p);
    const reserve=D.amount(p,'reserve1')||D.amount(p,'reserve2');
    const low=p.survey&&d>=1?s.range[0]:200,high=p.survey&&d>=1?s.range[1]:800;
    const known=d>=2||!share,before=1000-loan+reserve;
    const min=before-share*(known?s.allot:high),max=before-share*(known?s.allot:low);
    let alert='';
    if(known&&min<0&&d>=2&&d<=3&&!(slot.rank>=3)){
      const gap=slot.rank===2||slot.silent?'请复算缺口':`缺 ${money(-min)}`;
      alert=d===3?`到期支付不足 · ${gap}。已过次日筹资窗口，日结后可改一步重演。`:
        `${gap} · ${reserve?'拆借已锁定，不能追加。日结后可在复盘改签。':'今天是最后筹资日。请在司库预约，明天才到账。'}`;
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
  function consequence(t,a){
    const k=slot.draft[t.id]||0;
    if(t.id==='loan')return ['不放款 · 无利息 · 信任 −7','周二 −300 万 · 每日约 500 元利息 · 信任 +3','周二 −400 万 · 每日约 667 元利息 · 信任 +8'][k];
    if(t.id==='issue')return k?`周四承接 ${k*50}% 余股 · 有跌价风险 · 下周收 ${money(100*k)}`:'放弃报酬，避免余股跌价与交款压力';
    if(t.id.startsWith('reserve'))return k?`${D.days[a.day+1]}到账 +${k*100} 万 · 等额负债 · 7 天息约 ${number(Math.round(k*1000000*.03*7/360))} 元`:'不产生新负债 · 也没有备用款到账';
    if(t.id==='fund')return k?'双人核验 · 信任 +6 · 不产生交易':'周三才核验，若错配可能面临客诉';
    if(t.id==='pb')return k?'周四交付才记应收 · 回报积压会影响验收':'不接单 · 省下两点人手';
    if(t.id==='survey')return k?'明天缩小包销付款估计范围，不保证余股价格':'估计区间较宽，需自行预留资金';
    if(t.id==='patch'||t.id==='feed')return k?'保障周四回报，今日少两点人手':'回报若积压，需临时调人补核';
    if(t.id==='call'||t.id==='visit'||t.id==='brief')return k?`信任最多 +${t.id==='brief'?12:8} · 差错仍需另行核对`:'无额外信任加分';
    if(t.id==='renew')return k?'交付通过 +8 万应收；有遗留则信任 −12':'本周放弃续签收入';
    if(t.id==='limit')return k?'复核可避免周五估值争议 · 不收回本金':'周五可能因担保品估值产生争议';
    if(t.id==='fix')return k?'阻止份额投诉 · 信任 +2':'今天不补核将收到投诉';
    if(t.id==='repair')return k?'恢复回报与机构交付条件':'未补回报将损失信任，并影响机构交付';
    if(t.id==='check')return k?'提前完成抽检 · 减轻周五负担':'明天再检需两点人手';
    if(t.id==='review')return k?'复核持仓 · 不规避价格波动':'留下估值复核任务';
    return k?'处理该项差错 · 不追回已失去的收入':'遗留影响控制评分、客户信任与续签';
  }
  function desk(s,a){
    const list=D.tasks(s,a),plan=slot.draft,ap=3-D.used(list,plan);
    return `<div class="dispatch"><div><b>${D.days[a.day]}　09:00</b><span>晨会消息</span></div><p>${D.news(s,a)}</p></div>
    <div class="duty-desk"><section><div class="section-h"><h2>今日排班</h2><span class="points" aria-live="polite">剩余 ${ap} / 3 点 ${'●'.repeat(ap)}${'○'.repeat(3-ap)}</span></div><p class="micro">点选方案，收班前可以改。点数不足时，先撤回其他安排。</p>
    ${list.map(t=>`<article class="duty-job"><div><span>${t.dept}</span><h3>${t.title}</h3></div><p>${t.body}</p>${D.plain(t.id)?`<p class="micro">${D.plain(t.id)}</p>`:''}<div class="duty-actions" role="group" aria-label="${t.title}">${t.options.map((o,i)=>{
      const k=plan[t.id]||0;
      return btn('pick',`${o.label} <small>${costs(o.cost)}</small>`,'duty-pick',`data-id="${t.id}" data-choice="${i}" aria-pressed="${k===i}" ${o.cost>ap+t.options[k].cost?'disabled':''}`);
    }).join('')}</div>${slot.rank===4?'':`<div class="impact" aria-live="polite">${consequence(t,a)}</div>`}</article>`).join('')}</section>
    <aside>${schedule(s,a)}<div class="end-turn">${forecast(s,a).alert?`<p class="payment-alert" role="alert">⚠ ${forecast(s,a).alert}</p>`:''}${btn('commit',`确认排班 · ${D.days[a.day]}日结 ${icon('arrow')}`,'primary big',`data-day="${a.day}"`)}<small>未分配事项按左侧当前选项处理</small></div>${balance(a)}${historyList(a)}</aside></div>`;
  }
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
  function voice(s){
    const v=Bonds.night(s,slot.plans);
    return v?`<p class="murmur"><b>${v.name}</b>${v.line}${v.echo?`<span>${v.echo}</span>`:''}</p>`:'';
  }
  function receipt(s,a){
    const log=a.logs.at(-1),end=done(a),d=a.day-1;
    const title=a.reason|| (log.warning?'钱付出去了，缓冲不够了':end?'本周交班成功':'今日账已核对');
    const labels=D.tasks(s,D.play(s,slot.plans.slice(0,d))).map(t=>`${t.id.startsWith('close_')?D.issues[t.id.slice(6)]:t.dept}：${t.options[a.p[t.id]||0].label}`);
    const causes=[['wm-margin','为什么担保品不能拿来付款？'],['ib-equity-a','包销余股与承销收入怎么区分？'],['ops-treasury-liquidity','司库怎么安排到期款？'],['wm-product-sales','扣款和 TA 确认是同一件事吗？'],['ops-clearing','回报少了一条能直接重发吗？']];
    return `<div class="duty-night"><div><div class="shift-kicker">${D.days[d]}　18:30　/　结算回执</div><h2>${title}</h2><p>自有现金 ${money(log.opening)} → ${money(a.cash)}　·　信任变化 ${signed(log.delta)}</p></div>${skyline(true)}</div>
    <div class="duty-desk"><section><h2>${D.days[d]}的决定</h2><p class="micro">${labels.join('　/　')}</p>${voice(s)}<ul class="duty-receipt">${log.events.map(e=>`<li>${e}</li>`).join('')}</ul>
    ${end?grade(a):btn('next',`接班 · ${D.days[a.day]} ${icon('arrow')}`,'primary big')}
    </section><aside>${balance(a)}${historyList(a)}${end?`<div class="actions">${btn('again','同一周重开')}${btn('menu','换一周','text-link')}</div>`:'<p class="micro">每晚只结算一次。收班不改变下周的到账日。</p>'}</aside></div>
    ${end?`${trace(s,a)}<section class="postmortem"><div class="section-h"><h2>改一步重演</h2><small>锁定行情与事件，只替换一个决定</small></div>${replayForm(s)}<div id="replay-result" aria-live="polite">${comparison(a)}</div></section>
    <section class="reading"><h3>把这周的事放回业务地图</h3>${causes.map(([id,label])=>`<a href="#lesson/${id}">${label} ${icon('arrow',16)}</a>`).join('')}</section>`:''}`;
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
  function page(){
    const s=slot&&D.scenario(slot.mode,slot.seed),a=s&&D.play(s,slot.plans);
    return `<div id="duty">${storeOK?'':'<p class="warning">当前无法读取或保存本机游戏记录，请勿刷新。</p>'}${!a||menu?cover():heading(s,a)+mission(s,a)+stats(a)+(slot.night?receipt(s,a):desk(s,a))+rules()}<p class="micro duty-footer">纯教学模拟 · 不连接真实账户 · 游戏单独存档，教材重置不清除此局。</p></div>`;
  }
  function mount(){
    const lobby=!slot||menu,night=!lobby&&slot.night;
    const s=slot&&D.scenario(slot.mode,slot.seed);
    const state=lobby?null:D.play(s,slot.plans);
    const morning=night?D.play(s,slot.plans.slice(0,-1)):state;
    officeUI.show({lobby,night,day:morning?.day||0,jobs:lobby?[]:D.tasks(s,morning),
      choices:lobby?{}:night?slot.plans.at(-1):slot.draft,cash:state?.cash??1000,
      warning:state?.cash<200||!!state?.reason,errors:state?.errors||[],missing:state?.missing||0,
      danger:!lobby&&!night&&!!forecast(s,state).alert,
      points:!lobby&&!night?3-D.used(D.tasks(s,morning),slot.draft):0,
      redraw(){main.innerHTML=page();mount()}});
  }
  function click(el){
    const {game:cmd,id,choice,mode,day}=el.dataset;
    if(!el.isConnected||el.disabled)return;
    let focus='';
    const opened=[...main.querySelectorAll('details')].map(d=>d.open);
    if(cmd==='menu')menu=true;
    if(cmd==='resume')menu=false;
    if(cmd==='start'||cmd==='again'||cmd==='train'){
      const career=slot?.career||Ladder.fresh();
      const abandon=slot?.rank===4&&!slot.practice&&!slot.passed&&!slot.missed;
      if(slot&&!confirm(abandon?'此局还未结束，放弃将中断训练连胜。确定换局？':'替换当前排班存档，保留训练段位和学习进度？'))return;
      if(abandon){career.streak=0;career.lastSeed=null}
      const rank=cmd==='train'?career.level:cmd==='again'?slot.rank:0;
      const m=cmd==='again'?slot.mode:cmd==='train'?Ladder.levels[rank-1].mode:Number(mode);
      let seed=cmd==='again'?slot.seed:1+Math.floor(Math.random()*999999);
      if(cmd==='train'&&seed===career.lastSeed)seed=seed%999999+1;
      const practice=cmd==='again'&&rank>0&&(rank===4||rank<career.level);
      slot={mode:m,seed,plans:[],draft:{},night:false,career,rank,practice};
      menu=false;preview=null;
    } else if(slot){
      const s=D.scenario(slot.mode,slot.seed),a=D.play(s,slot.plans);
      if(cmd==='guidance')slot.silent=!slot.silent;
      else if(cmd==='pick'){
        slot.draft[id]=Number(choice);
        focus=`[data-id="${id}"][data-choice="${choice}"]`;
      }else if(cmd==='commit'){
        if(slot.night||a.day!==Number(day))return;
        const alert=forecast(s,a).alert;
        if(alert&&!confirm(`${alert}\n仍要日结吗？取消可返回检查排班。`))return;
        D.commit(s,a,slot.draft);
        slot.plans.push(slot.draft);slot.draft={};slot.night=true;
        Ladder.settle(slot);
        Bonds.afterWeek(s,D.play(s,slot.plans));
      }else if(cmd==='next'&&slot.night&&!done(a))slot.night=false;
      else if(cmd==='fork'){
        const value=$('#duty-fork').value,[d,task,k]=value.split(':');
        preview={value,...D.replay(s,slot.plans,Number(d),task,Number(k))};
        $('#replay-result').innerHTML=comparison(a);
        $('#replay-result').tabIndex=-1;jumpTo($('#replay-result'));return;
      }else if(cmd==='adopt'&&preview&&allowAdopt(preview.state)){
        slot.plans=preview.plans;slot.night=!!done(preview.state);slot.changed=true;
        if(slot.rank===4)slot.practice=true;
        Ladder.settle(slot);Bonds.afterWeek(s,preview.state);preview=null;
      }
    }
    if(slot)saveSlot();
    main.innerHTML=page();
    if(cmd==='pick')officeUI.picked(id);
    mount();
    if(focus){main.querySelectorAll('details').forEach((node,i)=>node.open=opened[i]);$(focus).focus({preventScroll:true})}
    else {main.focus({preventScroll:true});window.scrollTo(0,0)}
  }
  function init(){
    main.addEventListener('click',e=>{const control=e.target.closest('#duty [data-game]');if(control)click(control)});
    main.addEventListener('change',e=>{if(e.target.id==='duty-fork'){preview=null;$('#replay-result').replaceChildren()}});
  }
  return {page,init,mount};
})();
