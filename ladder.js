'use strict';
// 段位只改变训练任务和信息辅助，不改现金、信任、评分和业务结算规则。
const Ladder=(()=>{
  const levels=[
    {name:'见习',mode:0,skill:'钱有时差',goal:'至少接一笔生意（借钱给老周，或接新股），撑到周五收工。',guide:'会一直告诉你周四付完还剩多少。'},
    {name:'独立值班',mode:1,skill:'为未知留余地',goal:'借钱给老周，也接下新股，两边都按时付清。',guide:'不再替你算余款，只提醒最后的借钱时机。'},
    {name:'主值',mode:2,skill:'先救哪条线',goal:'小林的份额、堵住的系统、大客户续约，三件里办成两件。',guide:'每局只能反悔一次。'},
    {name:'当家',mode:3,skill:'独自掌班',goal:'连过两个随机周：至少接一笔生意，每晚留够 200 万，不留差错。',guide:'没有任何提示，也不能反悔。放弃会中断连胜。'}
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
  return {levels,fresh,objectives,diagnose,settle};
})();
