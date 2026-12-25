'use strict';
// 战绩卡：在本机画成图片，不上传任何东西。二维码是预先算好的点阵，指向每日一局。
const shareCard=(()=>{
  const qr='3x2nfr3.20oy4ox.2vk4sil.2vhsrx9.2vaer19.20b1um9.3xbl6yn.jcpvk.20myifi.p1qh3w.3kcjaom.199neta.3bb2kwz.3lumkbr.yom5du.dlopsl.us03ht.3ak5cgd.15fivl9.33yfyjg.1rmw7cr.39xlans.2e69gey.21kkm3p.3reb114.jn6s5.3x4g312.206qxpb.2vdo8hn.2vhd86t.2vb4uk3.20dxwqk.3xcdqle'.split('.').map(r=>[...r].reduce((n,c)=>n*36n+BigInt(parseInt(c,36)),0n));
  const color={good:'#4ecb9a',warn:'#ffc04d',bad:'#f0654a',gone:'#2b4a52'};
  function draw(slot,s,a){
    const c=document.createElement('canvas'),g=c.getContext('2d'),W=1080,Hh=1440,g0=Duty.score(a),[name,note]=Shift.style(s,a,slot.plans),serif='"Songti SC","Noto Serif SC","Source Han Serif SC",SimSun,serif',sans='system-ui,"PingFang SC","Microsoft YaHei",sans-serif';
    c.width=W;c.height=Hh;
    const text=(v,x,y,size,fill='#fff9e7',font=sans,weight=600,align='left')=>{g.font=`${weight} ${size}px ${font}`;g.fillStyle=fill;g.textAlign=align;g.fillText(v,x,y)};
    const box=(x,y,w,h,r,fill)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()};
    const sky=g.createLinearGradient(0,0,0,Hh);sky.addColorStop(0,'#0c242c');sky.addColorStop(1,'#1d4a55');g.fillStyle=sky;g.fillRect(0,0,W,Hh);
    g.beginPath();g.arc(890,190,82,0,7);g.fillStyle='#faf3ca';g.fill();g.beginPath();g.arc(926,166,72,0,7);g.fillStyle='#0f2a33';g.fill();
    // 亮着灯的楼：只作装饰。
    for(let i=0;i<9;i++){const w=112,x=i*122-8,h=170+(i*83)%210;box(x,1120-h,w,h,4,i%2?'#12323b':'#173e48');for(let j=0;j<Math.floor(h/34)*4;j++)if((i*3+j*7)%11<4)box(x+14+(j%4)*23,1120-h+16+Math.floor(j/4)*32,12,17,2,'#ffc07899')}
    text(slot.daily?`每日一局 · ${Shift.label(slot.daily)}`:`澄川证券 · ${s.title}`,72,120,34,'#ffc078');
    text('今晚能平吗？',68,226,92,'#fff9e7',serif,800);
    const tiles=Shift.tiles(a);
    tiles.forEach((k,i)=>{const x=72+i*190;box(x,286,166,166,22,color[k]);text({good:'✓',warn:'!',bad:'✗',gone:''}[k],x+83,398,84,'#10313a',sans,800,'center');text(Duty.days[i],x+83,496,30,'#d4e7df',sans,600,'center')});
    box(56,556,968,404,28,'#0a1d24d9');
    if(a.reason)text('没撑过去',96,714,104,'#ff8a6b',serif,800);
    else {text(g0.grade,96,738,190,'#ffc078',serif,800);text(`${g0.points}`,290,732,130,'#fff9e7',sans,800);const w=g.measureText(`${g0.points}`).width;text('分',300+w,730,44,'#d4e7df')}
    text(`「${name}」`,82,846,68,'#fff9e7',serif,800);text(note,96,914,34,'#d4e7df');
    if(!a.reason)text(`胜过 ${Shift.beat(s,g0.points)}% 的随机值班`,984,618,32,'#74ddbb',sans,600,'right');
    box(0,1120,W,320,0,'#fff9e7');
    const n=qr.length,k=7,qx=76,qy=1164;g.fillStyle='#10313a';
    qr.forEach((row,y)=>{for(let x=0;x<n;x++)if(row>>BigInt(n-1-x)&1n)g.fillRect(qx+x*k,qy+y*k,k,k)});
    text(slot.daily===Shift.today()?'扫码，同一局，你来':'扫码，值今天的班',356,1232,56,'#10313a',serif,800);
    text('1,000 万，五个晚上，每天只有 3 份人手',356,1296,34,'#3c5a60');text('券商业务实验室 · 虚构教学模拟，无真实交易',356,1354,28,'#5e777c',sans,500);
    return c;
  }
  return {draw};
})();
