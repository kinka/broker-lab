'use strict';
// 两个游戏共用的舞台：借出同一层 3D 楼，外加头像、目标和仪表。没有 3D 时退回平面按钮。
const officeUI=(()=>{
  let world=null,failed=false;
  function borrow(){
    if(!failed&&!world){try{if(!window.THREE)throw Error('未加载 3D 组件');world=tradingFloor.create(window.THREE)}catch{failed=true}}
    return failed?null:world;
  }
  function stop(){world?.detach()}
  // 把楼层装进 .war-stage；气泡是带 data-room 的按钮，点工位等于点气泡。
  function host(root,{keepView,redraw,...state}){
    const view=root?.querySelector('.office-view');if(!view)return;
    const floor=borrow();
    if(!floor){view.closest('.war-stage').classList.add('flat');return}
    if(!keepView)floor.control('reset');
    floor.attach(view,{active:-1,rooms:[...view.querySelectorAll('.say')].map(p=>({room:+p.dataset.room,picked:p.classList.contains('assigned')})),...state},r=>view.querySelector(`.say[data-room="${r}"]`)?.click());
    view.addEventListener('webglcontextlost',()=>{if(view.isConnected){failed=true;redraw()}},{capture:true,once:true});
  }
  const face=n=>`<span class="face">${n.slice(-1)}</span>`;
  const todo=(list,done)=>`<ul class="todo">${list.map(g=>{const miss=!g.ok&&(done||g.bad);return `<li class="${g.ok?'ok':miss?'miss':''}" title="${g.text}"><i aria-hidden="true">${g.ok?'✓':miss?'✗':''}</i>${g.short}<span class="sr">${g.text}，${g.ok?'办妥了':miss?'没办妥':'还没办'}</span></li>`}).join('')}</ul>`;
  const gauge=(name,v,bad,tip)=>`<div class="gauge ${bad?'bad':''}" title="${tip}"><small>${name}</small><i role="img" aria-label="${name} ${Math.round(v)}%"><u style="width:${Math.max(2,Math.round(v))}%"></u></i></div>`;
  // 数字从旧值滚到新值；减少动态效果时直接到位。
  function count(node,a,b,show){
    if(!node||a===b||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    const t0=performance.now();node.textContent=show(a);
    const tick=t=>{const k=Math.min(1,Math.max(0,(t-t0)/900));node.textContent=show(Math.round(a+(b-a)*k));if(k<1&&node.isConnected)requestAnimationFrame(tick)};
    requestAnimationFrame(tick);
  }
  return {borrow,stop,host,face,todo,gauge,count};
})();
