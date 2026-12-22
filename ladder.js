'use strict';
// 段位只改变训练任务和信息辅助，不改现金、信任、评分和业务结算规则。
const Ladder=(()=>{
  const levels=[
    {name:'见习',mode:0,skill:'钱有时差',goal:'接融资或包销至少一项，完成周五日结。',guide:'给你两日提醒、现金预测和内部线预警。可多次改一步。'},
    {name:'独立值班',mode:1,skill:'为未知留余地',goal:'同时安排融资和包销，按时付清并完成一周。',guide:'只给承诺和付款区间，周三提醒调度时点。可多次改一步。'},
    {name:'主值',mode:2,skill:'先救哪条线',goal:'完成一周，在份额差异、报盘异常、机构续签中至少解决两项。',guide:'只给截止日与后果，不再算余款。每局只可采用一次改签。'},
    {name:'当家',mode:3,skill:'独自掌班',goal:'连过两个不同随机周。每周至少接融资或包销一项，零预警、无遗留，不改签。',guide:'自己翻流水，不给资金汇总。重演仅供复盘，未达标或放弃会中断连胜。'}
  ];
  function fresh(){return {level:1,streak:0,lastSeed:null,misses:0,clue:''}}
  function objectives(rank,s,a){
    const p=a.p,ok=!a.reason&&a.day===5;
    const checks=[['完成周五日结，信任大于零',ok]];
    if(rank===3){
      const tasks=[['份额',!!(p.fund||p.fix||p.close_ta)],['报盘',!!(p.patch||p.feed||p.repair||p.close_feed)],['续签',!!p.renew&&!a.errors.length]];
      const n=tasks.filter(x=>x[1]).length;
      checks.push([tasks.map(([label,done])=>`${label}${done?'✓':'×'}`).join(' · ')+`（需 2 项，已完成 ${n} 项）`,n>=2]);
    }else if(rank===2){
      checks.push(['接受融资并完成放款',a.loan>0],['承接余股并完成付款',a.stock>0]);
    }else checks.push(['接受融资或包销',!!(p.loan||p.issue)]);
    if(rank===4)checks.push(['全周零预警',a.warnings===0],['交班无遗留',!a.errors.length]);
    return checks;
  }
  function diagnose(a,rank){
    if(a.missing)return `周二定下承销份额，周四付款时缺 ${a.missing} 万。倒查周三结束时还能按时到账的承诺。`;
    if(a.errors.includes('ta'))return '周一渠道与 TA 批次未对齐，错过周三窗口后，小林的赎回请求受阻。';
    if(a.errors.includes('feed'))return '周初的压测信号一直留到周四，积压的回报影响了客户与机构。';
    if(rank===3)return '周五机构服务能否交付，要看还有多少差错未结。';
    return '核对训练目标：拒绝所有业务也能保有现金，但不能证明你能履约。';
  }
  // 只在提交日结/正式采用改签时写入；渲染、试算和刷新不会重复晋级。
  function settle(slot){
    const {career:c,rank:r}=slot;
    if(!r||slot.passed||slot.practice||r!==c.level)return;
    const s=Duty.scenario(slot.mode,slot.seed),a=Duty.play(s,slot.plans);
    if(!a.reason&&a.day<5)return;
    if(objectives(r,s,a).every(x=>x[1])){
      if(r===4&&c.streak&&c.lastSeed===slot.seed)return;
      slot.passed=true;c.misses=0;c.clue='';
      if(r===4){c.lastSeed=slot.seed;c.streak++;if(c.streak===1)return}
      c.level++;
    }else if(!slot.missed){
      slot.missed=true;c.misses++;c.streak=0;c.lastSeed=null;c.clue=diagnose(a,r);
    }
  }
  function brief(rank,a){
    if(rank===4)return '';
    if(rank===3)return [
      '周三前核查 TA 差异；周四是回报高峰。两项都可能占用多班人手。',
      '周四前还有一次保障备线的机会。机构分析能否验收，也跟回报有关。',
      '份额错配今晚会触发投诉；执行分析要在明晚验收。',
      '积压不消除会影响交付，模板抽检延后要双倍人手。',
      '今天是销项和续签的最后窗口，尚未解决的差错会影响交付。'
    ][a.day];
    if(rank===2)return a.day===2?'次日调度最后窗口：今天预约，明天才有资金到账。': '';
    return [
      '带教：先选融资额度，看周二的现金变化。担保股票不能拿去付公司的账。',
      '带教：今天放款。周三确认余股，周四付钱。切换联合承销与全接，看余款下限。',
      '带教：周四既要收预约借款，也要付包销款。今天仍可排班，明天才到账。',
      '带教：今天支付包销款。周五持仓重估会影响损益，但不会直接增加或减少现金。',
      '带教：先查未结，再考虑续签。下周还有服务费要收、借款本息要还。'
    ][a.day];
  }
  return {levels,fresh,objectives,diagnose,settle,brief};
})();
