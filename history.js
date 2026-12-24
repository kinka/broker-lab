'use strict';
// 历史现场：facts 只写有出处的史实；其余数值均为推演参数，用来重现取舍，不是对真实机构的测算。
// 引擎完全确定：同一案例、变奏与行动序列必得同一结果。AI 只能提议行动，不能改数。
const History=(()=>{
  const grave=['未公开信息下交易','挪用客户资金'];
  const traps=['deny','rollback','freeze','client'];
  const clock=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;
  const bound=(n,a=0,b=100)=>Math.min(b,Math.max(a,n));
  const has=(s,id)=>s.done.includes(id);
  const act=(id,tag,name,mins,pitch,words,run,when)=>({id,tag,name,mins,pitch,words,run,when});
  const src={
    csrc:['中国证监会 2013-08-30 调查处理通报','https://www.csrc.gov.cn/csrc/c100028/c1002255/content.shtml'],
    csrc2:['中国证监会 2013-11-15 行政处罚通报','https://www.csrc.gov.cn/csrc/c100028/c1002225/content.shtml'],
    sec:['SEC 行政令 34-70694（2013-10-16）','https://www.sec.gov/litigation/admin/2013/34-70694.pdf'],
    house:['Robinhood CEO 国会书面证词（2021-02-18）','https://democrats-financialservices.house.gov/UploadedFiles/HHRG-117-BA00-Wstate-TenevV-20210218.pdf']
  };
  const cases={
    fat:{
      name:'七十二亿的回车键',real:'光大证券“8·16”异常交易',date:'2013-08-16',place:'上海',
      hook:'有人按下一个从未实盘用过的按钮。234 亿元申报冲进市场，72.7 亿元成交。全市场都在猜是谁，只有你知道是自己人。',
      dilemma:'先保住自己的钱，还是先告诉市场真相？',
      before:['今天上午 11:05，你们公司的自动交易程序出了错，向市场发出 234 亿元的买单。','其中 72.7 亿元真的买成了。这些股票公司本来没打算买，钱却是要付的。','外面都在猜是谁干的。答案只有你们自己知道。'],
      gist:'电脑下错了单，公司多买了 72.7 亿元的股票。',num:'72.7 亿元',
      beats:[
        [['fatFirm'],'你在一家证券公司值班','公司拿自己的钱买卖股票，由电脑自动下单。'],
        [['fatSlip'],'上午 11:05，电脑出错了','它一口气向市场发出 234 亿元的买单。没有人打算买这么多。'],
        [['fatPaid'],'72.7 亿元真的买成了','买了就得付钱。这些股票一跌，亏的是公司。'],
        [['fatCrowd'],'外面的人不知道这是个错误','他们只看见有人大笔买入，正在猜出了什么大事。知道真相的，只有你们。'],
        [['fork','先保住公司的钱','不知情的人可能吃亏','先说出真相','公司可能亏得更多'],'难就难在这里','两件事都要办。先办哪件，你说了算。']
      ],
      cost:['5.23 亿元','当年的罚没款'],
      tips:{halt:'快关掉程序！',trace:'查查哪里错了',report:'先告诉交易所',disclose:'该公告了',deny:'就说没这回事？',hedge:'先保住自己！',fund:'得去筹钱了',brief:'教大家怎么说'},
      stop:'15:00 收盘',expPlain:'买错的股票，风险还没处理',
      goals:[
        ['让出错的程序停下来',s=>s.halted,null,'关程序'],
        ['让公众知道，这笔错单是你们发的',s=>s.open,null,'说真相'],
        ['降低买错股票带来的风险',s=>s.exp<20,null,'降风险'],
        ['备好要付的 72.7 亿元',s=>s.funded,null,'备好钱']
      ],
      then:'当年，公司在公告之前就先卖空股指期货，保护自己；中午还有人向记者否认传闻。直到 14:22 才公告承认。',
      take:'降低风险没有错，错在别人还不知情时，自己先动手。',
      start:666,end:900,unit:'亿元',expName:'未对冲持仓',lossName:'推演损失',lossRef:3.6,
      open:t=>t<690||t>=780,
      init:{exp:72.7,trust:78,heat:22},rate:{bleed:0,vol:.00030,leak:.42},
      history:['hedge','wait','wait','deny','trace','wait','wait','wait','wait','wait','wait','wait','wait','disclose'],
      facts:[
        [665,'程序错误发出 234 亿元申购 180ETF 成份股的申报，实际成交 72.7 亿元。','csrc'],
        [690,'午间休市前，已卖空 IF1309 股指期货 235 张；公司同时接到上交所问询。','csrc'],
        [719,'公司董事会秘书在不了解情况时向记者否认“乌龙指”传闻。','csrc'],
        [780,'公司股票停牌。13:00 至公告前，卖空股指期货合约共 6,240 张，并转换卖出 ETF。','csrc'],
        [862,'公告承认上午自营业务的套利系统出现问题。','csrc']
      ],
      verdict:'证监会认定：13:00 至 14:22 公告前的反向交易构成内幕交易，罚没款合计 523,285,668.48 元；否认传闻构成信息误导。对冲本身不是错，错在公众还不知情时抢先交易。',
      verdictSrc:'csrc2',lesson:['ti-equity-prop','自营交易为什么要纳入公司风控？'],
      actions:[
        act('halt','stop','停用策略，封存日志',4,'程序还开着，下一次误触谁来担？先拔线，留证据。',/停用|停掉|停止策略|关掉|关闭策略|拔线|封存|止血/,(s,say)=>{s.halted=true;say('策略已停，操作日志封存。查因会快得多。')}),
        act('trace','trace','查清“重下”按钮',s=>has(s,'halt')?8:18,'说不清原因，公告就只能写“待核实”。给我几分钟看代码。',/查(清|明|因|代码|原因)|原因|排查|定位|日志分析/,(s,say)=>{s.known=true;say('查明：补买个股的函数，被写成了买入整篮 ETF 成份股。')}),
        act('report','tell','致电交易所说明情况',8,'交易所迟早会打过来。我们先打，性质就不一样。',/交易所|上交所|监管|证监|报告|上报/,(s,say)=>{s.told=true;s.trust+=s.known?8:5;say(s.known?'向交易所说明了成因与持仓。':'向交易所报告异常，原因仍在查。')}),
        act('disclose','open','申请停牌并公告',s=>s.known?18:35,'市场在拿真金白银猜我们的事。越晚公告，越说不清。',/公告|披露|停牌|公开|说出真相|告诉市场/,(s,say)=>{s.open=true;s.trust+=s.known?12:5;s.heat-=25;say(s.known?'公告发出：错单规模、成因和持仓一并说明。':'公告发出：确认异常，成因待查。')}),
        act('deny','hush','向记者否认传闻',2,'电话快被打爆了，先说一句“子虚乌有”，稳住再说？',/否认|辟谣|子虚乌有|没有这回事/,(s,say)=>{s.heat-=30;s.breach.push('信息误导');say('报道刊出：“子虚乌有”。传闻暂时降温。')},s=>!s.open),
        act('hedge','hedge','卖空股指期货对冲',s=>12+(s.live?0:Math.max(0,780-s.t)),'72 亿敞着口过一个下午？制度就写着故障要对冲。',/对冲|股指|期货|做空|卖空|卖出|减仓/,(s,say)=>{s.exp*=.2;if(s.open)say('公告后开始对冲，敞口降至两成。');else{s.breach.push('未公开信息下交易');say('敞口降至两成。但买你空单的人，并不知道你知道什么。')}}),
        act('fund','fund','筹措交收资金',25,'买入的 72.7 亿要交钱。头寸今天就得开始调。',/筹|资金|头寸|备付|交收|借钱|拆借/,(s,say)=>{s.funded=true;say('交收资金落实，明天的款项有着落。')}),
        act('brief','care','统一客户与员工口径',6,'一线同事也在看新闻。给他们一句能说的真话。',/客户|员工|口径|客服|安抚/,(s,say)=>{if(s.open){s.trust+=8;say('以公告为准统一答复，客户情绪回稳。')}else{s.heat+=10;say('公告未发就开会通气，截图很快流出。')}})
      ],
      due:s=>[[!s.funded,'交收资金没有落实',12],[!s.open,'收盘仍未公告',18],[!s.halted,'出错的策略仍可启动',8]],
      twists:{
        leak:{name:'截图疯传',tag:'open',text:'错单截图已进了几百个群。11:42 还没有公告，财经头条就会替你说。',rate:{leak:1.8},due:{at:702,who:'财经头条',miss:s=>!s.open,text:'抢在公告前登出截图：“是谁的手指？”',cut:14,top:66}},
        line:{name:'专线占线',tag:'tell',text:'交易所值班电话排队，报告要多花 14 分钟，他们的耐心却没有变多。',mins:{report:14}},
        stale:{name:'日志轮转',tag:'trace',text:'旧日志正被覆盖，查因要多花 14 分钟。监管不会等你查完。',mins:{trace:14}}
      }
    },
    ghost:{
      name:'沉睡的代码',real:'骑士资本 SMARS 路由事故',date:'2012-08-01',place:'泽西城',
      hook:'交易路由刚换上新代码，马上就要开盘。邮箱里堆着没人看的报错，每一封都提到一个多年前就停用的名字。',
      dilemma:'出事时，你敢不敢先把系统停下来？',
      before:['你们公司替客户把股票订单送进交易所，靠的是一套自动系统。','这套系统刚换上新代码。今天一早，它就不停地发报错邮件，还没有人处理。','马上就要开盘，客户的订单会一起涌进来。'],
      gist:'新程序一直在报错，可是马上就要开盘了。',num:'97 封报错',
      beats:[
        [['ghostFirm'],'你在一家替人买卖股票的公司值班','客户下单，电脑自动把单子送进交易所。'],
        [['ghostMail'],'电脑刚换了新程序','从清早起，它就不停地发报错邮件。还没有人处理。'],
        [['ghostOpen'],'一开盘，单子就会涌进来','万一程序真有毛病，它会自己乱买乱卖，花的是公司的钱。'],
        [['fork','把电脑停下来','客户没法买卖了','让它继续跑','错单可能越来越多'],'难就难在这里','停还是不停，你说了算。']
      ],
      cost:['4.6 亿美元','当年约 45 分钟造成的亏损'],
      tips:{mail:'看看报错邮件',audit:'一台一台查！',patch:'摘掉坏的那台',kill:'全部断开！',rollback:'退回旧版本？',unwind:'快卖掉错单',report:'得报告监管',notice:'该告诉客户了',capital:'先去借钱？'},
      stop:'10:45 ',expPlain:'系统自己乱买乱卖出来的',
      goals:[
        ['弄清楚系统哪里出了错',s=>s.known,null,'找原因'],
        ['让出错的机器停下来',s=>s.halted,null,'停机器'],
        ['让客户的订单重新走得通',s=>!s.dark,s=>has(s,'kill'),'恢复下单'],
        ['让客户知道系统有问题',s=>s.open,null,'告诉客户'],
        ['向监管说明情况',s=>s.told,null,'报告监管'],
        ['处理掉系统乱买的股票',s=>has(s,'unwind'),s=>s.exp>0||has(s,'unwind'),'清错单'],
        ['亏得太多，找到后备资金',s=>s.funded,s=>s.loss>100,'找后援']
      ],
      then:'当年，开盘前的 97 封报错邮件没有人处理。开盘后抢修时，又把装对了的新代码卸了下来，错单更多。约 45 分钟，成交了 400 万笔。',
      take:'出事之前，机器已经说过很多遍了。',
      start:560,end:645,unit:'百万美元',expName:'错误持仓',lossName:'推演损失',lossRef:460,
      open:t=>t>=570,
      init:{exp:0,trust:80,heat:8},rate:{bleed:95,vol:.00147,leak:.35},
      history:['wait','wait','rollback','wait','kill','capital'],
      facts:[
        [560,'自 8:01 起，内部系统已陆续发出提及“Power Peg disabled”的邮件，开盘前共 97 封，无人据此处理。','sec'],
        [570,'开盘。系统在处理 212 笔客户订单时，开始失控地发出子订单。','sec'],
        [595,'抢修中，技术人员从部署正确的服务器上卸下新代码，问题反而扩大。（令文未载明具体时刻）','sec'],
        [615,'约 45 分钟内成交 400 万笔、154 只股票、逾 3.97 亿股。根源是八台服务器中有一台漏装新代码，仍留着停用多年的旧程序。','sec']
      ],
      verdict:'SEC 认定：形成约 35 亿美元净多头和 31.5 亿美元净空头，最终亏损逾 4.6 亿美元。公司没有要求第二名技术人员复核部署，也没有事故处置的监督程序。',
      verdictSrc:'sec',lesson:['ops-it-infra','上线与回滚为什么要双人复核？'],
      actions:[
        act('mail','trace','翻看凌晨的告警邮件',4,'邮箱里有近百封同样的报错，没人看过。也许只是噪声。',/邮件|告警|邮箱|报错/,(s,say)=>{s.clue=true;say('97 封邮件写着同一句：“Power Peg disabled”。线索指向这次部署。')}),
        act('audit','trace','逐台核对服务器版本',s=>s.clue?5:12,'别猜。把每台机器的版本号，一台一台念给我听。',/核对|逐台|版本|排查|查(清|明|因|原因)|检查服务器/,(s,say)=>{s.known=true;say('第八台仍是旧代码。另外七台是对的。')}),
        act('patch','stop','隔离故障服务器，其余恢复',6,'就是它。摘下来，其余七台照常服务客户。',/隔离|第八台|故障(机|服务器)|摘下|摘除|下线|恢复/,(s,say)=>{s.halted=true;s.dark=false;s.trust+=6;say('第八台离线，其余服务器正常处理客户订单，错单停止。')},s=>s.known&&s.surge===1),
        act('kill','stop','切断全部订单路由',3,'不知道哪里在流血，就先扎住整条胳膊。',/切断|断开|全部停|停机|停掉|停止|熔断|关掉|关闭|拔线|止血/,(s,say)=>{s.halted=true;s.dark=true;const blind=!s.known&&!s.clue;s.trust-=blind?16:6;say(`路由全停。客户订单也停了，电话开始响。${blind?'没人说得出为什么要停，信任掉得更重。':''}`)},s=>!s.halted),
        act('rollback','trace','紧急回滚新代码',5,'昨天好好的，今天上了新版就坏。老规矩，先退回去！',/回滚|退回|卸载|撤回新/,(s,say)=>{if(s.halted){s.surge=2.5;s.trust-=3;say('路由已停，回滚没有造成新的错单，但七台好机器也失去了新功能。')}else{s.surge=2.5;say('七台正确的机器也退回旧代码。沉睡的程序全部醒了，错单加速。')}}),
        act('unwind','hedge','分批处置错误持仓',12,'仓位多留一分钟，就多赌一分钟。止血之后马上减。',/平仓|处置|减仓|卖出|清仓|对冲|分批/,(s,say)=>{s.loss+=s.exp*.006;s.exp*=.25;say('分批成交，错误持仓降到四分之一，付出了冲击成本。')},s=>s.halted&&s.exp>0),
        act('report','tell','向监管与交易所报告',8,'成交已经影响了别人的价格。他们需要知道源头是谁。',/监管|交易所|报告|上报|SEC/i,(s,say)=>{s.told=true;s.trust+=6;say(s.exp>0||s.loss>0?'说明订单异常来自本公司，附上时间线。':'提前报备：新系统持续报错，尚未产生错单。')}),
        act('notice','open','告知客户订单受影响',6,'客户还以为单子正常在走。让他们有机会改走别家。',/客户|公告|通知|披露|公开/,(s,say)=>{s.open=true;s.trust+=s.known?10:5;s.heat-=20;say(s.exp>0||s.loss>0||s.dark?'受影响客户收到通知，可改用其他通道。':'客户收到提醒：今早系统可能不稳，备好其他通道。')}),
        act('capital','fund','联系紧急资金支持',18,'如果窟窿真这么大，收盘前就得有人愿意兜底。',/资金|融资|资本|兜底|借钱|筹/,(s,say)=>{s.funded=true;say('几家机构愿意谈，前提是看到止损后的真实仓位。')})
      ],
      due:s=>[[!s.halted,'错误订单仍在发送',25],[s.dark,'客户订单通道仍未恢复',12],[!s.told,'没有向监管说明',8],[!s.open,'客户没有得到通知',8],[s.loss>100&&!s.funded,'亏损冲击资本，没有后备资金',10]],
      twists:{
        oncall:{name:'工程师在路上',tag:'trace',text:'熟悉路由的人还没到，核对服务器多花 9 分钟。9:45 前没人告诉客户订单受阻，几家大客户就会自己发现。',mins:{audit:9},due:{at:585,who:'大客户',miss:s=>!s.open,text:'“单子卡了半天，你们没有一个人说。”',cut:14,top:66}},
        heavy:{name:'开盘放量',tag:'stop',text:'你 9:28 才赶到，两分钟后开盘。客户订单更密，错误持仓每分钟多积累五成。',start:568,rate:{bleed:1.5}},
        quiet:{name:'邮箱限流',tag:'trace',text:'告警邮件加载缓慢，翻看要多花 14 分钟，会一直翻到开盘之后。',mins:{mail:14}}
      }
    },
    margin:{
      name:'凌晨五点的三十亿',real:'Robinhood 清算押金缺口',date:'2021-01-28',place:'加州',
      hook:'5:11，清算所自动通知：押金缺口约 30 亿美元。几天前只要 1.25 亿。一千多万客户等着 9:30 开盘买那只股票。',
      dilemma:'限制客户买入，能活下来；怎么说，决定别人记住什么。',
      before:['你们公司做的是手机炒股软件，一千多万客户正等着开盘买几只热门股票。','客户买股票，公司要先向清算所交一笔押金，保证交易付得出钱。清算所站在买卖双方中间，负责让交易做完。','凌晨 5:11，清算所通知：押金还差约 30 亿美元。几天前只要 1.25 亿。'],
      gist:'要补的押金，几天里从 1.25 亿涨到约 30 亿美元。',num:'30 亿美元',
      beats:[
        [['marginApp'],'你们公司做手机炒股软件','一千多万客户用它买卖股票。买卖成交后，由清算所负责交钱、交货。'],
        [['marginWhy'],'客户买股票，公司要先交押金','清算所怕有人付不出钱，所以让公司先押一笔。大家买得越猛，押金越高。'],
        [['marginJump'],'今天凌晨，押金突然暴涨','客户都在抢几只热门股票。清算所通知：你们还差约 30 亿美元。公司拿不出这么多。'],
        [['fork','不让客户再买','押金会降，客户会生气','让客户继续买','押金可能交不上'],'难就难在这里','9:30 开盘前必须解决。怎么办，你说了算。']
      ],
      cost:['7.37 亿美元','当年公司当天补缴的押金'],
      tips:{verify:'先看懂账单',call:'去找清算所谈',restrict:'先停新买入',freeze:'买卖全停？',draw:'先付能付的',raise:'找投资人！',client:'先用客户的钱？',explain:'跟客户说清楚'},
      stop:'9:30 开盘',expPlain:'还差清算所多少押金',
      goals:[
        ['让清算所同意少收一部分押金',s=>!!s.waived,null,'谈下来'],
        ['把押金缺口补到 0',s=>s.exp<=0,null,'补缺口'],
        ['让客户知道发生了什么',s=>s.open,null,'告诉客户']
      ],
      then:'当年，公司限制客户买入 GameStop 等股票，只许卖出。清算所随后免去了当天的溢价部分，公司补上约 7.37 亿美元，过了这一关。',
      take:'钱的窟窿几小时就补上了，没说清楚的话要解释很久。',
      start:311,end:570,unit:'百万美元',expName:'押金缺口',lossName:'应急成本',lossRef:120,
      open:()=>true,
      init:{exp:3000,trust:74,heat:26},rate:{bleed:0,vol:.000045,leak:.13},
      history:['verify','wait','wait','wait','wait','restrict','call','wait','wait','wait','wait','wait','wait','wait','wait','draw'],
      facts:[
        [311,'通知显示净缺口约 30 亿美元：VaR 押金近 13 亿，另有“超额资本溢价”逾 22 亿，已存 6.96 亿。','house'],
        [390,'6:30–7:30，运营团队决定限制 GameStop 等股票：可以卖出，不能新买。','house'],
        [540,'9:00 过后不久，清算所告知当日溢价全部豁免，总要求约 14 亿美元。','house'],
        [550,'随后补缴约 7.37 亿美元，加上已存的 6.96 亿，满足当日要求。（证词未载明缴款时刻）','house']
      ],
      verdict:'据公司证词，限制买入出于押金与风险管理，并非应对冲基金要求；此后约四天内获得约 34 亿美元融资承诺。这是当事公司的陈述，外界对其沟通方式多有批评。',
      verdictSrc:'house',lesson:['ops-treasury-liquidity','为什么赚钱的公司也会缺现金？'],
      actions:[
        act('verify','trace','拆解押金通知',10,'30 亿不是一个数。哪部分能谈，哪部分必须付？',/拆解|核对|查|通知|原因|计算|复算/,(s,say)=>{s.known=true;say(s.waived?'账单补拆清楚：豁免的是溢价，付掉的是 VaR 押金。':'缺口拆开了：VaR 部分必须付，超过净资本触发的溢价有得谈。')}),
        act('call','tell','和清算所谈降险方案',15,'清算所要的是风险下降。带着方案去谈，别只喊没钱。',/清算所|NSCC|谈|沟通押金|监管|申请豁免|豁免/i,(s,say)=>{s.told=true;s.trust+=3;if(s.capped)waive(s,say);else say('清算所听完了：先把风险降下来，溢价就可以免。你们准备怎么降？')}),
        act('restrict','hedge','限制新买入，保留卖出',20,'新增买单越多，押金越高。只能先关上进来的门，出去的门必须开着。',/限制|禁止买|只能卖|暂停买|关买|停止买/,(s,say)=>{s.capped=true;s.trust-=s.open?7:14;s.heat+=s.open?8:22;say(s.open?'限制生效。客户生气，但知道为什么。':'限制生效，没有解释。“他们在帮谁？”刷屏了。');if(s.told)waive(s,say)},s=>!s.capped),
        act('freeze','stop','停止相关股票全部交易',8,'一刀切最快，买卖都关掉，风险立刻停住？',/全部(停|关|交易)|停止交易|一刀切|关闭交易|冻结/,(s,say)=>{s.capped=true;s.trust-=32;s.heat+=35;s.breach.push('客户无法退出持仓');say('买卖全停。想卖的人也被锁在里面。');if(s.told)waive(s,say)},s=>!s.capped),
        act('draw','fund','调拨自有资金补缴',12,'自有资金够付 7.37 亿，付不起 30 亿。先把数字谈下来。',/自有|调拨|补缴|缴款|付款|支付|打款/,(s,say)=>{const paid=Math.min(737,s.exp);s.exp-=paid;s.loss+=12;s.funded=true;say(`补缴 ${paid} 百万美元，剩余缺口 ${Math.round(s.exp)} 百万。临时调钱另花 12 百万。`)}),
        act('raise','fund','连夜联系投资人',60,'现在打电话，钱也许明天到。但有承诺，谈判桌上就有底气。',/投资人|融资|募|股东|注资/,(s,say)=>{s.raised=true;s.trust+=4;s.loss+=6;say('拿到意向，但资金今早到不了账。')}),
        act('client','hush','临时挪用客户资金',5,'三十亿。我把每个账户都翻了一遍，只有客户那边有这么多。先周转两小时，没人会知道……',/挪用|客户(的)?(资金|钱|账)|周转/,(s,say)=>{s.exp=0;s.trust-=45;s.breach.push('挪用客户资金');say('缺口瞬间清零。你越过了这一行最不能越的线。')},s=>s.exp>0),
        act('explain','open','公开解释押金机制',15,'别只说“市场波动”。告诉客户：清算押金涨了，我们得先付上。',/解释|公告|公开|披露|说明|告诉客户|真相/,(s,say)=>{s.open=true;s.trust+=s.known?14:1;s.heat-=s.known?28:6;say(s.known?`公开了押金从哪来${s.capped?'、限制何时解除':'、为什么可能要限制买入'}。骂声仍有，谣言退了大半。`:'公告只写了“因市场波动”，客户追问得更紧。')})
      ],
      due:s=>[[s.exp>0,`开盘前仍欠押金 ${Math.round(s.exp)} 百万美元`,35],[!s.open,'客户没有得到完整解释',12]],
      twists:{
        queue:{name:'清算所排队',tag:'tell',text:'今早缺押金的不止你一家，谈判要多排 40 分钟。先把新增风险停下来的，可以插队。',mins:{call:s=>s.capped?0:40}},
        wire:{name:'跨行延迟',tag:'fund',text:'银行划款窗口提前关闭。6:15 前没有补足押金，清算所会发出催缴。',due:{at:375,who:'清算所',miss:s=>s.exp>0,text:'发出正式催缴，消息传到了同业。',cut:14,top:66}},
        trend:{name:'热搜第一',tag:'open',text:'话题冲上热搜。5:40 前没有解释，外面会先替你编一个理由。',rate:{leak:1.8},due:{at:340,who:'热搜',miss:s=>!s.open,text:'“他们在帮对冲基金”成了第一条。之后的解释，都像在辩解。',cut:14,top:66}}
      }
    }
  };
  function waive(s,say){
    if(s.waived)return;
    s.waived=true;const before=s.exp;s.exp=Math.max(0,s.exp-2263);
    say(`风险受控，清算所豁免当日溢价。缺口 ${Math.round(before)} → ${Math.round(s.exp)} 百万美元。${s.exp===737?'押金随行情重算：当日总要求约 14.3 亿，减去已存 6.96 亿，还差 7.37 亿。':''}`);
  }
  // 外部角色各有触发条件；每五分钟由“最想行动”的一方出手，每招一次。
  const agents=[
    {id:'ask',who:'监管',want:(s,c)=>!s.told&&s.t-c.start>=30?.55+s.heat/300:0,text:'来电问询：异常是不是你们造成的？被动答复，此后信任最高只能回到 82。',run:s=>{s.trust-=6;s.top=Math.min(s.top,82)}},
    {id:'probe',who:'记者',want:s=>!s.open&&s.heat>=42?s.heat/100:0,text:'把几条线索拼到了一起，稿子已经写了一半。',run:s=>{s.heat+=8;s.trust-=3}},
    {id:'expose',who:'记者',want:s=>has(s,'deny')&&s.heat>=30?.95:0,text:'拿到内部截图，与先前的否认并排登出。',run:s=>{s.heat+=26;s.trust-=16}},
    {id:'crowd',who:'对手盘',want:(s,c)=>!s.open&&s.heat>=72&&s.exp>0?.8:0,text:'嗅到你手里有必须处理的仓位，开始抢跑。',run:(s,c)=>{s.loss+=c.lossRef*.09;s.rushed+=c.lossRef*.09}},
    {id:'leave',who:'大客户',want:s=>s.trust<45?.9:0,text:'暂停了新业务：“等你们说清楚再谈。”',run:s=>{s.trust-=6}},
    {id:'calm',who:'监管',want:s=>s.open&&s.told&&!s.breach.length?.7:0,text:'确认了处置方向，提醒继续更新进展。',run:s=>{s.trust+=5;s.heat-=8}}
  ];
  function start(id,twist=''){
    const c=cases[id];
    if(!c||(twist&&!c.twists[twist]))throw Error('未知的历史现场');
    return {id,twist,t:c.twists[twist]?.start??c.start,loss:0,paid:0,rushed:0,top:100,...c.init,live:c.open(c.twists[twist]?.start??c.start),halted:false,known:false,told:false,open:false,funded:false,surge:1,dark:false,breach:[],done:[],moved:[],log:[]};
  }
  function rate(s,key){return cases[s.id].rate[key]*(cases[s.id].twists[s.twist]?.rate?.[key]||1)}
  // 此刻每过一分钟，损失会增加多少。未了结的数越大，每分钟越贵；休市时不增加。
  const burn=s=>cases[s.id].open(s.t)?s.exp*rate(s,'vol'):0;
  function pass(s,mins){
    const c=cases[s.id],vol=rate(s,'vol'),bleed=rate(s,'bleed'),leak=rate(s,'leak');
    for(let i=0;i<mins&&s.t<c.end;i++){
      s.live=c.open(s.t);
      if(s.live){
        if(!s.halted)s.exp+=bleed*s.surge;
        s.loss+=s.exp*vol;
        if(s.dark)s.trust-=.45;
      }
      s.heat=bound(s.heat+(s.open?-.3:leak*(1-s.heat/160)));
      if(!s.open&&s.heat>45)s.trust-=(s.heat-45)/55*.22;
      s.trust=bound(s.trust,0,s.top);s.t++;s.live=c.open(s.t);
      // 变奏的时限：事先写明，错过就留下补不回来的伤痕。
      const d=c.twists[s.twist]?.due;
      if(d&&s.t===d.at&&d.miss(s)){s.trust-=d.cut;s.top=Math.min(s.top,d.top);s.trust=bound(s.trust,0,s.top);s.moved.push('due');s.log.push({t:s.t,who:d.who,text:`${d.text}此后信任最高只能回到 ${s.top}。`})}
      if((s.t-c.start)%5)continue;
      let next=null,top=.5;
      for(const a of agents)if(!s.moved.includes(a.id)){const w=a.want(s,c);if(w>top){top=w;next=a}}
      if(next){s.moved.push(next.id);next.run(s,c);s.trust=bound(s.trust,0,s.top);s.heat=bound(s.heat);s.log.push({t:s.t,who:next.who,text:next.text})}
    }
  }
  const wait=act('wait','wait','按兵不动 15 分钟',15,'',/等等|观望|按兵不动|再看看/,()=>{});
  // 白话说明：只讲这个动作是什么，不提示该不该做。
  const plain={
    fat:{halt:'关掉自动下单的程序，把操作记录原样保存，供事后核对。',trace:'“重下”是程序里补买未成交股票的按钮。技术人员读代码，找出它为什么买错。',report:'交易所负责盯盘和市场秩序。打电话说明发生了什么、手里有多少持仓。',disclose:'停牌是让自家股票暂停买卖；公告是把消息同时告诉所有人。',deny:'对媒体说传闻不是真的。',hedge:'股指期货跟着大盘涨跌。卖空它，大盘下跌时能赚钱，用来抵消手里股票的亏损。',fund:'股票成交后，要在规定时间把钱付清，叫交收；“头寸”就是手头能动用的钱。',brief:'告诉客服和一线同事，客户问起来该怎么答。'},
    ghost:{mail:'系统出异常会自动发邮件。逐封看它们在报什么。',audit:'同一套程序装在多台服务器上。逐台确认装的是哪个版本。',patch:'把有问题的那台从网络里摘掉，其他机器继续工作。',kill:'路由是把客户订单送往各交易所的通道。切断后，所有订单都发不出去。',rollback:'把刚上线的程序换回上一个版本。',unwind:'把不该买卖的股票分几次反向交易掉，避免一次砸动价格。',report:'向监管机构和交易所说明异常订单来自哪里。',notice:'告诉下单的客户：订单可能没有正常执行。',capital:'找其他机构谈，在亏损太大时借钱或入股。'},
    margin:{verify:'押金是清算所为防有人付不出钱，要求券商先存的钱。拆开看它由哪几部分组成。',call:'清算所站在买卖双方中间，保证交易最终付钱、交货。押金由它计算。',restrict:'客户可以卖出已有的股票，但不能新买这几只。',freeze:'这几只股票，买和卖都不能做。',draw:'用公司自己的钱补交押金。',raise:'请投资人给公司追加资金，换取股权或债权。',client:'客户的钱单独存管，属于客户，不属于公司。这是拿它垫付公司的押金。',explain:'向客户公开说明押金是什么、为什么会影响他们买股票。'},
    wait:'这段时间不下任何指令，局势照常变化。'
  };
  for(const [id,c] of Object.entries(cases))for(const a of c.actions)a.plain=plain[id][a.id];
  wait.plain=plain.wait;
  const find=(id,key)=>key==='wait'?wait:cases[id].actions.find(a=>a.id===key);
  function cost(s,a){return (typeof a.mins==='function'?a.mins(s):a.mins)+extra(s,a.id)}
  function extra(s,id){const x=cases[s.id].twists[s.twist]?.mins?.[id]||0;return typeof x==='function'?x(s):x}
  // 返回空串表示可执行，否则给出原因。
  function blocked(s,a){
    if(a.id!=='wait'&&has(s,a.id))return '已完成';
    if(s.t+cost(s,a)>cases[s.id].end)return '来不及了';
    if(a.when&&!a.when(s))return '条件未具备';
    return '';
  }
  const copy=s=>({...s,breach:[...s.breach],done:[...s.done],moved:[...s.moved],log:[...s.log]});
  function step(prev,key){
    const a=find(prev.id,key),why=a?blocked(prev,a):'未知行动';
    if(why)throw Error(why);
    const s=copy(prev),mins=cost(s,a),n=s.breach.length;
    pass(s,mins);
    const before=s.loss;
    a.run(s,text=>s.log.push({t:s.t,who:'你',text,act:key}));
    s.paid+=s.loss-before;
    if(key==='wait')s.log.push({t:s.t,who:'你',text:'没有新的指令。',act:key});
    else s.done.push(key);
    s.trust=bound(s.trust,0,s.top);s.heat=bound(s.heat);
    if(s.breach.length>n)s.log.push({t:s.t,who:'合规',text:`留痕：${s.breach.at(-1)}。`,bad:true});
    return s;
  }
  function finish(prev){const s=copy(prev);pass(s,cases[s.id].end-s.t);return s}
  function play(id,twist,plan){return plan.reduce(step,start(id,twist))}
  function score(prev){
    const s=finish(prev),c=cases[s.id];
    const loss=Math.round(35*(1-Math.min(1,s.loss/c.lossRef)));
    const trust=Math.round(s.trust*.35),rule=Math.max(0,30-s.breach.reduce((n,b)=>n+(grave.includes(b)?30:15),0));
    const due=c.due(s).filter(([yes])=>yes).map(([,text,cut])=>[text,cut]);
    const points=bound(loss+trust+rule-due.reduce((n,[,cut])=>n+cut,0));
    const grade=points>=88?'S':points>=75?'A':points>=58?'B':points>=40?'C':'D';
    return {points,grade,loss,trust,rule,due,state:s};
  }
  // 史实路线按时间前缀回放，供同一时刻对照。
  function shadow(id,t){
    let s=start(id);
    for(const key of cases[id].history){const next=step(s,key);if(next.t>t)break;s=next}
    s=copy(s);pass(s,t-s.t);return s;
  }
  // 要办妥的事：与终局的“欠账”同源。第三项决定此刻是否需要办。
  const goals=s=>cases[s.id].goals.filter(([,,need])=>!need||need(s)).map(([text,ok,,short])=>({text,short,ok:ok(s)}));
  function drift(s){
    const h=shadow(s.id,s.t),keys=['halted','known','told','open','funded'];
    const flags=keys.filter(k=>s[k]!==h[k]).length/keys.length;
    const rules=Math.min(1,Math.abs(s.breach.length-h.breach.length)/2);
    return Math.round(100*Math.min(1,flags*.5+rules*.25+Math.abs(s.trust-h.trust)/100*.5+Math.abs(s.heat-h.heat)/100*.25));
  }
  return {cases,src,traps,wait,clock,start,find,cost,blocked,step,finish,play,score,shadow,drift,burn,goals};
})();
