// 新界面一次只听一个人：选项不在台面上时，先点那个人的气泡。需要时跳过开场。
module.exports=async function choose(page,id,k){
  if(await page.locator('[data-game="skip"]').count())await page.click('[data-game="skip"]');
  if(await page.locator('[data-game="enter"]').count())await page.click('[data-game="enter"]');
  const sel=`.deal[data-id="${id}"][data-choice="${k}"]`;
  if(!await page.locator(sel).count())await page.click(`[data-task="${id}"]`);
  await page.click(sel);
};
