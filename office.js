'use strict';
// 楼层使用右手坐标，Y 朝上。工位位置既用于模型布局，也用于摄像机、人物和拾取。
const tradingFloor=(()=>{
  const desks=[[-5.25,-2.55],[0,-2.55],[5.25,-2.55],[-5.25,2.55],[0,2.55],[5.25,2.55]];
  const jobRoom={loan:2,fund:3,survey:1,patch:0,issue:1,reserve1:2,reserve2:2,feed:0,call:3,fix:3,limit:4,pb:5,repair:0,review:5,brief:3,check:4,close_ta:3,close_feed:0,close_price:1,close_file:4,renew:5,visit:2};
  const roomNames=['技术机房','投行会议室','资金与信用','客户服务','清算风控','机构交易'];
  const PI=Math.PI;
  function create(T){
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
    const canvas=renderer.domElement;
    canvas.setAttribute('aria-label','澄川证券立体值班楼层，可拖动旋转，点击有任务的工位。');
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,8,-8,.1,130);
    const fill=new T.HemisphereLight(0xfff8e8,0xb0c6d1,2),sun=new T.DirectionalLight(0xffedd6,2);
    sun.position.set(-7,16,9);sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-12,right:12,bottom:-12,top:12,near:.1,far:45});sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.018;sun.shadow.bias=-.00015;sun.shadow.radius=2;
    const rim=new T.DirectionalLight(0xa9e7ff,.8);rim.position.set(3,4,-6);
    scene.add(fill,sun,rim);
    const lit=new T.MeshLambertMaterial(),glow=new T.MeshBasicMaterial(),cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,9),pot=new T.CylinderGeometry(.9,1,1,12),circle=new T.CylinderGeometry(1,1,1,24),leaf=new T.IcosahedronGeometry(1),round=new T.RoundedBoxGeometry(1,1,1,1,.13);
    const batches=new Map(),obj=new T.Object3D(),glowing=[];
    const dark=0x19323c,metal=0x456279,ivory=0xfff5dd,wood=0xe0ac72,teal=0x176767,mint=0x74ddbb,amber=0xffa34f,ink=0x112437;
    const rot=(angle)=>[0,angle,0];
    function part(geo,c,x,y,z,w,h,d,r=rot(0),bright=false){
      obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(...r);obj.updateMatrix();
      const key=geo.uuid+bright;
      if(!batches.has(key))batches.set(key,{geo,bright,items:[]});
      batches.get(key).items.push([obj.matrix.clone(),new T.Color(c)]);
    }
    const box=(...v)=>part(cube,...v),soft=(...v)=>part(round,...v),cyl=(...v)=>part(circle,...v);
    const beam=(c,x,y,z,w,h,d,r)=>box(c,x,y,z,w,h,d,r,true);
    function mesh(geo,c,x,y,z,w,h,d,parent=scene,bright=false){
      const m=new T.Mesh(geo,bright?new T.MeshBasicMaterial({color:c}):new T.MeshLambertMaterial({color:c}));
      m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
    }
    function panel(x,y,z,w,h,draw,yaw=0){
      const el=document.createElement('canvas');el.width=768;el.height=Math.round(768*h/w);
      const ctx=el.getContext('2d');draw(ctx,el.width,el.height);
      const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
      const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));m.rotation.y=yaw;m.position.set(x,y,z);scene.add(m);
      return {ctx,tex};
    }
    // 屋顶切面与外墙。下层只展示一层幕墙，避免遮住前排人物。
    box(0x203743,0,-.92,0,16.55,1.52,10.65);
    box(0x102634,0,-1.73,0,16.72,.13,10.82);
    box(0x26605f,0,-.15,0,16.9,.26,10.98);
    beam(0x56dabd,0,-.28,5.44,16.65,.038,.032);
    for(let i=-10;i<=10;i++){
      box(0x44637a,i*.77,-.97,5.334,.67,1.16,.05);
      beam((i+9)%3?0x2a5262:0xffcd7c,i*.77,-.83,5.371,.57,.61,.025);
      box(dark,i*.77,-1.03,5.39,.67,.065,.035);
    }
    for(let k of [-1,1])for(let i=-6;i<=6;i++){
      box(metal,8.29*k,-.99,.79*i,.05,1.12,.68);
      beam(i%4?0x365f70:0xfbd698,8.33*k,-.84,.79*i,.02,.64,.56);
    }
    box(0xead8b9,0,0,0,16.65,.14,10.76);
    for(let j=0;j<22;j++)for(let i=0;i<7;i++)box([0xd9b98d,0xe3c799,0xe8cca7,0xe8c69f][(i*3+j*5)%4],(i-3)*2.36,.074,(j-10.5)*.48,2.349,.018,.471);
    // 六个分区的地毯、走廊和隔断。
    desks.forEach(([x,z],i)=>{
      const c=[0x668ba4,0x499687,0xd8a369,0xea956c,0x78a8ab,0x64839f][i];
      box(c,x,.09,z,4.76,.028,4.08);
      for(const side of [-1,1])box(0xf8e5be,x+side*2.26,.108,z,.028,.008,3.85);
      for(const side of [-1,1])box(0xf8e5be,x,.108,z+side*1.92,4.53,.008,.026);
    });
    for(const x of [-2.63,2.63])for(const z of [-3.62,3.61]){
      box(0x5a837d,x,.56,z,.13,.92,3.1);box(wood,x,1.03,z,.18,.08,3.18);
      for(const k of [-1,0,1])box(0xece6d5,x,.63,z+k*.98,.153,.64,.89);
    }
    // 天际线窗格、窗台与品牌墙。
    box(0x256466,0,1.81,-5.19,16.64,3.62,.24);
    for(let i=0;i<12;i++){
      const x=(i-5.5)*1.34;
      const glass=mesh(cube,0xa3e1eb,x,2,-5.052,1.22,2.68,.05,scene,true);glowing.push(glass);
      for(let k=0;k<3;k++){
        const v=.48+((i*13+k*7)%9)*.13;
        box(0x87bfcc,x+(k-1)*.41,.69+v/2,-5.01,.4,v,.032);
        for(let j=1;j<=3;j++)beam(0xffe0ab,x+(k-1)*.41,.55+j*.2,-4.99,.17,.06,.015);
      }
      box(0x285560,x,2.3,-4.971,1.27,.063,.07);
      box(0x2c515a,x-.655,1.96,-4.96,.068,2.84,.085);
      if(i%2===0)box(0xcee7e0,x-.12,2.81,-5,.065,.93,.032,[0,0,-.55]);
    }
    box(0x185058,0,3.59,-5.07,16.68,.18,.5);box(wood,0,.7,-4.97,16.44,.11,.39);
    box(0x20494a,0,2.18,-4.89,4.92,2.93,.31);
    for(let j=-12;j<=12;j++)box(0x337770,j*.19,2.15,-4.72,.07,2.95,.08);
    box(ink,0,2.27,-4.56,4.14,1.48,.24);
    panel(0,2.27,-4.428,4,1.36,(c,w,h)=>{
      c.fillStyle='#13383e';c.fillRect(0,0,w,h);c.fillStyle='#ffe6b8';c.font='bold 104px sans-serif';c.textAlign='center';c.fillText('澄 川 证 券',w/2,139);
      c.font='bold 36px monospace';c.fillStyle='#83eac9';c.fillText('C H E N G C H U A N    /    0 6',w/2,208);
    });
    box(0x477575,-8.18,1.45,0,.2,2.8,10.35);box(wood,-8.18,2.92,0,.3,.13,10.46);
    for(let j=0;j<18;j++)box(0xbf895b,-8.045,1.49,1.19+j*.21,.11,2.76,.11);
    panel(-7.96,1.83,2.79,2.96,1.51,(c,w,h)=>{
      c.fillStyle='#fff6d7';c.fillRect(0,0,w,h);c.fillStyle='#0f5559';c.font='bold 82px sans-serif';c.fillText('欢迎光临',130,115);c.fillStyle='#f29446';c.beginPath();c.arc(426,248,78,0,PI*2);c.fill();c.fillStyle='#2c807c';c.beginPath();c.moveTo(0,h);c.lineTo(210,190);c.lineTo(446,h-76);c.lineTo(680,215);c.lineTo(w,h);c.fill();
    },PI/2);
    // 办公家具与小件。静态件按几何形状和材质合并成少量绘制调用。
    function desk(x,z,w=2.2){
      soft(wood,x,.89,z,w,.15,.92);
      for(const k of [-1,1])box(ivory,x+k*(w/2-.2),.5,z,.18,.76,.76);
      box(0x835f4c,x,.65,z-.37,w-.24,.4,.09);
    }
    function screen(x,z,w=1.08,c=mint){
      box(metal,x,1.06,z,.1,.3,.12);soft(dark,x,.975,z,.5,.04,.24);
      soft(ink,x,1.47,z,w,.68,.11);beam(0x214653,x,1.47,z+.062,w-.09,.57,.02);
      for(let i=0;i<4;i++)beam(i===0?amber:c,x-w*.19,1.64-i*.102,z+.077,w*(i===2?.29:.41),.039,.01);
      for(let i=0;i<3;i++)beam(c,x+w*(.1+i*.095),1.34+i*.048,z+.078,w*.052,.13+i*.097,.01);
      box(ivory,x,.978,z+.4,.69,.042,.21);box(metal,x,.998,z+.4,.62,.01,.16);
    }
    function chair(x,z,c=teal){
      cyl(ink,x,.2,z,.32,.06,.32);cyl(metal,x,.38,z,.075,.4,.075);
      soft(c,x,.62,z,.78,.18,.66);soft(c,x,.98,z-.31,.76,.76,.16);
    }
    function plant(x,z,k=1){
      part(pot,ivory,x,.1+.24*k,z,.32*k,.5*k,.32*k);cyl(0x68432c,x,.1+.51*k,z,.285*k,.04,.285*k);
      for(let i=0;i<8;i++){
        const a=i*2.4,y=1.1+(i%3)*.17;
        part(leaf,[0x29865e,0x6bbb68,0x388c72][i%3],x+Math.cos(a)*.28*k,y*k,z+Math.sin(a)*.28*k,.16*k,.55*k,.19*k,[.64*Math.sin(a),0,-.66*Math.cos(a)]);
      }
    }
    function books(x,y,z){for(let j=0;j<4;j++)box([ivory,0x3e868a,0xe67c51,ivory][j],x+.02*j,y+.035+j*.072,z,.57,.07,.4,rot(.07*j))}
    function mug(x,z){cyl(0xff8457,x,1.1,z,.11,.26,.11);cyl(0x573620,x,1.233,z,.086,.015,.086)}
    function cabinet(x,z){soft(ivory,x,.65,z,1.03,1.07,.8);for(let j=0;j<3;j++){
      box(0xc4d3cc,x,.34+j*.318,z+.408,.87,.265,.025);box(metal,x,.36+j*.318,z+.44,.22,.043,.037);
    }books(x-.1,1.18,z)}
    for(const [x,z,k] of [[-7.51,-.57,.85],[-7.4,4.62,.9],[-2.73,-1.21,.77],[2.64,1.29,.77],[7.51,-.7,1.03],[7.47,4.5,.85],[2.55,-4.32,.84],[-2.56,4.62,.68]])plant(x,z,k);
    for(let j=0;j<3;j++){
      const x=-6.88+j*1.2;
      soft(ink,x,1.46,-4.15,1.11,2.68,.86);
      for(let i=0;i<8;i++){
        box(metal,x,.43+i*.29,-3.707,.96,.22,.04);
        box(dark,x-.16,.43+i*.29,-3.679,.53,.12,.028);
        beam(i%3?mint:amber,x+.31,.43+i*.29,-3.665,.12,.087,.035);
      }
    }
    desk(-5.42,-1.61,3.26);screen(-6.14,-1.8);screen(-4.74,-1.8,1.17,0x75d9ff);chair(-5.44,-2.48);mug(-4.11,-1.4);
    cabinet(-3.58,-3.71);
    // 投行圆角会议桌，双面席位和签约文件。
    desk(0,-2.43,3.38);soft(0xc5804a,0,.93,-2.43,3.51,.12,1.38);
    for(const k of [-1,1]){chair(k*.94,-3.5,0xc27046);chair(k*.94,-1.39,0x2a7777);box(ivory,k*.95,1.009,-2.44,.6,.03,.78,rot(.1*k));box(teal,k*.95,1.031,-2.25,.49,.018,.07)}
    books(-.1,1.01,-2.55);mug(1.48,-2.55);
    // 司库金库：转轮、铰链与分层金锭。
    soft(0x50677b,5.76,1.49,-4.02,3.3,2.8,1.24);box(dark,5.76,1.49,-3.37,2.91,2.55,.13);
    for(const [r,c,z] of [[1.18,0xb3cace,-3.24],[1.02,0x365368,-3.14],[.86,0x79959f,-3.06],[.51,0x28495d,-2.96],[.21,amber,-2.84]])cyl(c,5.76,1.52,z,r,.14,r,[PI/2,0,0]);
    for(let j=0;j<8;j++){const a=j*PI/4;cyl(ivory,5.76+.95*Math.cos(a),1.52+.95*Math.sin(a),-3,.045,.1,.045,[PI/2,0,0]);if(j<3)box(0xffc75a,5.76,1.52,-2.83,1.08,.085,.09,[0,0,j*PI/3])}
    desk(5.1,-1.54,3.8);screen(4.06,-1.73);chair(4.4,-2.46);mug(5,-1.24);
    const ingots=[];
    for(let i=0;i<12;i++){const m=mesh(round,0xffbe3f,5.61+i%3*.41,1.04+Math.floor(i/6)*.16,-1.67+(Math.floor(i/3)%2)*.37,.38,.16,.31);m.castShadow=true;ingots.push(m)}
    // 零售接待区、等候沙发与绿植。
    soft(0xd56c42,-6.94,.53,2.96,.97,.73,2.12);soft(0xf28d52,-7.35,.96,2.96,.26,.82,2.21);
    for(const side of [-1,1])soft(0xf3aa66,-6.95,.94,2.96+side*.53,.77,.19,.94);
    cyl(wood,-5.88,.62,3.76,.52,.11,.52);cyl(teal,-5.88,.37,3.76,.16,.54,.16);books(-5.97,.68,3.7);
    desk(-4.7,2.67,2.71);soft(0x1b8880,-4.7,.62,3.12,2.58,.8,.16);beam(0xfdd79b,-4.7,.87,3.213,2.43,.05,.02);
    screen(-4.06,2.46);mug(-5.8,2.76);chair(-4.85,1.81,0x8e6045);
    for(const x of [-1.13,1.13,4.06,6.17]){
      desk(x,2.96,2.04);chair(x,2.12,x<2?teal:0x495774);screen(x-.27,2.74,1.15,x<2?mint:0x80beff);
      if(x<2)books(x+.49,.98,3.11);else screen(x+.54,2.85,.61,amber);
    }
    cabinet(-1.8,4.21);cabinet(1.85,4.2);plant(3.29,4.11,.64);
    for(let i=0;i<3;i++){
      box(0x29605b,-5.3+i*5.26,.2,5.15,4.83,.21,.25);
      beam(0xffdf9c,-5.3+i*5.26,.29,5.15,4.7,.035,.26);
    }
    // 微缩人物。静态身躯、独立头部，值班员另有行走动作。
    const crew=[],skin=[0xfbb78b,0xdf916c,0xf4bf91,0xe6a273];
    function person(x,z,i,coat,walk=false,angle=0){
      const g=new T.Group();g.position.set(x,walk?.12:.35,z);g.rotation.y=angle;scene.add(g);
      const head=new T.Group();head.position.y=1.31;g.add(head);
      const hair=[0x352e37,0x693f31,0x29313e,0x352331][i%4];
      const block=(parent,c,x,y,z,w,h,d)=>mesh(round,c,x,y,z,w,h,d,parent);
      const legs=[];
      for(const j of [-1,1]){
        const leg=block(g,ink,j*.154,.29,0,.26,.46,.31);legs.push(leg);
        block(g,coat,j*.365,.75,.065,.19,.47,.26).rotation.x=-.45;
        block(g,skin[i%4],j*.365,.57,.205,.18,.18,.2);
        block(g,0x152835,j*.15,.08,.04,.28,.17,.4);
      }
      block(g,coat,0,.753,0,.59,.63,.43);block(g,ivory,0,.91,.225,.17,.25,.036);
      block(g,walk?teal:0xe17947,0,.79,.25,.073,.27,.025);
      block(head,skin[i%4],0,0,0,.67,.65,.608);block(head,hair,0,.26,-.024,.74,.245,.69);
      block(head,hair,-.26,.168,.25,.24,.21,.18).rotation.z=.17;
      for(const j of [-1,1]){
        block(head,hair,j*.31,.1,-.09,.11,.26,.43);
        block(head,ink,j*.14,-.017,.309,.058,.092,.035);
        if(i%3===1)block(head,0xe69273,j*.202,-.11,.314,.1,.036,.03);
      }
      if(i%3===0)mesh(sphere,hair,.17,.32,-.2,.22,.21,.22,head);
      if(walk){block(head,0xffb63e,0,.41,0,.76,.12,.69);block(head,amber,0,.36,.31,.61,.07,.29)}
      crew.push({g,head,legs,i});return g;
    }
    person(-5.5,-2.56,2,0x4375aa);person(-.94,-3.5,1,0xf7eee2);person(.94,-3.5,4,0x163f59);
    person(4.43,-2.46,1,0x28716d);person(-4.81,1.84,3,0xf9eac9);person(-4.58,3.84,5,0x708ec7,true,PI);
    person(-1.1,2.12,0,0xffedcf);person(1.16,2.12,4,0x349a99);person(4,2.07,6,0x315473);person(6.17,2.08,3,0xec8e58);
    const manager=person(.4,0,2,0xffb039,true);
    const markers=desks.map(([x,z])=>{
      const ring=mesh(new T.TorusGeometry(.48,.042,6,32),0xffe29a,x,.14,Math.sign(z)*.41,1,1,1,scene,true);ring.rotation.x=PI/2;
      const lamp=mesh(sphere,0x6beab8,x,1.93,z,.105,.105,.105,scene,true);
      const light=new T.PointLight(0xffca83,0,5,1.8);light.position.set(x,2.67,z);scene.add(light);
      return {ring,lamp,light};
    });
    for(const {geo,bright,items} of batches.values()){
      const mesh=new T.InstancedMesh(geo,bright?glow:lit,items.length);
      items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
      mesh.receiveShadow=!bright;mesh.castShadow=!bright;scene.add(mesh);
    }
    // 将阴影烘到静态灯贴图，仅改变昼夜灯光与任务标记。
    renderer.shadowMap.needsUpdate=true;
    const ray=new T.Raycaster(),floorPlane=new T.Plane(new T.Vector3(0,1,0),-.82),vec=new T.Vector3();
    const reduced=matchMedia('(prefers-reduced-motion:reduce)');
    let target,stage,labels,select,info,frame=0,last=0,viewW=0,viewH=0,inView=true,dirty=true,paused=false;
    let yaw=.44,elev=.655,zoom=1,focusX=0,focusZ=0,walkTo=.4,walkZ=0;
    const reset=()=>{yaw=.44;elev=.655;zoom=1;focusX=focusZ=0;invalidate()};
    const observer=new ResizeObserver(()=>invalidate());
    const visibility=new IntersectionObserver(entries=>{inView=entries.at(-1).isIntersecting;if(inView)invalidate()});
    function resize(){
      const w=stage.clientWidth,h=stage.clientHeight;
      if(!w||!h)return;
      if(w!==viewW||h!==viewH){viewW=w;viewH=h;renderer.setSize(w,h,false)}
      const sn=Math.abs(Math.sin(yaw)),cs=Math.abs(Math.cos(yaw));
      const span=(17.2*cs+11.2*sn+1.1),high=((17.2*sn+11.2*cs)*Math.sin(elev)+5.6*Math.cos(elev)+.8);
      const size=Math.max(high,span*h/w)/zoom;
      camera.left=-size*w/h/2;camera.right=-camera.left;camera.top=size/2;camera.bottom=-size/2;
      camera.position.set(focusX+38*Math.sin(yaw)*Math.cos(elev),1+38*Math.sin(elev),focusZ+38*Math.cos(yaw)*Math.cos(elev));
      camera.lookAt(focusX,1,focusZ);camera.updateProjectionMatrix();camera.updateMatrixWorld();
      // 聚焦时也保留其它部门的入口。先摆当前工位，再沿边缘避开其它气泡和镜头按钮。
      const placed=[];
      const pins=labels.map(({node,room})=>({node,room,width:node.offsetWidth,height:node.offsetHeight}));
      pins.sort((a,b)=>Number(b.room===info.active)-Number(a.room===info.active));
      for(const {node,room,width,height} of pins){
        const [x,z]=desks[room];vec.set(x,2.52,z).project(camera);
        const cx=(vec.x+1)*w/2,cy=(1-vec.y)*h/2;
        const left=width/2+6,top=height+Math.min(58,w<680?40:58);
        const baseX=T.MathUtils.clamp(cx,left,w-left),baseY=T.MathUtils.clamp(cy,top,h-64);
        let px=baseX,py=baseY,best=Infinity;
        for(const i of [0,-1,1,-2,2,-3,3])for(const j of [0,-1,1,-2,2,-3,3,-4,4]){
          const a=T.MathUtils.clamp(baseX+i*(width+7),left,w-left),b=T.MathUtils.clamp(baseY+j*(height+10),top,h-64);
          const distance=(cx-a)**2+(cy-b)**2;
          if(distance>=best||placed.some(r=>Math.abs(r.x-a)<(width+r.width)/2+4&&Math.abs(r.y-b)<height+8))continue;
          px=a;py=b;best=distance;
        }
        placed.push({x:px,y:py,width});
        node.dataset.edge=cx<0?'left':cx>w?'right':cy<0?'top':cy>h?'bottom':'';
        node.style.left=`${px}px`;node.style.top=`${py}px`;
      }
    }
    function update(){
      const {night,active,rooms,cash,warning}=info;
      fill.color.set(night?0x91b5ea:0xfff6e4);fill.intensity=night?.84:1.92;
      sun.intensity=night?.42:1.86;rim.intensity=night?.52:.65;
      glowing.forEach(m=>m.material.color.set(night?0x183650:0xbce9f4));
      ingots.forEach((m,i)=>m.visible=i<Math.min(12,Math.round(cash/100)));
      markers.forEach(({ring,lamp,light},i)=>{
        const r=rooms.find(o=>o.room===i),chosen=i===active;
        lamp.visible=!!r;lamp.material.color.set(r?.alert?0xff5a4e:r?.picked?0x47ffca:0xffbe43);
        ring.visible=chosen||!!r?.picked;ring.material.color.set(chosen?0xffc149:0x24e2ab);
        light.color.set(r?.alert||(warning&&i===2)?0xff6145:chosen?0xffdc8d:0xffc486);
        light.intensity=night?(chosen?8:4.6):chosen?3:0;
      });
      if(active>=0){walkTo=desks[active][0];walkZ=Math.sign(desks[active][1])*.41}
      else {walkTo=0;walkZ=0}
      labels.forEach(({node,room})=>node.setAttribute('aria-pressed',String(room===active)));
      invalidate();
    }
    function draw(t){
      frame=0;if(!target?.isConnected||document.hidden||!inView)return;
      const moving=!(paused||reduced.matches);
      if(!dirty&&t-last<1000/24){frame=requestAnimationFrame(draw);return}
      const dt=Math.min(.09,(t-last)/1000);last=t;
      if(dirty)resize();dirty=false;
      const dist=walkTo-manager.position.x;
      const speed=moving?Math.min(Math.abs(dist),dt*8):Math.abs(dist);
      manager.position.x+=Math.sign(dist)*speed;
      const walking=moving&&Math.abs(dist)>.08;
      manager.position.z=walking?0:walkZ;manager.rotation.y=walking?Math.sign(dist)*1.55:(walkZ<0?-.7:.3);
      manager.position.y=.12+(walking?Math.abs(Math.sin(t*.013))*.11:0);
      for(const c of crew){c.head.rotation.y=moving?.19*Math.sin(t*.001+c.i*3):0;c.head.position.y=1.31+(moving?.025*Math.sin(t*.002+c.i):0)}
      for(const [i,marker] of markers.entries())if(marker.lamp.visible)marker.lamp.position.y=1.93+(moving?.09*Math.sin(t*.004+i):0);
      renderer.render(scene,camera);
      if(moving)frame=requestAnimationFrame(draw);
    }
    function invalidate(){dirty=true;if(!frame&&stage)frame=requestAnimationFrame(draw)}
    const wake=()=>{if(!document.hidden)invalidate()};
    const pointers=new Map();let drag=false,pinch=0;
    const gap=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
    function scale(v){zoom=T.MathUtils.clamp(v,.76,2.05);if(zoom<=1.1)focusX=focusZ=0;invalidate()}
    canvas.addEventListener('pointerdown',e=>{
      canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});drag=pointers.size>1;if(pointers.size===2)pinch=gap();
    });
    canvas.addEventListener('pointermove',e=>{
      const pt=pointers.get(e.pointerId);if(!pt)return;
      const dx=e.clientX-pt.x,dy=e.clientY-pt.y;
      if(!drag&&Math.hypot(dx,dy)<4)return;
      drag=true;pt.x=e.clientX;pt.y=e.clientY;
      if(pointers.size>1){const next=gap();if(pinch>0)scale(zoom*next/pinch);pinch=next;return}
      yaw=T.MathUtils.clamp(yaw-dx*.008,-.95,1.04);elev=T.MathUtils.clamp(elev+dy*.006,.41,1.21);invalidate();
    });
    canvas.addEventListener('pointercancel',e=>pointers.delete(e.pointerId));
    canvas.addEventListener('pointerup',e=>{
      pointers.delete(e.pointerId);if(drag||!select)return;
      const rect=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),camera);
      if(!ray.ray.intersectPlane(floorPlane,vec))return;
      const room=desks.findIndex(([x,z])=>Math.abs(vec.x-x)<2.58&&Math.abs(vec.z-z)<2.36);
      if(room>=0)select(room);
    });
    function control(cmd){
      if(cmd==='reset')reset();
      if(cmd==='left'||cmd==='right'){yaw=T.MathUtils.clamp(yaw+(cmd==='left'?-.24:.24),-.95,1.04);invalidate()}
      if(cmd==='out'||cmd==='in')scale(zoom*(cmd==='out'?.83:1.2));
      if(cmd==='pause'){paused=!paused;invalidate()}
      if(cmd==='focus'&&info.active>=0){[focusX,focusZ]=desks[info.active].map(v=>v*.71);scale(1.7)}
    }
    function detach(){observer.disconnect();visibility.disconnect();document.removeEventListener('visibilitychange',wake);cancelAnimationFrame(frame);frame=0;target=null;stage=null;select=null;pointers.clear()}
    function attach(container,state,callback){
      detach();target=stage=container;select=callback;info=state;
      container.prepend(canvas);
      labels=Array.from(container.querySelectorAll('[data-room]'),node=>({node,room:Number(node.dataset.room)}));
      observer.observe(stage);visibility.observe(stage);document.addEventListener('visibilitychange',wake);inView=true;update();
    }
    function choose(room){info.active=room;if(zoom>1.1)[focusX,focusZ]=desks[room].map(v=>v*.71);update()}
    return {attach,detach,choose,control,get paused(){return paused}};
  }
  return {create,jobRoom,roomNames};
})();
