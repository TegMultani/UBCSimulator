import {createNavigator} from './navigation.js';
import {makeSegmentAllowed} from './navigation-geometry.js';
import {isOverlookApron} from './library-garden.js';
const $=id=>document.getElementById(id);
const markerLabels={KLIB:'K',IBLC:'I',CLCK:'C',NEST:'N'};

export function setupNavigation(campus,getPosition,beginWalking,redraw,crossesOverlook){
  let data=null,navigator=null,announcement='',loading=false;
  const markers=[];
  const setText=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value;};
  function render(){
    if(!navigator)return;
    const state=navigator.getState(),dest=data.destinations.find(d=>d.id===state.destinationId);
    const distance=`About ${Math.max(5,Math.round(state.remainingMetres/5)*5)} m along mapped paths`;
    const message=state.status==='routing'?distance:state.status==='arrived'?'You’ve arrived at the exterior approach.':state.status==='unavailable'?(dest?.status!=='available'?'A verified outdoor approach is not available for this destination. Choose another place.':'No connected route from here. Return to a paved path to try again.'):'Choose a destination to see its walking route.';
    setText('mapStatus',message);setText('walkStatus',dest?message:'Choose a destination on the campus map.');
    $('location').querySelector('h2').textContent=dest?.name||'Main Mall';
    $('clearRoute').hidden=$('clearMapRoute').hidden=!dest;
    $('followRoute').hidden=state.status!=='routing';
    const notice=`${state.destinationId}:${state.status}`;
    if(notice!==announcement){setText('routeAnnouncement',dest?`${dest.name}. ${message}`:'Route cleared.');announcement=notice;}
    for(const button of document.querySelectorAll('[data-destination]'))button.setAttribute('aria-pressed',String(button.dataset.destination===state.destinationId));
  }
  function choose(id){navigator.select(id,getPosition());render();redraw();}
  function clear(){navigator?.clear();render();redraw();}
  $('clearRoute').onclick=$('clearMapRoute').onclick=clear;
  $('followRoute').onclick=()=>{
    const id=navigator.getState().destinationId;
    $('mapDialog').close();beginWalking();navigator.select(id,getPosition());render();redraw();
  };
  const nestWalk=$('nestWalk');
  nestWalk.onclick=()=>{
    const {approachPoint}=data.destinations.find(d=>d.id==='IBLC');
    const route=navigator.select('NEST',approachPoint);
    if(route.status!=='routing') {clear();return;}
    beginWalking(approachPoint,route.points[1]);
    render();redraw();
  };
  async function load(){
    if(loading)return;loading=true;
    setText('mapStatus','Loading mapped destinations…');
    $('destinationList').replaceChildren();
    try{
      const response=await fetch('./navigation.json');
      if(!response.ok)throw Error('Navigation data unavailable');
      data=await response.json();
      const segmentAllowed=makeSegmentAllowed(campus,data);
      navigator=createNavigator(data,(a,b)=>!crossesOverlook(a,b)&&segmentAllowed(a,b),{
        edgeAllowed:(a,b)=>!crossesOverlook(a,b),
        attachmentRadius:p=>isOverlookApron(p)?17:12
      });
      $('destinationMarkers').replaceChildren();markers.length=0;
      for(const d of data.destinations){
        const letter=markerLabels[d.id]??d.name[0];
        const button=document.createElement('button');button.type='button';button.dataset.destination=d.id;button.className='destination';
        const badge=document.createElement('span');badge.className='destinationBadge';badge.textContent=letter;badge.setAttribute('aria-hidden','true');
        const text=document.createElement('span'),name=document.createElement('strong'),detail=document.createElement('small');
        name.textContent=d.name;detail.textContent=d.status!=='available'?'Verified approach unavailable':d.id==='CLCK'?'Clock tower · exterior':d.id==='NEST'?'Plaza entrance · exterior approach':'Mapped main entrance · exterior approach';text.append(name,detail);button.append(badge,text);button.onclick=()=>choose(d.id);
        $('destinationList').append(button);
        if(d.surveyedPoint){
          const marker=document.createElement('button');marker.type='button';marker.className='destinationMarker';marker.textContent=letter;marker.dataset.destination=d.id;marker.setAttribute('aria-label',`Route to ${d.name}`);marker.title=d.name;marker.onclick=()=>choose(d.id);
          $('destinationMarkers').append(marker);markers.push({element:marker,point:d.surveyedPoint});
        }
      }
      nestWalk.hidden=!['IBLC','NEST'].every(id=>data.destinations.some(d=>d.id===id&&d.status==='available'));
      render();redraw();
    }catch(error){
      console.warn('Navigation data could not load',error);
      setText('mapStatus','Destinations could not load. You can still explore freely.');
      const retry=document.createElement('button');retry.textContent='Retry destinations';retry.className='retryNavigation';retry.onclick=load;$('destinationList').append(retry);
    }finally{loading=false;}
  }
  load();
  return {
    update(){navigator?.update(getPosition());render();},
    clear,
    state:()=>navigator?.getState(),
    positionMarkers(project){if(project)for(const marker of markers){const [x,y]=project(marker.point);marker.element.style.left=`${x}px`;marker.element.style.top=`${y}px`;}}
  };
}
