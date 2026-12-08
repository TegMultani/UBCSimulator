// Survey coordinates are metres, with north toward -Z. All surfaces, buildings
// and vegetation share this coordinate frame with the player and minimap.
function randomSeries(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function contains(ring, x, z) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
  }
  return inside;
}

function pavedTexture(T, style) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rng = randomSeries(275);
  ctx.fillStyle = '#fafafa';
  ctx.fillRect(0, 0, 256, 256);
  if (style === 'paving') {
    // A running bond at roughly half-metre intervals.
    for (let row = 0; row < 12; row++) {
      const h = 256 / 12;
      for (let column = -1; column < 6; column++) {
        const v = 233 + Math.floor(rng() * 18);
        ctx.fillStyle = 'rgb(' + [v,v,v].join(',') + ')';
        ctx.fillRect(column * 48 + (row % 2) * 24, row * h, 48, h);
        ctx.strokeStyle = 'rgba(70,65,60,.19)';
        ctx.lineWidth = .9;
        ctx.strokeRect(column * 48 + (row % 2) * 24, row * h, 48, h);
      }
    }
  }
  for (let i = 0; i < 4800; i++) {
    ctx.fillStyle = 'rgba(80,78,72,' + (rng() * .13) + ')';
    ctx.fillRect(rng() * 256, rng() * 256, 1+rng()*3, 1.2);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function addSkyline(T, scene) {
  const sky = new T.Mesh(new T.SphereGeometry(2700, 48, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 dir; void main(){ dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `
      varying vec3 dir;
      void main(){
        vec3 d=normalize(dir);
        float h=smoothstep(-.06,.72,d.y);
        vec3 horizon=vec3(.92,.825,.688), zenith=vec3(.37,.57,.69);
        vec3 col=mix(horizon,zenith,pow(h,.65));
        vec3 sunlight=normalize(vec3(-.74,.34,.58));
        float glow=clamp(dot(d,sunlight),0.,1.);
        col+=vec3(.19,.12,.022)*pow(glow,12.);
        col=mix(col,vec3(1.,.94,.78),smoothstep(.99968,.99983,glow)*.92);
        gl_FragColor=vec4(col,1.);
      }`
  }));
  sky.renderOrder = -100;
  scene.add(sky);

  // Layered North Shore ridges. The silhouette is an artistic backdrop.
  const rng = randomSeries(903);
  for (let layer = 0; layer < 3; layer++) {
    const pos = [], cols = [];
    const distance = 1780 - layer*255;
    const palette = ['#acb9bc','#91a6a8','#7c9592'];
    const color = new T.Color(palette[layer]);
    let last;
    for (let i = 0; i <= 240; i++) {
      const a = i / 240 * Math.PI * 2;
      const envelope = Math.pow(Math.max(0, .5 + .5 * Math.cos(a+.08)), 2);
      const relief = Math.abs(Math.sin(a*8+layer*.77))*.33 + Math.abs(Math.cos(a*13+.6*layer))*.11 + .48;
      const height = 12 + envelope * (distance*(.22-.037*layer)*relief + 16*rng());
      const here = [Math.sin(a)*distance,height,-Math.cos(a)*distance];
      if (last) {
        pos.push(last[0],-30,last[2],here[0],-30,here[2],...last, ...last,here[0],-30,here[2],...here);
        const shade=(here[1]<last[1] ? .98 : 1.02);
        for(let k=0;k<6;k++) cols.push(color.r*shade,color.g*shade,color.b*shade);
      }
      last=here;
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));
    const ridge=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));
    ridge.renderOrder=-90+layer;
    scene.add(ridge);
  }
}

