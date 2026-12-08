// All scene heights share this ground datum. No vertical exaggeration.
export function createTerrain(data) {
  const {bounds,step,width,height,datum,elevations}=data;
  if(!Array.isArray(bounds)||bounds.length!==4||!bounds.every(Number.isFinite)||
     !Number.isFinite(step)||step<=0||!Number.isInteger(width)||width<2||!Number.isInteger(height)||height<2||
     !Number.isFinite(datum)||!Array.isArray(elevations)||elevations.length!==width*height||
     !elevations.every(Number.isFinite)||Math.abs(bounds[2]-bounds[0]-(width-1)*step)>.001||
     Math.abs(bounds[3]-bounds[1]-(height-1)*step)>.001) throw Error('Invalid ground elevation data');
  function heightAt(x,z) {
    const gx=Math.max(0,Math.min(width-1,(x-bounds[0])/step));
    const gz=Math.max(0,Math.min(height-1,(z-bounds[1])/step));
    const ix=Math.min(width-2,Math.floor(gx)),iz=Math.min(height-2,Math.floor(gz));
    const fx=gx-ix,fz=gz-iz,i=iz*width+ix;
    return (elevations[i]*(1-fx)+elevations[i+1]*fx)*(1-fz)+
      (elevations[i+width]*(1-fx)+elevations[i+width+1]*fx)*fz-datum;
  }
  return {heightAt};
}
