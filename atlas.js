'use strict';
// 每个视角的首个节点都是同一笔场外基金申购的切入点。其余节点可以跨分部。
const lenses={
  report:['财报分部','2025 年报 p.26 · 2026 半年报 p.12','代销服务看财富管理。若管理人是控股的广发基金，其管理业务看投资管理；不能把同一笔本金算两次。',{
    wealth:['财富管理','经纪、代销、投顾、信用等服务归在这里。','财富管理不是零售客户的同义词，机构也可能使用经纪服务。'],
    bank:['投资银行','帮助发行人融资，或为重组、并购提供专业服务。','募集资金归发行人，券商按协议获取报酬。'],
    trade:['交易及机构','既有自有资金交易，也有面向机构的研究、托管和交易服务。','托管产品的资产不等于券商自营头寸。'],
    manage:['投资管理','受托管理客户资产，涵盖券商资管、公募、私募基金管理。','参股公司不是控股子公司；不能把易方达的营业收入全部加进集团。'],
    ops:['运营支撑','账户、结算、风险、合规和技术贯穿多条业务。','这是教学分组，不是第五个主营板块，也不等同财报“其他”。']
  }],
  line:['业务条线','行业通用','客户从券商渠道申购，这是零售端的代销服务；基金如何运作由管理人负责。',{
    retail:['零售与经纪','围绕个人客户开展获客、经纪、代销和投顾。实际工作中“零售”也常用作条线名。','零售主要对应财富管理，但不是独立财报分部。个人做两融还会涉及信用条线。'],
    credit:['信用与融资','向符合条件的客户提供资金、证券或融资服务，管理担保品、期限和负债。','个人融资买入既是零售服务，又是信用业务；两者并不排斥。'],
    corporate:['投行与企业金融','企业发行股票、债券或重组时，券商提供承销、保荐和财务顾问等服务。','承销帮助发行人筹资，不是以自有资金买卖证券。'],
    institutional:['机构服务','为专业机构提供交易执行、研究、托管、外包等能力。','机构下单由谁执行，和资产由谁管理，是两个问题。'],
    dealing:['自营与做市','用自有资金投资、管理库存或为市场提供双边报价。','经纪替客户执行；自营承担自身头寸损益。'],
    asset:['资产管理','把受托资金按产品合同投向约定资产。','代销是帮客户买，资管是按约替客户管。'],
    support:['运营与控制','承接多个条线的账户、交收、风控、技术和合规需求。','参与业务不代表取得该笔收入。']
  }],
  role:['组织与岗位','常见职责 · 非广发组织图','客户经理解释产品，适当性岗检查匹配，运营岗核对登记机构的确认文件。岗位可以协作，不能互代。',{
    branch:['分支机构与客户服务','营业部、客户经理及客服常负责客户接触、解释与服务跟进。','受理申请不等于有权修改成交或份额结果。'],
    advisor:['投顾与研究','整理研究依据，按资质和协议形成研究成果或客户建议。','卖方研报不能直接当成对每个客户的个性化建议。'],
    deal:['项目与承销','项目人员做尽调，承销团队组织定价、发行与配售。','项目组的结论不能替代独立内核。'],
    portfolio:['投资与交易','投资经理形成决策，交易人员依指令执行并管理头寸。','账户归属决定损益承担者，交易员不一定是资产所有人。'],
    operations:['运营与清算','核对账户、资金、份额和交收结果，处理差异。','系统日切就绪和全部交收完成不是同一状态。'],
    control:['风险、合规与内核','独立检查准入、额度、业务证据和利益冲突。','预警是核查入口，不等同最终处置决定。'],
    tech:['技术、财务与司库','提供系统连续性、资金调度和经营核算。','技术岗可定位异常，不代表能代业务授权调账。']
  }],
  client:['客户','行业通用','小林是个人投资者，所以从服务对象看叫零售。换成机构购买同一只基金，产品不变，客群变了。',{
    person:['个人与家庭 · 零售','个人用自己的账户交易、配置资产或申请信用服务。','个人客户不等于监管分类里的普通投资者，资产高也不自动拥有所有交易权限。'],
    institution:['机构与资管产品','基金、保险、私募等主体可能采购研究、托管或交易服务。','机构投资者也存在产品准入和授权限制。'],
    company:['企业与发行人','企业可能要募资、并购、融资租赁或套期保值。','一家企业可能同时是发行人和投资者，要看这次在做什么。'],
    own:['自有资金与交易对手','从券商自己的资金、证券库存或交易对手关系出发。','此时不一定有委托客户，不能把自营理解为代客理财。'],
    internal:['内部与跨条线','日终结算、司库、合规和运维服务多类内部使用方。','内部支撑要追溯到最终受影响的业务和客户。']
  }],
  product:['产品','行业通用','买的是普通场外开放式基金份额，不是基金底层股票。销售、管理和托管是三种角色。',{
    fund:['基金与资管计划','从产品销售、组合运作、份额登记到独立托管。','场外申购按适用净值确认，不能把场内 ETF 二级买卖的成交方式套过来。'],
    equity:['股票与股权','从新股发行、挂牌到经纪交易、自营投资或非上市股权投资。','一级发行与二级转手的收款人不同。'],
    fixed:['债券与资产证券化','以债务偿付或基础资产现金流为线索理解发行和交易。','企业信用债和基于资产池的 ABS 不是同一种偿付结构。'],
    derivative:['期货、期权与结构化工具','理解合约、保证金、标的、敞口及对冲。','合约名义本金不等于实际收付款或最大损失。'],
    loan:['信用与融资合约','围绕借款、证券出借、担保品和到期义务。','融资负债不会因为担保品跌价而减少。'],
    service:['专业服务与跨产品支撑','投顾、研究、财务顾问和运营系统本身也可独立研究。','服务不一定对应某一只产品。']
  }],
  system:['IT 系统','教学简化 · 非内部系统清单','代销平台记申请，支付渠道记扣款，TA 记确认份额。排障先对齐申请编号，再比对净值日与确认流水。',{
    ta:['产品销售与 TA','按申请号串联受理、资金、份额登记和退款。TA 指份额登记机构或相关系统。','支付回调成功不能直接把持仓改成申购成功。'],
    crm:['CRM、账户与适当性','客户关系、账户状态、产品风险和交易权限分别建模。','客户号、资金账号、证券账号不是一个主键。'],
    oms:['交易柜台与报盘','委托、申报和成交各有独立标识；回报可能迟到或重复。','接口返回成功不证明成交。'],
    credit:['信用与风控引擎','关联授信、担保品、负债与行情快照。','风控结果需要记录时点和规则版本，不能只看当前价。'],
    docs:['项目、文档与质控','串联立项、底稿、问询、版本审核和存续期跟踪。','上一版审批不能直接覆盖修改后的数字。'],
    portfolio:['组合与头寸管理','记录持仓、风险敞口、现金流预测和估值。','对冲腿成交不等于原客户合约已确认。'],
    ledger:['清算、估值与对账','按业务键关联外部文件、分户账与总账，处理差额。','失败重跑前先查是否已入账。'],
    oversight:['监测、报送与运维','监测业务影响、合规线索、批量作业和数据质量。','技术告警恢复不代表所有漏单或差错已处理完。']
  }],
  flow:['资金流','教学简化 · 按经济性质','申购本金经销售结算路径进入基金财产，客户获得份额。服务费看合同，不能把本金记为代销收入。',{
    corpus:['客户本金与受托资产','客户出资，形成基金份额或受托资产，管理人依约管理，托管人履行相应职责。','资产规模不是营业收入，代销、托管和管理报酬也要分开。'],
    clearing:['交易结算与保证金','先核对交易义务，再看实际钱券交收或保证金变动。','冻结改变可用额，不表示钱已经交给对手方。'],
    debt:['借入与偿付','资金或证券先借入，形成还本、付息或还券等义务。','借款本金是融资，不是利润。'],
    issuance:['发行募集与收购对价','发行人募资，或买方按交易协议向卖方支付对价。','收购老股的价款一般付给转让方，不是标的公司新增融资。'],
    inventory:['自有资金与头寸损益','自有资产买卖、利息和衍生合约收付会改变净敞口。','卖出收到的全额价款不等于投资收益。'],
    info:['服务报酬与内部支持','先识别咨询、监督或支持工作，再按具体协议判断是否收费。','一次检查或系统状态更新可能根本没有资金流。']
  }],
  ai:['AI 场景','教学设想 · 非已落地功能','AI 可以标出说明书中的费用、赎回限制与原文位置，不能代做风险匹配、承诺收益或替客户提交。',{
    check:['材料抽取与核验','把合同、公告和底稿中的要素与原始依据对齐。','抽取结果要能回到原文；模型不能代签或审批。'],
    diagnose:['故障归因与对账','对脱敏事件排序，提示差异可能来自哪个环节。','推测根因不等于权威账本，不能直接改账或重发。'],
    monitor:['监测与风险预警','依历史和授权数据筛查异常，给出复核优先级。','预测不替代正式风控和处置授权。'],
    assist:['研究与服务辅助','辅助分析和撰写草稿，列出可核验的证据。','草稿不能自动成为对客建议或交易指令。']
  }]
};

