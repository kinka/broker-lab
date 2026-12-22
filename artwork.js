// 教材图版与线描图标，全部随文件离线分发。
const paths = {
  arrow:'M4 12h16m-6-6 6 6-6 6', back:'M20 12H4m6 6-6-6 6-6', down:'M12 4v16m-6-6 6 6 6-6',
  chevron:'m9 6 6 6-6 6', check:'m4 12 5 5L20 6', reset:'M4 4v6h6M4 10a8.5 8.5 0 1 1 .6 6',
  moon:'M20.8 15.5a9.3 9.3 0 0 1-12.3-12.3A9.3 9.3 0 1 0 20.8 15.5Z',
  sun:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
  search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM16 16l5 5',
  table:'M3 4h18v16H3zM3 9h18M3 14.5h18M10 9v11',
  order:'M3 3h18v14H3zM8 21h8m-4-4v4M6 13l4-4 3 2 5-5m-3 0h3v3',
  margin:'M12 3v17m-5 1h10M3 8l9-3 9 3M5 8l-3 7h6L5 8zm14 0-3 7h6l-3-7zM2 15q3 5 6 0m8 0q3 5 6 0',
  fund:'M10 3a9 9 0 1 0 11 11H10zM14 2v8h8a9 9 0 0 0-8-8Z',
  ipo:'M2 8l10-6 10 6H2zm3 3v7m5-7v7m4-7v7m5-7v7M2 21h20',
  client:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 8 0 0 1 16 0Z',
  server:'M3 3h18v7H3zM3 14h18v7H3zM6 6.5h2m-2 11h2M16 6.5h1m-1 11h1',
  ledger:'M4 3h16v18H4zM8 3v18m3-10 2 2 4-5',
  money:'M3 5h18v14H3zm6 3 3 4 3-4m-6 4h6m-6 3h6m-3-3v5',
  file:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h6',
  sliders:'M3 7h5m4 0h9M3 17h9m4 0h5M8 5h4v4H8zm4 10h4v4h-4z',
  route:'M6 8a2.5 2.5 0 1 1 0-5 2.5 2.5 0 1 1 0 5ZM6 8v6a4 4 0 0 0 4 4h4m4-14v10m-4-6 4-4 4 4M18 21a2.5 2.5 0 1 1 0-5 2.5 2.5 0 1 1 0 5Z'
};
function icon(name, size = 18) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}

