'use strict';
// 一次练习复用一个账本。步骤快照是固定的教学时间点，回看不会重复记账。
const retailSteps=[
  {
    name:'获客',title:'扫了活动码，小林就算开户了吗？',
    action:'小林看到营业部的投教活动，下载 App，授权接收本次活动通知。',
    check:'核对渠道、素材审批与授权用途。投教活动报名不等于授权持续营销。',
    money:'没有资金或证券流转。',it:'渠道归因 → CRM 留下活动线索。核对活动编号、授权时间和去重结果，不用下载量推算开户数。',
    earn:'投放和服务会产生成本，点击量不是佣金收入。',
    ask:'营销系统应先记录成什么？',choices:['新增有效交易户','有明确用途的活动线索'],answer:1,
    why:'要区分触达、留资、开户、入金、首笔成交。每个事件的时间和凭证都不同。',
    links:['wm-brokerage','ops-compliance-aml']
  },{
    name:'开户',title:'拿到了客户号，为什么还不能买股票？',
    action:'小林申请普通证券账户和资金账户，完成身份核验、风险测评及相关协议签署。',
    check:'检查身份与账户状态、适当性、存管关系和具体交易权限。此处假设普通 A 股相关条件均已满足。',
    money:'创建账户关系，不代表已经入金；证券账户记录证券，资金账户记录资金。',it:'账户系统 → 登记及存管确认 → 权限生效。查开户流水、各子任务回执及状态同步。',
    earn:'开户是客户关系的建立，不等于已经产生交易佣金。',
    ask:'收到开户成功提示，两融权限也自动开通吗？',choices:['另查信用业务准入、合同与权限','同一客户号可直接融资'],answer:0,
    why:'客户标识解决“是谁”，业务权限解决“能做什么”。两融还涉及准入、征信、授信和信用账户。',
    links:['ops-account-kyc','wm-margin']
  },{
    name:'入金',title:'两万元进了资金账户，谁赚了两万元？',
    action:'小林从已签约的银行卡向证券资金账户转入 20,000 元。假设银证两端都已确认。',
    check:'检查存管关系、转账方向、账户状态和银行回执。超时先核对原流水，不盲目再转一次。',
    money:'银行卡余额减少 20,000 元，客户在券商的资金可用额增加 20,000 元，客户合计资产未因此增加。',
    it:'存管银行 ⇄ 银证转账 ⇄ 资金柜台。用银行流水和柜台流水配对；单边成功先挂起核对。',
    earn:'转入本金属于客户。券商核算对客户的相应负债，不能把它计为营业收入。',
    ask:'看板里的“净入金 +2 万”应该归到哪儿？',choices:['营业总收入','客户资金净流入'],answer:1,
    why:'净流入看客户资金的转入和转出。手续费、利息等收入需要另有业务依据。',links:['wm-brokerage','ops-clearing']
  },{
    name:'首笔交易',title:'成交回报到了，所有交收都结束了吗？',
    action:'小林委托买入 1,000 股，限价 10 元。仅 400 股以 9.80 元成交，其余撤成。',
    check:'核对成交编号与撤成数量。本步账本展示交收完成后的教学快照，并非收到成交回报时就已交收。',
    money:'成交 3,920 元，另假设只付 5 元买入佣金。可用现金 = 20,000 − 3,920 − 5 = 16,075 元。',
    it:'交易柜台 → 交易所 → 清算交收。前端查成交回报，日终对清算文件，另核交收结果。未成交的 600 股不记为持仓。',
    earn:'在这个示例里，客户支付给券商的是 5 元佣金，不是 3,920 元成交本金。佣金也不等于净利润。',
    ask:'能用成交回报把交收任务标成完成吗？',choices:['不能，还要看清算与交收记录','可以，两者是同一事件'],answer:0,
    why:'成交确立义务，清算计算应收应付，交收才是履行。下方原实验忽略全部费用，故现金比这里多 5 元。',
    links:['wm-brokerage','ops-clearing'],lab:'order'
  },{
    name:'买基金',title:'同一笔申购，为什么既讲零售又讲资管？',
    action:'小林通过券商申购普通场外开放式基金 5,000 元。假设无申购费，适用净值 1.25 元，TA 已确认。',
    check:'销售机构核验产品准入和适当性；管理人管理资产，托管人履行保管、复核等职责，TA 确认份额。',
    money:'16,075 − 5,000 = 11,075 元现金；5,000 ÷ 1.25 = 4,000 份基金。基金份额不是股票股数。',
    it:'代销系统记录申请，支付渠道核对扣款，份额登记系统（TA）返回确认明细。扣款后未见持仓，先查确认文件及净值日期。',
    earn:'从客户看是零售，从销售渠道看是财富管理。代销报酬按协议；管理费归管理人，托管费归托管人，不能重复计算本金。',
    ask:'代销渠道收到 5,000 元申购款，能全记营收吗？',choices:['能，资金经券商渠道流转','不能，申购本金与服务费要分开'],answer:1,
    why:'广发基金是控股子公司，易方达基金是参股公司，不能把所有代销产品管理人的收入都并入券商集团。',
    links:['wm-product-sales','im-public-fund-gf','ti-custody'],lab:'fund'
  },{
    name:'投顾',title:'给了组合建议，等于获得下单权吗？',
    action:'小林咨询股票和基金的风险差别，只接受投资建议，没有授权代为执行。',
    check:'确认人员资格、服务协议、客户目标与风险承受能力；保留建议依据及沟通记录。',
    money:'本例没有签订收费或交易安排，现金、股票和基金份额不变。',
    it:'投顾工作台 → 适当性核对 → 建议留痕。把建议编号与订单编号分开，不能将“已读建议”映射成“已委托”。',
    earn:'合规收费服务按协议确定报酬。本次咨询不虚设投顾费，既有持仓市值也不是收入。',
    ask:'AI 生成的组合说明可以直接生成客户委托吗？',choices:['不可以，由具备资格的人员复核建议','可以，客户已读即授权'],answer:0,
    why:'本例仅提供建议。AI 可辅助比对材料和提示缺项，不代替专业判断、委托授权或客户确认。',links:['wm-advisory','ops-compliance-aml']
  },{
    name:'客户分层',title:'高净值标签就是高风险产品的通行证吗？',
    action:'客户经理询问：即使小林日后被划入高净值服务客群，能否直接购买任意产品？这是假设问题，不按本例余额认定。',
    check:'服务分层用于安排服务资源。专业投资者认定、风险匹配及特定产品准入分别核验，不适用的业务按规定处理并留痕。',
    money:'分层只是标签调整，没有任何资金划拨、份额登记或新授信。',
    it:'CRM 标签 ≠ 适当性结果 ≠ 交易权限。查测评有效期、产品风险版本、准入依据和权限回执。',
    earn:'资产规模和保有量可以作为服务指标，但不是券商收入。',
    ask:'产品权限不满足，CRM 显示高净值，怎么办？',choices:['让 CRM 的高净值标签覆盖限制','保留限制，按实际准入要求核验'],answer:1,
    why:'分层不等于适当性，也不是所有客户都必须经历的升级步骤。服务资源与交易授权应分开设计。',links:['ops-account-kyc','wm-advisory','wm-margin']
  },{
    name:'退出与销户',title:'点了销户，为什么账户还在？',
    action:'小林申请退出。本例选择卖出股票、赎回基金并转出余额；其他情况下可能办理转托管等手续。',
    check:'查持仓、未结负债、未完成委托、在途款项和关联业务。等各方确认后再按流程办理，不直接删除客户记录。',
    money:'假设原价卖出 400 股，净回款 3,920 − 5 元佣金 − 1.96 元印花税 = 3,913.04 元。4,000 份基金按 1.25 元赎回，假设免赎回费，回款 5,000 元。两笔到账时间可以不同。',
    it:'退出申请 → 核对待办 → 清理持仓和在途 → 资金转出 → 核实相关账户注销结果。按业务留存要求保留必要历史记录。',
    earn:'11,075 + 3,913.04 + 5,000 = 19,988.04 元。与入金相差 11.96 元，其中买卖佣金共 10 元，另 1.96 元印花税是代扣税款，不属于券商。',
    ask:'基金已确认赎回但款项仍在途，能把账户标为已销吗？',choices:['不能，核对未结事项和注销回执','可以，份额归零就完成了'],answer:0,
    why:'申请不等于完成。清仓、资金可取、转出成功、账户注销是不同事件，不同账户与市场的具体办理顺序依规则而定。',links:['ops-clearing','ops-account-kyc']
  }
];
// 标签为教学分类，并非真实项目分部会计分录。
const receipts=[
  ['小林 · 个人','普通 A 股买卖佣金 10 元','财富管理','经纪服务按成交收取报酬，收取的佣金不是净利润。'],
  ['小林 · 个人','卖出时代扣的印花税 1.96 元','非集团收入','税款有明确去向。代扣不代表券商赚到了这笔钱。'],
  ['小林 · 个人','基金申购本金 5,000 元','非集团收入','本金换取基金份额，不按代销收入确认。'],
  ['小林 · 个人','假设券商按代销协议取得服务报酬','财富管理','看提供哪种服务，不看基金两个字。这里只是假设，不在客户账上另扣。'],
  ['小林所持基金 · 产品','假设控股的广发基金按合同收取管理费','投资管理','由基金财产按合同承担，非小林账户再扣一笔。管理服务与销售服务分开。'],
  ['某私募 · 机构','假设券商提供主经纪商服务收取费用','交易及机构','对照案例：按本样本的主经纪商服务口径归类，并非所有机构业务都算在这里。'],
  ['小林 · 个人','假设另签两融合约向券商支付利息','财富管理','两融是信用业务，但在这两份广发财报里列入财富管理。此处不是给原账本新增负债。']
];
function reclassPage() {
  const values=progress.classify||[];
  const choices=['财富管理','投资管理','交易及机构','投资银行','非集团收入'];
  return `<div class="atlas-top"><div><h1>这笔钱算谁的？</h1><p>沿用小林的账本，再加四个假设场景。判断每笔款项的性质，不加总金额。</p></div><a class="text-link" href="#retail/8">← 返回销户</a></div>
    <p class="note"><b>按广发证券集团的业务口径归类</b>　个人客户叫零售，报表按业务分部列示。其他券商可能采用不同口径。参考 ${reportLink(reports['2026H1'],12,'2026 半年报第 12 页')}。</p>
    <form class="sorter" id="sorter">${receipts.map(([client,item,group,why],n)=>`<div><label for="ticket-${n}"><small>${pad(n+1)}　${client}</small><b>${item}</b></label><select id="ticket-${n}" required>${options([['','选择归属…'],...choices.map(x=>[x,x])],values[n])}</select>
      ${values.length?`<p><b>${values[n]===group?'✓ 正确':'需复习'} · ${group}</b>　${why}</p>`:''}</div>`).join('')}
      <div class="actions"><button type="submit" class="primary">${values.length?'重新核对':'核对并换个角度看'}</button><a href="#map/report">查看财报分部 →</a></div>
    </form>${values.length?`<section id="sorted" tabindex="-1"><div class="section-h"><h2>答对 ${receipts.filter((r,n)=>values[n]===r[2]).length} / ${receipts.length} · 看正确归属</h2><div class="switch"><button data-axis="0" aria-pressed="false">按客户与产品</button><button data-axis="2" aria-pressed="true">按款项归属</button></div></div><div id="buckets" aria-live="polite">${reclassBuckets(2)}</div><p class="note">零售回答“服务谁”。财报分部回答“提供哪种服务、由哪类业务取得收入”。同一客户可以涉及多种业务，也有不少款项根本不是券商的收入。</p><a class="text-link" href="#quiz">去做综合题 →</a></section>`:''}`;
}
function reclassBuckets(axis) {
  return [...new Set(receipts.map(r=>r[axis]))].map(group=>`<div><h3>${group}</h3>${receipts.map((r,n)=>r[axis]===group?`<p><small>${pad(n+1)}　${r[2-axis]}</small>${r[1]}</p>`:'').join('')}</div>`).join('');
}
function retailIndex(id) {
  const n=Number(id);
  return Number.isInteger(n)&&n>=1&&n<=retailSteps.length?n-1:0;
}
function retailFeedback(i) {
  const {answer,why}=retailSteps[i];
  if(progress.retail[i]==null) return '';
  return `<b>${progress.retail[i]===answer?'判断正确':'再想一想'}</b>　${why}`;
}
function retailCount() {
  const count=retailSteps.filter((s,i)=>progress.retail[i]===s.answer).length;
  return `你来判断 · ${count} / ${retailSteps.length} 已掌握`;
}
function customerBook(i,pending=false) {
  const end=i===retailSteps.length-1;
  const stages=['仅有线索','账户就绪','银证到账','买单交收后','TA 已确认','仅作咨询','未新增权限',pending?'还不能销户':'手续完成后'];
  const money=[0,0,20000,16075,11075,11075,11075,pending?11075:0];
  const account=[['现金（不含在途）',`${fmt(money[i])} 元`],['股票',`${i>=3&&!end?400:0} 股`],['基金',`${i>=4&&!end?'4,000':0} 份`],['已转回银行',`${end&&!pending?'19,988.04':0} 元`],['待收款',`${pending?'8,913.04':0} 元`],['累计佣金',`${end?10:i>=3?5:0} 元`],['代扣印花税',`${end?'1.96':0} 元`]];
  return `<div class="section-h"><h3>客户账本</h3><small>${stages[i]}</small></div>
    ${end?`<div class="switch exit-switch"><button data-exit="wait" aria-pressed="${pending}">清仓后 · 款在途</button><button data-exit="done" aria-pressed="${!pending}">到账并转出后</button></div>
    <p class="micro">${pending?'假设股票已卖出、基金已确认赎回，净回款均尚未入账。份额归零不等于钱可取。':'待两笔净回款到账且可取后再转出。此例另已确认无负债、无其他未结事项且注销成功。'}</p>`:''}
    <dl>${account.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <p class="micro">虚构快照 · 股票买卖佣金假设各 5 元，印花税仅按卖出额的 0.05% 演示。忽略其他费用、价格波动及分红。无真实交易。</p>`;
}
function retailPage(i) {
  const s=retailSteps[i],answers=progress.retail;
  const end=i===retailSteps.length-1;
  const stepLink=(step,n)=>`<a href="#retail/${n+1}" ${n===i?'aria-current="step"':''}><span>${pad(n+1)}</span>${step.name}<small>${answers[n]===step.answer?'已掌握':answers[n]!=null?'待复习':''}</small></a>`;
  return `<div class="atlas-top"><div><h1>零售客户旅程</h1><p>小林的 20,000 元去了哪里？跟着资金和凭证走一遍。</p></div><a class="text-link" href="#map/client/person">零售算哪个板块？ ${icon('arrow')}</a></div>
    <nav class="journey" aria-label="客户业务节点">${retailSteps.map(stepLink).join('')}</nav>
    <div class="case-grid"><article class="case-file"><p class="kicker">${pad(i+1)} / 08　${s.name} · 业务判断</p><h2>${s.title}</h2>
      ${textData([['客户动作',s.action],['券商检查',s.check],['钱券变化',s.money],['系统状态',s.it],['收入归属',s.earn]])}
      <div class="actions">${s.links.map(id=>lessons.find(l=>l.id===id)).filter(Boolean).map(l=>`<a href="#lesson/${l.id}" data-origin="retail" class="source-link">${esc(l.name)} ↗</a>`).join('')}${s.lab?`<a class="text-link" href="#lab/${s.lab}">推演${labs[s.lab].title} →</a>`:''}</div></article>
      <aside><div class="retail-book" aria-live="polite">${customerBook(i)}</div>
      <div class="checkpoint"><div class="kicker">${retailCount()}</div><h3>${s.ask}</h3>
        ${s.choices.map((label,k)=>`<button data-pick="${k}" aria-pressed="${answers[i]===k}">${'AB'[k]}　${label}</button>`).join('')}
        <div id="verdict" role="status">${retailFeedback(i)}</div>
        <div class="actions">${i?`<a href="#retail/${i}" class="text-link">← 上一步</a>`:''}${end?'<a class="primary" href="#reclass">收入归类挑战 →</a>':`<a class="primary" href="#retail/${i+2}">下一步 · ${retailSteps[i+1].name} →</a>`}</div>
      </div></aside></div>
    <div class="case-end"><small>通用教学案例，不是广发操作规范。投顾和分层不是必经步骤。进度仅保存在当前浏览器。</small><button class="text-link" data-restart-retail>重做八步判断</button></div>`;
}
