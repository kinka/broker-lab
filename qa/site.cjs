// Chrome 在 file:// 下写入本地存档后立刻刷新，偶尔会读空；含刷新的用例改用虚拟站点，文件仍直接取自磁盘，全程断网。
// file:// 直开由 routes.cjs 与 bonds.cjs 覆盖。
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),origin='https://broker-lab.test/';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg'};
module.exports={home:origin+'index.html',
  outside:url=>url.startsWith('http')&&!url.startsWith(origin),
  open:page=>page.route(origin+'**',route=>{
    const file=path.join(root,decodeURIComponent(new URL(route.request().url()).pathname));
    return fs.existsSync(file)&&fs.statSync(file).isFile()?route.fulfill({contentType:types[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)}):route.fulfill({status:404,body:''});
  })};