const plateNotes = [
  '投资者给出价格上限和数量，提交的是买入意愿。',
  '券商校验可用资金、冻结并申报；已报不保证有对手方。',
  '交易所撮合买卖，成交回报确定成交价和数量。',
  '登记结算机构依成交数据清算，与结算参与人完成交收。'
];
function frontPlate() {
  const tile = (x,y) => `<g transform="translate(${x} ${y})"><path d="M-82 3 0-39 82 3 82 11 0 53-82 11Z" fill="#0c5445" opacity=".13" stroke="none"/><path d="M-82 0 0-42 82 0V7L0 49-82 7Z" fill="#a5c8b9"/><path d="M0 42 82 0v7L0 49Z" fill="#599180"/><path d="M-82 0 0-42 82 0 0 42Z" fill="#f5f8e9"/></g>`;
  const label = (x,y,i,name,content) => `<g class="station" tabindex="0" role="button" aria-label="${name}：${plateNotes[i]}" data-station="${i}"><title>${name} · ${plateNotes[i]}</title>${content}<g transform="translate(${x} ${y})" stroke="none"><rect x="-57" y="-17" width="114" height="32" rx="4" fill="transparent"/><circle cx="-34" cy="-1" r="11" fill="var(--plate-ink)"/><text x="-34" y="4" fill="var(--paper)" text-anchor="middle" font-size="14">${i+1}</text><text x="-15" y="5" fill="var(--plate-ink)" font-size="17">${name}</text></g></g>`;
  const repeat = (n, fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
  const client = tile(94,177) + `<g transform="translate(94 176)">
    <path d="M-61-2 7-37 65-6 65 0-4 35-61 5Z" fill="#478778"/><path d="M-61-2 7-37 65-6-4 30Z" fill="#def0e5"/>
    <path d="M-61-2-65-5-73-69-5-104-1-101 7-37Z" fill="#579688"/><path d="M-61-2-69-66-1-101 7-37Z" fill="#164f46"/>
    <g transform="matrix(1 -.51 .12 1 -64 -62)"><path d="M0 0h60v51H0z" fill="#f7f6e7"/><path d="M6 9h23M6 15h14M6 44h48M7 23v21" stroke="#659386"/><path d="M9 38 19 25 28 31 41 16 49 21 55 9" stroke="#ce5528" stroke-width="3" fill="none"/></g>
    <g transform="matrix(1 -.51 1 .51 -49 0)" stroke-width="1"><path d="M0 0h51v24H0Z" fill="#29655d"/>${repeat(4,i=>`<path d="M1 ${i*6+3}h49" stroke="#e8f4e5" stroke-dasharray="5 2"/>`)}<path d="M16 28h20v10H16Z" fill="#9fbfb5"/></g></g>`;
  const servers = tile(293,103) + repeat(3,i=>`<g transform="translate(293 ${93-i*23})">
    <path d="M-57 0 0-29 57 0V20L0 49-57 20Z" fill="#76ad99"/><path d="M0 29 57 0v20L0 49Z" fill="#236357"/><path d="M-57 0 0-29 57 0 0 29Z" fill="#e7f3e6"/>
    <path d="M-49 14l25 13" stroke="#164f46" stroke-width="4"/><circle cx="-12" cy="33" r="3.5" fill="#f6b268"/>${repeat(7,j=>`<path d="M${9+j*6} ${29-j*3}v10" stroke="#9bc8b7"/>`)}
    </g>`) + `<path d="M266 47l27-14 27 14-27 14Z" fill="#f6bd8e"/><path d="m279 48 14-7 14 7-14 7Z" fill="#cc572a"/>`;
  const exchange = tile(502,177) + `<g transform="translate(502 160)">
    <path d="M-67 13 4-23 67 9v10L-4 55-67 23Z" fill="#549481"/><path d="M-67 13 4-23 67 9-4 45Z" fill="#e4efe3"/><path d="M-59 8V0L4-32 58-5V5L-5 37Z" fill="#9abfb1"/><path d="M-59 0 4-32 58-5-5 27Z" fill="#fffbea"/>
    <path d="M-49-6v-46L2-77 51-52V-6L-3 21Z" fill="#7aa99a"/><path d="M-3 21v-47l54-26v46Z" fill="#225b52"/>
    ${repeat(4,i=>`<g transform="translate(${i*15-54} ${i*7.6})"><path d="M0 0v-45l8 4V4Z" fill="#fff9e8"/><path d="M8 4v-45l4-2V2Z" fill="#b6c7b7"/><path d="M-2 0v-5l12 6v5Z" fill="#fff9e8"/></g>`)}
    ${repeat(4,i=>`<path d="M${i*14+3} ${19-i*7}v-45l6-3v45Z" fill="#c4dfce"/>`)}
    <path d="M-65-61-32-81 26-110 63-78v13L-2-32-65-53Z" fill="#579385"/><path d="M-32-81 26-110 63-78-2-45Z" fill="#357968"/><path d="M-65-61-32-81-2-32v10l-63-31Z" fill="#fff9e8"/><path d="M-65-61-2-30 63-64v-9L-2-40Z" fill="#e2eddf"/>
    <path d="M-53-61-32-73-13-41Z" fill="#f2ac70"/><path d="M-32-81v-28l22 5-22 9" fill="#df622c"/>
  </g>`;
  const ledger = tile(293,260) + `<g transform="translate(293 253)"><path d="M-60-14 13-50 62-25V10L-12 47-60 23Z" fill="#237663"/><path d="M-60-14 13-50 62-25-12 12Z" fill="#e8f0dc"/><path d="M-12 12 62-25V6L-12 43Z" fill="#fff8e6"/>
    ${repeat(4,i=>`<path d="M-11 ${18+i*6}l72-36" stroke="#9aab93"/>`)}
    <path d="M-60-14 13-50 62-25-12 12Z" fill="#e88a51"/><path d="M-52-10 19-46 54-28-18 8Z" fill="#fff9e9"/>
    <path d="M-38-10 9-34m-40 28 47-24m-39 27 34-17" stroke="#628878"/>
    <circle cx="28" cy="-26" r="20" fill="#196450"/><path d="m18-26 7 7 13-15" fill="none" stroke="#fff9e9" stroke-width="4"/></g>`;
  return `<figure class="plate"><svg viewBox="0 0 600 352" role="group" aria-label="一笔委托的信息路径，选择节点查看说明" stroke="#174e43" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
    <defs><pattern id="axons" width="72" height="36" patternUnits="userSpaceOnUse"><path d="M0 0 72 36M72 0 0 36" stroke="var(--plate-ink)" stroke-width=".65" opacity=".14"/></pattern></defs>
    <rect width="600" height="352" fill="url(#axons)" stroke="none" class="grid-paper"/>
    <g fill="none" stroke="var(--plate-ink)" stroke-width="2.4" stroke-dasharray="5 6"><path d="M143 127l70-35m156 2 65 33m-4 83-58 29"/></g>
    <path d="m217 90-15 1 6 11Zm221 39-9-12-6 11Zm-70 112 15-1-6-11Z" fill="var(--plate-ink)" stroke="none"/>
    ${label(99,254,0,'投资者',client)}${label(301,178,1,'券商',servers)}${label(505,254,2,'交易所',exchange)}${label(290,337,3,'登记结算',ledger)}
  </svg><figcaption id="plate-caption" aria-live="polite">虚线箭头表示信息流 · 选择节点查看职责</figcaption></figure>`;
}