export function addLandscape(T, scene, campus, heightAt, buildingBase) {
  const rng = randomSeries(514807);
  const pick = values => values[Math.floor(rng()*values.length)];
  const group = new T.Group(); group.name = 'Main Mall landscape'; scene.add(group);
  addSkyline(T, scene);
  const cube = new T.BoxGeometry(1,1,1), trunk = new T.CylinderGeometry(.40,.55,1,7);
  const crown = new T.IcosahedronGeometry(1,1), coarseCrown = new T.IcosahedronGeometry(1,0), fir = new T.ConeGeometry(1,1,9);
  const dummy = new T.Object3D(), batches = new Map();
  let objectBase=null;
  function instance(shape, x,y,z, sx,sy,sz, color, ry=0, rz=0, rx=0) {
    dummy.position.set(x,y+(objectBase??heightAt(x,z)),z); dummy.scale.set(sx,sy,sz);
    dummy.rotation.set(rx,ry,rz,'YXZ'); dummy.updateMatrix();
    if (!batches.has(shape)) batches.set(shape,[]);
    batches.get(shape).push([dummy.matrix.clone(),color]);
  }

  const groundTexture=pavedTexture(T,'ground'), pavingTexture=pavedTexture(T,'paving');
  const surfaceGroups=new Map();
  function face(key, color, polygon, y, grain, level=null) {
    const rings = polygon.map(r => {
      const points = r.map(([x,z])=>new T.Vector2(x,z));
      if (points.length && points[0].equals(points.at(-1))) points.pop();
      return points;
    }).filter(r=>r.length>=3);
    if (!rings.length) return;
    if (!surfaceGroups.has(key)) surfaceGroups.set(key,{v:[],uv:[],c:[],grain});
    const batch=surfaceGroups.get(key), points=rings.flat(), rgb=new T.Color(color);
    const tris=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1));
    function triangle(a,b,c) {
      const edges=[[a,b,c],[b,c,a],[c,a,b]].sort((u,v)=>v[0].distanceToSquared(v[1])-u[0].distanceToSquared(u[1]));
      const [p,q,r]=edges[0];
      if(level===null&&p.distanceToSquared(q)>(key==='base'?32:2.25)) {
        const mid=p.clone().add(q).multiplyScalar(.5);
        triangle(p,mid,r);triangle(mid,q,r);return;
      }
      for(const {x,y:z} of [a,c,b]) {
        batch.v.push(x,y+(level??heightAt(x,z)),z);
        batch.c.push(rgb.r,rgb.g,rgb.b);
        // Align paving with the oblique campus street grid.
        batch.uv.push((x*.93+z*.37)/3,(z*.93-x*.37)/3);
      }
    }
    for(const [a,b,c] of tris) triangle(points[a],points[b],points[c]);
  }
  // A regular ground mesh prevents long triangles from cutting through slopes.
  for(let z=-450;z<450;z+=4)for(let x=-450;x<450;x+=4)
    face('base','#a8b182',[[[x,z],[x+4,z],[x+4,z+4],[x,z+4]]],-.22,'ground');
  for (const f of campus.soft) {
    const name=(f.type+' '+(f.name||'')).toLowerCase();
    const garden=/plant|shrub|garden|bed/.test(name);
    const forest=/wood|forest|hedge/.test(name);
    const color=forest?'#73875b':garden?'#85915d':pick(['#a4b77c','#aabd81','#a1b577']);
    for(const p of f.polygons) {
      face('soft',color,p,.008,'ground');
      if(garden) {
        const ring=p[0], xs=ring.map(v=>v[0]), zs=ring.map(v=>v[1]);
        const x0=Math.min(...xs), z0=Math.min(...zs);
        const width=Math.max(...xs)-x0, depth=Math.max(...zs)-z0;
        const attempts=Math.min(45,Math.ceil(width*depth/13));
        for(let i=0;i<attempts;i++) {
          const x=x0+rng()*width,z=z0+rng()*depth;
          if(!contains(ring,x,z)||p.slice(1).some(h=>contains(h,x,z))) continue;
          const size=.38+rng()*.76;
          instance(coarseCrown,x,size*.30,z,size,size*.60,size*.88,
            pick(['#738458','#88925e','#687f59','#82955e']),rng()*6);
        }
      }
    }
  }
  for(const f of campus.hard) {
    const name=(f.type+' '+(f.name||'')).toLowerCase();
    const road=/road|parking|asphalt|vehic/.test(name);
    const gravel=/gravel|aggregate|sand/.test(name);
    const color=road?'#929492':gravel?'#d4c6ad':pick(['#d4c6af','#dfd2bd','#d8cbb3']);
    for(const p of f.polygons) face(road||gravel?'road':'paving',color,p,.038,road||gravel?'ground':'paving');
  }
  const basins=[];
  for(const f of campus.water) for(const p of f.polygons) {
    const fountain=f.name==='Frank E. Buck Fountain';
    objectBase=heightAt(...p[0][0]);
    face('water','#83aaa7',p,fountain?.32:.07,'none',objectBase);
    basins.push(p);
    if(!fountain) {objectBase=null;continue;}
    const ring=p[0];
    for(let i=1;i<ring.length;i++) {
      const [ax,az]=ring[i-1],[bx,bz]=ring[i];
      const length=Math.hypot(bx-ax,bz-az);
      instance(cube,(ax+bx)/2,.22,(az+bz)/2,length+.12,.44,.32,
        '#bbb8ab',Math.atan2(az-bz,bx-ax));
    }
    const xs=ring.map(v=>v[0]),zs=ring.map(v=>v[1]);
    const cx=(Math.max(...xs)+Math.min(...xs))/2,cz=(Math.max(...zs)+Math.min(...zs))/2;
    for(let j=-1;j<=1;j++) {
      const x=cx+j*1.20,z=cz+j*2.21;
      instance(crown,x,.52,z,.14,.26,.14,'#bed4c9');
      for(let k=0;k<8;k++){
        const a=k/8*Math.PI*2;
        instance(coarseCrown,x+Math.cos(a)*.3,.35,z+Math.sin(a)*.3,.16,.024,.07,'#b6cbc1',-a);
      }
    }
    objectBase=null;
  }
  const obstacles=[];
  const landmarkCodes=new Set(['KLIB','IBLC','CLCK','HENN']);
  for(const building of campus.buildings) {
    // Rose Garden Parkade sits beneath the garden at the edge of the map.
    if(building.code==='PARR') continue;
    const landmark=landmarkCodes.has(building.code) || /koerner library|irving k\.? barber|ladner clock/i.test(building.name);
    const height=Math.max(2.5,Math.min(65,+building.height || 10.5));
    const levels=Math.max(1, Math.min(12, +building.floors || Math.round(height/3.7)));
    const stone=pick(['#b1a38c','#c1b29e','#bcafa0','#ae9180','#ae9c85']);
    const glass=pick(['#768d93','#839696','#7c9291']);
    objectBase=buildingBase(building);
    for(const polygon of building.polygons) {
      const ring=polygon[0], xs=ring.map(p=>p[0]), zs=ring.map(p=>p[1]);
      obstacles.push({polygon,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)});
      // Upright buildings have level floors; a foundation closes terrain gaps.
      for(const contour of polygon)for(let i=1;i<contour.length;i++) {
        const a=contour[i-1],b=contour[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const pieces=Math.max(1,Math.ceil(length/2));
        for(let j=0;j<pieces;j++) {
          const t=(j+.5)/pieces,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
          const bottom=heightAt(x,z)-objectBase-.4,top=.2;
          if(bottom<top)instance(cube,x,(bottom+top)/2,z,length/pieces+.03,top-bottom,.35,'#aaa69a',Math.atan2(a[1]-b[1],b[0]-a[0]));
        }
      }
      if(landmark) continue;
      face('roof','#899090',polygon,height,'ground',objectBase);
      for (const contour of polygon) for(let i=0;i<contour.length;i++){
        const [ax,az]=contour[i],[bx,bz]=contour[(i+1)%contour.length];
        const length=Math.hypot(bx-ax,bz-az);
        if(length<.10) continue;
        const rot=Math.atan2(az-bz,bx-ax);
        const x=(ax+bx)*.5,z=(az+bz)*.5;
        instance(cube,x,height*.5,z,length,height,.32,stone,rot);
        instance(cube,x,height,z,length+.05,.45,.60,'#939995',rot);
        if(length<3.8) continue;
        const windows=Math.max(1, Math.floor(length/3.7));
        for(let level=0;level<levels;level++) {
          const wy=(level+.55)*height/levels;
          // Continuous ribbons and vertical mullions give distance buildings
          // coherent facades without individual window draw calls.
          instance(cube,x,wy,z,length-.65,height/levels*.44,.39,glass,rot);
        }
        for(let j=1;j<windows;j++){
          const f=j/windows;
          instance(cube,ax+(bx-ax)*f,height/2,az+(bz-az)*f,.29,height,.43,stone,rot);
        }
      }
    }
    objectBase=null;
  }
  for(const b of surfaceGroups.values()) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(b.v,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
      roughness:.93,map:b.grain==='paving'?pavingTexture:b.grain==='ground'?groundTexture:null}));
    mesh.receiveShadow=true;
    group.add(mesh);
  }
  const trunks=[];
  const broadleaf=['#709551','#819c56','#97aa63','#85a466','#76945d','#8eac72','#a4ad67'];
  const evergreens=['#496c56','#52765d','#3b6253','#618265','#49725d'];
  function tree(x,z,h,r,conifer,variation) {
    objectBase=heightAt(x,z);
    const bark=conifer?'#756b5b':pick(['#877f6a','#8b7e67','#80745f']);
    const trunkWidth=Math.min(.82, Math.max(.13, h*.036));
    instance(trunk,x,h*.23,z,trunkWidth,h*.46,trunkWidth,bark);
    if(conifer) {
      for(let layer=0;layer<4;layer++) {
        const radius=r*(1-layer*.205);
        instance(fir,x,h*(.43+layer*.12),z,radius,h*(.65-layer*.085),radius,
          evergreens[(variation+layer)%evergreens.length],rng()*Math.PI);
      }
    } else {
      const tint=broadleaf[variation%broadleaf.length];
      const foliage=Math.hypot(x,z)<110 ? crown : coarseCrown;
      const split=rng()*Math.PI;
      for(let j=0;j<3;j++) {
        const a=split+2.095*j;
        instance(trunk,x+Math.sin(a)*r*.18,h*.41,z+Math.cos(a)*r*.18,
          trunkWidth*.46,h*.28,trunkWidth*.46,bark,a,0,.55);
      }
      for(let j=0;j<5;j++) {
        const a=split+j*1.2566+rng()*.2;
        const radius=r*(.55+rng()*.18);
        instance(foliage,x+Math.sin(a)*r*.39,h*(.60+rng()*.12),z+Math.cos(a)*r*.39,
          radius,h*(.19+rng()*.055),radius,tint,rng()*6,rng()*.12);
      }
      instance(foliage,x,h*.79,z,r*.67,h*.22,r*.72,tint,rng()*5);
    }
    objectBase=null;
  }
  for (const f of campus.trees) {
    const conifer=/cedar|pine|fir\b|spruce|sequoia|hemlock|conif|pseudotsuga|thuja|pinus|picea|tsuga|chamaecyparis/i.test(f.type+' '+f.name);
    const height=Math.min(33,Math.max(2,+f.height||9+rng()*5));
    const radius=Math.min(9,Math.max(.9,(+f.crown || height*(conifer?.49:.64))*.5));
    tree(f.x,f.z,height,radius,conifer,Math.floor(rng()*15));
    trunks.push([f.x,f.z,Math.max(.30,height*.024)]);
  }

  // A low outer belt keeps the clipped research area from ending at bare sky.
  const [minX,minZ,maxX,maxZ]=campus.bounds;
  for(let i=0;i<240;i++) {
    const side=i%4, along=rng(), offset=40+rng()*140;
    const x=side===0?minX-offset:side===1?maxX+offset:minX-65+along*(maxX-minX+130);
    const z=side===2?minZ-offset:side===3?maxZ+offset:minZ-65+along*(maxZ-minZ+130);
    tree(x,z,9+rng()*16,2+rng()*3.5,rng()<.74,Math.floor(rng()*10));
  }
  function blocked(x,z,padding=.25) {
    if(basins.some(p=>contains(p[0],x,z))) return true;
    for(const p of obstacles){
      if(x<p.minX-padding||x>p.maxX+padding||z<p.minZ-padding||z>p.maxZ+padding) continue;
      if(contains(p.polygon[0],x,z)&&!p.polygon.slice(1).some(h=>contains(h,x,z))) return true;
    }
    return trunks.some(([tx,tz,r])=>(tx-x)**2+(tz-z)**2 < (r+padding)**2);
  }

  // Street furniture follows the north/south walk, avoiding mapped buildings.
  function bench(x,z,angle) {
    objectBase=heightAt(x,z);
    function piece(dx,y,dz,sx,sy,sz,col) {
      const c=Math.cos(angle),s=Math.sin(angle);
      instance(cube,x+dx*c+dz*s,y,z-dx*s+dz*c,sx,sy,sz,col,angle);
    }
    for(const dx of [-.72,.72]) {
      piece(dx,.28,0,.11,.48,.48,'#48534d');
      piece(dx,.62,-.24,.08,.62,.08,'#434d46');
    }
    for(let i=0;i<4;i++) piece(0,.5,-.20+i*.13,1.95,.092,.105,'#a9855d');
    for(const y of [.75,.925]) piece(0,y,-.24,1.95,.12,.065,'#b28e62');
    objectBase=null;
  }
  function lamp(x,z,angle) {
    instance(trunk,x,2.1,z,.13,4.2,.13,'#545e57');
    instance(trunk,x,.19,z,.24,.38,.24,'#545e57');
    instance(cube,x,4.17,z,.66,.08,.39,'#4a534e',angle);
    instance(cube,x,4.10,z,.57,.06,.31,'#f0deae',angle);
  }
  const mallRoutes=(campus.routes||[]).filter(r=>/main mall/i.test(r.name || ''));
  for(const route of mallRoutes) {
    let covered=0,next=10;
    for(let i=1;i<route.line.length;i++) {
      const [ax,az]=route.line[i-1],[bx,bz]=route.line[i];
      const length=Math.hypot(bx-ax,bz-az);
      if(length===0) continue;
      const ux=(bx-ax)/length,uz=(bz-az)/length;
      while(next <= covered+length) {
        const d=next-covered,side=(Math.round((next-10)/27)%2 ? -1:1);
        const x=ax+ux*d+uz*5.2*side,z=az+uz*d-ux*5.2*side;
        if(!blocked(x,z)) {
          lamp(x,z,Math.atan2(-uz,ux));
          if(!blocked(x+ux*2,z+uz*2)) bench(x+ux*2,z+uz*2,Math.atan2(-uz,ux)+(side<0 ? Math.PI:0));
        }
        next+=27;
      }
      covered+=length;
    }
  }
  const instMat=new T.MeshStandardMaterial({roughness:.92,flatShading:true});
  const color=new T.Color();
  for(const [geo,items] of batches) {
    const mesh = new T.InstancedMesh(geo,instMat,items.length);
    for(let i=0;i<items.length;i++) {
      mesh.setMatrixAt(i,items[i][0]); mesh.setColorAt(i,color.set(items[i][1]));
    }
    mesh.castShadow=true; mesh.receiveShadow=true;
    mesh.computeBoundingSphere(); group.add(mesh);
  }
  return {isBlocked:blocked};
}


