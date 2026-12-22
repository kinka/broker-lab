// 金额在各模型内按分（或标明的万元）核算；每帧从输入重新推导，不在上帧上累加。
const fmt = (n, digits = 0) => n.toLocaleString('zh-CN', {minimumFractionDigits:digits, maximumFractionDigits:digits});
const cents = n => Math.round(n * 100);
const yuan = n => `${fmt(n / 100, 2)} 元`;
const shares = n => `${fmt(n)} 股`;
const units = n => `${fmt(n / 100, 2)} 份`;
const wan = n => `${fmt(n, 2)} 万元`;
const field = (key, label, unit, start, min, max, step = 1, when = null) => ({key, label, unit, start, min, max, step, when});
const frame = (name, from, to, lines, ledger, why, trace, formula) => ({name, from, to, lines, ledger, why, trace, formula});
const info = text => ['info',text];
const cash = text => ['cash',text];
const stock = text => ['stock',text];
const inbound = line => [...line,true];

const flowTypes = {cash:'资金', stock:'证券 / 份额', info:'信息'};
const actorIcons = {
  '投资者':'client','新买方':'client','认购人':'client','原持有人':'client','发行人':'ipo','交易所':'ipo','券商':'ipo','主承销商':'ipo','销售机构':'ipo','基金管理人':'ipo',
  '券商柜台':'server','风控引擎':'server','行情源':'server','支付渠道':'money','可用资金':'money','冻结子账':'money','发行收款户':'money','融资合约':'file'
};
function drawFlow(f) {
  const actor = name => `<div class="actor">${icon(actorIcons[name] || 'ledger',28)}<b>${name}</b></div>`;
  const lines=f.lines.map(([type,text,reverse])=>{
    const tip=`${reverse?f.to:f.from} → ${reverse?f.from:f.to} · ${flowTypes[type]}：${text}`;
    return `<div class="wire ${type}" tabindex="0" title="${tip}" aria-label="${tip}" role="img">${text}<svg aria-hidden="true" class="${reverse?'reverse':''}" viewBox="0 0 180 12" preserveAspectRatio="none"><path d="M0 6H173" stroke="currentColor" stroke-width="2.5"/><path d="M169 0 180 6 169 12Z" fill="currentColor"/></svg><span class="tip">${tip}</span></div>`;
  }).join('');
  return `<figure class="flows">${actor(f.from)}<div>${lines}</div>${actor(f.to)}<figcaption>${Object.entries(flowTypes).map(([k,n])=>`<span class="${k}">${n}</span>`).join('')}</figcaption></figure>`;
}
function defaults(lab) {
  return {path:Object.keys(lab.paths)[0], ...Object.fromEntries(lab.fields.map(f=>[f.key,f.start]))};
}
function activeField(f,path) { return !f.when || (typeof f.when==='function'?f.when(path):path===f.when); }
function laboratory(key) {
  const lab=labs[key], saved=progress.labs[key], v={...defaults(lab),...saved?.inputs};
  const fields=lab.fields.map(f=>`<label class="parameter" data-field="${f.key}" ${activeField(f,v.path)?'':'hidden'}><span>${f.label}</span><span class="input-unit"><input type="number" required name="${f.key}" aria-label="${f.label}" min="${f.min}" max="${f.max}" step="${f.step}" value="${esc(v[f.key])}" inputmode="${f.step<1?'decimal':'numeric'}"><small>${f.unit}</small></span></label>`).join('');
  return `<div class="wrap page lab-page">
    <div class="lab-tabs" aria-label="切换推演实验">${Object.entries(labs).map(([k,l],i)=>`<a data-lab="${k}" href="#lab/${k}" ${key===k?'aria-current="page"':''}><span>${pad(i+1)}</span> ${l.title}</a>`).join('')}</div>
    <div class="lab-title"><div><div class="kicker">教学模拟 · ${lab.title}</div><h1>${lab.question}</h1></div><button class="secondary" data-lab-reset>${icon('reset')}重置实验</button></div>
    <div class="bench">
      <details class="settings" ${matchMedia('(min-width: 801px)').matches?'open':''}><summary>${icon('sliders')} 情景与参数</summary>
        <form id="settings" novalidate autocomplete="off"><label>推演路径<select name="path" data-path>${options(Object.entries(lab.paths),v.path)}</select></label>${fields}<p class="micro">修改数值将重算当前步骤；切换路径从头开始。</p></form>
      </details>
      <section id="simulation" aria-label="实验过程" data-lab-id="${key}" data-position="${Number(saved?.step)||0}"></section>
    </div>
    <div class="note"><b>简化边界</b>　${lab.boundary}</div>
    <div class="actions endlinks"><a class="text-link" href="#map">${icon('back')} 业务地图</a>
      ${lessons.filter(l=>relatedLab(l)===key).map(l=>`<a class="text-link" href="#lesson/${l.id}">${esc(l.name)} ${icon('arrow')}</a>`).join('')}
      <a href="#quiz" class="text-link">做情景练习 ${icon('arrow')}</a></div>
  </div>`;
}
function simulate(jump, focusTarget) {
  const panel=document.getElementById('simulation');
  const key=panel.dataset.labId, lab=labs[key], form=document.getElementById('settings');
  const v=defaults(lab);
  v.path=form.elements.path.value;
  let error='';
  for (const f of lab.fields) {
    const el=form.elements[f.key];
    const active=activeField(f,v.path);
    el.closest('label').hidden=!active;
    el.disabled=!active;
    if (el.validity.valid && el.value!=='') v[f.key]=el.valueAsNumber;
    if (active && !el.validity.valid && !error) error=`${f.label}：请输入 ${f.min} 至 ${f.max} 之间的数值，步长 ${f.step}。`;
  }
  const frames=error || lab.model(v);
  if (typeof frames==='string') {
    panel.innerHTML=`<p class="warning" role="alert">${frames}</p>`;
    form.closest('details').open=true;
    return;
  }
  const index=Math.min(frames.length-1,Math.max(0,jump??Number(panel.dataset.position)));
  panel.dataset.position=index;
  const f=frames[index], last=index===frames.length-1, prev=frames[index-1];
  progress.labs[key]={inputs:v,step:index};
  save();
  panel.innerHTML=`<div class="sim-controls">
    <button class="secondary" data-prev data-step="${index-1}" ${index===0?'disabled':''}>${icon('back')}上一步</button>
    <div role="status"><span class="step-count">${pad(index+1)} / ${pad(frames.length)}</span> <b>${f.name}</b></div>
    <button class="primary" data-next data-step="${last?0:index+1}">${last?'重新推演':'下一步'}${icon(last?'reset':'arrow')}</button>
    </div>
    <div class="timeline" aria-label="直接查看任一步">${frames.map((s,i)=>`<button data-step="${i}" ${i===index?'aria-current="step"':i<index?'class="past"':''}>${s.name}</button>`).join('')}</div>
    <div class="scene"><div class="stage"><small class="micro">${lab.paths[v.path]}</small>${drawFlow(f)}</div>
    <div class="reason"><h3>为什么</h3><p>${f.why}</p><h3>IT 怎么查</h3><p>${f.trace}</p></div></div>
    <div class="accounts"><h3>账本快照 <small>· 与上一步相比，● 表示变动</small></h3>
    <dl>${Object.entries(f.ledger).map(([name,value])=>{
      const changed=prev && prev.ledger[name]!==value;
      return `<div class="${changed?'changed':''}" ${changed?`title="上一步：${prev.ledger[name]}"`:''}><dt>${name}</dt><dd data-balance="${name}">${value}</dd></div>`;
    }).join('')}</dl><div class="equation">${f.formula}</div></div>`;
  if (focusTarget) {
    const target=panel.querySelector(focusTarget);
    (target?.disabled?panel.querySelector('[data-next]'):target)?.focus({preventScroll:true});
  }
}

