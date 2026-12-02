import { sampleElevation } from './elevation.js';
import { hitsNestPlazaFeature, lowerUnderNestStairs, nestPlazaSurface, onNestSteps } from './nest-plaza.js';

// L201 materials plan, drawn at 1:200 and measured on a 48 dpi rendering.
// The tower centre is the campus origin. The Buck Fountain footprint checks the orientation.
const metresPerPixel = 0.1058333333;
const east = Math.cos(0.491), south = Math.sin(0.491);
const upperElevation = 89.5;
const terraceElevation = 84.68;
const overlookEdge = 951;
const overlookEnds = [620, 1215];
const deckBack = 976;

export function gardenWorld(u, v) {
  const along = (u - 771) * metresPerPixel, across = (v - 345) * metresPerPixel;
  return [along * south - across * east, along * east + across * south];
}

function gardenPlan(x, z) {
  return [771 + (x * south + z * east) / metresPerPixel, 345 + (-x * east + z * south) / metresPerPixel];
}

export const overlookSpawn = gardenWorld(924, 986);
export const overlookPaving = [[
  gardenWorld(842, overlookEdge), gardenWorld(1056, overlookEdge),
  gardenWorld(1056, 1025), gardenWorld(842, 1025), gardenWorld(842, overlookEdge)
]];

export function isOverlookApron([x,z]){
  const [u,v]=gardenPlan(x,z);
  return u>=842&&u<=1056&&v>=overlookEdge&&v<=1025;
}

function blend(distance, width) {
  return Math.max(0, Math.min(1, 1 - distance / width));
}

