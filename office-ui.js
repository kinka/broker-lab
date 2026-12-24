'use strict';
// 这是原有排班控件的立体视图；只搬动元素，不另建交易规则或存档。
const officeUI=(()=>{
  let world=null,failed=false,listOnly=false,active=-1,last='';
  const visited=new Set();
  const rooms=tradingFloor.roomNames;
  const names=['阿诚','周岚','沈青','小麦','林宁','许川'];
  const jobNames={loan:'信用',fund:'零售',patch:'技术',survey:'投行',feed:'技术',call:'客服',issue:'投行',reserve1:'司库',reserve2:'司库',limit:'风控',fix:'运营',pb:'机构',review:'交易',repair:'技术',brief:'客服',check:'清算',close_file:'文件复核',close_price:'估值复核',close_ta:'份额复核',close_feed:'回报复核',visit:'回访',renew:'续签'};
  const intro=['回报延迟，不代表没成交。来机房查丢失的序号，别让客户再下一单。','我在看机构询价。包销拿到的股票不能直接抵掉今天的付款。','想借钱应急？记得提前一天预约。金库里的金锭代表自有现金，客户资金不能挪用。','小林申购的基金还没显示。要核对 TA 的确认记录，而不是再扣一次款。','交收只有一次。清算文件和交易回报里出现的是同一笔业务。','私募客户等着看执行分析。少了成交回报，我们就交不了报告。'];
  function element(cls,html=''){
    const node=document.createElement('div');node.className=cls;node.innerHTML=html;return node;
  }
  function button(cmd,text,label){return `<button data-camera="${cmd}" aria-label="${label}" title="${label}">${text}</button>`}
  function stop(){world?.detach()}
  function mount(state){
    stop();
    const root=document.getElementById('duty');if(!root)return;
    if(!listOnly&&!failed&&!world){
      try{if(!window.THREE)throw Error('未加载 3D 组件');world=tradingFloor.create(window.THREE)}catch{failed=true}
    }
    const bar=element('view-strip');
    root.prepend(bar);
    if(failed){bar.textContent='3D 加速不可用，已切换清单模式。所有剧本与存档仍可使用。';return}
    const switcher=element('view-switch',`<button data-camera="toggle">${icon(listOnly?'ipo':'table',16)} ${listOnly?'返回 3D 楼层':'切换清单'}</button>`);
    bar.append(switcher);
    if(listOnly)return;
    const {lobby,night,day,jobs,choices,cash,warning,errors,missing,danger,points}=state;
    const tag=lobby?'lobby':`${day}/${night}`;
    if(last!==tag){active=-1;visited.clear();world.control('reset')}
    root.classList.toggle('cash-crisis',danger||!!missing);
    last=tag;
    const stations=jobs.map(t=>({id:t.id,room:tradingFloor.jobRoom[t.id],title:t.title,label:jobNames[t.id],picked:!!choices[t.id],action:t.options[choices[t.id]||0].label}));
    const alerts={feed:0,price:5,ta:3,file:4};
    const focusList=lobby?rooms.map((label,room)=>({room,label})):stations;
    for(const id of errors){const room=alerts[id];let mark=focusList.find(f=>f.room===room);if(!mark&&night){mark={room,label:rooms[room]};focusList.push(mark)}if(mark)mark.alert=true}
    if(missing){
      focusList.unshift({room:2,label:'支付失败',title:'司库回执',action:`到期款缺 ${missing} 万，未能全额支付`,alert:true});
      active=2;
    }
    if(danger){const vault=stations.find(r=>r.room===2);if(vault)vault.alert=true}
    if(!lobby&&!focusList.some(f=>f.room===active))active=focusList[0]?.room??-1;
    if(lobby&&active<0)active=2;
    const deck=element('office-deck');
    const view=element('office-view',`<div class="office-caption"><span>${lobby?'06F　/　澄川证券':Duty.days[day]+(night?'　18:30':'　09:00')}</span><b>${lobby?'楼层导览':night?'夜间清算':'营业中'}</b></div>
      <div class="view-actions">${button('left','↶','左转视角')}${button('right','↷','右转视角')}${button('out','−','缩小')}${button('in','＋','放大')}${button('focus','◎','拉近当前工位')}${button('reset',icon('reset',17),'复位镜头')}${button('pause',world.paused?'▷':'Ⅱ',world.paused?'继续动画':'暂停动画')}</div>
      <div class="office-hint">拖动旋转 · 点工位${lobby?'认识同事':night?'回看安排':'派工'} · 双指缩放</div>`);
    const panel=element('office-panel');
    deck.append(view,panel);
    root.classList.add('is-office',lobby?'is-lobby':night?'is-evening':'is-working');
    if(lobby||night)deck.classList.add('is-night');
    const find=sel=>root.querySelector(sel);
    if(!lobby){
      const header=find('.duty-head'),mode=find('.duty-mode');
      if(mode)header.insertBefore(mode,header.lastElementChild);
      header.append(switcher);
    }
    const pins=focusList.map((r,i)=>{
      const pin=document.createElement('button');pin.dataset.room=r.room;pin.className='room-pin';
      const full=!lobby&&!night&&!r.picked&&!points;
      pin.classList.toggle('no-points',full);
      pin.title=(r.title||r.label)+(full?' · 无余点，仍可查看':'');pin.innerHTML=`<i>${r.alert?'!':r.picked?'✓':full?'−':i+1}</i>${r.label}`;
      pin.classList.toggle('assigned',!!r.picked);pin.classList.toggle('flagged',!!r.alert);
      pin.setAttribute('aria-label',`${r.label} · ${r.title||'了解岗位'}${r.picked?'，已派工':''}${r.alert?'，待核对':''}`);
      view.append(pin);return pin;
    });
    let chooseCard;
    const person=element('duty-person');
    const brief=element('office-voice');brief.setAttribute('aria-live','polite');
    if(lobby){
      const cover=find('.shift-cover'),introBar=find('.shift-intro'),start=find('.train-go .primary'),resume=find('[data-game="resume"]');
      cover.before(deck);panel.append(cover,person,brief);
      const actions=element('office-begin');
      if(resume)actions.append(resume);
      if(start&&!resume)actions.append(start);
      actions.insertAdjacentHTML('beforeend',`<button class="office-plans" data-camera="plans">训练与自由剧本 ↓</button>`);
      panel.append(actions);introBar.before(switcher);
      chooseCard=room=>{brief.textContent=intro[room]};
    }else if(night){
      const banner=find('.duty-night'),desk=find('.duty-desk');
      banner.before(deck);panel.append(banner,person,brief);
      const receipt=desk.querySelector('.duty-receipt'),voice=desk.querySelector('.murmur');
      if(voice)panel.append(voice);
      panel.append(receipt);
      const next=desk.querySelector('[data-game="next"]');
      if(next)panel.append(next);
      else panel.insertAdjacentHTML('beforeend','<button class="primary" data-camera="replay">复盘这一周 ↓</button>');
      chooseCard=room=>{
        const r=focusList.find(x=>x.room===room);
        brief.textContent=r?.action?`${r.title} · ${r.action}${r.alert&&!missing?'，还有差错待处理':''}`:r?.alert?'有未结事项，查看夜间流水。':intro[room];
      };
    }else{
      const desk=find('.duty-desk'),jobsUI=Array.from(desk.querySelectorAll('.duty-job'));
      const ap=desk.querySelector('.points'),dispatch=find('.dispatch');
      desk.before(deck);
      const head=element('office-ticket','<b>今日派工</b>');head.append(ap);
      if(!points)ap.textContent='无余点 · 先撤回其他安排';
      const tabs=element('duty-tabs',stations.map((r,i)=>`<button data-seat="${i}" aria-label="切到${r.label}：${r.title}">${r.picked?'✓ ':''}${r.label}</button>`).join(''));
      const cards=element('room-cards');cards.append(...jobsUI);
      const confirm=desk.querySelector('.end-turn');
      const updateSeen=()=>{
        const unseen=stations.filter(x=>!visited.has(x.room)&&!x.picked);
        confirm.querySelector('small').textContent=unseen.length?`未看：${unseen.map(x=>x.label).join('、')} · 未改派按默认处理`:'已查阅全部岗位 · 日结前可改派';
        stations.forEach((r,index)=>{
          const tab=tabs.children[index];
          tab.classList.toggle('no-points',!r.picked&&!points);
          tab.textContent=(r.picked?'✓ ':unseen.includes(r)?'• ':'')+r.label;
        });
      };
      const book=desk.querySelector('.duty-book');book.id='forecast';
      const tip=element('office-finance',`<button data-camera="ledger">${icon('ledger',17)} ${book.querySelector('.duty-projection')?.textContent?`周四余款 ${book.querySelector('.duty-projection b').textContent}`:book.querySelector('h3').textContent}　查看账本 ↓</button>`);
      panel.append(head,tabs,person,cards,tip,confirm);
      const aside=desk.querySelector('aside');desk.replaceChildren(aside);
      dispatch.classList.add('office-dispatch');
      // 岗位由点击决定；不能依赖滚动吸附，窄屏下滚动复位会误选第一个任务。
      chooseCard=room=>{
        const n=stations.findIndex(t=>t.room===room);
        if(n<0)return;
        jobsUI.forEach((card,i)=>card.hidden=i!==n);
        [...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
        visited.add(room);updateSeen();
      };
      tabs.addEventListener('click',e=>{const t=e.target.closest('button');if(t)select(stations[Number(t.dataset.seat)].room)});
    }
    function select(room){
      if(!lobby&&!night&&!stations.some(r=>r.room===room)){
        const hint=view.querySelector('.office-hint');hint.textContent=`${rooms[room]} · 今天没有待办，请点带编号的工位`;
        return;
      }
      active=room;world.choose(room);
      person.innerHTML=`<span>${names[room].slice(-1)}</span><b>${names[room]}</b><small>${rooms[room]}</small>`;
      chooseCard(room);
    }
    function inspect(room){
      select(room);
      if(active===room&&matchMedia('(max-width:960px)').matches){
        const target=lobby?brief:night?person:panel.querySelector('.room-cards');
        target.scrollIntoView({block:'nearest'});
      }
    }
    pins.forEach(p=>p.onclick=()=>inspect(Number(p.dataset.room)));
    world.attach(view,{night:lobby||night,active,rooms:focusList,cash,warning:warning||danger},inspect);
    select(active);
    if(missing)world.control('focus');
    view.addEventListener('webglcontextlost',()=>{if(view.isConnected){failed=true;state.redraw()}},{capture:true,once:true});
    root.addEventListener('click',e=>{
      const button=e.target.closest('[data-camera]');if(!button)return;
      const cmd=button.dataset.camera;
      if(cmd==='toggle'){listOnly=true;state.redraw();return}
      if(cmd==='plans'||cmd==='ledger'||cmd==='replay'){
        const target=find({plans:'.rank-track',ledger:'#forecast',replay:'.postmortem'}[cmd]);
        if(target){target.tabIndex=-1;jumpTo(target)}return;
      }
      world.control(cmd);
      if(cmd==='pause'){
        button.textContent=world.paused?'▷':'Ⅱ';button.title=world.paused?'继续动画':'暂停动画';button.setAttribute('aria-label',button.title);
      }
    });
  }
  function show(state){
    mount(state);
    if(listOnly&&!failed){document.querySelector('[data-camera="toggle"]').onclick=()=>{listOnly=false;state.redraw()}}
  }
  // 历史现场借用同一层楼；没有 3D 时返回 null，由调用方改用平面布局。
  function borrow(){
    if(!failed&&!world){try{if(!window.THREE)throw Error('未加载 3D 组件');world=tradingFloor.create(window.THREE)}catch{failed=true}}
    return failed?null:world;
  }
  function lost(){failed=true}
  function picked(id){active=tradingFloor.jobRoom[id]}
  return {show,stop,picked,borrow,lost};
})();
