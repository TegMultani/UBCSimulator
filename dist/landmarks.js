/* Public campus footprints establish position and orientation. Facade details
   are original procedural geometry and textures drawn from UBC references. */
const CAMPUS_EAST = [0.882, -0.471];

function paint(T, width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function masonry(T) {
  return paint(T, 512, 256, (ctx, w, h) => {
    let seed = 34767;
    const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    ctx.fillStyle = '#938c80';
    ctx.fillRect(0, 0, w, h);
    for (let row = 0; row < 16; row++) {
      let x = -rand() * 50;
      while (x < w) {
        const length = 16 + rand() * 32;
        const grey = 134 + Math.floor(rand() * 52);
        ctx.fillStyle = 'rgb(' + [grey + 6, grey + 3, grey - 3].join(',') + ')';
        ctx.fillRect(x + 1, row * 16 + 1, length - 1, 14);
        x += length;
      }
    }
  });
}

function glazing(T, rows, columns, modern) {
  return paint(T, 1024, 512, (ctx,w,h) => {
    const cw=w/columns, ch=h/rows;
    for (let r=0;r<rows;r++) for (let c=0;c<columns;c++) {
      const seed = Math.abs(Math.sin(89*c+51*r+453));
      const gradient=ctx.createLinearGradient(0,r*ch,0,(r+1)*ch);
      gradient.addColorStop(0, modern ? '#8baeb6' : '#87aba0');
      gradient.addColorStop(0.57, modern ? '#67878d' : '#648c80');
      gradient.addColorStop(1, modern ? '#354c54' : '#354e47');
      ctx.fillStyle=gradient; ctx.fillRect(c*cw,r*ch,cw,ch);
      ctx.fillStyle='rgba(232,235,192,'+(0.04+seed*0.13)+')';
      ctx.fillRect(c*cw,r*ch,cw,ch*(0.22+seed*0.32));
      ctx.fillStyle='rgba(17,32,31,.28)';
      ctx.fillRect(c*cw+cw*.06,(r+.77)*ch,cw*.36,ch*.19);
      ctx.fillRect(c*cw+cw*.63,(r+.7)*ch,cw*.14,ch*.27);
      ctx.fillStyle=modern?'#abc0bc':'#c3cec0';
      ctx.fillRect(c*cw,r*ch,1.6,ch);ctx.fillRect(c*cw,r*ch,cw,2.2);
      ctx.fillStyle=modern?'#4c6770':'#445b52';
      ctx.fillRect(c*cw+2,r*ch,1.2,ch);
    }
  });
}

function traceriedWindow(T) {
  return paint(T, 384, 512, (ctx,w,h)=>{
    ctx.clearRect(0,0,w,h);
    function arch(x,y,width,height,fill) {
      ctx.beginPath();ctx.moveTo(x,y+height);ctx.lineTo(x,y+height*.37);
      ctx.quadraticCurveTo(x,y+height*.17,x+width/2,y);
      ctx.quadraticCurveTo(x+width,y+height*.17,x+width,y+height*.37);
      ctx.lineTo(x+width,y+height);ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    }
    arch(0,0,w,h,'#d8cdb7');arch(12,14,w-24,h-24,'#625e53');
    arch(19,23,w-38,h-37,'#a59b87');
    for(let i=0;i<4;i++) {
      const x=27+i*83;
      const y=95+Math.abs(i-1.5)*49;
      arch(x,y,76,h-y-22,i%2?'#405663':'#526b70');
      ctx.fillStyle='#a59e88';ctx.fillRect(x,y+125,76,5);
      ctx.fillRect(x,382,76,6);ctx.fillRect(x+36,y+60,3,h-y-82);
    }
    ctx.strokeStyle='#d3c9b0';ctx.lineWidth=5;
    for (const [x,y,r] of [[192,90,32],[142,128,21],[242,128,21]]) {
      ctx.beginPath();ctx.moveTo(x,y-r);ctx.bezierCurveTo(x+r,y-4,x+r,y+8,x,y+r);
      ctx.bezierCurveTo(x-r,y+8,x-r,y-4,x,y-r);ctx.fillStyle='#51656b';ctx.fill();ctx.stroke();
    }
  });
}

function clockDial(T) {
  return paint(T,256,256,(ctx,w,h)=>{
    ctx.translate(w/2,h/2);
    ctx.fillStyle='#f1ecdb';ctx.beginPath();ctx.arc(0,0,125,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#535247';ctx.lineWidth=5;ctx.stroke();
    for(let i=0;i<60;i++) {
      ctx.save();ctx.rotate(i*Math.PI/30);ctx.fillStyle='#333d3b';
      ctx.fillRect(i%5?-1:-3.5,-113,i%5?2:7,i%5?4:16);ctx.restore();
    }
    for(const [angle,length,width] of [[-.92,67,8],[1.02,96,5]]) {
      ctx.save();ctx.rotate(angle);ctx.fillRect(-width/2,-length,width,length+12);ctx.restore();
    }
    ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.fill();
  });
}

function makeStudio(T, group) {
  const batches=new Map(), colors=new Map();
  const unit=new T.BoxGeometry(), dummy=new T.Object3D();
  const material=(color)=>{
    if(typeof color!=='string') return color;
    if(!colors.has(color)) colors.set(color,new T.MeshStandardMaterial({color,roughness:.85}));
    return colors.get(color);
  };
  function add(geometry,color,x,y,z){
    const obj=new T.Mesh(geometry,material(color));
    obj.position.set(x,y,z);obj.castShadow=true;obj.receiveShadow=true;group.add(obj);return obj;
  }
  function box(x,y,z,w,h,d,color,rotation=0) {
    const mat=material(color);
    if(!batches.has(mat)) batches.set(mat,[]);
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,0,rotation);
    dummy.updateMatrix();batches.get(mat).push(dummy.matrix.clone());
  }
  function surface(x,y,z,w,h,map,angle=0,cutout=false) {
    const mat=new T.MeshStandardMaterial({map,roughness:.68,alphaTest:cutout?.45:0});
    const face=add(new T.PlaneGeometry(w,h),mat,x,y,z);face.rotation.y=angle;
    face.castShadow=false;return face;
  }
  // Extrude a roof or parapet profile from rear to front in local coordinates.
  function profile(points,z,depth,color) {
    const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
    return add(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),color,0,0,z);
  }
  function finish(){
    for(const [mat,matrices] of batches) {
      const instance=new T.InstancedMesh(unit,mat,matrices.length);
      matrices.forEach((matrix,i)=>instance.setMatrixAt(i,matrix));
      instance.castShadow=true;instance.receiveShadow=true;group.add(instance);
    }
  }
  return {box,add,profile,surface,finish};
}