function libraryGarden(sample, datum) {
  const upper=upperElevation-datum, middle=terraceElevation-datum;
  // The two outer flights in L201 and L802.2. Endpoint grades are sampled at
  // the approaches. Keep a longer tread where a flight has a landing.
  const stairs = [
    { start: 1218, end: 1351, v: 869, width: 28, flights: [9, 9, 9], low: middle },
    { start: 593, end: 504, v: 869, width: 28, flights: [8, 8], low: sample(...gardenWorld(611, 869)) }
  ].map(stair => {
    const { start, end, v, flights, low } = stair;
    const high = sample(...gardenWorld(end + Math.sign(end - start) * 9, v));
    const count = flights.reduce((a, b) => a + b);
    const distance = Math.abs(end - start) * metresPerPixel;
    const tread = Math.min(.316, distance / count);
    const landing = (distance - count * tread) / (flights.length - 1);
    const treads = [];
    let progress = 0, step = 0;
    for (const [index, flight] of flights.entries()) {
      for (let i = 0; i < flight; i++) {
        const depth = tread + (i === flight - 1 && index < flights.length - 1 ? landing : 0);
        const edge = progress;
        progress += depth;
        treads.push({ edge, depth, height: low + (++step / count) * (high - low) });
      }
    }
    return { ...stair, high, distance, direction: Math.sign(end - start), treads };
  });

  // The narrow stone stair in the bowl follows the jogs shown in L302.
  // Heights follow the grade contours from the lower lawn to Buck Fountain.
  const bowlProfile=[
    [897,619,81.1],[870,599,81.6],[850,575,82.3],[859,554,83],
    [886,534,83.65],[888,511,84.35],[854,486,85.03],
    [848,461,85.58],[861,440,86]
  ];
  const bowlStairs=bowlProfile.slice(1).map(([u,v,elevation],i)=>{
    const [startU,startV,startElevation]=bowlProfile[i];
    const a=gardenWorld(startU,startV), b=gardenWorld(u,v);
    const distance=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const low=startElevation-datum, high=elevation-datum;
    const count=Math.ceil((high-low)/.16);
    const treadDepth=.30, width=2.1;
    const landing=(distance-count*treadDepth)/2;
    const treads=[{edge:0,depth:landing,height:low}];
    for(let j=0;j<count;j++)treads.push({
      edge:landing+j*treadDepth,
      depth:treadDepth+(j===count-1?landing:0),
      height:low+(j+1)*(high-low)/count
    });
    const dx=(b[0]-a[0])/distance,dz=(b[1]-a[1])/distance;
    return {a,dx,dz,distance,width,low,high,treads};
  });
  function bowlSection(x,z,section){
    const {a,dx,dz}=section;
    const px=x-a[0],pz=z-a[1];
    return [px*dx+pz*dz,Math.abs(px*dz-pz*dx)];
  }
  function bowlStep(x,z){
    for(const section of bowlStairs){
      const [progress,side]=bowlSection(x,z,section);
      if(progress<0||progress>=section.distance||side>section.width/2)continue;
      return section.treads.find(tread=>progress<tread.edge+tread.depth)?.height??section.high;
    }
    return null;
  }

  function stairAt(u, v) {
    for (const stair of stairs) {
      const progress = (u - stair.start) * stair.direction * metresPerPixel;
      if (progress >= 0 && progress < stair.distance && Math.abs(v - stair.v) < stair.width / 2) {
        return stair.treads.find(tread => progress < tread.edge + tread.depth)?.height ?? stair.high;
      }
    }
    return null;
  }

  function grade(x, z, base) {
    const [u, v] = gardenPlan(x, z);
    // The 2016 terrain predates the completed Dialogue Centre. Register its
    // excavated north approach against A4.00 instead of burying the façade.
    if(u>960&&u<1174&&v>391&&v<765){
      const offset=Math.max(1000-u,u-1144,0);
      const ends=Math.max(425-v,v-718,0);
      const weight=blend(offset,40)*blend(ends,36);
      const descent=Math.max(0,Math.min(1,(v-491)/207));
      const entranceGrade=84.5-(84.5-80.6)*descent-datum;
      base+=weight*(Math.min(base,entranceGrade)-base);
    }
    if(u>815&&u<940&&v>409&&v<650){
      let strongest=0;
      for(const section of bowlStairs){
        const [progress,side]=bowlSection(x,z,section);
        const edge=Math.max(-progress,progress-section.distance,0);
        const weight=blend(edge,2)*blend(Math.max(0,side-section.width/2),1.35);
        if(weight<=strongest)continue;
        strongest=weight;
        const tread=section.treads.find(t=>progress<t.edge+t.depth);
        const ground=(tread?.height??section.high)-.18;
        base+=(ground-base)*weight;
      }
      return base;
    }
    if (u < 470 || u > 1385 || v < 790 || v > 1025) return base;
    const along = Math.max(overlookEnds[0] - u, u - overlookEnds[1], 0);
    const edgeDistance = Math.max(853 - v, v - 990, 0);
    const influence = blend(along, 32) * blend(edgeDistance, 30);
    const drop = Math.max(0, Math.min(1, (v - overlookEdge + 3) / 6));
    const deckClearance=.14*blend(Math.max(0,v-(deckBack-9)),9);
    let value = base + influence * (middle + (upper - middle) * drop - deckClearance*drop - base);
    for (const stair of stairs) {
      const progress = (u - stair.start) * stair.direction * metresPerPixel;
      const distance = Math.max(-progress, progress - stair.distance, 0);
      const side = Math.max(Math.abs(v - stair.v) - stair.width / 2, 0) * metresPerPixel;
      const weight = blend(distance, 2.8) * blend(side, 1.1);
      const fraction = Math.max(0, Math.min(1, progress / stair.distance));
      const endClearance = Math.max(0, Math.min(progress, stair.distance - progress, 1.25)) / 1.25;
      const underStair = stair.low + (stair.high - stair.low) * fraction - .22 * endClearance;
      value += weight * (underStair - value);
    }
    return value;
  }

  return {
    stairs, bowlStairs, grade, upper, middle,
    surface(x, z, ground) {
      const [u, v] = gardenPlan(x, z);
      const tread = stairAt(u, v)??bowlStep(x,z);
      if (tread !== null) return tread;
      if (u >= overlookEnds[0] && u <= overlookEnds[1] && v >= overlookEdge && v <= deckBack) return upper;
      return ground;
    },
    isBarrier(x, z) {
      const [u, v] = gardenPlan(x, z);
      return u >= overlookEnds[0] && u <= overlookEnds[1] && Math.abs(v - overlookEdge) < 2.8;
    },
    crossesOverlook(a,b) {
      const [u0,v0]=gardenPlan(...a), [u1,v1]=gardenPlan(...b);
      if ((v0<overlookEdge)===(v1<overlookEdge)) return false;
      const u=u0+(u1-u0)*(overlookEdge-v0)/(v1-v0);
      return u>=overlookEnds[0]&&u<=overlookEnds[1];
    },
    onStair(x, z) {
      return stairAt(...gardenPlan(x, z)) !== null || bowlStep(x,z)!==null;
    }
  };
}

export function createWalkingTerrain(elevation) {
  const grid={...elevation,heights:elevation.heights.slice()};
  const garden=libraryGarden((x,z)=>sampleElevation(elevation,x,z),elevation.datum);
  for(let row=0;row<grid.rows;row++){
    for(let col=0;col<grid.cols;col++){
      const i=row*grid.cols+col;
      const x=grid.x+col,z=grid.z+row;
      grid.heights[i]=lowerUnderNestStairs(x,z,garden.grade(x,z,grid.heights[i]));
    }
  }
  const ground=(x,z)=>sampleElevation(grid,x,z);
  const heightAt=(x,z)=>nestPlazaSurface(x,z,garden.surface(x,z,ground(x,z)));
  const isBarrier=(x,z)=>garden.isBarrier(x,z)||hitsNestPlazaFeature(x,z);
  function canStep(ax,az,bx,bz){
    const distance=Math.hypot(bx-ax,bz-az);
    const onStairs=garden.onStair(ax,az)||garden.onStair(bx,bz)||onNestSteps(ax,az)||onNestSteps(bx,bz);
    const tolerance=onStairs ? .27 : .055+distance*.95;
    return !isBarrier(bx,bz)&&Math.abs(heightAt(ax,az)-heightAt(bx,bz))<=tolerance;
  }
  return {...garden,grid,ground,heightAt,canStep,isBarrier};
}

