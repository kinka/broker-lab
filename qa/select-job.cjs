// 3D 班台同一时间仅展示一个席位，清单模式不需切换。
module.exports=async function selectJob(page,id) {
  const el=page.locator(`[data-id="${id}"]`).first();
  if(await el.isVisible())return;
  const index=await el.evaluate(button=>[...document.querySelectorAll('.room-cards article')].indexOf(button.closest('article')));
  if(index<0)throw Error(`找不到工位 ${id}`);
  await page.click(`[data-seat="${index}"]`);
  await el.waitFor({state:'visible'});
};
