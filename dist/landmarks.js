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
  function box(x,y,z,w,h,d,color,rotation=0,yaw=0) {
    const mat=material(color);
    if(!batches.has(mat)) batches.set(mat,[]);
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,yaw,rotation,'YXZ');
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
  const yaw=Math.atan2(direction*CAMPUS_EAST[0],direction*CAMPUS_EAST[1]);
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

// A continuous strip of glazing, sampled in metres so the panel scale holds
// across both the shallow projecting bays and the long reading-room windows.
function barberGlass(T) {
  const map=paint(T,1024,512,(ctx,w,h)=>{
    const sky=ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#789cac');sky.addColorStop(.46,'#587d8a');sky.addColorStop(1,'#314e54');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    for(let floor=0;floor<4;floor++) {
      const y=floor*h/4,fh=h/4;
      for(let pane=0;pane<12;pane++) {
        const x=pane*w/12,pw=w/12,variation=Math.sin(73*pane+19*floor);
        ctx.fillStyle=variation>.15?'rgba(210,192,143,.16)':'rgba(15,40,56,.19)';
        ctx.fillRect(x,y,pw,fh);
        // Ceiling planes, recessed lights, and desks seen through the glass.
        ctx.fillStyle='rgba(189,198,184,.19)';
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+pw,y);ctx.lineTo(x+pw,y+17);ctx.lineTo(x,y+31);ctx.fill();
        if(variation>-.4){
          ctx.fillStyle='rgba(237,217,169,.60)';ctx.fillRect(x+9,y+19,pw*.53,2);
          ctx.fillStyle='rgba(30,45,46,.52)';ctx.fillRect(x+11,y+fh*.78,pw*.69,4);
          ctx.fillRect(x+15,y+fh*.78,3,fh*.22);ctx.fillRect(x+pw*.66,y+fh*.78,3,fh*.22);
        }
        ctx.fillStyle='#354e5a';ctx.fillRect(x,y,2.6,fh);
        ctx.fillStyle='#a0b1ad';ctx.fillRect(x+2.6,y,1.2,fh);
      }
      ctx.fillStyle='#516670';ctx.fillRect(0,y+fh*.62,w,3);
      ctx.fillStyle='#a5b6b9';ctx.fillRect(0,y+fh*.62,w,1);
      ctx.fillStyle='#435761';ctx.fillRect(0,y+fh-8,w,8);
    }
    // Broken reflections of the street trees cross several panes at once.
    let seed=781;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(const [trunk,crown] of [[190,220],[710,153]]){
      ctx.strokeStyle='rgba(48,62,52,.24)';ctx.lineWidth=5;
      ctx.beginPath();ctx.moveTo(trunk+8,h);ctx.quadraticCurveTo(trunk-8,h*.70,trunk,crown);ctx.stroke();
      for(let k=0;k<13;k++){
        const dx=(random()-.5)*205,dy=random()*130;
        ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(trunk,h*.77);
        ctx.quadraticCurveTo(trunk+dx*.30,crown+dy+56,trunk+dx,crown+dy);ctx.stroke();
        for(let leaf=0;leaf<36;leaf++){
          ctx.fillStyle=leaf%3?'rgba(48,80,66,.11)':'rgba(146,155,106,.12)';
          ctx.beginPath();ctx.ellipse(trunk+dx+(random()-.5)*78,crown+dy+(random()-.5)*56,3+random()*11,2+random()*6,0,0,Math.PI*2);ctx.fill();
        }
      }
    }
  });
  map.wrapS=T.RepeatWrapping;
  return new T.MeshStandardMaterial({map,roughness:.34,metalness:.16});
}

