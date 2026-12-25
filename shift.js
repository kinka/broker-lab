'use strict';
// 五日值班的“人话层”：谁来找你、说什么、结局怎么讲、每日一局与战绩。数字一律取自 Duty，不另立规则。
const Shift=(()=>{
  const D=Duty,site='https://kinka.github.io/broker-lab/';
  const crew=[['阿诚','技术'],['周岚','新股发行'],['沈青','管金库'],['小麦','客服'],['林宁','风控与对账'],['许川','大客户']];
  // [冒泡, 说的话, 各选项 [按钮, 后果]]。后果只写引擎里确定会发生或可能发生的事。
  const talk={
    loan:()=>['老周想借 400 万','老周想借 400 万买股票，押 600 万的股票给我们。借出去的是公司自己的钱：明天走，这周回不来。',[['婉拒','他去找别家，信任 −7'],['借 300 万','明天金库 −300 万，信任 +3'],['借 400 万','明天金库 −400 万，信任 +8']]],
    fund:()=>['小林的基金少了！','小林花 5,000 元买的基金，页面上少了 4,000 份。现在就查，还是等周三统一核对？',[['等周三','要是真出了错，他会投诉'],['现在就查','信任 +6，周三不再为它操心']]],
    survey:()=>['新股会剩多少？','明天要定接不接一笔新股。卖不掉的，得我们自己掏钱买下。我先去问问买家？',[['不问了','明天只能猜'],['去摸底','明天就知道大概要付多少']]],
    patch:s=>['系统稳不稳？',s.lag?'昨晚测试，成交消息回来得慢。周四人多，可能会堵。要不要先练一遍备用线路？':'昨晚测试很平稳。周四人会多，还要不要练一遍备用线路？',[['先不练','真堵了再说'],['现在演练','周四不怕堵']]],
    issue:(s,a)=>['这笔新股接吗？',`${s.range[0]===200?'买家很积极。':s.range[0]===600?'买家在往后退。':'买家有点冷淡。'}接下来，报酬最多 200 万，下周才到账。可卖不掉的新股，周四要我们掏钱买下：全接的话，${a.p.survey?`大约 ${s.range.join('–')} 万`:'200 到 800 万都有可能'}。`,[['不接','没风险，也没报酬'],['和别家各担一半','报酬 100 万，要付的钱减半'],['全接','报酬 200 万，要付的钱全归你']]],
    reserve1:()=>['要不要先借点钱？','现在开口借，明天就到账。真到周四缺钱再借，就来不及了。这周只能借一次。',[['先不借','还能等到明天再定'],['借 100 万','周三到账，下周连利息一起还'],['借 200 万','周三到账，下周连利息一起还']]],
    reserve2:()=>['最后一次借钱机会','今天开口，明天到账，正好赶上付款。过了今天，就借不到了。',[['不借','周四只能靠库里的钱'],['借 100 万','周四到账，下周连利息一起还'],['借 200 万','周四到账，下周连利息一起还']]],
    feed:()=>['周四会不会堵？','成交消息还是回来得慢。今天补练备用线路，还来得及。',[['先不练','真堵了再说'],['今天补练','周四不怕堵']]],
    call:()=>['给客户打个电话？','客户想知道事情办到哪儿了。我安排人，一个个打过去？',[['照常通知','不花人手'],['专人回访','信任最多 +8']]],
    fix:()=>['小林真的少了！','查到了：两边系统的对照表漏了一行。今晚不补，小林就拿不回他的钱。',[['拖到周五','他会投诉，信任 −23'],['今晚补齐','信任 +2']]],
    limit:()=>['老周的抵押够吗？','行情开始晃了。老周押的股票还够不够还钱，要不要算一遍，也提前跟他说一声？',[['不算了','周五他会有意见，信任 −8'],['算一遍','周五不会有争议']]],
    pb:()=>['接个 12 万的活？','有位大客户想要一份交易报告，给 12 万，明晚交。可系统要是堵了，就交不出来。',[['不接','少挣 12 万'],['接下来','明晚交得出，下周收 12 万']]],
    repair:()=>['成交消息堵住了！','交易所说成交了，客户的屏幕上还没有。要不要现在一条条补回来？',[['留到周五','客户会投诉，信任 −26'],['今晚补齐','客户能看到真实的账']]],
    review:()=>['新股值多少钱？','我们手上那批新股，两边报价对不上。再找一处价格核对吗？',[['周五再说','留下一条差错'],['现在核对','明天少一桩事']]],
    brief:()=>['今晚开场说明会？','客户都在问钱什么时候到。安排两个人，一次讲清楚？',[['不开','不花人手'],['开一场','信任最多 +12']]],
    check:()=>['文件换格式了','明天清账要用的文件换了格式。今晚看一眼，一份人手就够；拖到明天，要两份。',[['明天再说','留下一条差错'],['今晚看完','明天少一桩事']]],
    renew:()=>['大客户谈续约','大客户今天决定，明年还用不用我们。账上要是还有差错，他会当场退回来。',[['这周不谈','少一笔 8 万'],['去谈','没差错：+8 万；有差错：信任 −12']]],
    visit:()=>['去看看老客户？','这一周事情不少。我陪客户经理上门，把账讲清楚？',[['不去了','不花人手'],['上门回访','信任最多 +8']]]
  };
  const left={ta:'小林的份额还没对上',feed:'成交消息还没补完',price:'新股估值还没核对',file:'换格式的文件还没看'};
  function ask(s,a,t){
    if(t.id.startsWith('close_')){const k=t.id.slice(6);return {tip:{ta:'小林的份额没对上',feed:'成交消息没补完',price:'新股估值没核对',file:'新文件还没看'}[k],line:`${left[k]}。今天再不处理，就要写进下周的交接单。`,opts:[['留给下周','信任 −8，还扣分'],['处理掉','差错销掉']]}}
    const [tip,line,opts]=talk[t.id](s,a);return {tip,line,opts};
  }
  // 早上第一句话。只说已经发生的事。
  function dawn(s,a){
    const p=a.p,bill=s.allot*D.share(p);
    return [
      '第一天。好几个人在等你，可今天只有 3 份人手。点一个人，听听怎么说。',
      `${p.loan?`答应老周的 ${D.amount(p,'loan')} 万，今天就要转出去。`:'老周去找别家了，钱都还在。'}今天的大事：那笔新股，接不接？`,
      p.issue?`结果出来了。卖剩的新股，周四要我们付 ${bill} 万。`:'新股没接，周四没有大账要付。',
      `${bill?`今天付款：${bill} 万。`:'今天没有大账要付。'}${s.lag&&!p.patch&&!p.feed?'可是系统堵了，客户在等消息。':''}`,
      `最后一天。${p.issue?`手上的新股比买的时候${s.move<0?`跌了 ${-s.move}%`:s.move?`涨了 ${s.move}%`:'没涨没跌'}。`:''}先把差错清掉，还是再争取一笔？`
    ][a.day];
  }
  function goals(a){
    const end=a.day===5||!!a.reason,dead=!!a.reason;
    return [
      {short:'付得出',text:'周四，该付的钱付得出去',ok:a.day>3&&!dead,bad:!!a.missing},
      {short:'有余粮',text:'每天收工，金库里不少于 200 万',ok:end&&!dead&&!a.warnings,bad:a.warnings>0},
      {short:'客户信',text:'到周五，客户信任还有 60 以上',ok:end&&!dead&&a.trust>=60,bad:end&&a.trust<60},
      {short:'账清楚',text:'周五交班，不留一条差错',ok:end&&!dead&&!a.errors.length,bad:a.day===5&&a.errors.length>0}
    ];
  }
  // 夜里的标题与配图。
  function night(s,a){
    const log=a.logs.at(-1),d=log.day,p=a.p,bill=s.allot*D.share(p),old=a.logs.at(-2)?.errors||[],fresh=k=>log.errors.includes(k)&&!old.includes(k);
    if(a.missing)return {title:`还差 ${a.missing} 万，付不出去`,text:`今天该付 ${bill} 万，库里只有 ${a.cash} 万。`,pic:['dutyPay',a.cash,bill]};
    if(a.reason)return {title:'客户都走了',text:'信任归零，没有人再把钱交给你们。',pic:['dutyCall']};
    if(d===3&&bill)return {title:`${bill} 万，付出去了`,text:log.warning?`可库里只剩 ${a.cash} 万，不到 200 万的警戒线。`:`库里还剩 ${a.cash} 万。`,pic:['dutyPay',a.cash+bill,bill]};
    if(fresh('ta'))return {title:'小林投诉了',text:'他想把钱拿回来，页面上的份额还是不对。',pic:['dutyCall']};
    if(fresh('feed'))return {title:'电话打爆了',text:'交易所说成交了，客户的屏幕上却没有。',pic:['dutyCall']};
    if(d===1&&a.loan)return {title:`${a.loan} 万，借出去了`,text:p.issue?'新股也接了。周四要付多少，明天才知道。':'这周收不回来，心里要有数。',pic:['dutyAsk',`借 ${a.loan} 万`]};
    if(d===1&&p.issue)return {title:'新股，接下了',text:'周四要付多少，明天才知道。',pic:['dutyIssue']};
    if(log.warning)return {title:`库里只剩 ${a.cash} 万`,text:'不到 200 万的警戒线，今晚记一次预警。'};
    return {title:['第一天，过去了','周二，过去了','付款日，就在明天','没有大账，平安过去','这一周，交班了'][d],text:['今天答应的事，后面几天才会来敲门。','钱都还在库里。',bill?`明天要付 ${bill} 万。库里现在有 ${a.cash} 万。`:'明天没有大账要付。','还有最后一天。',''][d]};
  }
  // 只描述这一局的打法，供玩笑与分享，不是性格测评。
  function style(s,a,plans){
    const p=a.p,min=Math.min(...a.logs.map(l=>l.cash));
    if(a.missing)return ['就差一点','钱在路上，账在眼前。'];
    if(a.reason)return ['电话没人接','事情没变少，只是不再有人来问。'];
    if(!p.loan&&!p.issue)return ['金库看门人','一分钱没少，一笔大生意也没做。'];
    if(D.score(a).grade==='S')return ['账平人安','该付的付了，该清的清了，准时下班。'];
    if(a.warnings)return ['钢丝上跳舞',`最险的一晚，库里只剩 ${min} 万。`];
    if(a.errors.length)return ['下周一定','生意做成了，差错留给了周一的自己。'];
    if(p.loan===2&&p.issue===2)return ['全都要','两边都接了，还都兜住了。'];
    if(p.repair||p.fix)return ['救火队长','火是烧起来了，也是你扑灭的。'];
    if(a.trust>=90)return ['客户自己人','他们存了你的私人电话。'];
    if(a.debt)return ['提前一步','缺钱之前，钱已经在路上了。'];
    return ['稳稳下班','没有惊险，这就是本事。'];
  }
  const tiles=a=>D.days.map((_,d)=>{
    const l=a.logs[d],old=a.logs[d-1]?.errors||[];
    if(!l)return 'gone';
    if(l.missing||!l.trust||['ta','feed'].some(k=>l.errors.includes(k)&&!old.includes(k)))return 'bad';
    return l.warning||l.delta<0?'warn':'good';
  });
  const worth=a=>a.reason?0:D.score(a).points;
  // 同一周里让电脑乱点 300 次，作为“随机值班”的参照。固定种子，谁算都一样。
  let pool={key:'',list:[]};
  function beat(s,points){
    const key=s.mode===3?`3/${s.seed}`:String(s.mode);
    if(pool.key!==key){
      let n=20130816+s.mode*7919+s.seed;const roll=k=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(k*n/4294967296)},list=[];
      for(let i=0;i<300;i++){
        let a=D.start(s);
        while(!a.reason&&a.day<5){
          const jobs=D.tasks(s,a),plan={},order=jobs.map(t=>[roll(1e6),t]).sort((x,y)=>x[0]-y[0]);
          for(const [,t] of order){plan[t.id]=roll(t.options.length);if(D.used(jobs,plan)>3)plan[t.id]=0}
          a=D.commit(s,a,plan);
        }
        list.push(worth(a));
      }
      pool={key,list};
    }
    return Math.floor(pool.list.filter(x=>x<points).length/pool.list.length*100);
  }
  // 逐一试改每个决定，找出“只改一步”收获最大的那一处。
  function turn(s,plans){
    const base=D.play(s,plans),rate=a=>(a.reason?-200:0)+D.score(a).points;let best=null;
    plans.forEach((plan,day)=>{
      const jobs=D.tasks(s,D.play(s,plans.slice(0,day)));
      for(const t of jobs)t.options.forEach((o,k)=>{
        const was=plan[t.id]||0;
        if(k===was||D.used(jobs,{...plan,[t.id]:k})>3)return;
        const r=D.replay(s,plans,day,t.id,k),gain=rate(r.state)-rate(base);
        if(gain>0&&(!best||gain>best.gain)){
          const opts=ask(s,D.play(s,plans.slice(0,day)),t).opts;
          best={day,id:t.id,k,gain,saved:!!base.reason&&!r.state.reason,who:crew[tradingFloor.jobRoom[t.id]][0],from:opts[was][0],to:opts[k][0],tip:ask(s,D.play(s,plans.slice(0,day)),t).tip};
        }
      });
    });
    return best;
  }
  // 每日一局：按北京时间的日期取种子，同一天所有人同题。
  const today=(now=Date.now())=>new Date(now+288e5).toISOString().slice(0,10).replaceAll('-','');
  const label=d=>`${+d.slice(4,6)} 月 ${+d.slice(6)} 日`;
  function seedOf(date){let h=2166136261;for(const c of 'broker'+date)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return 1+(h>>>0)%999999}
  // 链接只带题目和对方自报的分数，不带任何个人信息。
  function parse(id,now=today()){
    if(!id)return null;
    if(id==='daily')return {mode:3,seed:seedOf(now),daily:now,rival:null};
    const score=x=>x===undefined?null:+x<=100?+x:NaN;
    let m=/^(\d{8})(?:-(\d{1,3}))?$/.exec(id);
    if(m){
      const iso=`${m[1].slice(0,4)}-${m[1].slice(4,6)}-${m[1].slice(6)}`,time=Date.parse(iso);
      if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==iso||m[1]>now||m[1]<'20260101'||Number.isNaN(score(m[2])))return null;
      return {mode:3,seed:seedOf(m[1]),daily:m[1],rival:score(m[2])};
    }
    m=/^([0-3])-(\d{1,6})(?:-(\d{1,3}))?$/.exec(id);
    return m&&+m[2]>0&&!Number.isNaN(score(m[3]))?{mode:+m[1],seed:+m[2],daily:'',rival:score(m[3])}:null;
  }
  function link(slot,a){
    const end=a.reason?'':`-${D.score(a).points}`;
    return `${site}#game/${slot.daily||`${slot.mode}-${slot.seed}`}${end}`;
  }
  const emoji={good:'🟩',warn:'🟨',bad:'🟥',gone:'⬛'};
  function brag(slot,s,a){
    const [name]=style(s,a,slot.plans),g=D.score(a);
    return `今晚能平吗？${slot.daily?` ${label(slot.daily)}`:` 「${s.title}」`}
${tiles(a).map(t=>emoji[t]).join('')} ${a.reason?`倒在${D.days[a.day-1]}`:`${g.points} 分 ${g.grade} 级`}
打法「${name}」${a.reason?'':`，胜过 ${beat(s,g.points)}% 的随机值班`}
同一局，你来？ ${link(slot,a)}`;
  }
  return {crew,ask,dawn,goals,night,style,tiles,beat,turn,worth,today,label,seedOf,parse,link,brag,site};
})();