function frame(T, scene, building, direction) {
  const normal=Array.isArray(direction)?direction:CAMPUS_EAST.map(v=>direction*v);
  const yaw=Math.atan2(normal[0],normal[1]);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const verts=building.polygons.flatMap(p=>p[0]).map(([x,z])=>[c*x-s*z,s*x+c*z]);
  const xs=verts.map(p=>p[0]),zs=verts.map(p=>p[1]);
  const left=Math.min(...xs),right=Math.max(...xs),front=Math.max(...zs),back=Math.min(...zs);
  const mid=(left+right)/2;
  const group=new T.Group();
  group.name=building.name;group.rotation.y=yaw;group.position.set(c*mid+s*front,0,-s*mid+c*front);
  scene.add(group);
  return {group,w:right-left,d:front-back,verts:verts.map(([x,z])=>[x-mid,z-front])};
}
function koerner(T,S,b,w,d) {
  const {box,profile,surface}=S, h=b.height;
  const granite='#9d9a90',zinc='#98a19b', frame='#bac5b6', glass='#4f7768';
  const base=h*.21, top=h*.75, span=w*.95, nave=w*.147;
  box(0,base/2,-d*.49,w,base,d*.8,granite);
  box(0,base-.52,-.72,span,.75,1.4,'#73825a');
  for(let x=-span/2+.55;x<span/2;x+=1.15) box(x,base-1.3,-.57,.88,.85,.25,'#475b5b');
  box(0,(base+top)/2,-d*.49,span,top-base,d*.8,glass);
  const outer=span/2, inner=nave/2, panel=outer-inner;
  const glazingMap=glazing(T,6,10,false);
  for(const side of [-1,1]) {
    const cx=side*(inner+panel/2);
    surface(cx,(base+top)/2,-d*.085,panel,top-base,glazingMap);
    for (let col=0;col<=5;col++) {
      const x=side*(inner+col*panel/5);
      box(x,(base+top)/2,-d*.081,.13,top-base,.6,frame);
      for(let level=0;level<3;level++) box(x,base+(level+.87)*(top-base)/3,-d*.05,.4,.24,1.65,zinc);
    }
    for(let level=0;level<=3;level++) {
      const y=base+level*(top-base)/3;
      box(cx,y,-d*.077,panel,.22,.64,frame);
      if(level<3) box(cx,y+.46,-d*.08,panel,.5,.28,'#728575');
    }
    // Attic glazing is set back behind a shallow projecting metal roof.
    const aw=panel*.85;
    box(cx,top+1.7,-d*.55,aw,3.4,d*.59,'#67857a');
    surface(cx,top+1.6,-d*.249,aw,3.1,glazing(T,1,14,false));
    box(cx,top+3.48,-d*.55,aw+1,.42,d*.65,zinc);
    for(let k=0;k<16;k++) box(cx-aw/2+k*aw/15,top+3.72,-d*.55,.09,.05,d*.61,'#b0b7aa');
  }
  // The central vault runs front to back, like the spine of the open book.
  const spring=h*.923, radius=nave*.64;
  const arch=[[ -radius,top-.2],[-radius,spring-1]];
  for(let i=0;i<=14;i++) {
    const t=i*Math.PI/14;
    arch.push([-radius*Math.cos(t),spring-1+Math.sin(t)*(h-spring+1)]);
  }
  arch.push([radius,top-.2]);
  profile(arch,-d*.94,d*.84,'#90b7af');
  box(0,(base+spring)/2,-d*.49,nave,spring-base,d*.8,'#49746d');
  surface(0,(base+spring)/2,-d*.085,nave,spring-base,glazing(T,5,6,false));
  for(let i=0;i<14;i++) {
    const p=arch[2+i],q=arch[3+i],dx=q[0]-p[0],dy=q[1]-p[1];
    box((p[0]+q[0])/2,(p[1]+q[1])/2,-d*.49,Math.hypot(dx,dy)+.07,.19,d*.9,zinc,Math.atan2(dy,dx));
  }
  box(0,1.65,-.04,nave+1.5,3.3,.22,'#435851');
  surface(0,1.64,.08,nave,3.08,glazing(T,1,6,false));
  box(0,3.52,.5,nave+2.6,.3,2.1,zinc);
  const sign=paint(T,768,72,(ctx,w,h)=>{
    ctx.fillStyle='#b6b8ad';ctx.fillRect(0,0,w,h);ctx.textAlign='center';
    ctx.font='500 29px Georgia';ctx.fillStyle='#374640';ctx.fillText('THE WALTER C. KOERNER LIBRARY',w/2,46);
  });
  surface(0,3.57,1.56,nave+2.4,.77,sign);
  // Punched diamond windows on the west elevation.
  box(0,top*.52,-d*.89,span,top*1.04,.4,'#afa99a');
  for(let row=0;row<3;row++) for(let col=0;col<18;col++)
    box((col-8.5)*span/19,base+(row+.4)*(top-base)/3,-d*.91,.91,.91,.16,'#55706c',Math.PI/4);
}

