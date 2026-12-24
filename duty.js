'use strict';
// 全部为虚构教学参数。现金与头寸用整万元，损益按元；日终从剧本与行动记录重算。
const Duty=(()=>{
  const days=['周一','周二','周三','周四','周五'];
  const weeks=[
    ['暗流初现','第一班 · 资金调度','一笔担保充足的融资，撞上了一宗冷门发行。',500,-10,true,true,80],
    ['寒潮来袭','压力周 · 流动性','配售需求骤减。资金缺口可能比一笔备用额度还大。',800,-22,false,true,72],
    ['热线爆满','服务周 · 运营差错','发行询价踊跃，但上周的客诉还没平息。',200,6,true,true,48],
    ['未知来电','随机周 · 同种子可重演','询价、余股价格、回报链路和基金确认差异将重新组合。']
  ];
  function scenario(mode,seed=1){
    let [title,,description,allot,move,ta,lag,trust]=weeks[mode];
    if(mode===3){
      let n=seed;
      const roll=limit=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(limit*n/4294967296)};
      allot=200+100*roll(7);move=roll(36)-24;ta=roll(2)===1;lag=roll(2)===1;trust=50+roll(31);
    }
    const range=allot>=700?[600,800]:allot>=400?[400,600]:[200,400];
    return {mode,seed,title,description,allot,move,ta,lag,trust,range};
  }
  // 第一项为不投入人手，未指派的事件日终按此办理。
  const option=(label,cost=1)=>({label,cost});
  const skip=label=>option(label,0);
  const task=(id,dept,title,body,options,lesson)=>({id,dept,title,body,options,lesson});
  const on=(p,id)=>p[id]||0;
  const amount=(p,id)=>id==='loan'?[0,300,400][on(p,id)]:[0,100,200][on(p,id)];
  const share=p=>on(p,'issue')/2;
  function tasks(s,state){
    const {day:d,p}=state;
    const mild=s.range[0]===200;
    const reserve=()=>task('reserve'+d,'司库','锁定一笔七天拆借','仅一次机会，次日早到账。年化 3%，按 360 天单利计，下周还本付息。占用一班人手。',[skip('不预约'),option('借 100 万'),option('借 200 万')],'ops-treasury-liquidity');
    if(d===0)return [
      task('loan','信用','老周的融资额度','老周已有 600 万担保股票，想再借 400 万买股。明天放款，周内不还；年化 6%。投行提醒：周四也可能要用钱。',[skip('暂不接'),option('安排 300 万'),option('安排 400 万')],'wm-margin'),
      task('fund','零售','小林少了 4,000 份？',`小林申购了 5,000 元基金，确认日已到。${s.ta?'回执批次中间缺了一段。':'渠道提示页面缓存尚未刷新。'}今天对齐 TA 登记与渠道明细，或等周三批量核验。`,[skip('等批量核验'),option('双人核账',2)],'wm-product-sales'),
      task('survey','投行','谁会接下余股？','明天要定承销份额。让发行组先访谈机构，缩小余股规模估计范围。调查不构成认购保证。',[skip('只看公开询价'),option('派人摸底')],'ib-equity-a'),
      task('patch','技术','报盘通道升级窗口',`周四预计放量。${s.lag?'压测里已有回报延迟。':'昨晚压测平稳。'}做一次备用链路演练，可避免回报积压影响客户。`,[skip('常规监控'),option('切换演练',2)],'ops-it-infra')];
    if(d===1)return [
      task('issue','投行','5,000 万元新股发行',`${mild?'机构询价踊跃':s.range[0]===600?'多家机构撤回意向':'询价偏冷'}。全接预计周四需拿出 ${p.survey?s.range.join('–'):'200–800'} 万承接余股。周三定数。全接报酬 200 万，联合承销则报酬与风险各一半；下周收款。`,[skip('不参加'),option('联合承销'),option('全额承接',2)],'ib-equity-a'),
      reserve(),
      task('feed','技术','成交回报比委托慢','今天可以安排逐笔核验与备线保障，效果与周一演练相同。注意：不能用重新报单来解决回报延迟。',[skip('保持原配置'),option('核验备线',2)],'wm-brokerage'),
      task('call','客服','向客户同步进度','把能确认的处理状态告知客户，提升信任；不能替代业务核对，也不能承诺到账时间。',[skip('照常通知'),option('专人回访')],'wm-advisory')].filter(t=>t.id!=='feed'||!p.patch);
    if(d===2)return [
      ...(!p.reserve1?[reserve()]:[]),
      ...(!p.fund&&s.ta?[task('fix','运营','补核小林的确认文件','登记机构已确认，但销售端少一条映射。今晚前核对确认批次、补同步并复核，不重新扣款。',[skip('排到周五'),option('补齐映射',2)],'ti-custody')]:[]),
      task('limit','风控','信用合约压力复核','行情开始波动。对老周的担保资产做压力测试，核验通知渠道，减少周五争议。这不会收回融资款。',[skip('常规监测'),option('专项复核')],'ops-market-credit-risk'),
      task('pb','机构','机构的算法执行分析','私募客户要求一份成交成本分析。今天接单可获得 12 万服务费；若周四通道积压未修复，将无法如期交付。',[skip('不接加单'),option('安排分析',2)],'ti-pb-institutional')].filter(t=>t.id!=='limit'||p.loan);
    if(d===3)return [
      ...(!p.patch&&!p.feed&&s.lag?[task('repair','技术','回报队列已积压','交易所已有成交，客户端仍显示已报。核对序号、去重并回补后，才能恢复准确持仓和交付执行分析。',[skip('留待周五'),option('回补与核对',2)],'ops-clearing')]:[]),
      ...(p.issue?[task('review','交易','余股估值分歧','明日要出持仓损益，清算核算组请求第二路估值校验。漏核会留下估值差错，核验不能消除价格损益。',[skip('等周五复查'),option('双源核验')],'ti-equity-prop')]:[]),
      task('brief','客服','晚间服务专场','安排两人解释交易状态、到账时间与风险提示。可以恢复一部分信任，不能消除差错。',[skip('不加场'),option('开专场',2)],'ops-oprisk-reputation'),
      task('check','清算','夜间文件抽检','上游文件换了模板，周五清算前需要完成字段核验。今晚抽检只要一班人，明天补查要两班。',[skip('次日补查'),option('提前抽检')],'ops-clearing')];
    return [
      ...state.errors.map(id=>task('close_'+id,'运营',issues[id]+' · 复核销项','用正式回执核对明细、留痕销项。能消除遗留差错，无法追回已损失的业务机会。',[skip('记录未结'),option('派员销项',id==='file'?2:1)],id==='ta'?'wm-product-sales':'ops-clearing')),
      task('renew','机构','年度服务续签','派人核对本周执行证据并完成交付。若收盘时无遗留差错，计入 8 万服务贡献，下周到账；带差错交付会引发争议。',[skip('本周不接'),option('组织交付',2)],'ti-pb-institutional'),
      task('visit','零售','营业部回访','安排客户经理解释交收与基金确认记录。回访不改变账户余额。',[skip('不追加'),option('逐户回访')],'ops-account-kyc')];
  }
  // 白话说明：只讲业务词是什么意思，不提示该不该做。
  const plain={
    loan:'融资是客户拿股票作担保，向券商借钱再买股票。借出去的是公司自己的现金。',
    fund:'TA 是登记基金份额的系统。它发回的确认文件，要和销售页面上的份额对得上。',
    survey:'承销是帮企业卖新股。卖不完、要由券商自己买下的那部分，叫余股。',
    patch:'报盘通道负责把委托送去交易所，再把成交结果带回来。备用链路是主线出问题时走的另一条。',
    issue:'包销是答应把卖不掉的新股买下来。联合承销就是和别家各担一半。',
    reserve:'拆借是向同业短期借钱，到期还本付息。',
    feed:'委托是客户下的单；成交回报是交易所告诉你这一单成没成。',
    fix:'份额映射是两套系统之间的对照表，缺一行，客户就看不到自己的份额。',
    limit:'压力测试是假设股价大跌，看客户押的股票还够不够还钱。',
    pb:'算法执行是让程序把大单拆小慢慢买卖。客户想知道这样到底花了多少成本。',
    repair:'每条成交回报都有序号，中间缺了号，就知道少了哪几条。',
    review:'没卖出的股票也要按市价记盈亏。双源就是找两处独立的价格来对。',
    check:'清算是在收市后算清每个人该付多少钱、该收多少股票。',
    renew:'续签是客户决定下一年还要不要继续用你们的服务。'
  };
  const issues={ta:'份额差异',feed:'回报积压',price:'估值待核',file:'文件待检'};
  function start(s){return {day:0,p:{},cash:1000,trust:s.trust,loan:0,debt:0,stock:0,receivable:0,fees:0,interest:0,cost:0,mark:0,errors:[],warnings:0,missing:0,reason:'',logs:[]}}
  function news(s,a){
    const p=a.p;
    return [
      '第一天值班。老周要额度，小林在等确认。手上只有三个班次，今天的决定会占用后几天的资源。',
      `${p.loan?`今天安排放款 ${amount(p,'loan')} 万。`:'老周的额度没有批，今天不用放款。'}${p.survey?`访谈回报：余股需求预计 ${s.range.join('–')} 万。`:'投行的报价区间还很宽。'}现在决定要不要接这笔发行。`,
      `配售落定：全额包销需 ${s.allot} 万，你方周四要付 ${s.allot*share(p)} 万。${!p.fund&&s.ta?'小林的份额确有差异！':'基金确认批次已核验。'}`,
      `今天是付款日。${p.issue?'承销报酬要到下周才变成现金。':''}${s.lag&&!p.patch&&!p.feed?'交易回报延迟，客服正在等回复。':'交易链路正常。'}`,
      `最后一班。${p.issue?`余股价格相对承接价${s.move>=0?'上涨':'下跌'} ${Math.abs(s.move)}%，没有卖出。`:''}先处理遗留，还是争取新业务？`
    ][a.day];
  }
  function used(list,plan){return list.reduce((sum,t)=>sum+t.options[on(plan,t.id)].cost,0)}
  function commit(s,a,plan){
    if(a.reason||a.day>=5)throw Error('本周已结束');
    const list=tasks(s,a),d=a.day;
    if(!plan||Array.isArray(plan)||typeof plan!=='object'||Object.entries(plan).some(([id,k])=>!Number.isInteger(k)||!list.find(t=>t.id===id)?.options[k])||used(list,plan)>3)throw Error('不可用的排班');
    const p={...a.p,...plan},b={...a,p,day:d+1,errors:[...a.errors]};
    const events=[],trustEvents=[];
    function trust(delta,text){
      const before=b.trust;
      b.trust=Math.min(100,Math.max(0,b.trust+delta));
      if(b.trust!==before)trustEvents.push({change:b.trust-before,text});
      events.push(text);
    }
    function earn(x){b.receivable+=x;b.fees+=x*10000}
    if(d===0){
      if(p.loan)trust(p.loan===2?8:3,`信用组确认明天放款 ${amount(p,'loan')} 万。今天现金不动。`);
      else trust(-7,'老周未获得额度，转向别家。');
      if(p.fund)trust(6,s.ta?'定位到一条遗漏映射，复核后小林的 4,000 份恢复显示。':'TA 与渠道一致，刷新后小林看到了份额。');
      if(p.survey)events.push(`机构反馈：按全额承销预计需 ${s.range.join('–')} 万。`);
      if(p.patch)events.push('备用链路演练完成，周四已有回报保障。');
    }
    if(d===1){
      b.loan=amount(p,'loan');b.cash-=b.loan;
      if(b.loan)events.push(`放款 −${b.loan} 万，形成等额融出本金。担保比例示意：(${600} + ${b.loan}) ÷ ${b.loan} = ${((600+b.loan)/b.loan*100).toFixed(1)}%，担保物不是券商现金。`);
      events.push(p.issue?`登记 ${(share(p)*100)}% 包销承诺，周三确定实际付款额，尚无承销款入账。`:'未承销，不承担余股，也没有承销报酬。');
      if(p.feed)events.push('完成备线核验，周四有回报保障。');
      if(p.call)trust(8,'专人回访已完成，客户理解了处理进度。');
    }
    const draw=amount(p,'reserve'+(d-1));
    if(draw){b.cash+=draw;b.debt+=draw;events.push(`昨天预约的 ${draw} 万已到账，等额增加负债。`)}
    if(p['reserve'+d])events.push(`已约定次日借入 ${amount(p,'reserve'+d)} 万，今天不可用。`);
    if(d===2){
      events.push(`余股分摊：${s.allot} × ${share(p)*100}% = ${s.allot*share(p)} 万，周四交款。`);
      if(s.ta&&!p.fund){if(p.fix)trust(2,'复核并修正份额映射，未重复扣款。');else {b.errors.push('ta');trust(-23,'周一未核对，今天也未补齐。小林赎回受阻并投诉。')}}
      if(p.limit)events.push('信用组已完成压力复核和客户提示。');
      if(p.pb)events.push('接下执行分析任务，明晚验收。');
    }
    if(d===3){
      const bill=s.allot*share(p);
      if(bill>b.cash){b.missing=bill-b.cash;b.reason='到期支付失败';events.push(`周四应付 ${bill} 万，缺 ${b.missing} 万。全额支付失败，未入余股和报酬。`)}
      else if(bill){b.cash-=bill;b.stock=bill;earn(200*share(p));events.push(`包销付款 −${bill} 万，取得等额余股。承销费 ${200*share(p)} 万记应收，现金尚未增加。`)}
      if(!b.reason){
        if(s.lag&&!p.patch&&!p.feed&&!p.repair){b.errors.push('feed');trust(-26,'周初未做备线，回报积压未修复，交易状态不明引发投诉。')}
        else events.push(p.repair?'核对序号并补回缺失回报，没有重复报单。':'交易回报已完整入账。');
        if(p.pb){if(b.errors.includes('feed'))trust(-8,'回报不全，机构未验收，丢失 12 万服务报酬。');else{earn(12);events.push('执行分析通过验收，新增应收 12 万。')}}
        if(bill&&!p.review)b.errors.push('price');
        if(!p.check)b.errors.push('file');
        if(p.brief&&b.trust>0)trust(12,'服务专场改善了沟通，但不修改账本。');
      }
    }
    if(d===4){
      b.mark=b.stock*s.move*100;
      if(b.stock)events.push(`余股 ${b.stock} 万 × ${s.move}% = ${b.mark/10000} 万估值损益。未卖出，不进现金。`);
      b.errors=b.errors.filter(id=>{if(!p['close_'+id])return true;events.push(`${issues[id]}已销项。`);return false});
      if(p.visit)trust(8,'回访完成，客户收到业务凭证说明。');
      if(b.loan&&!p.limit)trust(-8,'缺少周三的专项沟通，老周对担保品估值提出异议。');
      if(p.renew){if(b.errors.length)trust(-12,'遗留差错未清，续签交付被退回。');else{earn(8);events.push('服务续签验收成功，新增应收 8 万。')}}
      if(b.errors.length)trust(-8*b.errors.length,`带入下周：${b.errors.map(id=>issues[id]).join('、')}。`);
    }
    // 统一在期末按实际占用天数累计单利，保留到元；到账日计息。
    b.interest=Math.round(b.loan*10000*.06*d/360);
    b.cost=Math.round(b.debt*10000*.03*(d-(p.reserve1?1:2))/360)||0;
    if(b.cash<200&&!b.reason){b.warnings++;events.push(`日终低于内部线 ${200-b.cash} 万，记一次预警。到期款已付，不是违约。`)}
    if(!b.trust&&!b.reason)b.reason='客户信任耗尽';
    if(!events.length)events.push('没有新增现金收付，存量业务继续计息。');
    b.logs=[...a.logs,{day:d,opening:a.cash,cash:b.cash,events,trustEvents,trust:b.trust,delta:b.trust-a.trust,errors:[...b.errors],contribution:profit(b),warning:b.cash<200&&!b.missing,missing:b.missing}];
    return b;
  }
  function profit(a){return a.fees+a.interest-a.cost+a.mark}
  function score(a){
    const business=Math.min(40,Math.max(0,Math.round(profit(a)/40000)));
    const service=Math.round(a.trust*.35),control=Math.max(0,25-a.warnings*9-a.errors.length*7-(a.missing?25:0));
    const points=business+service+control;
    const grade=a.reason?'未通关':a.day<5?'未完局':points>=90?'S':points>=76?'A':points>=60?'B':'C';
    return {business,service,control,points,grade};
  }
  function play(s,plans){return plans.reduce((a,plan)=>commit(s,a,plan),start(s))}
  // 将原剧本中仍然合法的后续行动逐日重放，不自动替玩家补做新任务。
  function replay(s,plans,day,id,k){
    let a=start(s);const skipped=[],next=[];
    for(let d=0;d<plans.length;d++){
      if(a.reason){skipped.push(`${days[d]}起因提前结束，未执行后续行动`);break}
      const plan={...plans[d]},list=tasks(s,a);
      if(d===day)plan[id]=k;
      const old=tasks(s,play(s,plans.slice(0,d)));
      for(const t of list)if(!old.some(x=>x.id===t.id))skipped.push(`${days[d]}新增「${t.title}」，按“${t.options[0].label}”处理。`);
      for(const key of Object.keys(plan))if(!list.some(t=>t.id===key)){
        if(plan[key])skipped.push(`${days[d]}：${old.find(t=>t.id===key).title}已不适用`);
        delete plan[key];
      }
      a=commit(s,a,plan);next.push(plan);
    }
    return {state:a,plans:next,skipped};
  }
  return {plain:id=>plain[id.replace(/\d+$/,'')]||'',weeks,days,scenario,issues,start,tasks,news,commit,used,amount,share,profit,score,play,replay};
})();
