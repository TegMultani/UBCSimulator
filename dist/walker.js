export function makeWalker(T) {
  const root=new T.Group(), fabric='#b9693f', navy='#384750', skin='#b48668';
  function part(parent,geo,color,x,y,z){
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.94,flatShading:true}));
    m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;
  }
  const box=(p,x,y,z,w,h,d,c)=>part(p,new T.BoxGeometry(w,h,d),c,x,y,z);
  const cyl=(p,x,y,z,rt,rb,h,n,c)=>part(p,new T.CylinderGeometry(rt,rb,h,n),c,x,y,z);
  const body=new T.Group();root.add(body);
  cyl(body,0,1.14,0,.227,.197,.56,8,fabric).scale.z=.73;
  cyl(body,0,1.45,0,.09,.10,.11,8,skin);
  const head=part(body,new T.SphereGeometry(.163,8,7),skin,0,1.62,-.008);head.scale.set(.9,1.14,.94);
  cyl(body,0,1.75,0,.116,.158,.14,8,'#273c3a');cyl(body,0,1.69,-.039,.164,.158,.035,8,'#344c48');
  box(body,0,1.19,.16,.275,.38,.17,'#314d4c');box(body,0,1.08,.245,.205,.13,.04,'#42615b');
  const limbs=[];
  for(const sign of [-1,1]){
    const leg=new T.Group();leg.position.set(sign*.098,.90,0);root.add(leg);
    cyl(leg,0,-.38,0,.095,.076,.77,6,navy);
    box(leg,0,-.815,-.037,.148,.12,.245,'#514c43');box(leg,0,-.875,-.037,.154,.03,.25,'#c5bea6');
    const arm=new T.Group();arm.position.set(sign*.211,1.38,0);body.add(arm);arm.rotation.z=sign*.10;
    cyl(arm,0,-.18,0,.079,.064,.40,7,fabric);cyl(arm,0,-.425,0,.057,.052,.12,7,skin);
    box(body,sign*.115,1.28,-.14,.033,.29,.027,'#394d48');limbs.push({leg,arm,sign});
  }
  return {root,pose(phase,amplitude){body.position.y=Math.abs(Math.sin(phase))*.033*amplitude;for(const {leg,arm,sign} of limbs){leg.rotation.x=sign*Math.sin(phase)*.56*amplitude;arm.rotation.x=-leg.rotation.x*.78}}};
}