function barber(T,S,b,w,d,verts) {
  const {box,profile,surface}=S,h=b.height;
  const stone='#9e9b90', trim='#d1c7ae', slate='#54625f';
  const frontPoints=verts.filter(v=>v[1]>-3.5).map(v=>v[0]);
  const coreL=Math.min(...frontPoints), coreR=Math.max(...frontPoints);
  const cw=coreR-coreL,cx=(coreR+coreL)/2,back=-d+.55;
  const wingFront=-12,wingTop=h*.78,coreTop=h*.86;
  const stoneMap=masonry(T),arched=traceriedWindow(T);
  const newGlass=glazing(T,6,12,true);
  const rearTop=h*.83;
  box(0,rearTop/2,back+d*.31,w-2,rearTop,d*.62,'#a8b4af');
  surface(0,rearTop/2,back-.03,w-2,rearTop,glazing(T,6,54,true),Math.PI);
  for (const [left,right] of [[-w/2+3,coreL],[coreR,w/2-2]]) {
    const width=right-left, mid=(left+right)/2,depth=wingFront-back;
    box(mid,wingTop/2,wingFront-depth/2,width,wingTop,depth,'#8e9d99');
    box(mid,2.3,wingFront+.04,width,4.6,.6,'#b0ac9b');
    const bays=Math.max(1,Math.round(width/18));
    for(let i=0;i<bays;i++){
      const bay=width/bays,x=left+(i+.5)*bay;
      surface(x,(wingTop+4.4)/2,wingFront+.35,bay-.65,wingTop-4.4,newGlass);
      box(x,wingTop,wingFront+.30,bay,.35,1.1,'#bbc4ba');
      surface(x,2.1,wingFront+.38,bay-2.0,3.5,glazing(T,2,8,true));
      box(x-bay/2+.21,wingTop/2,wingFront+.30,.45,wingTop,.72,'#c4c4b6');
    }
    surface(mid<cx?left-.01:right+.01,(wingTop+3)/2,wingFront-depth/2,depth,wingTop-3,
      glazing(T,5,18,true),mid<cx?-Math.PI/2:Math.PI/2);
  }

  // The original reading hall and its projecting west stone bays sit ahead of the glazed additions.
  box(cx,coreTop/2,-17,cw,coreTop,26,stone);
  surface(cx,coreTop/2,-3.98,cw,coreTop,stoneMap);
  profile([[coreL,coreTop-.05],[cx,coreTop+2.8],[coreR,coreTop-.05]],-27,22.9,slate);
  const center=cw*.33, top=h*.94;
  box(cx,top/2,-4.2,center,top,2,stone);
  surface(cx,top/2,-3.19,center,top,stoneMap);
  profile([[cx-center/2,top-.12],[cx,top+1.6],[cx+center/2,top-.12]],-4,1,trim);
  surface(cx,top*.68,-3.13,center*.65,top*.32,arched,0,true);
  for(const side of [-1,1]) {
    const x=cx+side*cw*.342, bay=cw*.278, bayTop=h*.55;
    box(x,bayTop/2,-2.67,bay,bayTop,5.2,stone);
    surface(x,bayTop/2,-.055,bay,bayTop,stoneMap);
    for(let idx=0;idx<2;idx++) {
      const wh=idx===0?2.5:4.65,y=idx===0?3.05:9.45;
      box(x,y,.01,bay*.78,wh+.5,.22,trim);
      surface(x,y,.14,bay*.70,wh,glazing(T,idx===0?1:3,6,true));
      for(let k=1;k<6;k++) box(x+bay*.7*(k/6-.5),y,.16,.1,wh,.12,trim);
    }
    box(x,bayTop,.07,bay+.3,.42,.9,trim);
    for(let i=0;i<5;i++) box(x-bay*.42+i*bay*.21,bayTop+.42,-.02,bay*.09,.57,.55,trim);
    const atticX=cx+side*cw*.32;
    box(atticX,coreTop*.84,-3.9,2.55,2.55,.36,trim);
    surface(atticX,coreTop*.84,-3.69,2.1,2.2,glazing(T,2,2,true));
    for(const px of [coreL+.25,coreR-.25,cx+side*center*.5]) {
      box(px,(coreTop+1)/2,-3.69,.48,coreTop+1,.66,trim);
    }
    box(x,coreTop+.12,-3.98,bay+1.8,.48,.8,trim);
    const finialX=cx+side*(cw*.48);
    box(finialX,coreTop+.64,-4.21,.64,1.3,.64,trim);
    S.add(new T.ConeGeometry(.52,1.6,4),slate,finialX,coreTop+2.0,-4.21);
  }
  // Recessed double door and voussoirs under the tall stained-glass window.
  box(cx,4.1,-2.8,center*.95,8.2,1.1,stone);
  const portal=paint(T,384,384,(ctx,w,h)=>{
    ctx.clearRect(0,0,w,h);
    function opening(m,y,color){
      ctx.beginPath();ctx.moveTo(m,h);ctx.lineTo(m,h*.5);
      ctx.quadraticCurveTo(m,h*.29,w/2,y);ctx.quadraticCurveTo(w-m,h*.29,w-m,h*.5);
      ctx.lineTo(w-m,h);ctx.fillStyle=color;ctx.fill();
    }
    opening(0,3,'#d7cbb1');opening(12,20,'#827969');opening(20,32,'#c4b79e');opening(34,50,'#423c32');
    ctx.fillStyle='#645540';ctx.fillRect(52,190,134,190);ctx.fillRect(198,190,134,190);
    ctx.fillStyle='#c4ad6f';ctx.fillRect(168,260,4,30);ctx.fillRect(212,260,4,30);
  });
  surface(cx,3.62,-2.2,center*.59,6,portal,0,true);
  for(let n=0;n<4;n++) box(cx,.13+n*.16,-.6-n*.45,center*.8,.26+n*.32,.51,trim);
}
function ladner(T,S,b,w,d) {
  const {box,surface}=S,h=b.height, z=-d/2;
  const concrete='#b6b1a0', edge='#ccc7b6', slit='#414743';
  box(0,h*.456,z,w*.91,h*.912,d*.91,concrete);
  box(0,h*.949,z,w,h*.102,d,concrete);
  box(0,h-.11,z,w+.1,.22,d+.1,'#8d8b7a');
  const faceHeight=h*.948, dial=clockDial(T);
  for(let side=0;side<4;side++) {
    const angle=side*Math.PI/2, nx=Math.sin(angle),nz=Math.cos(angle);
    const tangentX=nz,tangentZ=-nx, depth=side%2?w/2:d/2, width=side%2?d:w;
    const place=(across,out)=>[tangentX*across+nx*out,z+tangentZ*across+nz*out];
    const clock=place(0,depth+.025);
    surface(clock[0],faceHeight,clock[1],width*.53,width*.53,dial,angle,true);
    for(let n=-2;n<=2;n++) {
      const [x,zz]=place(n*width*.129,depth*.916);
      box(x,h*.856,zz,side%2?.04:.18,h*.088,side%2?.18:.04,slit);
    }
    for(let n=1;n<12;n++){
      const [x,zz]=place(0,depth*.916);
      box(x,h*.068*n,zz,side%2?.015:width*.85,.035,side%2?width*.85:.015,'#a19e8f');
    }
    const [x,zz]=place(-width*.39,depth*.917);
    box(x,h*.462,zz,side%2?.055:.105,h*.865,side%2?.105:.055,edge);
  }
  // Slim inset up the southeast edge is visible from the library lawn.
  box(w*.34,h*.44,z+d*.46,.21,h*.86,.05,'#76786e');
  box(0,.18,z,w+1.05,.36,d+1.05,'#aaa493');
}

