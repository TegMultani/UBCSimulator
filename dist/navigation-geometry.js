// Navigation connectors may cross paved space, never lawns or solid obstacles.
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function onSegment(a,b,p){return Math.abs(cross(a,b,p))<1e-8 && p[0]>=Math.min(a[0],b[0])-1e-8 && p[0]<=Math.max(a[0],b[0])+1e-8 && p[1]>=Math.min(a[1],b[1])-1e-8 && p[1]<=Math.max(a[1],b[1])+1e-8;}
function intersects(a,b,c,d){
  const x=cross(a,b,c),y=cross(a,b,d),z=cross(c,d,a),w=cross(c,d,b);
  return ((x>0&&y<0||x<0&&y>0)&&(z>0&&w<0||z<0&&w>0)) || onSegment(a,b,c)||onSegment(a,b,d)||onSegment(c,d,a)||onSegment(c,d,b);
}
function inside(ring,p){
  let yes=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j];
    if(onSegment(a,b,p))return true;
    if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;
  }
  return yes;
}
const inPolygon=(poly,p)=>inside(poly[0],p)&&!poly.slice(1).some(r=>inside(r,p));
export function projectOnSegment(p,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=dx*dx+dz*dz;
  const t=length?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/length)):0;
  return [a[0]+t*dx,a[1]+t*dz];
}
export function makeSegmentAllowed(campus,navigation={nodes:[],edges:[]}){
  const obstacles=[...campus.buildings.filter(b=>b.code!=='PARR'),...campus.water].flatMap(b=>b.polygons);
  const hard=campus.hard.flatMap(b=>b.polygons);
  const mapped=navigation.edges.map(e=>[navigation.nodes[e.from].point,navigation.nodes[e.to].point]);
  return (a,b)=>{
    const [l,t,r,d]=campus.bounds;
    if([a,b].some(p=>p[0]<=l+7||p[0]>=r-7||p[1]<=t+7||p[1]>=d-7))return false;
    for(const poly of obstacles){
      if(inPolygon(poly,a)||inPolygon(poly,b))return false;
      for(const ring of poly)for(let i=0;i<ring.length;i++)if(intersects(a,b,ring[i],ring[(i+1)%ring.length]))return false;
    }
    for(const tree of campus.trees){
      const p=[tree.x,tree.z],q=projectOnSegment(p,a,b);
      const height=Math.min(33,Math.max(2,tree.height||14));
      if(Math.hypot(p[0]-q[0],p[1]-q[1])<Math.max(.30,height*.024)+.25)return false;
    }
    const steps=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.2));
    for(let i=0;i<=steps;i++){
      const p=[a[0]+(b[0]-a[0])*i/steps,a[1]+(b[1]-a[1])*i/steps];
      const onMappedPath=mapped.some(([a,b])=>{const q=projectOnSegment(p,a,b);return Math.hypot(p[0]-q[0],p[1]-q[1])<=.75;});
      if(!onMappedPath&&!hard.some(poly=>inPolygon(poly,p)))return false;
    }
    return true;
  };
}