const labs = {
  order: {
    title:'A 股限价买入', subtitle:'从申报、部分成交到撤单与交收',
    question:'可用资金减少，就说明买到了股票吗？',
    boundary:'普通 A 股，单笔买单、同价成交，忽略税费；假设按限价冻结，成交价差即时释放，撤单途中无新增成交。分户账示意，合并展示交收结果，不代表实际时点、可卖或可取规则。',
    paths:{partial:'部分成交，撤掉余量',none:'未成交，全部撤单',full:'全部成交'},
    fields:[field('balance','期初资金','元',20000,100,10000000),field('qty','委托数量','股',1000,100,100000,100),field('limit','限价','元/股',10,0.01,999,0.01),field('filled','成交数量','股',400,100,99900,100,'partial'),field('price','成交价','元/股',9.8,0.01,999,0.01,p=>p!=='none')],
    model(v) {
      const B=cents(v.balance), Q=v.qty, L=cents(v.limit), P=cents(v.price);
      const F=v.path==='none'?0:v.path==='full'?Q:v.filled, R=Q-F, cost=P*F, hold=L*Q;
      if (hold>B) return '期初资金不足，柜台不能通过校验。请减少数量、下调限价或增加资金。';
      if (F && P>L) return '限价买单不能以更高价格成交，请调低成交价或提高限价。';
      if (v.path==='partial' && R<=0) return '部分成交必须留有余量。请调低成交数量，或改选全部成交。';
      function ledger(frozen=0, filled=0, cancelled=0, done=false) {
        const used=P*filled;
        return {'可用资金':yuan(B-frozen-used),'委托冻结':yuan(frozen),'成交待付':yuan(done?0:used),'已交付资金':yuan(done?used:0),
          '累计成交':shares(filled),'已撤数量':shares(cancelled),'待收证券':shares(done?0:filled),'已交收证券':shares(done?filled:0)};
      }
      const out=[
        frame('提交','投资者','券商柜台',[info(`买 ${shares(Q)} · 限价 ${yuan(L)}`)],ledger(),
          '限价是愿意支付的最高单价，不是成交承诺。此时只有客户指令，资金尚未占用。','按客户委托号查接入日志、时间和原始参数。接口成功只证明收到了请求，超时也不要直接重发。',`最高占款 = ${fmt(Q)} × ${fmt(L/100,2)} = ${yuan(hold)}`),
        frame('冻结','可用资金','冻结子账',[cash(`预占 ${yuan(hold)}`)],ledger(hold),
          '柜台校验通过后锁定最大可能支出，防止同一笔钱再次下单。账内划分变化，并没有把钱给卖方。','核验资金流水号和委托号是否一一关联，检查冻结是否成功；不能用余额变化反推成交。',`可用 = ${yuan(B)} − ${yuan(hold)}`),
        frame('已报','券商柜台','交易所',[info('发送买单'),inbound(info('申报确认'))],ledger(hold),
          '申报得到确认，买单进入撮合环节。还需要价格匹配的卖单和足够的排队优先级；当前成交仍是零。','把柜台委托号映射到交易所申报编号。查申报确认和成交回报两条记录，不要把前者当作后者。',`已报 ${shares(Q)} ≠ 已成交 0 股`),
        frame(F?(R?'部分成交':'全部成交'):'未成交','交易所','券商柜台',[info(F?`成交回报 · ${shares(F)}`:'核对委托 · 尚无成交')],ledger(L*R,F),
          F?'成交回报确立收券付款义务。成交部分从委托冻结转入待付，限价与成交价之差释放；证券尚待交收。':'没有匹配到卖单，委托仍有效。若不再想买，需发起撤单，不能仅凭等待时间释放资金。',
          F?'按交易日、市场、成交编号等业务键去重，再汇总成交数量和金额。重复回报不能重复入账。':'检查回报序号是否连续、是否有积压，再用权威委托与成交查询补证。空白页面不等于未成交。',
          F?`待付 ${yuan(cost)} ＋ 余量冻结 ${yuan(L*R)}；释放价差 ${yuan((L-P)*F)}`:`未成交 ${shares(R)}，仍冻结 ${yuan(hold)}`)
      ];
      if (R) out.push(
        frame('申请撤单','券商柜台','交易所',[info(`申请撤销 ${shares(R)}`)],ledger(L*R,F),
          '申请是在请求停止撮合，不是撤成。等待期间可能又有成交，所以余量资金仍被占用。','按原申报编号串联撤单请求，核对在途成交和撤单回报的顺序。若超时，先查原单终态。',`待撤 ${shares(R)}；本步释放 0 元`),
        frame('撤单确认','交易所','券商柜台',[info(`撤成 ${shares(R)}`)],ledger(0,F,R),
          F?'确认撤掉的只是未成交部分，已成交的买卖义务不会撤销。':'全量撤成，没有成交待付，也没有应收股票。本单不用产生交收义务。',
          '用撤单确认数量解冻一次，并核对累计成交加已撤等于委托量。重放相同确认不应再次解冻。',`解冻 ${yuan(L*R)}；成交 ${shares(F)} ＋ 已撤 ${shares(R)} = ${shares(Q)}`)
      );
      if (F) out.push(
        frame('清算','登记结算','券商结算',[info(`核定应付 ${yuan(cost)}`),info(`核定应收 ${shares(F)}`)],ledger(0,F,R),
          '清算算清谁应付多少钱、应收多少券，不是再买一次。这里拆出一笔客户交易，实际参与人层面可能净额清算。','核对成交明细、清算文件批次和客户分摊结果。出现差异先查漏单、重单、费用和口径，不直接改余额。',`成交 ${fmt(F)} × ${fmt(P/100,2)} = ${yuan(cost)}；可用不变`),
        frame('交收','券商结算','登记结算',[cash(`交付 ${yuan(cost)}`),inbound(stock(`收到 ${shares(F)}`))],ledger(0,F,R,true),
          '根据交收结果把待付、待收转为已交收，券商同步核对客户明细。成交时已从可用剔除这笔钱，不能再扣一次。','核对交收结果、资金流水、证券变动和客户分户账。校验批次幂等及期初期末勾稽，页面持仓不是唯一凭证。',`期初 ${yuan(B)} = 可用 ${yuan(B-cost)} ＋ 已交付 ${yuan(cost)}`)
      );
      return out;
    }
  },
  margin: {
    title:'融资买入', subtitle:'让股价和利息一起改变担保比例',
    question:'同样的负债，为什么今天会收到风险提示？',
    boundary:'假设信用资格、标的与授信已通过，仅有现金担保和一笔融资持仓。按 365 天单利，忽略其他费用和折算限制。阈值纯属教学假设，不是监管线或任何券商合同条款。',
    paths:{drop:'股价下跌',rise:'股价上涨',flat:'价格不变，仅计息'},
    fields:[field('collateral','担保现金','元',10000,100,1000000),field('qty','融资数量','股',1000,100,50000,100),field('price','买入价','元/股',10,1,200,0.01),field('rate','假设年利率','%',6,0,30,0.1),field('days','持有天数','天',30,1,365),field('shock','涨跌幅度（绝对值）','%',55,1,99,1,p=>p!=='flat'),field('line','假设预警线','%',150,100,300),field('add','可追加现金','元',3000,0,1000000)],
    model(v) {
      const C=cents(v.collateral), P=cents(v.price), D=v.qty*P, I=Math.round(D*v.rate/100*v.days/365), A=cents(v.add);
      const M=Math.round(P*(1+({drop:-1,rise:1,flat:0}[v.path])*v.shock/100));
      const ratio=(p,i,a)=>100*(C+p*v.qty+a)/(D+i);
      const below=(p,i,a)=>ratio(p,i,a)<v.line;
      function ledger(p=0,i=0,a=0) {
        return {'担保现金':yuan(C+a),'持仓市值':yuan(p*v.qty),'资产合计':yuan(C+a+p*v.qty),'总负债':yuan(p?D+i:0),
          '融资本金':yuan(p?D:0),'应计利息':yuan(i),'维持担保比例':p?`${fmt(ratio(p,i,a),3)}%`:'无负债','风险判断':!p?'未融资':below(p,i,a)?'低于预警线':'未低于线'};
      }
      const compare = a => `（${yuan(C+a)} ＋ ${yuan(M*v.qty)}）÷ ${yuan(D+I)} × 100%`;
      return [
        frame('转入担保','投资者','信用账户',[cash(yuan(C))],ledger(),'自有现金作为担保物留在信用账户。没有负债时，维持担保比例没有分母。','查划转流水和信用账户可用状态，区分担保品市值、保证金可用余额和授信额度。','担保资产不等于可借金额'),
        frame('融资成交','券商与市场','信用账户',[cash(`券商融资 ${yuan(D)}`),stock(`市场购入 ${shares(v.qty)}`)],ledger(P),'券商融资款用于购买证券，不能再把借款当作闲置现金。买入的证券计入担保资产，负债同时增加。','逐笔核对融资合约、买入成交和持仓入账。融资余额看未偿合约本金，不看累计成交额。',`维持担保比例 = 资产合计 ÷ 总负债 × 100%`),
        frame('计息','融资合约','负债子账',[info(`${v.days} 天利息 ${yuan(I)}`)],ledger(P,I),'即使价格不变，应计利息也会增加负债。这里累计计提，尚未从担保现金扣款。','复算合约生效日、计息天数、利率版本和已偿记录，防止日切重跑重复计息。',`利息 = ${yuan(D)} × ${v.rate}% × ${v.days} ÷ 365`),
        frame('重估','行情源','风控引擎',[info(`新价格 ${yuan(M)}`)],ledger(M,I),'市价改变证券价值，但不会随之减免本金。本例以新价格按分取整，比例按未舍入数值判断。','检查行情时间戳、证券代码、复权口径和持仓快照，确保分子分母属于同一时点。',compare(0)),
        frame('风险判断','风控引擎','投资者',[info(below(M,I,0)?'触发教学预警':'未触发教学预警')],ledger(M,I),
          (below(M,I,0)?'低于假设线，应核对合约、通知及追保条件。预警不等于立即强平。':'未低于假设线，不表示没有风险。可改为下跌或提高假设线做对照。')+' 实际处置须依规则与合同执行。','留存触发快照、阈值版本和通知送达证据，分开检查预警、追保、处置审批和成交记录。',`假设预警条件：比例 < ${v.line}%`),
        frame('追加后','投资者','信用账户',[cash(`追加 ${yuan(A)}`)],ledger(M,I,A),
          (below(M,I,A)?'追加后仍低于假设线。':'追加后不低于假设线。')+' 追加只增加担保资产，并没有还款。把追加额设为 0 可对照。','核实到账及担保资格后再重算，不能用转账截图消除预警。另查是否有还款指令。',compare(A))
      ];
    }
  },
  fund: {
    title:'场外基金申赎', subtitle:'从未知净值到份额确认和资金到账',
    question:'销售端显示受理，为什么还查不到份额？',
    boundary:'普通场外开放式基金，假设在开放日截止前申请，申购与赎回为不同开放日。忽略费用、分红与在途利息，金额和份额四舍五入至两位。真实确认时限、精度和延期规则以产品文件为准。',
    paths:{ok:'正常申购与赎回',reject:'申购被拒，原路退款',delay:'赎回延期，后续确认'},
    fields:[field('amount','申购金额','元',10000,1,1000000),field('nav','申购日净值（事后）','元',1.25,0.01,100,0.0001,p=>p!=='reject'),field('portion','申请赎回比例','%',50,1,100,1,p=>p!=='reject'),field('exit','确认适用净值（事后）','元',1.5,0.01,100,0.0001,p=>p!=='reject')],
    model(v) {
      const pay=cents(v.amount), total=Math.round(pay*10000/Math.round(v.nav*10000)), redeem=Math.round(total*v.portion/100), received=Math.round(redeem*Math.round(v.exit*10000)/10000);
      if (v.path!=='reject' && (!redeem || !received)) return '四舍五入后赎回份额或金额为零。请提高申购金额或赎回比例。';
      function ledger(status,pending=0,held=0,locked=0,due=0,paid=0,buy='未知',sell='未申请') {
        return {'业务状态':status,'申购在途':yuan(pending),'申购净值':buy,'登记份额':units(held),'其中待赎':units(locked),'赎回净值':sell,'应收款':yuan(due),'累计到账':yuan(paid)};
      }
      const buy=fmt(v.nav,4), sell=fmt(v.exit,4);
      const out=[frame('受理','投资者','销售机构',[cash(`申购 ${yuan(pay)}`),info('按金额提交')],ledger('已受理',pay),
        '按金额申购。此时适用的单位净值还没计算出来，扣款只是申请在途，不能按昨日净值记份额。','核对产品开放日、截止时间、申请流水和支付结果。销售受理与登记确认是两个状态。','申购金额已知，份额未知')];
      if (v.path==='reject') return out.concat(
        frame('拒绝','登记机构 TA','销售机构',[info('超过产品限额，确认失败')],ledger('待退款',pay,0,0,0,0,'不适用'),'此例设定 TA 校验发现超限，未登记任何份额。拒绝不表示退款已经到卡。','核对原申请编号、TA 失败代码、退款批次和银行在途状态。','确认份额 = 0 份'),
        frame('退款','销售机构','投资者',[cash(`原路退回 ${yuan(pay)}`)],ledger('已退款',0,0,0,0,pay,'不适用'),'按退款结果冲销在途，本次不产生赎回。','用银行回单和原扣款流水核销，防止重复退款。','本次到账为退款，不是赎回款'));
      out.push(
        frame('净值确定','基金管理人','登记机构 TA',[info(`申购日净值 ${buy} 元`)],ledger('等确认',pay,0,0,0,0,buy),'管理人估值、托管人复核后，适用净值才能用于计算。净值已知也不是个人确认结果。','核对产品代码、份额类别、净值日期和版本；不能套用当前展示净值。',`预计份额 = ${yuan(pay)} ÷ ${buy}`),
        frame('份额确认','登记机构 TA','投资者',[stock(`登记 ${units(total)}`)],ledger('申购成功',0,total,0,0,0,buy),'TA 是份额登记机构。按确认结果登记，销售端同步更新可查询份额。','查 TA 确认文件、确认流水与份额对账；处理重复导入时以业务键去重。',`确认 ${units(total)}，在途转出 ${yuan(pay)}`),
        frame('申请赎回','投资者','销售机构',[info(`赎回 ${units(redeem)}`)],ledger('待确认',0,total,redeem,0,0,buy,'未知'),'另一开放日按份额申请赎回。待赎部分不能重复提交，实际适用净值此时仍未知。','查可赎份额、持有期限、冻结明细和受理时间，区分申请份额与确认份额。',`申请 = ${units(total)} × ${v.portion}%`)
      );
      if (v.path==='delay') out.push(frame('延期','登记机构 TA','销售机构',[info('本期未确认，申请顺延')],ledger('延期中',0,total,redeem,0,0,buy,'待确定'),'假设按合同允许整笔顺延并使用后续办理日净值。尚未确认，不能提前注销份额或按原日净值付款。','核对延期标识、公告、顺延批次及剩余申请量，区分延期办理和已确认后延缓支付。','本期确认 0 份，原申请保留'));
      out.push(
        frame('赎回确认','登记机构 TA','投资者',[inbound(stock(`注销 ${units(redeem)}`)),info(`确认应收 ${yuan(received)}`)],ledger('待付款',0,total-redeem,0,received,0,buy,sell),'确认后注销对应份额，形成应收赎回款。份额减少与资金到卡不一定同时发生。','核对适用日期、确认份额、净值与应付明细，再追踪划款批次。',`应收 = ${units(redeem)} × ${sell} 元`),
        frame('到账','支付渠道','投资者',[cash(`划付 ${yuan(received)}`)],ledger('已到账',0,total-redeem,0,0,received,buy,sell),'银行入账后，应收转为已到账。剩余登记份额仍由投资者持有。','按支付流水查银行最终结果，核对失败退票与补付记录，不能把文件发送成功当到账。',`剩余 = ${units(total)} − ${units(redeem)}`)
      );
      return out;
    }
  },
  ipo: {
    title:'企业首次发股', subtitle:'分清一级募资和二级市场交易',
    question:'上市后股价涨了，公司又收到一笔钱吗？',
    boundary:'仅演示全额发行新股、发行费用一次性扣除和上市后的存量转让。省略审核注册细节、配售结构、税费及交易限制。终止设在缴款前，不计已发生的项目成本。',
    paths:{success:'发行成功，再做二级转让',stop:'缴款前终止发行'},
    fields:[field('qty','计划发行','万股',2000,1,100000),field('price','发行价','元/股',15,0.01,999,0.01),field('fees','发行费用','万元',1200,0,1000000,0.01,'success'),field('resale','二级成交','万股',20,1,100000,1,'success'),field('quote','二级成交价','元/股',22,0.01,999,0.01,'success')],
    model(v) {
      const gross=v.qty*cents(v.price)/100, net=(v.qty*cents(v.price)-cents(v.fees))/100, trade=v.resale*cents(v.quote)/100;
      if (v.path==='success' && net<=0) return '本例要求发行费用小于募资总额，请降低费用或增大发行规模。';
      if (v.path==='success' && v.resale>v.qty) return '本例只转让本次获配的新股，二级成交量不能大于本次发行数量。';
      const ledger = (stage,paid=false,issued=false,sold=false) => ({'项目状态':stage,'发行收款':wan(paid?gross:0),'发行费用':wan(issued?v.fees:0),'公司净入账':wan(issued?net:0),
        '新增股份':`${fmt(issued?v.qty:0)} 万股`,'二级转让':`${fmt(sold?v.resale:0)} 万股`,'卖方收款':wan(sold?trade:0),'二级流入公司':wan(0)});
      const out=[frame('发行方案','发行人','主承销商',[info(`拟发 ${fmt(v.qty)} 万股`)],ledger('拟发行'),'首次公开发行股票（IPO）通过发行新股筹资。申报、审核或注册本身不会产生到账资金。','核对项目编号、发行方案版本和批准文件，把项目进展和资金状态分开。','拟发行数量不等于已登记股份'),
        frame('定价','主承销商','认购人',[info(`每股 ${yuan(cents(v.price))}`)],ledger('已定价'),'发行价与发行股数决定预计募集总额。询价意向和认购申请都不是实收款。','核对定价公告与配售清单版本，注意股与万股的单位换算。',`预计总额 = ${fmt(v.qty)} 万股 × ${v.price} 元 = ${wan(gross)}`)];
      if (v.path==='stop') return out.concat(frame('终止','发行人','认购人',[info('公告终止，停止缴款')],ledger('已终止'),'本例在缴款前终止，没有实际募资或新增股份，也没有本批股票上市流通。','核实终止公告和项目终态，停用后续批次，核查是否存在在途资金及需退回的款项。','预计总额不入账；实际募集 0 元'));
      return out.concat(
        frame('缴款','认购人','发行收款户',[cash(wan(gross))],ledger('缴款完成',true),'获配投资者完成缴款，资金先归集核验，尚不是发行人账户的净增加额。','按获配编号匹配银行回单，核验实收总额、弃购和差额处理结果。',`实收总额 ${wan(gross)}`),
        frame('发行完成','发行人','认购人',[stock(`登记 ${fmt(v.qty)} 万股`),inbound(cash(`经归集净入 ${wan(net)}`))],ledger('发行完成',true,true),'把验资、划款和新股登记合并展示。一级市场的钱流向企业，发行费用减少可用募资，并非全是券商收入。','核对验资报告、费用明细、募集资金专户和登记结果。新股数量查登记记录。',`净额 = ${wan(gross)} − ${wan(v.fees)}`),
        frame('二级转让','新买方','原持有人',[cash(wan(trade)),inbound(stock(`${fmt(v.resale)} 万股`))],ledger('上市后转让',true,true,true),'上市后买卖的是存量股票。价款归卖方，公司没有增发，募集净额与已发行股数不变。','查二级成交与交收记录、持有人变更；不要把行情市值或二级交易额计入募集资金台账。',`卖方收款 = ${fmt(v.resale)} 万股 × ${v.quote} 元；公司新增 0 元`)
      );
    }
  }
};