function hennings(T,S,b,w,d,verts) {
  const {box,surface}=S,h=b.height,stone='#99988f',trim='#d8d6c7';
  const stoneTexture=masonry(T);stoneTexture.wrapS=stoneTexture.wrapT=T.RepeatWrapping;stoneTexture.repeat.set(.12,.12);
  // Surveyed outline, including the recessed north entrance, not a bounding box.
  const shape=new T.Shape(verts.map(([x,z])=>new T.Vector2(x,-z)));
  for(const [bottom,height,color] of [[0,h*.67,stone],[h*.67,h*.33,trim]]) {
    const mesh=S.add(new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false}),color,0,bottom,0);
    mesh.rotation.x=-Math.PI/2;
    if(bottom===0){mesh.material.map=stoneTexture;mesh.material.color.set('#ffffff');}
  }
  const windows=glazing(T,3,2,true),mason=masonry(T);
  // Stone piers and tall divided windows on the Agricultural Road elevation.
  for(let x=-w/2+3;x<w/2-2;x+=4.5) {
    if(Math.abs(x)<8)continue;
    surface(x,h*.37,.035,2.1,h*.49,windows);
    box(x,h*.12,.10,2.5,.24,.32,trim);
    box(x,h*.62,.10,2.5,.28,.32,trim);
    surface(x,h*.82,.04,2.1,2.5,glazing(T,1,2,true));
  }
  for(const side of [-1,1]) {
    surface(side*6.4,h*.34,.34,2.1,h*.68,mason);
    box(side*6.4,h*.34,.0,2.1,h*.68,.65,stone);
    surface(side*3.15,h*.46,-2.12,2.2,h*.40,windows);
  }
  surface(0,2.25,-2.10,4.3,3.4,glazing(T,1,4,true));
  box(0,h*.68,-.8,15.5,.55,2.7,trim);
  box(0,h-.2,-d/2,w+.15,.4,d+.1,'#aaa99c');
  for(let n=0;n<4;n++)box(0,.10+n*.14,-.25-n*.48,11,.20+n*.28,.5,'#b9b5a7');
  const sign=paint(T,768,128,(ctx,width,height)=>{
    ctx.fillStyle='#243e4c';ctx.fillRect(0,0,width,height);
    ctx.fillStyle='#f4f2e7';ctx.textAlign='center';ctx.font='34px sans-serif';
    ctx.fillText('HENNINGS BUILDING',width/2,51);ctx.font='23px sans-serif';
    ctx.fillText('Physics & Astronomy',width/2,96);
  });
  surface(0,4.65,-2.08,5.2,.87,sign);
  // Repeated windows on the two side elevations.
  for(const side of [-1,1])for(let z=-5;z>-d+3;z-=4.5)for(let row=0;row<4;row++)
    surface(side*(w/2+.03),2+row*3.8,z,2.2,2.5,windows,side*Math.PI/2);
}

export function addLandmarks(THREE, scene, campus, buildingBase) {
  for(const [code,dir,build] of [['KLIB',1,koerner],['IBLC',-1,barber],['CLCK',-1,ladner],['HENN',[-.471,-.882],hennings]]) {
    const building=campus.buildings.find(entry=>entry.code===code);
    if(!building) continue;
    const {group,w,d,verts}=frame(THREE,scene,building,dir);
    group.position.y=buildingBase(building);
    const studio=makeStudio(THREE,group);
    build(THREE,studio,building,w,d,verts);
    studio.finish();
  }
}