function barberWings(T,S,verts,front,top,entryX) {
  const pale='#c8c7ba',metal='#a4adb0',dark='#49545e',sill='#828d90';
  const glass=barberGlass(T),base=-2.6,plinth=3.25;
  const glassPositions=[],glassUVs=[],glassIndices=[];
  // Trim the GIS ring where the separately modelled west elevation begins.
  const ring=[];
  for(let i=0;i<verts.length-1;i++){
    const a=verts[i],b=verts[i+1];
    if(a[1]<=front)ring.push(a);
    if((a[1]<front && b[1]>front)||(b[1]<front && a[1]>front)){
      const t=(front-a[1])/(b[1]-a[1]);
      ring.push([a[0]+t*(b[0]-a[0]),front]);
    }
  }
  const outline=new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z)));
  const body=new T.ExtrudeGeometry(outline,{depth:top-base,bevelEnabled:false});
  body.rotateX(-Math.PI/2);
  S.add(body,pale,0,base,0);
  const sign=paint(T,1024,80,(ctx,w,h)=>{
    ctx.fillStyle='#36474c';ctx.fillRect(0,0,w,h);
    ctx.font='500 40px Georgia';ctx.fillStyle='#ede4cd';ctx.textAlign='center';
    ctx.fillText('IRVING K. BARBER LEARNING CENTRE',w/2,55);
  });
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    if(length<.15)continue;
    const tx=dx/length,tz=dz/length,nx=-tz,nz=tx;
    const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,yaw=Math.atan2(nx,nz);
    if(z>-18 && Math.abs(x-entryX)<40)continue;
    if(nz>.85 && z>front-2)continue;
    function beam(u,y,out,width,height,depth,color,tilt=0){
      S.box(x+tx*u+nx*out,y,z+tz*u+nz*out,width,height,depth,color,tilt,yaw);
    }
    function window(u,bottom,head,width,out=.075){
      const start=glassPositions.length/3;
      for(const [across,v] of [[0,0],[1,0],[1,1],[0,1]]){
        const along=u+(across-.5)*width;
        glassPositions.push(x+tx*along+nx*out,bottom+v*(head-bottom),z+tz*along+nz*out);
        glassUVs.push((along+length/2)/18+i*.17,v*Math.min(1,(head-bottom)/(top-plinth)));
      }
      glassIndices.push(start,start+1,start+2,start,start+2,start+3);
    }
    beam(0,top+.12,0,length+.08,.24,.46,metal);
    beam(0,(base+plinth)/2,.015,length,plinth-base,.08,'#99998f');
    // Short returns between projecting bays are metal-clad reveals.
    if(length<3.5){
      beam(0,(top+plinth)/2,.045,length,top-plinth,.13,sill);
      continue;
    }
    const east=nz<-.85,north=nx<-.85,south=nx>.85;
    const entry=east && Math.abs(entryX-x)<length/2 && z<-45;
    const northEnd=north && x<-61;
    const southLobby=south && z<-45 && length>8;
    const cornerGlass=southLobby || (east && x>55);
    const ribbon=(south && z>-44)||(east && x>25 && z>-61);
    const darkEnd=northEnd || (x<-56 && !east && !south);
    const head=top-.42;
    const lower=entry?3.2:plinth+.38;
    beam(0,plinth+.02,.09,length,.28,.43,sill);
    if(darkEnd){
      beam(0,(top+plinth)/2,.08,length,top-plinth,.20,dark);
      for(let y=plinth+1.42;y<top;y+=1.42)beam(0,y,.20,length,.045,.05,'#303d48');
      for(let u=-length/2+2.8;u<length/2;u+=2.8)beam(u,(top+plinth)/2,.20,.04,top-plinth,.05,'#394650');
      if(length>10){
        const width=length*.78;
        beam(0,(head+lower)/2,.25,width+.48,head-lower+.38,.55,metal);
        window(0,lower,head,width,.55);
      }
    }else if(ribbon){
      // Pale precast piers separate the tall, deeply set south-wing lights.
      const bays=Math.max(2,Math.round(length/2.8)),pitch=length/bays;
      for(let y=plinth+1.05;y<top;y+=1.05)beam(0,y,.055,length,.035,.035,'#a5aaa2');
      for(let j=0;j<bays;j++){
        const u=-length/2+(j+.5)*pitch,width=pitch*.60;
        beam(u,(lower+head)/2,.10,width+.22,head-lower,.23,sill);
        window(u,lower+.1,head-.1,width,.235);
      }
      beam(0,head+.07,.22,length,.65,.52,pale);
    }else{
      const width=length-.38;
      window(0,lower,head,width);
      const bays=Math.max(1,Math.round(width/(entry?3.2:2.1)));
      for(let j=0;j<=bays;j++)beam(width*(j/bays-.5),(lower+head)/2,.15,.10,head-lower,.24,metal);
      for(let j=0;j<=4;j++)beam(0,lower+j*(head-lower)/4,.15,width,.12,.30,metal);
      beam(0,lower-.06,.18,length,.22,.62,metal);
    }
    if(east && x<-10 && length>5 && length<8){
      // Raised metal caps terminate the individual projecting East Mall bays.
      beam(0,top+.25,-.72,length+.22,.5,1.85,metal);
    }
    if(entry){
      const width=Math.min(length-.65,12),bottom=-.9,doorHeight=3.2;
      window(0,bottom,bottom+doorHeight,width,.15);
      for(let j=0;j<=8;j++){
        const u=width*(j/8-.5);
        beam(u,bottom+doorHeight/2,.19,.09,doorHeight,.18,'#ab9e7f');
        if(j>0 && j<8)beam(u+.17,bottom+1.1,.32,.055,.6,.1,metal);
      }
      beam(0,bottom+doorHeight,.19,width,.14,.22,metal);
      beam(0,2.98,.75,width+1.1,.34,1.65,dark);
      S.surface(x+nx*1.59,2.99,z+nz*1.59,width+.85,.50,sign,yaw);
    }else if(cornerGlass){
      // The two-storey lobby turns the Agricultural Road corner. Full-height
      // storefront glazing continues beneath its cantilevered upper windows.
      window(0,-.65,plinth-.1,length-.22,.18);
      const count=Math.max(2,Math.round(length/1.55));
      for(let j=0;j<=count;j++)beam((j/count-.5)*(length-.22),1.28,.24,.085,3.9,.15,metal);
      beam(0,2.25,.24,length,.10,.18,metal);
      beam(0,plinth+.03,.35,length+.15,.36,.85,dark);
      if(southLobby){
        for(const u of [-1.8,0,1.8]){
          beam(u,1.02,.29,.12,2.5,.18,metal);
          beam(u+.16,1.05,.40,.055,.48,.08,pale);
        }
        beam(0,2.34,.29,3.7,.12,.18,metal);
      }
    }else if(northEnd && length>10){
      // Granite base and the recessed service grille on Memorial Road.
      const vent=length*.46;
      beam(-length*.18,1.34,.10,vent,2.8,.2,dark);
      for(let k=0;k<12;k++)beam(-length*.18,.10+k*.225,.24,vent-.2,.085,.13,sill);
      for(const u of [length*.16,length*.35]){
        beam(u,1.43,.10,1.05,1.48,.16,pale);
        window(u,.8,2.06,.81,.20);
      }
    }else if(length>5){
      const bays=Math.max(1,Math.round(length/(darkEnd?3.5:4)));
      const pitch=length/bays;
      for(let j=0;j<bays;j++){
        const u=(j+.5)*pitch-length/2,width=pitch*(darkEnd?.42:.72);
        beam(u,1.45,.09,width+.18,1.8,.15,pale);
        window(u,.65,2.25,width,.18);
      }
    }
  }
  const panels=new T.BufferGeometry();
  panels.setAttribute('position',new T.Float32BufferAttribute(glassPositions,3));
  panels.setAttribute('uv',new T.Float32BufferAttribute(glassUVs,2));
  panels.setIndex(glassIndices);panels.computeVertexNormals();
  S.add(panels,glass,0,0,0).castShadow=false;
}

