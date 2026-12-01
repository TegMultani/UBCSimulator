import {projectOnSegment} from './navigation-geometry.js';
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const empty=()=>({status:'idle',destinationId:null,points:[],remainingMetres:0});
const point=p=>Array.isArray(p)?p:[p.x,p.z];

export function createNavigator(data,segmentAllowed,{edgeAllowed=()=>true,attachmentRadius=()=>12}={}){
  let state=empty(),selected=null,last=null,component=null;
  let costs=[],next=[];
  const adjacency=data.nodes.map(()=>[]);
  const walkableEdges=data.edges.map(e=>edgeAllowed(data.nodes[e.from].point,data.nodes[e.to].point));
  for(const [index,e] of data.edges.entries()){
    if(!walkableEdges[index])continue;
    adjacency[e.from].push([e.to,e.length]);adjacency[e.to].push([e.from,e.length]);
  }
  const components=data.nodes.map(()=>null);
  for(let i=0;i<components.length;i++){
    if(components[i]!==null)continue;
    const stack=[i];components[i]=i;
    while(stack.length){const at=stack.pop();for(const [to] of adjacency[at])if(components[to]===null){components[to]=i;stack.push(to);}}
  }
  function prepare(){
    costs=data.nodes.map(()=>Infinity);next=data.nodes.map(()=>null);
    const edge=data.edges[selected.approachEdge],target=selected.approachPoint;
    for(const id of [edge.from,edge.to])costs[id]=distance(data.nodes[id].point,target);
    const visited=new Set();
    while(visited.size<data.nodes.length){
      let id=-1,best=Infinity;
      for(let i=0;i<costs.length;i++)if(!visited.has(i)&&costs[i]<best){id=i;best=costs[i];}
      if(id<0)break;
      visited.add(id);
      for(const [to,length] of adjacency[id])if(best+length<costs[to]){costs[to]=best+length;next[to]=id;}
    }
  }
  function update(position){
    if(!state.destinationId)return state;
    const p=point(position);
    if(last&&distance(last,p)<.1)return state;
    last=[...p];
    const fail=()=>state={status:'unavailable',destinationId:state.destinationId,points:[],remainingMetres:0};
    if(!selected||selected.status!=='available')return fail();
    const target=selected.approachPoint;
    // Attach only to the nearest visible mapped path. Do not jump across a
    // disconnected network merely because another path leads to the target.
    const radius=attachmentRadius(p);
    const candidates=data.edges.map((edge,index)=>{
      const q=projectOnSegment(p,data.nodes[edge.from].point,data.nodes[edge.to].point);
      return {edge,index,q,offset:distance(p,q)};
    }).filter(c=>walkableEdges[c.index]&&c.offset<=radius).sort((a,b)=>a.offset-b.offset);
    let best=null,nearest=Infinity;
    const attachments=[];
    for(const c of candidates){
      if(c.offset>nearest+.15)break;
      if(!segmentAllowed(p,c.q))continue;
      nearest=Math.min(nearest,c.offset);
      attachments.push(c);
    }
    const nearbyComponents=new Set(attachments.map(c=>components[c.edge.from]));
    if(component===null){
      if(nearbyComponents.size!==1)return fail();
      component=nearbyComponents.values().next().value;
    }
    for(const c of attachments){
      if(components[c.edge.from]!==component)continue;
      const {edge,q,index}=c;
      if(index===selected.approachEdge){
        const total=c.offset+distance(q,target);
        if(!best||total<best.total)best={total,points:[p,q,target]};
      }
      for(const id of [edge.from,edge.to]){
        const total=c.offset+distance(q,data.nodes[id].point)+costs[id];
        if(!Number.isFinite(total)||(best&&total>=best.total))continue;
        const points=[p,q]; let at=id;
        while(at!==null){points.push(data.nodes[at].point);at=next[at];}
        points.push(target);best={total,points};
      }
    }
    if(!best)return fail();
    if(best.total<=2.5&&segmentAllowed(p,target))return state={status:'arrived',destinationId:selected.id,points:[p,target],remainingMetres:0};
    const points=best.points.filter((p,i,a)=>i===0||distance(p,a[i-1])>.01);
    return state={status:'routing',destinationId:selected.id,points,remainingMetres:best.total};
  }
  return {
    select(id,position){selected=data.destinations.find(d=>d.id===id);state={...empty(),destinationId:id};last=null;component=null;if(selected?.status==='available')prepare();return update(position);},
    update, clear(){selected=null;last=null;component=null;state=empty();}, getState(){return state;}
  };
}