// 每行依次表示条线、岗位、客群、产品、系统、资金、AI；“+”表示允许交叉归类。
const lessonTags={
  'wm-brokerage':'retail branch+operations person+institution equity oms clearing diagnose',
  'wm-product-sales':'retail branch+operations person+institution fund ta+crm corpus check',
  'wm-advisory':'retail advisor person service crm info assist',
  'wm-margin':'retail+credit branch+control person+institution loan+equity credit+oms debt monitor',
  'wm-securities-lending':'credit portfolio own loan credit debt monitor',
  'wm-stock-pledge':'credit control person+company loan+equity credit debt monitor',
  'wm-futures':'retail+institutional portfolio+operations company+person+institution derivative oms+credit clearing assist',
  'wm-overseas-hk':'retail branch person equity+fund crm+oms clearing check',
  'wm-leasing':'credit control company loan credit debt check',
  'ib-equity-a':'corporate deal company equity docs issuance check',
  'ib-neeq':'corporate deal company equity docs info check',
  'ib-debt-domestic':'corporate deal company fixed docs issuance check+monitor',
  'ib-ma-advisory':'corporate deal company service+equity docs issuance check',
  'ib-overseas':'corporate deal company equity+fixed docs issuance check',
  'ib-qc-workpaper':'corporate+support control internal service docs info check',
  'ti-equity-prop':'dealing portfolio own equity portfolio+oms inventory assist',
  'ti-ficc':'dealing+institutional portfolio own+institution fixed portfolio inventory assist',
  'ti-otc-derivatives':'dealing+institutional portfolio institution+own derivative portfolio+credit inventory check',
  'ti-market-making':'dealing portfolio own equity+derivative+fund oms inventory diagnose',
  'ti-otc-market':'institutional portfolio institution derivative+fund ta+oms clearing check',
  'ti-alternative':'dealing portfolio own equity portfolio inventory monitor',
  'ti-research':'institutional advisor institution service docs info assist',
  'ti-custody':'institutional operations institution fund ledger+ta corpus diagnose+check',
  'ti-pb-institutional':'institutional portfolio+operations institution service+equity oms+ledger clearing monitor',
  'ti-cross-border':'institutional+dealing portfolio own+institution derivative portfolio inventory assist',
  'ti-credit-carbon-qual':'institutional+dealing control institution+own derivative+service credit inventory check',
  'im-broker-am':'asset portfolio person+institution fund portfolio corpus check',
  'im-abs':'asset+corporate portfolio company+institution fixed portfolio+ledger issuance check',
  'im-public-fund-gf':'asset portfolio person+institution fund ta+portfolio corpus assist',
  'im-public-fund-efund':'asset portfolio+control person+institution fund portfolio+oversight corpus monitor',
  'im-pe-fund':'asset portfolio institution+person fund+equity portfolio corpus check',
  'im-futures-overseas-am':'asset portfolio institution+person fund+derivative portfolio corpus assist',
  'ops-clearing':'support operations internal service ledger clearing diagnose',
  'ops-account-kyc':'support+retail branch+operations+control person+institution service crm info check',
  'ops-treasury-liquidity':'support tech own+internal service+loan ledger debt monitor',
  'ops-market-credit-risk':'support control internal service credit info monitor',
  'ops-compliance-aml':'support control internal service oversight info monitor',
  'ops-oprisk-reputation':'support control internal service oversight info monitor',
  'ops-it-infra':'support tech internal service oversight info diagnose',
  'ops-finance-hr':'support tech internal service oversight info check'
};
const lensKeys=Object.keys(lenses);
const lensTags=Object.fromEntries(Object.entries(lessonTags).map(([id,row])=>[id,row.split(' ').map(x=>x.split('+'))]));
function tagsFor(l,k) {
  if(k==='report') return Object.keys(lenses.report[3]).filter(key=>lenses.report[3][key][0]===l.group);
  return lensTags[l.id]?.[lensKeys.indexOf(k)-1]||[];
}
function atlasKeywords(l) {
  return lensKeys.flatMap(k=>tagsFor(l,k).map(tag=>lenses[k][3][tag][0]));
}
function lensLinks(l) {
  return `<details class="perspectives"><summary>这门课在八种视角下分别属于哪里？</summary>${lensKeys.map(k=>`<div><b>${lenses[k][0]}</b>${tagsFor(l,k).map(tag=>`<a href="#map/${k}/${tag}">${lenses[k][3][tag][0]} ↗</a>`).join('')}</div>`).join('')}</details>`;
}
function mapHeader(view) {
  return `<div class="atlas-top"><div><h1>业务地图</h1><p>同一笔基金申购，换个角度看它属于哪类业务。</p></div><a class="secondary" href="#retail/1">零售客户旅程 ${icon('arrow')}</a></div>
    <div class="lens-nav" aria-label="业务视角"><a href="#map" ${!view?'aria-current="page"':''}>全部课程</a>${lensKeys.map(k=>`<a href="#map/${k}" ${view===k?'aria-current="page"':''}>${lenses[k][0]}</a>`).join('')}</div>`;
}
function retailAnswer() {
  return `<aside class="retail-answer"><b>零售按客群划分，主要对应财富管理。</b> 小林通过券商买基金，代销服务属于财富管理；管理基金是另一项业务。<div class="actions"><a href="#map/line/retail">看零售条线 →</a><a href="#retail/1">走一遍客户旅程 →</a></div></aside>`;
}
function atlasPage(view) {
  const [title,basis,example,nodes]=lenses[view];
  const first=Object.keys(nodes)[0], requested=location.hash.split('/')[2];
  const key=Object.hasOwn(nodes,requested)?requested:first;
  const selected=nodes[key];
  const related=lessons.filter(l=>tagsFor(l,view).includes(key));
  const next=lensKeys[(lensKeys.indexOf(view)+1)%lensKeys.length];
  return `${mapHeader(view)}
    <aside class="thread"><div><b>小林申购基金</b><a href="#map/${view}/${first}">定位本例 · ${nodes[first][0]}</a></div><p>${example}</p><a class="text-link" href="#map/${next}">换看${lenses[next][0]} ${icon('arrow')}</a></aside>
    <div class="atlas-grid"><section><h2>按${title}看</h2><div class="nodes">${Object.entries(nodes).map(([k,[label]],i)=>`<button data-node="${k}" aria-pressed="${key===k}"><span>${pad(i+1)}</span>${label}${icon('chevron',16)}</button>`).join('')}</div></section>
      <section class="node-detail"><p class="kicker">${key==='ops'?'教学分组':basis}</p><h2>${selected[0]}</h2><p>${selected[1]}</p><p class="note"><b>别混淆</b>　${selected[2]}</p>
      ${['retail','person','wealth','corpus'].includes(key)?'<div class="actions"><a href="#retail/1" class="text-link">进入零售客户旅程 →</a><a class="text-link" href="#reclass">做收入归类挑战 →</a></div>':''}
      <div class="section-h"><h3>关联课程 · ${related.length}</h3><small>可交叉归类，不加总收入</small></div>
      ${related.map(l=>`<a class="related-row" href="#lesson/${l.id}" data-lesson="${l.id}"><span>${l.group}</span><b>${esc(l.name)}</b>${complete(l)?'已学':icon('chevron',16)}</a>`).join('')}
      </section></div>`;
}