function barber(T,S,b,w,d,verts) {
  const {box,profile,surface}=S,h=b.height;
  const stone='#9e9b90', trim='#d1c7ae', slate='#54625f';
  const frontPoints=verts.filter(v=>v[1]>-3.5).map(v=>v[0]);
  const coreL=Math.min(...frontPoints), coreR=Math.max(...frontPoints);
  const cw=coreR-coreL,cx=(coreR+coreL)/2;
  const wingFront=-12,wingTop=h*.78,coreTop=h*.86;
  const stoneMap=masonry(T),arched=traceriedWindow(T);
  const newGlass=glazing(T,6,12,true);
  barberWings(T,S,verts,wingFront,wingTop,cx);
  const wingEnds=verts.filter(([,z])=>Math.abs(z-wingFront)<1.6).map(([x])=>x);
  for (const [left,right] of [[Math.min(...wingEnds),coreL],[coreR,Math.max(...wingEnds)]]) {
    const width=right-left, mid=(left+right)/2;
    box(mid,wingTop/2,wingFront-1,width,wingTop,2,'#8e9d99');
    box(mid,2.3,wingFront+.04,width,4.6,.6,'#b0ac9b');
    const bays=Math.max(1,Math.round(width/18));
    for(let i=0;i<bays;i++){
      const bay=width/bays,x=left+(i+.5)*bay;
      surface(x,(wingTop+4.4)/2,wingFront+.35,bay-.65,wingTop-4.4,newGlass);
      box(x,wingTop,wingFront+.30,bay,.35,1.1,'#bbc4ba');
      surface(x,2.1,wingFront+.38,bay-2.0,3.5,glazing(T,2,8,true));
      box(x-bay/2+.21,wingTop/2,wingFront+.30,.45,wingTop,.72,'#c4c4b6');
    }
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

function dialogueCentre(T,S,_building,w,d){
  const {box,surface,profile}=S;
  const concrete='#94968b', cedar='#353c35', copper='#976e53';
  const main=3.9, roof=7.6;
  box(0,main*.5,-d*.5,w-.15,main,d,concrete);
  box(w*.007,(roof+main)/2,-d*.5,w-.18,roof-main,d,cedar);
  const windows=glazing(T,1,15,true);
  surface(-w*.50-.015,main+1.63,-d*.5,d-.3,3.20,windows,-Math.PI/2);
  surface(-w*.50-.016,1.87,-d*.73,d*.49,3.16,windows,-Math.PI/2);
  surface(0,main+1.63,-.015,w-.32,3.20,glazing(T,1,7,true));
  box(0,main-.08,-d*.5,w+.07,.27,d+.10,cedar);
  for(let i=1;i<13;i++){
    const z=-d+i*d/13;
    box(-w*.50-.034,main+1.62,z,.14,3.35,.11,'#5e5040');
  }
  profile([[-w*.53,roof],[w*.55,roof+.36],[w*.55,roof+.56],[-w*.53,roof+.20]],-d-.49,d+1.01,copper);
  box(0,roof-.09,-d*.5,w+1.10,.17,d+.90,'#725c4b');
}

function plazaGlass(T, columns, rows, palette) {
  return paint(T, 1024, 512, (ctx, width, height) => {
    const paneWidth = width / columns, paneHeight = height / rows;
    for (let row = 0; row < rows; row++) for (let col = 0; col < columns; col++) {
      const x = col * paneWidth, y = row * paneHeight;
      const reflection = Math.abs(Math.sin(col * 17 + row * 29.1));
      const gradient = ctx.createLinearGradient(x, y, x + paneWidth * .6, y + paneHeight);
      gradient.addColorStop(0, palette[reflection > .59 ? 1 : 0]);
      gradient.addColorStop(.60, palette[0]);
      gradient.addColorStop(1, palette[2]);
      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, paneWidth, paneHeight);
      ctx.fillStyle = 'rgba(18,29,29,.18)';
      ctx.fillRect(x, y + paneHeight * .76, paneWidth, paneHeight * .24);
      ctx.fillStyle = 'rgba(164,178,171,.53)';
      ctx.fillRect(x, y, 2, paneHeight);
      ctx.fillRect(x, y, paneWidth, 2.2);
    }
  });
}

function roofSlab(T, S, footprint, y, color) {
  const outline = new T.Shape(footprint.map(([x, z]) => new T.Vector2(x, -z)));
  S.add(new T.ShapeGeometry(outline), color, 0, y, 0).rotation.x = -Math.PI / 2;
}

function studentNest(T, S, building, _width, _depth, footprint) {
  const { add, box, profile, surface } = S;
  const podium = 17.8, soffit = 4.65;
  const foundation = -6;
  const wall = '#666e6a', roof = '#a9b2b1', concrete = '#9d9e94';
  for (let i = 1; i < footprint.length; i++) {
    const [ax, az] = footprint[i - 1];
    const [bx, bz] = footprint[i];
    const span = Math.hypot(bx - ax, bz - az);
    if (span < .1) continue;
    const underOverhang = Math.min(ax, bx) > 2.9 && Math.max(ax, bx) < 33 && Math.min(az, bz) > -.4;
    const base = underOverhang ? soffit : foundation;
    box((ax + bx) / 2, (podium + base) / 2, (az + bz) / 2,
      span + .04, podium - base, .13, wall, 0, Math.atan2(az - bz, bx - ax));
  }
  roofSlab(T, S, footprint, podium, '#777f78');
  // Keep the plant enclosure behind the folded roof, set back on the upper terrace.
  const upperHeight = building.height - podium - 4.5;
  box(5, podium + upperHeight / 2, -42, 70, upperHeight, 18, '#727a7a');
  box(5, podium + upperHeight, -42, 70.3, .25, 18.3, roof);

  for (const [left, right, front, bays] of [[-60.3, -35.2, .09, 4], [-35.7, 3.1, -6.33, 6]]) {
    const width = right - left;
    const center = (left + right) / 2;
    const span = width / bays;
    surface(center, 10.15, front, width, 15.2, plazaGlass(T, bays * 5, 4, ['#4b6568','#7d9090','#394c4d']));
    surface(center, .32, front + .01, width, 4.4, plazaGlass(T, bays * 4, 1, ['#263635','#566764','#182725']));
    const ridge = [[left, podium + .1]];
    for (let i = 0; i < bays; i++) {
      ridge.push([left + (i + .27) * span, podium + 2.65], [left + (i + 1) * span, podium + .1]);
    }
    profile([...ridge, [right, podium - .30], [left, podium - .30]], front - 12.5, 11.9, '#344443');
    profile([...ridge.map(([x, y]) => [x, y + .24]), ...ridge.slice().reverse()], front - 13.8, 15.1, '#775749');
    profile([...ridge.map(([x, y]) => [x, y + .32]), ...ridge.slice().reverse().map(([x, y]) => [x, y + .24])], front - 13.8, 15.18, roof);
    for (let i = 0; i <= bays * 3; i++) {
      const x = left + i * span / 3;
      box(x, 10.25, front + .16, i % 3 === 0 ? .22 : .125, 15.45, .31, '#a9b2af');
      if (i % 3 !== 1) box(x + .23, 8.4 + (i % 3) * .85, front + .24, .31, 9.7, .28, '#8b9996');
    }
  }

  const southPanel = paint(T, 1024, 512, (ctx, width, height) => {
    ctx.fillStyle = '#504548';
    ctx.fillRect(0, 0, width, height);
    for (let x = 0; x < width; x += 13) {
      ctx.fillStyle = x % 2 ? '#55484a' : '#4c4143';
      ctx.fillRect(x, 0, 1.5, height);
    }
    function window(x, y, w, h) {
      const glass = ctx.createLinearGradient(x, y, x + w, y + h);
      glass.addColorStop(0, '#6c8b8c');
      glass.addColorStop(.48, '#536e74');
      glass.addColorStop(1, '#344b4d');
      ctx.fillStyle = '#a1aaa4';ctx.fillRect(x, y, w, h);
      ctx.fillStyle = glass;ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
      ctx.fillStyle = '#798987';ctx.fillRect(x + 3, y + h - 22, w - 6, 2);
      if (w > 35) {
        for (let column = 1; column < 3; column++) ctx.fillRect(x + column * w / 3, y, 2.2, h);
      }
    }
    for (let i = 0; i < 18; i++) {
      const x = 29 + i * 47;
      if ([4, 8, 11, 14, 17].includes(i)) window(x, 71, 24, 315 + i % 2 * 23);
      else {
        window(x, 72 + i % 3 * 8, 21, 145);
        if (i > 5) window(x, 272 + i % 2 * 16, 21, 119);
      }
    }
    window(265, 268, 99, 119);
    window(882, 71, 113, 148);
    window(882, 263, 113, 130);
  });
  surface(17.78, (podium + soffit) / 2, .026, 29.28, podium - soffit, southPanel);
  box(17.78, soffit, -2.05, 29.32, .26, 4.14, '#888d82');
  surface(10.6, 2.08, -3.75, 15.1, 4.15, plazaGlass(T, 11, 2, ['#2c4140','#58706a','#202c28']));
  box(17.75, 2.15, -3.88, 29.2, 4.35, .16, '#263632');
  for (const [x, floor] of [[4.25, -1.24], [9.65, -.15], [16.52, 0], [31.42, 0]]) {
    const column = add(new T.CylinderGeometry(.34, .38, soffit - floor, 16), concrete, x, (soffit + floor) / 2, -.95);
    column.receiveShadow = true;
  }
  box(13.77, 1.24, -3.67, 3.74, 2.48, .12, '#405b58');
  for (const x of [11.9, 13.77, 15.64]) box(x, 1.25, -3.59, .075, 2.5, .12, '#b6bdb5');
  box(13.77, 2.5, -3.59, 3.74, .075, .12, '#a1aca5');
  for (const x of [13.59, 13.95]) box(x, 1.14, -3.53, .052, .55, .041, '#adb7b1');

  // Rounded glazed corner under the overhang, with a concrete fascia and sill vents.
  const colors = ['#293d3b','#364b47','#3d5350','#344c4d','#304644'];
  const curve = angle => [24.3 + Math.cos(angle) * 6.4, -3.72 + Math.sin(angle) * 3.26];
  for (let i = 0; i < 22; i++) {
    const [ax, az] = curve(i * Math.PI / 22), [bx, bz] = curve((i + 1) * Math.PI / 22);
    const span = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(az - bz, bx - ax);
    const x = (ax + bx) / 2, z = (az + bz) / 2;
    box(x, 1.91, z, span + .03, 3.84, .09, colors[i % colors.length], 0, yaw);
    box(x, 4.12, z, span + .052, .70, .29, concrete, 0, yaw);
    box(ax, 1.89, az, .047, 3.78, .068, '#768985');
    if (i >= 5 && i <= 15) {
      box(x, .84, z + .058, span + .025, .36, .12, '#8f9992', 0, yaw);
      box(x, .84, z + .123, span * .72, .205, .055, '#343e3a', 0, yaw);
      box(x, 2.58 + (i % 3) * .035, z + .056, span * .36, .028, .024, '#a88b62', 0, yaw);
    }
  }
}

function alumniCentre(T, S, building, _width, _depth, footprint) {
  const { box, surface } = S;
  const groundBand = 3.65, top = building.height;
  const upper = plazaGlass(T, 14, 3, ['#4e5e68','#758890','#34464e']);
  const lower = plazaGlass(T, 12, 1, ['#273936','#56685f','#1f2a27']);
  roofSlab(T, S, footprint, top, '#9da5a2');
  for (let i = 1; i < footprint.length; i++) {
    const [ax, az] = footprint[i - 1], [bx, bz] = footprint[i];
    const span = Math.hypot(bx - ax, bz - az);
    if (span < .1) continue;
    const yaw = Math.atan2(az - bz, bx - ax);
    // The projected footprint is clockwise, so the wall's left normal faces out.
    const dx = Math.sin(yaw), dz = Math.cos(yaw);
    const x = (ax + bx) / 2, z = (az + bz) / 2;
    const nestSide = Math.max(ax, bx) < -12.8;
    const service = nestSide || (az < -31 && bz < -31);
    box(x, (top + groundBand) / 2, z, span + .04, top - groundBand, .16, service ? '#c4cbc6' : '#586a6b', 0, yaw);
    if (!service) {
      surface(x + dx * .09, (top + groundBand) / 2, z + dz * .09, span, top - groundBand, upper, yaw);
      for (let along = .24; along < span; along += .42) {
        const px = ax + (bx - ax) * along / span, pz = az + (bz - az) * along / span;
        box(px + dx * .12, (top + groundBand) / 2, pz + dz * .12, .026, top - groundBand, .072, '#98a6a7', 0, yaw);
      }
      box(x + dx * .12, 10.45, z + dz * .12, span, .115, .17, '#a0aca9', 0, yaw);
    } else if (nestSide && span > 7) {
      surface(x + dx * .089, 12.35, z + dz * .089, span * .88, 1.65, upper, yaw);
    }
    box(x, groundBand, z, span + .06, .22, .22, '#aeb6ac', 0, yaw);
    const groundSetback = service ? .22 : 1.22;
    box(x - dx * groundSetback, 1.18, z - dz * groundSetback, span, 5.1, .15, service ? '#b2b9b3' : '#33443d', 0, yaw);
    if (!service) surface(x - dx * 1.13, 1.28, z - dz * 1.13, span, 4.47, lower, yaw);
  }
  const entryZ = -1.03;
  for (const x of [.9, 2.5, 4.1]) box(x, 1.25, entryZ, .074, 2.65, .105, '#b3bdb5');
  box(2.5, 2.59, entryZ, 3.22, .075, .105, '#b3bdb5');
}

export function addLandmarks(THREE, scene, campus, heightAt) {
  const references={
    // Main entrance apron, central west façade, and clock tower plinth.
    KLIB:[-93.68,69.27],IBLC:[35.3,-.2],CLCK:[0,0],NEST:[262.09,121.19],ALUM:[249.8,154.3]
  };
  for(const [code,dir,build] of [['KLIB',1,koerner],['IBLC',-1,barber],['CLCK',-1,ladner],['IRSC',-1,dialogueCentre],['NEST',-1,studentNest],['ALUM',-1,alumniCentre]]) {
    const building=campus.buildings.find(entry=>entry.code===code);
    if(!building) continue;
    const {group,w,d,verts}=frame(THREE,scene,building,dir);
    group.position.y=code==='IRSC'?80.6-85:heightAt(...references[code]);
    const studio=makeStudio(THREE,group);
    build(THREE,studio,building,w,d,verts);
    studio.finish();
  }
}
