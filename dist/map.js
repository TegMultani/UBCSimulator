const paper = '#ece9d9';
const landmarks={KLIB:'Koerner Library',IBLC:'Irving K. Barber',CLCK:'Clock Tower',NEST:'AMS Student Nest'};
export function drawMap(canvas,campus,player,yaw,full,navigationState) {
  const rect=canvas.getBoundingClientRect();
  if(!rect.width || !rect.height) return;
  const dpr=Math.min(window.devicePixelRatio,2);
  const width=canvas.width=Math.round(rect.width*dpr), height=canvas.height=Math.round(rect.height*dpr);
  const ctx=canvas.getContext('2d');
  const [xmin,zmin,xmax,zmax]=campus.bounds;
  const scale=full?Math.min(width/(xmax-xmin+14),height/(zmax-zmin+14)):width/(rect.width>120?215:180);
  const cx=full?(xmin+xmax)/2:player.x, cz=full?(zmin+zmax)/2:player.z;
  const screen=([x,z])=>[width/2+(x-cx)*scale,height/2+(z-cz)*scale];
  ctx.fillStyle=paper;ctx.fillRect(0,0,width,height);
  function layer(items,color,stroke) {
    for(const item of items||[]) {
      ctx.beginPath();
      for(const poly of item.polygons) for(const ring of poly) {
        ring.forEach((pt,i)=>{const [x,y]=screen(pt); if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});ctx.closePath();
      }
      ctx.fillStyle=color;ctx.fill('evenodd');
      if(stroke){ctx.lineWidth=.55*dpr;ctx.strokeStyle=stroke;ctx.stroke()}
    }
  }
  layer(campus.soft,'#c3d1b5');layer(campus.hard,'#e6dfcd');layer(campus.water,'#a9cad0');
  for(const tree of campus.trees||[]){const [x,y]=screen([tree.x,tree.z]);ctx.beginPath();ctx.arc(x,y,Math.max(1,2.2*scale),0,2*Math.PI);ctx.fillStyle='#9fae91';ctx.fill()}
  layer(campus.buildings,'#c1bfac','#9b9d8d');
  layer(campus.buildings.filter(b=>Object.hasOwn(landmarks,b.code)),'#a4afa0','#7e8c7b');
  if(full && !navigationState) {
    ctx.font='600 '+(Math.max(10,rect.width*.028)*dpr)+'px system-ui';ctx.textAlign='center';ctx.lineJoin='round';
    for(const [code,name] of Object.entries(landmarks)){const b=campus.buildings.find(v=>v.code===code);if(!b)continue;
      const pts=b.polygons[0][0], xs=pts.map(p=>p[0]), zs=pts.map(p=>p[1]);
      const [x,y]=screen([(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2]);
      ctx.lineWidth=3*dpr;ctx.strokeStyle=paper;ctx.strokeText(name,x,y-7*dpr);ctx.fillStyle='#334e43';ctx.fillText(name,x,y-7*dpr)}
  }
  if(navigationState?.points.length>1){
    ctx.beginPath();
    navigationState.points.forEach((p,i)=>{const [x,y]=screen(p);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});
    ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='#fffdf2';ctx.lineWidth=7*dpr;ctx.stroke();
    ctx.strokeStyle='#245f81';ctx.lineWidth=3.5*dpr;ctx.stroke();
    const [tx,ty]=screen(navigationState.points.at(-1));
    ctx.beginPath();ctx.arc(tx,ty,5*dpr,0,Math.PI*2);ctx.fillStyle='#245f81';ctx.fill();
  }
  const [x,y]=screen([player.x,player.z]);ctx.translate(x,y);ctx.rotate(yaw);ctx.scale(dpr,dpr);
  ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,5);ctx.lineTo(0,3);ctx.lineTo(-5,5);ctx.closePath();ctx.lineWidth=2.4;ctx.strokeStyle='#fff9e9';ctx.stroke();ctx.fillStyle='#b24c2c';ctx.fill();
  return p=>screen(p).map(v=>v/dpr);
}