export function addLibraryGardenDetails(T, group, garden, instance, cube) {
  const {upper,middle}=garden;
  // All lengths and elevations are in metres. Box width follows the mall axis.
  const yaw = Math.atan2(-east, south);
  const box = (u, v, y, w, h, d, tint) => {
    const [x, z] = gardenWorld(u, v);
    instance(cube, x, y, z, w, h, d, tint, yaw);
  };
  const [left, right] = overlookEnds;
  const length = (right - left) * metresPerPixel;
  const centre = (left + right) / 2;
  box(centre, overlookEdge + 1, (upper + middle) / 2, length, upper - middle, .46, '#a79c8c');
  box(centre, (overlookEdge + deckBack) / 2, upper - .077, length, .16, (deckBack - overlookEdge) * metresPerPixel, '#cbc3b4');
  box(centre, overlookEdge, upper + .065, length, .13, .38, '#bdb3a2');
  const rail = '#596561';
  box(centre, overlookEdge, upper + 1.08, length, .047, .064, rail);
  box(centre, overlookEdge, upper + .62, length, .042, .050, rail);
  for (let u = left + 4; u < right; u += 16) box(u, overlookEdge, upper + .54, .043, 1.08, .043, rail);
  // Low curved seat walls in the garden bowl, from the L201 layout.
  const bowlArcs=[
    [[600,556],[618,520],[643,485],[679,454]],
    [[682,523],[712,506],[745,495],[782,492]],
    [[679,578],[707,553],[738,539],[767,533]],
    [[708,644],[725,621],[748,604],[772,594]],
    [[724,663],[739,638],[765,619],[794,613]]
  ];
  for(const arc of bowlArcs){
    const curve=new T.CatmullRomCurve3(arc.map(([u,v])=>{
      const [x,z]=gardenWorld(u,v);return new T.Vector3(x,0,z);
    }));
    let a=curve.getPoint(0);
    for(let i=1;i<=18;i++){
      const b=curve.getPoint(i/18),x=(a.x+b.x)/2,z=(a.z+b.z)/2,y=garden.heightAt(x,z);
      const length=a.distanceTo(b),angle=Math.atan2(a.z-b.z,b.x-a.x);
      instance(cube,x,y-.025,z,length+.035,.44,.48,'#aaa08c',angle);
      instance(cube,x,y+.208,z,length+.04,.06,.50,'#c0bcb0',angle);
      a=b;
    }
  }
  for(const section of garden.bowlStairs){
    const {a,dx,dz,treads,width}=section;
    const yaw=Math.atan2(-dz,dx);
    for(const tread of treads){
      const offset=tread.edge+tread.depth*.5;
      instance(cube,a[0]+dx*offset,tread.height-.18,a[1]+dz*offset,
        tread.depth+.012,.36,width,'#c1bfb2',yaw);
    }
  }
  for (const stair of garden.stairs) {
    const topWidth = stair.width * metresPerPixel;
    for (const tread of stair.treads) {
      const u = stair.start + stair.direction * (tread.edge + tread.depth / 2) / metresPerPixel;
      box(u, stair.v, tread.height - .255, tread.depth + .004, .51, topWidth, '#c9c0ad');
      box(u, stair.v, tread.height - .015, tread.depth + .03, .03, topWidth + .018, '#d1c7b6');
    }
    const a = new T.Vector3(), b = new T.Vector3();
    const railLine = (progress, y, point) => {
      const [x, z] = gardenWorld(stair.start + stair.direction * progress / metresPerPixel, stair.v - stair.width / 2 + 1.3);
      return point.set(x, y, z);
    };
    railLine(0, stair.low + .93, a);
    railLine(stair.distance, stair.high + .93, b);
    const bar = new T.Mesh(new T.CylinderGeometry(.024, .024, a.distanceTo(b), 8), new T.MeshStandardMaterial({ color: rail }));
    bar.position.copy(a).lerp(b, .5);
    bar.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    group.add(bar);
    for (let progress = .25; progress < stair.distance; progress += 1.85) {
      const u = stair.start + stair.direction * progress / metresPerPixel;
      const tread = stair.treads.find(t => progress < t.edge + t.depth);
      box(u, stair.v - stair.width / 2 + 1.3, tread.height + .45, .040, .90, .040, rail);
    }
  }
}
