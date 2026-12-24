'use strict';
// 开场小漫画：只画关系，不画数据之外的事。每格一张图、一句话。
const historyArt=(()=>{
  const gold='#ffc078',mint='#74ddbb',red='#ff8a6b',pale='#d4e7df',deep='#1d4650';
  const t=(x,y,s,size=26,c=pale)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" text-anchor="middle" font-weight="700">${s}</text>`;
  const man=(x,y,c=mint,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})"><circle cy="-34" r="15" fill="#fbc99b"/><path d="M-22 20Q-22-14 0-14T22 20Z" fill="${c}"/></g>`;
  const firm=(x,y,name='你们公司')=>`<g transform="translate(${x} ${y})"><rect x="-52" y="-72" width="104" height="92" rx="7" fill="${deep}" stroke="${mint}" stroke-width="3"/>${[-30,0,30].map(a=>[-52,-26].map(b=>`<rect x="${a-9}" y="${b}" width="18" height="15" rx="2" fill="${gold}"/>`).join('')).join('')}</g>${t(x,y+52,name)}`;
  const hall=(x,y,name)=>`<g transform="translate(${x} ${y})"><path d="M-58-42L0-78L58-42Z" fill="${gold}"/>${[-40,-13,14,41].map(a=>`<rect x="${a-7}" y="-36" width="13" height="44" fill="${pale}"/>`).join('')}<rect x="-58" y="10" width="116" height="11" fill="${gold}"/></g>${t(x,y+52,name)}`;
  const box=(x,y,c=mint,bad='')=>`<g class="${bad}" transform="translate(${x} ${y})"><rect x="-38" y="-72" width="76" height="92" rx="8" fill="${deep}" stroke="${c}" stroke-width="3"/>${[0,1,2].map(i=>`<rect x="-26" y="${-58+i*25}" width="38" height="13" rx="3" fill="#0c242c"/><circle class="blink" cx="24" cy="${-52+i*25}" r="5" fill="${c}"/>`).join('')}</g>`;
  const flow=(a,b,y,c=gold)=>`<path class="flow" d="M${a} ${y}H${b-12}" stroke="${c}" stroke-width="5" stroke-dasharray="13 10" fill="none"/><path d="M${b-14} ${y-11}L${b+4} ${y}L${b-14} ${y+11}Z" fill="${c}"/>`;
  const bar=(x,h,c,top,under)=>`<rect class="grow" x="${x-46}" y="${196-h}" width="92" height="${h}" rx="6" fill="${c}"/>${t(x,184-h,top,28,c)}${t(x,230,under,24)}`;
  const mail=(x,y,i)=>`<g class="drop" style="animation-delay:${i*.16}s"><rect x="${x-32}" y="${y-21}" width="64" height="42" rx="5" fill="#fff6e3"/><path d="M${x-32} ${y-17}L${x} ${y+5}L${x+32} ${y-17}" fill="none" stroke="${red}" stroke-width="4"/></g>`;
  const phone=(x,y)=>`<g transform="translate(${x} ${y})"><rect x="-30" y="-78" width="60" height="100" rx="10" fill="${deep}" stroke="${mint}" stroke-width="3"/><path d="M-18-16L-6-32L5-22L19-50" fill="none" stroke="${gold}" stroke-width="5"/></g>`;
  // 两难：左右各一条路，写明好处和代价。
  const fork=(a,a2,b,b2)=>`<path d="M320 180V162Q320 134 288 134H190Q160 134 160 110M320 162Q320 134 352 134H450Q480 134 480 110" fill="none" stroke="${pale}" stroke-width="5" stroke-dasharray="4 9" stroke-linecap="round"/>${man(320,226,gold,.9)}
    ${[[160,a,a2],[480,b,b2]].map(([x,h,s])=>`<rect x="${x-148}" y="16" width="296" height="88" rx="12" fill="${deep}" stroke="${gold}" stroke-width="3"/>${t(x,53,h,28,gold)}${t(x,87,s,22)}`).join('')}`;
  const pics={
    fatFirm:()=>firm(120,140)+box(320,140)+t(320,192,'自动下单')+flow(184,270,110)+flow(372,456,110)+hall(530,140,'股票市场'),
    fatSlip:()=>box(120,140,red,'shake')+t(120,192,'出错了',26,red)+[0,1,2,3,4].map(i=>flow(176,440,58+i*27,red)).join('')+hall(530,140,'股票市场'),
    fatPaid:()=>bar(190,142,'#6fa3a8','234 亿','发出的买单')+bar(450,44,red,'72.7 亿','真的买成了'),
    fatCrowd:()=>[80,170,260].map((x,i)=>man(x,172,['#7fa7d8',mint,'#e7a36c'][i],1.25)+`<text class="float" style="animation-delay:${i*.4}s" x="${x}" y="92" font-size="44" fill="${gold}" text-anchor="middle" font-weight="800">?</text>`).join('')+t(170,232,'外面的人')+`<path d="M350 40V220" stroke="${pale}" stroke-width="4" stroke-dasharray="3 10"/>`+firm(500,150),
    ghostFirm:()=>man(100,130,'#7fa7d8',1.4)+t(100,192,'客户下单')+flow(158,262,110)+box(320,140)+t(320,192,'你们公司')+flow(376,456,110)+hall(530,140,'交易所'),
    ghostMail:()=>box(120,140,red,'shake')+t(120,192,'新程序')+[0,1,2,3,4,5,6,7].map(i=>mail(250+(i%4)*98,70+Math.floor(i/4)*70,i)).join('')+t(397,212,'报错邮件，没有人处理',26,red),
    ghostOpen:()=>`<circle cx="110" cy="112" r="66" fill="#fff6e3"/><path d="M110 112L70 88M110 112V164" stroke="#16343c" stroke-width="8" stroke-linecap="round"/>${t(110,218,'9:30 开盘',26,gold)}`+[0,1,2,3].map(i=>flow(206,420,62+i*32)).join('')+box(500,140)+t(500,192,'全涌进来'),
    marginApp:()=>[70,140,210].map((x,i)=>man(x,140,['#7fa7d8',mint,'#e7a36c'][i],1.15)).join('')+t(140,192,'一千多万客户')+flow(254,350,110)+phone(410,140)+t(410,192,'你们的软件')+hall(560,140,'清算所'),
    marginWhy:()=>firm(120,140)+[0,1,2].map(i=>`<circle class="coin" style="animation-delay:${i*.5}s" cx="230" cy="110" r="17" fill="${gold}" stroke="#a8671f" stroke-width="3"/>`).join('')+flow(190,440,146)+t(315,72,'先交押金',28,gold)+hall(530,140,'清算所'),
    marginJump:()=>bar(190,6,mint,'1.25 亿','几天前')+bar(450,142,red,'约 30 亿','今天凌晨'),
    fork
  };
  return {draw:([name,...a],label)=>`<svg class="comic" viewBox="0 0 640 250" role="img" aria-label="${label}">${pics[name](...a)}</svg>`};
})();
