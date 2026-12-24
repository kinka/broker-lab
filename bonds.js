'use strict';
// 两个模式共用的同事记忆。只记“谁、因哪件事、记住了什么”，每人留最近一次现场和最近一周值班；不参与任何结算。
const Bonds=(()=>{
  const key='broker-lab-bonds-v1',cast=['阿诚','沈青','小麦','林宁'];
  // 历史现场留下的记忆，在值班夜里被想起：[今晚做对了, 今晚出了事]。
  const past={
    阿诚:{
      blind:['{x}那次，我们没看清就往回退。今天先看清了，才算没白疼。','{x}那次是手太快，这次是没顾上。两次都是屏幕先知道。'],
      found:['{x}那天，你肯停下来让我查。所以今天我也敢早点开口。','{x}那天你是让我查到底的。今天，怎么没有？']
    },
    沈青:{
      front:['{x}那次，是我催着抢在别人知道之前动手。今天这一步，早得光明正大。','{x}那次，是我催你动手，催得太早。今天这笔钱，我又开口太晚。'],
      borrow:['{x}那次动客户的钱，是我先开的口。今天提前一天去借，这才是正路。','{x}那次动客户的钱，是我先开的口。今天再难看，那句话我也没有再说。'],
      safe:['从{x}那天起我就知道，跟你说钱的事，你听得进去。','{x}那天，你把钱算得比我还清。今天我一直在等你来问我。']
    },
    小麦:{
      deny:['{x}那句否认，是我替你念的。今天说出去的都是真话，我睡得着。','{x}那句否认，我替你念过一遍。今天，又轮到我去解释了。'],
      honest:['{x}那天，你对所有人说了实话。今天也是。我开始习惯了。','{x}那天，你肯对所有人说实话。今天只是一位客户，也该有人先去说一声。'],
      silent:['{x}那天，到最后我们也没给客户一句话。今天总算有了。','{x}那天，客户到最后也没等到一句话。今天，又是这样。']
    },
    林宁:{
      client:['{x}那天动的那笔客户的钱，我还记着。今天这一页干净，我也会记着。','{x}那笔客户的钱，我记过一次。今天这一页，我照样如实写。'],
      breach:['{x}那天的留痕还在。今天没有新的，这样很好。','{x}那天的留痕还没翻过去，今天又添了一行。'],
      told:['{x}那天，是你先把电话打出去的。今天这样收尾，我不意外。','{x}那天，你会先把电话打出去。今天，怎么留到了下周？'],
      asked:['{x}那天，是监管先打来的。今天没有人需要打来。','{x}那天，我们等到监管先开口。今天这些，别再等了。']
    }
  };
  // 值班周留下的记忆，在下一次历史现场开场时说出口。不提示解法。
  const week={
    阿诚:{early:'上回值班，你让我提前把备线练了一遍。今天我也直说。',late:'上回值班，回报堵到周四我们才动手。今天，别等到那一步。',lost:'上回值班，回报积压到最后也没人来机房。今天，请你先看我一眼。'},
    沈青:{short:'上回值班，周四那笔款没付出去。那张回执，我还压在桌上。',thin:'上回值班，钱是付了，缓冲也见了底。今天，我会盯着数字。',paid:'上回值班，到期的钱一分没少。今天，还是你来？那就好。'},
    小麦:{lost:'上回值班，小林的份额，拖到投诉才有人看。今天电话响的时候，别让我一个人接。',found:'上回值班，小林的份额是你让人补齐的。那位客户后来还打来道过谢。',gone:'上回值班，客户走光了。今天，我想留住几个。'},
    林宁:{left:'上回值班，你把没结的差错带进了下周。今天的，今天写清楚。',clean:'上回值班，你交出来的账没有一条遗留。今天，我也按这个标准看。'}
  };
  // 每个案例里，谁最有话要说。
  const order={fat:['小麦','林宁','沈青','阿诚'],ghost:['阿诚','林宁','沈青','小麦'],margin:['沈青','小麦','林宁','阿诚']};
  const own=(o,k)=>!!o&&typeof k==='string'&&Object.hasOwn(o,k);
  function clean(x){
    const m={past:{},week:{}};
    for(const n of cast){
      const p=x?.past?.[n],w=x?.week?.[n];
      if(own(past[n],p?.code)&&own(History.cases,p.id))m.past[n]={code:p.code,id:p.id};
      if(own(week[n],w))m.week[n]=w;
    }
    return m;
  }
  let mem=clean(null);
  try{mem=clean(JSON.parse(localStorage.getItem(key)))}catch{}
  const keep=()=>{try{localStorage.setItem(key,JSON.stringify(mem))}catch{}};
  function fromCase(id,twist,plan){
    const s=History.finish(History.play(id,twist,plan)),did=k=>s.done.includes(k),at=plan.indexOf('rollback'),out={};
    if(!s.done.length)return out;
    const set=(n,code)=>{if(code)out[n]={code,id}};
    set('阿诚',at>=0&&!History.play(id,twist,plan.slice(0,at)).halted?'blind':s.known?'found':'');
    set('沈青',did('client')?'borrow':s.breach.includes('未公开信息下交易')?'front':s.funded&&!s.breach.length?'safe':'');
    set('小麦',did('deny')?'deny':!s.open?'silent':s.known?'honest':'');
    set('林宁',s.breach.includes('挪用客户资金')?'client':s.breach.length?'breach':s.moved.includes('ask')?'asked':s.told?'told':'');
    return out;
  }
  function fromWeek(s,a){
    const p=a.p,out={},set=(n,code)=>{if(code)out[n]=code};
    if(!a.reason&&a.day<5)return out;
    set('沈青',a.missing?'short':a.warnings?'thin':a.stock||a.loan?'paid':'');
    set('小麦',a.reason==='客户信任耗尽'?'gone':s.ta&&a.day>2?(p.fund||p.fix?'found':'lost'):'');
    set('阿诚',s.lag&&a.day>3&&!a.missing?(p.patch||p.feed?'early':p.repair?'late':'lost'):'');
    set('林宁',a.reason?'':a.errors.length?'left':'clean');
    return out;
  }
  // 今晚谁最有话说：[同事, 做对了没有, 台词]。只谈已经结算的事，不剧透后几天。
  function speaker(s,a,plan){
    const log=a.logs.at(-1),before=a.logs.at(-2)?.errors||[],fresh=id=>log.errors.includes(id)&&!before.includes(id);
    if(a.missing)return ['沈青',false,`还差 ${a.missing} 万。我把能打的电话都打了，今天的钱，今天借不到。`];
    if(a.reason)return ['小麦',false,'电话不响了。不是问题解决了，是没有人再打来。'];
    if(fresh('ta'))return ['小麦',false,'小林今天想赎回，页面上还是少一截。电话里一直在问：钱到底在不在？'];
    if(fresh('feed'))return ['阿诚',false,'交易所说成了，我们的屏幕说没成。客户信哪一个？'];
    if(a.day===5)return log.errors.length?['林宁',false,`还有 ${log.errors.length} 条没结。我写进交接单了，用的是原话。`]:['林宁',true,'没有遗留。交接单我只写了一行，好久没有这样了。'];
    if(log.warning)return ['沈青',false,`库里只剩 ${a.cash} 万。钱付得出去，可我整晚都在看这个数。`];
    if(plan.repair)return ['阿诚',true,'一条一条对回来了，没有一笔重复。早几天做，今晚就能早点走。'];
    if(plan.fix)return ['小麦',true,'小林的份额回来了。我第一时间打了电话，那头长长出了一口气。'];
    if(plan.fund)return ['小麦',true,s.ta?'还真少了一条映射。幸好今天查，小林已经看到自己的份额了。':'虚惊一场，刷新就好。可小林说，有人认真查过，感觉不一样。'];
    if(plan.patch||plan.feed)return ['阿诚',true,'备线跑通了。没人会注意到这件事，这就是最好的结果。'];
    if(plan.reserve1||plan.reserve2)return ['沈青',true,'钱约好了，明天到。提前一天开口，和当天求人，是两回事。'];
    if(plan.call||plan.brief)return ['小麦',true,'今天的电话，我都有话可答。这种日子不多。'];
    return null;
  }
  // 夜里的一句话。同一位同事每周只提一次旧事；由排班重放得出，刷新后不变。
  function night(s,plans,memory=mem){
    const at=n=>speaker(s,Duty.play(s,plans.slice(0,n)),plans[n-1]);
    const now=plans.length&&at(plans.length);if(!now)return null;
    const [name,good,line]=now,old=memory.past[name];
    let said=false;for(let n=1;n<plans.length;n++)if(at(n)?.[0]===name)said=true;
    const echo=old&&!said?past[name][old.code][good?0:1].replace('{x}',`「${History.cases[old.id].name}」`):'';
    return {name,line,echo};
  }
  function opening(id,memory=mem){
    const name=order[id].find(n=>memory.week[n]);
    return name?{name,line:week[name][memory.week[name]]}:null;
  }
  return {cast,clean,fromCase,fromWeek,night,opening,
    get known(){return cast.filter(n=>mem.past[n]||mem.week[n])},
    // 值班的事在下一次现场说过就翻篇，不逢人必提。
    afterCase(id,twist,plan){Object.assign(mem.past,fromCase(id,twist,plan));mem.week={};keep()},
    // 台词说的是“上回值班”，所以只留最近一周。
    afterWeek(s,a){const w=fromWeek(s,a);if(Object.keys(w).length){mem.week=w;keep()}},
    forget(){mem=clean(null);keep()}};
})();
