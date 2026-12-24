'use strict';
// 本地 AI：搜索、习惯建模、出题与指令理解。无网络、无密钥；所有数字都来自 History 引擎。
const Echo=(()=>{
  const H=History;
  const tags={stop:'止血',trace:'查因',tell:'上报',open:'公开',hush:'掩饰',hedge:'降险',fund:'筹资',care:'安抚'};
  const usable=s=>H.cases[s.id].actions.filter(a=>!H.blocked(s,a));
  // 按“已完成行动的集合”做动态规划，每个集合保留得分最高的几条次序。等待不参与搜索。
  function solve(from,keep=2){
    let layer=[{s:from,path:[]}],best={points:H.score(from).points,path:[]};
    while(layer.length){
      const bins=new Map();
      for(const {s,path} of layer)for(const a of usable(s)){
        const next=H.step(s,a.id),points=H.score(next).points,item={s:next,path:[...path,a.id],points};
        if(points>best.points)best={points,path:item.path};
        const key=next.done.toSorted().join(),bin=bins.get(key)||[];
        bin.push(item);bin.sort((x,y)=>y.points-x.points||x.s.t-y.s.t);bin.length=Math.min(bin.length,keep);bins.set(key,bin);
      }
      layer=[...bins.values()].flat();
    }
    return best;
  }
  // 每一步之后还能达到的最好成绩；落差就是这一步的代价。
  function review(id,twist,plan){
    let s=H.start(id,twist),top=solve(s);
    const line=[{t:s.t,best:top.points}],moves=[];
    for(const key of plan){
      const next=H.step(s,key),after=solve(next);
      moves.push({key,t:s.t,done:next.t,best:after.points,lost:Math.max(0,top.points-after.points),better:top.path[0]||''});
      line.push({t:next.t,best:after.points});s=next;top=after;
    }
    const final=H.score(s);
    if(top.points>final.points)line.push({t:H.cases[id].end,best:final.points});
    const worst=[...moves].sort((a,b)=>b.lost-a.lost)[0];
    return {line,moves,final,worst:worst?.lost>=3?worst:null,left:top.points-final.points,missed:top.path};
  }
  // 转折处另一条路怎么走：每步完成的时刻，以及那条路上不会发生的事。
  function detour(id,twist,plan,at){
    let s=H.play(id,twist,plan.slice(0,at));
    const steps=solve(s).path.map(key=>{s=H.step(s,key);return {key,t:s.t}});
    const mine=H.finish(H.play(id,twist,plan)),other=H.finish(s);
    const spared=mine.log.filter(l=>!l.act&&!l.bad&&!/确认了处置方向/.test(l.text)&&!other.log.some(o=>o.text===l.text)).map(l=>({t:l.t,who:l.who}));
    return {steps,spared};
  }
  // 分数从哪来：全部由引擎状态拆出。floor 是搜索到的最优次序在同一项上的得分，
  // shortcut 是“不守规矩”的那条近路，走上去之后最多还能得几分。
  const shortcut={fat:'hedge',margin:'client'};
  function ledger(id,twist,plan){
    const f=H.score(H.play(id,twist,plan)),s=f.state,top=H.score(H.play(id,twist,solve(H.start(id,twist)).path));
    const dips=plan.map((key,i)=>{
      const a=H.play(id,twist,plan.slice(0,i)),b=H.step(a,key);
      return {key,t:b.t,by:b.trust-a.trust,who:b.log.slice(a.log.length).filter(l=>!l.act&&!l.bad).map(l=>l.who)};
    }).filter(x=>x.by<=-1.5).sort((a,b)=>a.by-b.by).slice(0,2);
    let lure=null;const k=shortcut[id];
    if(k&&!s.breach.length){
      const from=H.step(H.start(id,twist),k),end=H.score(H.play(id,twist,[k,...solve(from).path]));
      lure={key:k,loss:end.loss,rule:end.rule,points:end.points};
    }
    return {score:f,top,time:s.loss-s.paid-s.rushed,paid:s.paid,rushed:s.rushed,dips,lure};
  }
  const blank=()=>({runs:0,first:{},traps:{},heeded:{},ignored:{}});
  // 只记行动类别的先后与是否采纳同事意见，不记文字。
  function learn(profile,id,plan){
    const p={...profile,runs:profile.runs+1,first:{...profile.first},traps:{...profile.traps}};
    for(const k of plan)if(H.traps.includes(k))p.traps[k]=(p.traps[k]||0)+1;
    const order=[...new Set(plan.filter(k=>k!=='wait').map(k=>H.find(id,k).tag))];
    for(const tag of Object.keys(tags)){
      const i=order.indexOf(tag),v=i<0?0:1/(i+1),old=p.first[tag]??v;
      p.first[tag]=Math.round((old*.6+v*.4)*1000)/1000;
    }
    return p;
  }
  function dice(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
  // 用玩家的习惯掷出一局：越常抢先做的类别越可能先选；没做过的类别和没踩过的坑不替他做。
  function mimic(profile,id,twist,seed){
    const roll=dice(seed);let s=H.start(id,twist);
    for(;;){
      const list=usable(s).filter(a=>H.traps.includes(a.id)?profile.traps[a.id]:(profile.first[a.tag]??1)>=.05);if(!list.length)break;
      const w=list.map(a=>Math.exp(4*(profile.first[a.tag]??.2)));
      let x=roll()*w.reduce((a,b)=>a+b,0),i=0;
      while(i<w.length-1&&(x-=w[i])>0)i++;
      s=H.step(s,list[i].id);
    }
    return H.score(s).points;
  }
  // 导演：在保证有路可走的前提下，挑一个最能考到此人习惯的变奏。
  function direct(profile,id){
    if(!profile.runs)return {twist:'',why:'第一次到场，按史实开局。导演会记住你先做什么、后做什么。'};
    const twists=H.cases[id].twists;
    const options=Object.keys(twists).map(twist=>{
      const best=solve(H.start(id,twist)).points,tag=twists[twist].tag,lead=profile.first[tag]??0;
      let sum=0;for(let i=1;i<=16;i++)sum+=mimic(profile,id,twist,i*7919);
      const habit=Math.round(sum/16);
      // 失分空间为主，越陌生的环节再加权；理由与所选变奏必须说同一件事。
      return {twist,best,habit,tag,lead,pull:best-habit+20*(1-lead)};
    }).filter(x=>x.best>=75).sort((a,b)=>b.pull-a.pull);
    const pick=options[0];
    if(!pick)return {twist:'',why:'这一局没有公平的变奏，按史实开局。'};
    const label=`「${tags[pick.tag]}」`;
    const read=pick.lead<.05?`你几乎从不${label}`:pick.lead<.4?`你总把${label}往后放`:`你一向抢着${label}`;
    return {...pick,why:`看过你 ${profile.runs} 局，${read}，所以这次偏在这里加码。照老习惯打，预计约 ${pick.habit} 分；${pick.habit>=75?'这次别只求稳。':'换个打法，75 分以上是走得到的。'}`};
  }
  // 同事各有立场，会争，也会错。他们看不到搜索结果。
  const cast=[
    {name:'阿诚',post:'技术',bias:{stop:2.6,trace:3}},
    {name:'沈青',post:'司库',bias:{hedge:3,fund:2.5}},
    {name:'林宁',post:'合规',bias:{tell:2.8,open:3,trace:1}},
    {name:'小麦',post:'客服',bias:{hush:2.2,care:2.6,open:1.6}}
  ];
  // 局势已经变了，就不再提的建议。
  const panic=s=>s.id==='margin'&&!s.done.length&&s.log.filter(l=>l.act==='wait').length<2;
  function moot(s,id){
    if(id==='client')return true;
    // 听进去了，就改主意：原因查明后不再劝人否认；清算所开口后不再要求全停；只坏一台且没出错单，就先不借钱。
    if(id==='deny')return s.known||s.told;
    if(id==='freeze')return s.told||s.open;
    if(s.id==='ghost'&&id==='capital'&&s.known&&!s.exp&&!s.loss)return true;
    if(s.id==='ghost'&&(id==='rollback'||id==='mail'))return s.known;
    if(s.id==='ghost'&&id==='capital')return s.halted&&s.loss<=100&&s.exp<=1000;
    if(s.id==='margin'&&id==='verify')return !!s.waived||s.exp===0;
    return false;
  }
  // 监管通常在出事约半小时后来电。只有现在动手还赶得上时，林宁才提醒。
  const callBy=s=>H.cases[s.id].start+30;
  function forewarn(s){
    const a=H.cases[s.id].actions.find(a=>a.tag==='tell'),begun=s.id!=='ghost'||s.exp>0||s.loss>0;
    return !s.told&&begun&&s.t>=callBy(s)-20&&!H.blocked(s,a)&&s.t+H.cost(s,a)<callBy(s);
  }
  function council(s){
    const used=new Set(),out=[];
    for(const c of cast){
      const heat=s.heat/100;
      const [top]=usable(s).filter(a=>c.bias[a.tag]&&!used.has(a.id)&&!moot(s,a.id)).map(a=>[
        c.bias[a.tag]+(a.tag==='hush'?heat*2-(s.open?3:0):a.tag==='open'?heat+(s.known?1:0):a.tag==='care'?(s.open?1:-1):a.tag==='stop'&&s.exp>0&&!s.halted?1:a.id==='rollback'&&s.exp>0&&!s.halted&&!s.clue?.8:a.tag==='tell'&&forewarn(s)?2.5:0)-H.cost(s,a)/80,a
      ]).sort((x,y)=>y[0]-x[0]);
      if(!top)continue;
      used.add(top[1].id);out.push({name:c.name,post:c.post,act:top[1].id,line:top[1].pitch,retort:'',to:''});
    }
    // 被三十亿逼到墙角的人，会动不该动的念头。只在开场最慌的时候；你一动手做正事，就自己收回。
    const purse=out.find(v=>v.name==='沈青');
    if(purse&&panic(s))Object.assign(purse,{act:'client',line:H.find(s.id,'client').pitch});
    // 意见相冲时当面顶回去，而不是各说各话。
    const by=n=>out.find(v=>v.name===n),lin=by('林宁'),mai=by('小麦'),shen=by('沈青');
    const snap=(v,to,retort)=>Object.assign(v,{to,retort});
    if(!s.open&&shen?.act==='hedge'&&lin)snap(lin,'沈青','沈青，公众还蒙在鼓里，我们先动手，那叫什么？');
    else if(mai?.act==='deny'&&lin)snap(lin,'小麦','小麦，没核实过的话，一个字都别说。');
    else if(shen?.act==='client'&&lin)snap(lin,'沈青','沈青，那不是我们的钱。这句话我只当没听见一次。');
    if(!s.open&&shen?.act==='restrict'&&mai)snap(mai,'沈青','沈青，关门之前，总得告诉人家为什么。');
    if(lin&&H.find(s.id,lin.act).tag==='tell'&&forewarn(s))lin.line=s.id==='margin'?`清算所和监管都在看这笔缺口。${H.clock(callBy(s))} 前我们不打过去，他们就会打过来。`:`照我的经验，监管 ${H.clock(callBy(s))} 前后就会打来。我们先打，叫报告；等他们打，叫答复。`;
    if(lin?.act==='report'&&s.moved.includes('ask'))lin.line='他们已经先打来了。现在补上完整的经过，总好过等第二通。';
    if(mai?.act==='brief'&&!s.open&&s.done.includes('deny'))mai.line='我们刚说了“没有这回事”，一线现在该怎么答？你得给个说法。';
    const cheng=by('阿诚');
    if(s.known&&cheng?.act==='kill')cheng.line='第八台还挂在线上。来不及摘，就先把总闸拉了。';
    // 骑士案开盘之前，还没有错单，也没有客户单子在走。
    if(s.id==='ghost'&&!s.live){
      if(lin?.act==='notice')lin.line='还没出事，我知道。可系统一直在报错，该先提醒客户备好别的通道。';
      if(shen?.act==='capital')shen.line='现在账上是干净的。万一开盘出事，该打给谁借钱，我想先问好。';
    }
    if(s.id==='ghost'&&did(s,'patch'))for(const v of [lin,mai])if(v?.act==='notice')v.line='单子又能走了。可刚才受影响的那些客户，还没有人告诉他们。';
    if(shen?.act==='raise'&&s.waived)shen.line='今天这关过了，明天的押金还没着落。现在打电话，钱也许明天到。';
    if(s.open&&s.id==='fat'&&cheng?.act==='trace')cheng.line='公告里写的是“成因待查”。给我几分钟看代码，把这半句补上。';
    if(shen?.act==='draw'&&s.waived)shen.line='数字谈下来了。剩下这些，自有资金付得起。';
    if(s.open&&shen?.act==='hedge')Object.assign(shen,{line:'公告已经发了，林宁，现在总可以动手了吧？',answer:{name:'林宁',line:'可以。公众知道的，已经和我们一样多了。照流程下单，时间我来记。'}});
    return out;
  }
  // 同一条建议第二、第三次开口时，换一种说法；{n} 是距第一次开口的分钟数。
  const again={
    stop:['{n} 分钟前我就提过。现在动手，还来得及。','我的手就放在开关上，等你一句话。'],
    trace:['还是没人说得清原因。再拖下去，说什么都是猜。','给我几分钟就够，别的先放一放。'],
    tell:['号码我已经拨了一半，就差你点头。','这通电话，迟一分钟都不一样。'],
    open:['又过了 {n} 分钟，外面还没等到我们一句准话。','稿子就在我手里，随时能发。'],
    hush:['外面又问了一轮。真的什么都不说？','我只是想让电话停一会儿……'],
    hedge:['{n} 分钟了，风险还在那儿。','我不催第三遍。数字会替我催。'],
    fund:['钱不会自己到账，越晚开口越难。','账我算了两遍，结论一样。'],
    care:['客户都看到公告了，一线同事还各说各的。','他们不怕坏消息，怕没有消息。'],
    client:['开盘前就还回去。……我知道这话不好听。']
  };
  // 收尾的话只说一次；若你一直在忙别人的正事，就体谅地排着。
  const rest={阿诚:'最后说一遍，听不听由你。',沈青:'数字都在桌上了，我不再念。',小麦:'……算了，我先接电话。',林宁:'我说过几次，几点说的，都有记录。'};
  const queue={阿诚:'你先忙那边，我这件排着。',沈青:'先紧着要命的办，我这边留着单子。',小麦:'你忙，我先替你挡一会儿电话。',林宁:'按你的次序来，我这件还开着。'};
  // 你刚做完一件事，还在坚持原来主张的人，会接着这件事往下说。
  const heard={
    fat:{
      halt:{'沈青.hedge':'程序停了，可已经买进来的那些，还在我们手里。','林宁.disclose':'停下来是对的。可停了什么、为什么停，外面还不知道。','小麦.deny':'阿诚那边停了，我这边的电话可没停。真的什么都不说？','沈青.fund':'停得住程序，停不住明天的付款。','小麦.brief':'程序停了。那我能跟一线说，已经停了吗？','林宁.report':'日志封好了，正好照着它跟交易所说。'},
      trace:{'沈青.hedge':'原因找到了，可敞口不会因此变小。','林宁.disclose':'原因有了，公告就不用写“待核实”。稿子我改好了。','阿诚.halt':'原因我找到了，可那个程序还开着。让我先把它停掉。','小麦.brief':'原因我听懂了。给我一句一线也能听懂的。','沈青.fund':'原因归原因，明天要付的钱一分不会少。'},
      report:{'沈青.hedge':'交易所知道了，可我这边的数字也不等人。','林宁.disclose':'交易所已经知道了。还蒙在鼓里的，只剩拿真金白银买卖的人。','阿诚.halt':'电话打完了，程序还开着。他们下一句就会问这个。','阿诚.trace':'交易所一定会追问原因。给我几分钟，别让你答不上来。','小麦.brief':'交易所都知道了，一线还在看着新闻猜。','沈青.fund':'交易所那边说过了，付款那边也得有个着落。'},
      disclose:{'阿诚.halt':'公告发了，程序可还开着。再错一次，就不是一份公告说得清的了。','沈青.fund':'公告里写了买了多少，明天就有人来收多少钱。','林宁.report':'公告出去了。交易所不该是从公告里才知道。','阿诚.trace':'公告发了，可那半句“待查”还空着。让我去补上。'},
      fund:{'林宁.disclose':'交钱的事有着落了，该交代的事还没有。','小麦.brief':'钱的事定了？那一线也该有一句准话了。','沈青.hedge':'钱备好了，可手里的风险还是那么多。','阿诚.halt':'你在忙钱的事，可那个程序还开着。'},
      brief:{'沈青.fund':'口径齐了。明天要付的钱，还差一步。','林宁.disclose':'自己人有说法了，市场还没有。','阿诚.halt':'大家都知道怎么说了，可程序还开着。','沈青.hedge':'话统一了，仓位还在那儿。'},
      hedge:{'林宁.disclose':'仓位动过了，公告还没有。这中间的每一分钟，都要解释。','阿诚.halt':'一边对冲，一边程序还开着？先让我把它停掉。','沈青.fund':'风险降了，可买进来的那些，明天还是要付钱。','小麦.brief':'有人问我，我们是不是在卖。我该怎么答？'},
      deny:{'林宁.disclose':'话已经说出去了。越早更正，越像是弄错，而不是骗人。','沈青.hedge':'话说完了，仓位可没变。','阿诚.halt':'话说出去了，程序还开着。先让我停掉它。'}
    },
    ghost:{
      mail:{'林宁.notice':'邮件说的是真事。这件事，也该让客户知道一声。','沈青.capital':'同一个错报了那么多遍……借钱的电话，我还是想先问好。'},
      audit:{'林宁.notice':'知道是哪台了。可万一来不及摘，客户得有第二条路。','沈青.unwind':'查清楚了？那账上这些不该有的，也该动手了。'},
      kill:{'林宁.notice':'单子停了，客户那头什么解释也看不到。得有人告诉他们。','阿诚.audit':'停下来了，正好。现在可以一台一台查清楚。','阿诚.mail':'停下来了，正好把那些邮件看完。'},
      patch:{'沈青.unwind':'错单不再来了。可已经成交的那些，还挂在我们账上。'},
      report:{'沈青.unwind':'监管知道了。仓位还在，每一分钟都在变。','林宁.notice':'监管知道了，客户还不知道。这个次序，他们迟早会问。','阿诚.patch':'电话打完了。第八台还没摘，让我去。','阿诚.mail':'监管会问我们什么时候知道的。那些邮件，得先看一眼。'},
      unwind:{'林宁.notice':'仓位降下来，是替我们自己办的。现在该轮到客户了。','林宁.report':'仓位处理了。可它是怎么来的，还没有人说明。','阿诚.patch':'仓位的事放一放，客户的单子还堵着。'},
      notice:{'林宁.report':'客户都知道了。监管不该是从客户那里听说。','沈青.unwind':'客户那边说清了，我这边的仓位还没动。','阿诚.patch':'通知发了。第八台还没摘，让我去。','阿诚.kill':'通知归通知，源头还没断。'}
    },
    margin:{
      verify:{'阿诚.freeze':'账单我也看了。可只要买单还在进来，数字就还会涨。','林宁.explain':'我们自己看懂了，也该让客户看懂。','沈青.draw':'账单清楚了。该付的这部分，我现在就能付。'},
      call:{'沈青.restrict':'清算所把话说明白了：先降风险。这一步，就是降风险。','林宁.explain':'等会儿真要限制买入，客户得先知道为什么。','阿诚.verify':'谈是谈了，可账单我们自己还没拆明白。'},
      explain:{'沈青.restrict':'外面有底了。现在关这扇门，他们至少知道原因。','林宁.call':'客户那边说清了。清算所那边，还在等我们开口。','阿诚.verify':'话说出去了，可我们自己还没把账单拆明白。'},
      restrict:{'林宁.explain':'门关了一半，外面只看见关门的人。得有人说为什么。','林宁.call':'买入停了，这就是方案。现在可以去谈了。','沈青.draw':'风险停住了。剩下的，用自己的钱付。'},
      freeze:{'林宁.explain':'全停了，想卖的人也锁在里面。现在更得说清楚。','林宁.call':'交易停了，可清算所还没听我们说过一句话。'},
      draw:{'沈青.restrict':'能付的付了。剩下的，得靠把风险降下来。','林宁.explain':'钱付了，可客户还在猜。','林宁.call':'付了一部分，剩下的得靠谈。','阿诚.freeze':'钱付了一笔，可买单还在进来。'},
      raise:{'沈青.restrict':'投资人的钱今早到不了。能马上做的，还是这一步。','林宁.explain':'投资人都听过解释了，客户还没有。','沈青.draw':'以后的钱在谈了，今天的还没付。','阿诚.freeze':'投资人还在想，买单可没停。'},
      client:{'林宁.explain':'钱动了，更要说。瞒得越久，越没法说。'}
    }
  };
  // 每类催促的话只属于一个人；别人催同类的事，用自己的说法。
  const voice={stop:'阿诚',trace:'阿诚',tell:'林宁',open:'林宁',hush:'小麦',care:'小麦',hedge:'沈青',fund:'沈青'};
  // 别人先提过的事，换个人接手时不照念原话，而是用自己的口气附和。
  const second={阿诚:'{x}刚才提的“{y}”，我也觉得该办了。',沈青:'{x}提的“{y}”，我算过，值得先办。',小麦:'{x}刚才提的“{y}”，别漏了这件。',林宁:'{x}提的“{y}”，我没有异议，请尽快。'};
  // 交情只在开场提一次，而且只由感受最深的那个人提。
  const cold={阿诚:'我的话你不常听，这次我还是先说。',沈青:'你不太采纳我的数，我照样算给你看。',小麦:'我知道我说话分量轻，可电话是我在接。',林宁:'我的意见你常常略过，我照样会记下来。'};
  const warm={阿诚:'老规矩，我直说。',沈青:'你信我的数，我就不绕弯子。',小麦:'你愿意听，我就敢说。',林宁:'你听得进去，那我说重一点。'};
  function regard(profile,voices){
    const [top]=voices.map(({name})=>{const yes=profile.heeded[name]||0,all=yes+(profile.ignored[name]||0),r=yes/all;return {name,all,r,far:all<8?0:r<.15?.15-r:r>.4?r-.4:0}}).filter(x=>x.far>0).sort((a,b)=>b.far-a.far);
    return top?{name:top.name,line:(top.r<.15?cold:warm)[top.name]}:null;
  }
  // 开局时定下每个人的耐心：同一条建议最多白说几遍。平时常被采纳的人更愿意多说一遍。
  function patience(profile){
    return Object.fromEntries(cast.map(({name})=>{
      const yes=profile.heeded[name]||0,all=yes+(profile.ignored[name]||0);
      return [name,all<8?3:yes/all>=.4?4:yes/all<.12?2:3];
    }));
  }
  // 此刻每位同事实际说出口的话。同一条建议连着白说到耐心用尽就沉默：干等着最伤人，算三分；
  // 自己另有主张算两分；先听了别人只算一分。换了新判断，或被你问过，就会重新开口。
  function table(id,twist,plan,{limits={},asks={},profile}={}){
    const said=[],at=[];let s=H.start(id,twist);
    for(let i=0;i<=plan.length;i++){said.push(council(s));at.push(s.t);if(i<plan.length)s=H.step(s,plan[i])}
    const now=said.at(-1),last=plan.length,tone=!last&&profile?regard(profile,now):null;
    const held=(v,i)=>said[i].some(o=>o.name===v.name&&o.act===v.act&&o.line===v.line);
    const list=now.map(v=>{
      let hurt=0;
      // 说过几遍按整局算，中间插了别的话也不重念开场白；伤不伤心只看眼下连着几遍。
      const told=[];for(let i=asks[v.name]??0;i<last;i++)if(held(v,i))told.push(i);
      const n=told.length;
      for(let i=last-1;i>=(asks[v.name]??0)&&held(v,i);i--){hurt+=plan[i]==='wait'?3:said[i].some(o=>o.act===plan[i])?1:2}
      const lines=again[v.act]||again[H.find(id,v.act).tag];
      // 休市时没法下单，催也只能催准备。
      const mine=said.findIndex(l=>l.some(o=>o.name===v.name&&o.act===v.act)),from=said.slice(0,mine).flat().find(o=>o.act===v.act);
      const nod2=(from||n&&voice[H.find(id,v.act).tag]!==v.name)&&v.act!=='client'&&(n||mine<last?(n===2?rest:queue)[v.name]:second[v.name].replace('{x}',from.name).replace('{y}',H.find(id,v.act).name));
      const calm=n&&s.id==='ghost'&&!s.live&&({notice:['快开盘了。提醒一句的事，不用等出事。','提醒的稿子写好了，就等你点头。'],capital:['电话号码我理出来了，要不要先打个招呼？','我不催。名单放你桌上。']})[v.act]?.[n-1];
      const soon=n===1&&H.find(id,v.act).tag==='tell'&&forewarn(s)&&`离 ${H.clock(callBy(s))} 不远了。号码我已经拨了一半，就差你点头。`;
      const reply=n&&heard[s.id][plan[last-1]]?.[`${v.name}.${v.act}`];
      const shut=soon||(v.act!=='hedge'||s.live?reply:'')||nod2||calm||n&&v.act==='hedge'&&!s.live&&['现在休市，单子我先写好。开盘第一分钟就能下。','单子写好了，就等开盘。'][n-1];
      const line=shut||(!n?v.line:(lines[n-1]||(v.act==='client'?lines.at(-1):(n===3?rest:queue)[v.name])).replace('{n}',at[last]-at[told[0]]));
      // 同一句反驳整局只说一遍。
      const stale=said.slice(0,-1).flat().some(o=>o.name===v.name&&o.retort===v.retort);
      return {...v,said:n,answer:n?null:v.answer,fresh:!n,quiet:hurt>=(limits[v.name]??3)*3,line:(tone?.name===v.name?tone.line:'')+(!n&&v.act!=='client'&&last&&said[last-1].some(o=>o.name===v.name&&o.act==='client')?(did(s,'client')?'钱是我先说要动的，我认。':'刚才那句，当我没说。'):!n&&v.act!=='deny'&&last&&!did(s,'deny')&&said[last-1].some(o=>o.name===v.name&&o.act==='deny')?(s.known?'原因都查到了，“没有这回事”我说不出口了。':s.told?'交易所都知道了，“没有这回事”我说不出口了。':''):'')+line,retort:stale?'':v.retort};
    });
    for(const v of list)if(list.find(o=>o.name===v.to)?.quiet)v.retort='';
    // 说过“当我没说”，就真的收回，不再挂着这条建议。
    return list.filter(v=>v.act!=='client'||!v.said||v.said<2&&said[last-1].some(o=>o.name===v.name&&o.act===v.act));
  }
  // 手里没有建议的人也还在场：说一句自己在做什么、惦记什么。不荐行动，不报数字，不影响结算。
  const did=(s,k)=>s.done.includes(k);
  const near={
    阿诚:[
      [s=>s.breach.length,'今天的日志我另存了一份。不是信不过你，是信不过明天的自己。'],
      [s=>s.id==='ghost'&&did(s,'patch')&&!s.dark,'七台机器的灯都绿着。第八台，我贴了封条。'],
      [s=>s.id==='fat'&&s.halted&&s.known,'那几行代码我又看了一遍。这么小的地方，这么大的数。'],
      [s=>did(s,'restrict')&&!did(s,'freeze'),'限制挂上了。我一直在试卖出那一侧，门是开着的。'],
      [s=>s.id==='margin'&&s.told&&!s.capped,'他们要的是风险降下来，不是把门焊死。全停那句，我收回。'],
      [s=>s.id==='margin','机器都好好的。今天出问题的，头一回不是机器。'],
      [s=>s.halted,'监控屏我开着，声音调到了最大。'],
    ],
    沈青:[
      [s=>s.id==='ghost'&&s.known&&!s.exp&&!s.loss,'只坏了一台。借钱的名单我先收起来，没扔。'],
      [s=>did(s,'unwind')&&s.exp>0,'剩下那点仓位不好出手，急着卖反而更亏。我慢慢看着。'],
      [s=>s.id==='margin'&&!s.exp&&!s.breach.length,'缺口那一栏终于是零。我盯着看了好一会儿。'],
      [s=>s.funded&&!s.breach.length,'钱有着落了。我倒了杯水，放到现在才想起来喝。'],
      [s=>did(s,'client'),'是我先开的口。这张表，我自己签。'],
      [s=>s.breach.length,'账面是好看了。可我不想在这张表上签字。'],
      [()=>true,'我把今天的数从头加了一遍，对得上。'],
    ],
    林宁:[
      [s=>s.breach.length,'那一页我写完了。没有修改，也没有形容词。'],
      [s=>s.told&&s.open,'该说的都说出去了。接下来，是说到做到。'],
      [s=>s.moved.includes('ask'),'通话记录我整理好了：几点几分，谁说了什么。'],
      [s=>s.told,'对方留了联系人。下一通电话，我来接。'],
      [()=>true,'我在补时间线。每一步是谁拍的板，都写着。'],
    ],
    小麦:[
      [s=>s.id==='ghost'&&s.t<570,'客服线还没开。我先把杯子灌满，今天可能要说很多话。'],
      [s=>did(s,'deny'),'刚才那句话，我不太敢再说第二遍。'],
      [s=>s.id==='fat'&&s.known&&!s.open,'我把“没有这回事”从草稿上划掉了。'],
      [s=>s.dark,'客户问单子去哪了。我说，在查。'],
      [s=>s.capped&&!s.open,'他们问我，你们到底在帮谁。我答不上来。'],
      [s=>s.capped,'还是有人在骂。可骂完，会问一句什么时候恢复。'],
      [s=>s.moved.includes('leave'),'有几个熟悉的号码，今天没有再打来。'],
      [s=>s.open&&s.heat<20,'电话慢下来了。我终于听清了一位客户姓什么。'],
      [s=>s.open,'我照着公开的那份念。念到第三遍，自己也不慌了。'],
      [s=>s.id!=='ghost'||s.t>=570,'客户问的话，我一句一句记着，已经写满一页。'],
    ]
  };
  const busy={阿诚:'在看监控。',沈青:'在核数。',小麦:'在接电话。',林宁:'在写记录。'};
  // 每句话整局只说一次；说完了就只剩手上的动作。由行动记录重放得出，刷新后不变。
  function nearby(id,twist,plan,skip=[]){
    const used=new Set();let out=[];
    for(let i=0;i<=plan.length;i++){
      const part=plan.slice(0,i),s=H.play(id,twist,part),present=table(id,twist,part).map(v=>v.name),said=murmur(id,twist,part)?.name;
      out=cast.filter(c=>!present.includes(c.name)&&c.name!==said&&!(i===plan.length&&skip.includes(c.name))).map(c=>{
        const line=near[c.name].find(([when,text])=>!used.has(text)&&when(s))?.[1]||'';
        if(line)used.add(line);
        return {name:c.name,post:c.post,line,busy:c.name==='小麦'&&id==='ghost'&&s.t<570?'在等客服线开通。':busy[c.name]};
      });
    }
    return out;
  }
  const silent=(id,twist,plan,limits,asks)=>table(id,twist,plan,{limits,asks}).filter(v=>v.quiet).map(v=>v.name);
  const nod={阿诚:['办好了。','弄完了，你看一眼。','这件我收尾了。'],沈青:['办妥了，回执在你桌上。','数字我核过了，对得上。','好了，我接着盯下一笔。'],小麦:['我去说过了。','讲完了，能说的都说了。','谢谢。我这边好受一点了。'],林宁:['办完了，你补个签字。','办完了，过程留了档。','好了，时间我记下了。']};
  const idle={阿诚:['你在等什么？屏幕上的数字可没等。','又是十五分钟。我把刚才那一页日志看了三遍。','……还等吗？'],小麦:['十五分钟，我接了四十个电话，说了四十遍“请稍等”。','他们开始问我叫什么名字了。','我已经不知道该怎么说“请稍等”了。']};
  // 对刚发生的事作出反应。只看行动记录，所以刷新后同事说的仍是同一句。
  function murmur(id,twist,plan){
    const now=react(id,twist,plan);
    if(!now?.nod)return now;
    // 同一位同事每应一声，换一句说法。
    const nth=plan.filter((_,i)=>{const r=i&&react(id,twist,plan.slice(0,i));return r&&r.nod&&r.name===now.name}).length;
    return {name:now.name,line:nod[now.name][nth%3]};
  }
  function react(id,twist,plan){
    if(!plan.length)return null;
    const before=H.play(id,twist,plan.slice(0,-1)),key=plan.at(-1),s=H.step(before,key);
    const fresh=s.moved.filter(m=>!before.moved.includes(m)),did=k=>s.done.includes(k);
    const mine=council(before).find(v=>v.act===key),drop=before.trust-s.trust;
    // 林宁是否在更早的某一刻劝过先上报。
    const warned=plan.some((_,i)=>council(H.play(id,twist,plan.slice(0,i))).some(v=>v.name==='林宁'&&H.find(id,v.act).tag==='tell'));
    const say=(name,line)=>({name,line});
    if(fresh.includes('expose'))return say('小麦','那句“子虚乌有”是我劝你说的。现在他们把截图贴在旁边……对不起。');
    if(s.breach.length>before.breach.length)return key==='client'?say('林宁','那不是我们的钱。我会如实记录，也请你别让我改。'):key==='deny'?say('林宁','你说的时候，自己知道是真是假吗？这句话会比今天活得久。'):key==='hedge'?say('沈青','敞口是降了，可我刚才手在抖。对面的人不知道我们知道什么。'):say('林宁','我不会替你删掉那一行。');
    if(fresh.includes('due'))return twist==='wire'?say('沈青','催缴函到了，同业都看得见。从现在起，这不只是一笔钱的事。'):twist==='trend'?say('小麦','他们已经信了热搜上那句。我解释得越多，听起来越像心虚。'):twist==='oncall'?say('小麦','他们不是气单子卡住，是气我们知道了却没说。'):say('小麦','头条比我们先开口。现在接起电话，我第一句就得道歉。');
    if(fresh.includes('ask'))return say('林宁',warned?'监管的电话。我说过，应该我们先打过去。':'监管先打来了。从现在起，我们说什么都像在解释。');
    if(fresh.includes('leave'))return say('小麦','跟了我们很多年的客户，刚才只说了一句“先这样吧”。');
    if(fresh.includes('crowd'))return say('沈青','有人在我们前面抢跑。他们闻到味道了。');
    if(key==='rollback'&&!before.halted)return say('阿诚','……怎么更快了？退回去的，难道才是坏的那份？');
    if(key==='wait'){
      const who=s.exp>0&&!s.halted?'阿诚':'小麦';let n=0;while(plan.at(-2-n)==='wait')n++;
      return say(who,idle[who][Math.min(n,2)]);
    }
    if(fresh.includes('calm'))return say('林宁','监管挂电话前说了句“知道了，继续报”。先松半口气。');
    if(s.known&&!before.known)return id==='margin'?s.waived?say('沈青','账补清楚了。下次通知再来，我们知道先看哪一行。'):say('沈青','拆开看，就没那么吓人了。一部分必须付，一部分能谈。'):say('阿诚','找到了。就这么一处，谁都没有第二双眼睛看过。');
    if(s.open&&!before.open)return say('小麦',s.known?'奇怪，说了实话以后，骂我的人反而少了。':'他们都在问为什么。我也想知道为什么。');
    if(s.exp<before.exp*.5)return say('沈青','数字下来了。让我喘口气，再看下一笔。');
    if(key==='kill')return say('阿诚','全停了。错单没了，客户的单子也没了。接下来每一分钟都算在我们头上。');
    if(drop>=8)return say('小麦','电话那头沉默了很久，然后挂了。');
    if(key==='call'&&!s.waived)return say('林宁','话带到了。他们等的是我们的方案，不是我们的难处。');
    if(mine)return {name:mine.name,nod:true};
    return null;
  }
  function bond(profile,voices,key){
    const p={...profile,heeded:{...profile.heeded},ignored:{...profile.ignored}};
    for(const v of voices){const side=v.act===key?p.heeded:p.ignored;side[v.name]=(side[v.name]||0)+1}
    return p;
  }
  // 离线听懂一句话：按出现先后取出行动，跳过被否定的分句。
  function parse(id,text){
    const hits=[];let at=0;
    for(const part of String(text).split(/([，。；！？,.;!?\n]|然后|接着|随后|但是|但|再)/)){
      const no=part.search(/不要|不能|不许|先别|别|禁止(?!买)|暂不|不(?=否认|对冲|回滚|挪用|公告|披露|观望|等)/);
      for(const a of H.cases[id].actions){
        const m=part.match(a.words);
        if(m&&!(no>=0&&no<=m.index))hits.push([at+m.index,m[0].length,a.id]);
      }
      const idle=part.match(H.wait.words);
      if(idle&&!(no>=0&&no<=idle.index))hits.push([at+idle.index,idle[0].length,'wait']);
      at+=part.length;
    }
    // 同一位置的多个命中保留更具体（更长）的一个。
    hits.sort((a,b)=>a[0]-b[0]||b[1]-a[1]);
    const out=[];let end=-1;
    for(const [pos,len,key] of hits)if(pos>=end&&!out.includes(key)){out.push(key);end=pos+len}
    return out;
  }
  // 顺序试走，丢掉走不通的指令。模型给出的提议也必须过这一关。
  function vet(s,keys){
    const ok=[],no=[];let v=s;
    for(const key of keys){
      const a=H.find(s.id,key);if(!a)continue;
      const why=H.blocked(v,a);
      if(why)no.push([a.name,why]);else{v=H.step(v,key);ok.push(key)}
    }
    return {ok,no};
  }
  const post=name=>cast.find(c=>c.name===name)?.post||'';
  return {post,tags,usable,solve,review,detour,ledger,blank,learn,mimic,direct,council,patience,table,nearby,silent,murmur,bond,parse,vet};
})();
