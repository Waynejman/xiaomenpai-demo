// B uses the same attributed polar scan as A. Only the deformation, flesh,
// lining, and procedural surface details are new. Coordinates are in scan units.
export function createNewScene(T, assets) {
  const makeCanvas=()=>typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas');
  const scan = assets.scan ?? assets.profile;
  if (scan?.length !== 73 || scan[0][1].length !== 96) throw Error('Expected the original 73 × 96 banana scan');
  const group = new T.Group();
  group.name = 'B · scan-fitted peel';
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const TAU = Math.PI * 2, floor = -.875;
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => { x = clamp(x); return x*x*(3-2*x); };
  const mix = (a,b,f) => a+(b-a)*f;
  const rows = 72, cols = 22;
  const resources = new Set();
  const keep = o => (resources.add(o), o);
  const centre = t => {
    const x = clamp(t)*72, i = Math.min(71,Math.floor(x)), f = x-i;
    const a = scan[i][0], b = scan[i+1][0];
    return V(mix(a[0],b[0],f),mix(a[1],b[1],f)-.09,mix(a[2],b[2],f));
  };
  function sample(t, theta, k = 0) {
    const x=clamp(t)*72, i=Math.min(71,Math.floor(x)), y=((theta/TAU%1+1)%1)*96, j=Math.floor(y)%96, l=(j+1)%96;
    const row = r => mix(scan[r][1][j][k],scan[r][1][l][k],y-Math.floor(y));
    return mix(row(i),row(i+1),x-i);
  }
  const radial = a => V(0, Math.cos(a), Math.sin(a));
  const radius = (t,a) => sample(t,a) * mix(.12,1,smooth(t/.032));
  const shell = (t,a) => centre(t).addScaledVector(radial(a),radius(t,a));
  let seed=21729;
  const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  let skinRoughness;
  function texture(kind) {
    const canvas=makeCanvas();canvas.width=768;canvas.height=256;
    const ctx=canvas.getContext('2d');const img=ctx.createImageData(canvas.width,canvas.height);
    for(let y=0;y<256;y++)for(let x=0;x<768;x++) {
      const t=x/767,a=(1-y/255)*TAU,grain=rand()-.5;
      const strands=Math.sin(a*49+1.9*Math.sin(t*5+a)*.48)+.45*Math.sin(a*123+t*7);
      const shade=Math.cos(a*5+t*.9);
      let color;
      if(kind==='skin'){
        const r=sample(t,a,1),g=sample(t,a,2),b=sample(t,a,3);
        color=[r*1.085+3,g*1.055-2,b*.79-6].map(n=>n+grain*6+shade*2.3);
      }else if(kind==='lining'){
        color=[236+strands*4,215+strands*4,164+strands*6].map(n=>n+grain*5+shade*2);
      }else{
        color=[248+strands*2,232+strands*2.6,187+strands*3.5].map(n=>n+grain*4+shade*2);
      }
      const o=(y*768+x)*4;
      for(let k=0;k<3;k++)img.data[o+k]=color[k];img.data[o+3]=255;
    }
    ctx.putImageData(img,0,0);
    if(kind==='skin'){
      for(let n=0;n<720;n++){
        const x=rand()*768,y=rand()*256,r=.25+rand()**3*1.7;
        ctx.fillStyle='rgba(79,51,26,'+(.11+rand()*.53)+')';ctx.beginPath();ctx.ellipse(x,y,r*1.25,r,rand(),0,TAU);ctx.fill();
        if(r>1.35){ctx.fillStyle='rgba(86,54,29,.32)';for(let j=0;j<3;j++)ctx.fillRect(x+(rand()-.5)*9,y+(rand()-.5)*6,1,1);}
      }
    }
    if(kind==='skin'){
      const micro=makeCanvas();micro.width=canvas.width;micro.height=canvas.height;
      const mc=micro.getContext('2d'), heights=mc.createImageData(micro.width,micro.height);
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      for(let y=0;y<micro.height;y++)for(let x=0;x<micro.width;x++){
        const i=(y*micro.width+x)*4;
        const luma=(pixels[i]*.30+pixels[i+1]*.59+pixels[i+2]*.11)/255;
        const ridge=Math.cos(y/255*TAU*49+1.1*Math.sin(x/767*5+y/255*TAU));
        const rough=255*clamp(.98-.37*luma+.047*ridge);
        heights.data.set([rough,rough,rough,255],i);
      }
      mc.putImageData(heights,0,0);
      skinRoughness=keep(new T.CanvasTexture(micro));skinRoughness.wrapT=T.RepeatWrapping;skinRoughness.anisotropy=4;
    }
    const tex=keep(new T.CanvasTexture(canvas));tex.colorSpace=T.SRGBColorSpace;tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex;
  }
  const mat=(params)=>keep(new T.MeshStandardMaterial(params));
  const skin=mat({map:texture('skin'),roughness:1,roughnessMap:skinRoughness,side:T.DoubleSide});
  const lining=mat({map:texture('lining'),roughness:.96,side:T.DoubleSide});
  const pulpMat=mat({map:texture('flesh'),roughness:.79,side:T.DoubleSide});
  const rimMat=mat({color:0xcbb078,roughness:.95,side:T.DoubleSide});
  function grid(n,m,material,uv,reverse=false){
    const g=keep(new T.BufferGeometry()),p=new Float32Array((n+1)*(m+1)*3),u=[],idx=[];
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      u.push(...uv(i/n,j/m));if(i===n||j===m)continue;
      const a=i*(m+1)+j,b=a+m+1;
      if(reverse)idx.push(a,b+1,b,a,a+1,b+1);else idx.push(a,b,b+1,a,b+1,a+1);
    }
    g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(idx);
    const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;group.add(mesh);
    return {mesh,put(i,j,v){v.toArray(p,(i*(m+1)+j)*3);},flush(){g.attributes.position.needsUpdate=true;g.computeVertexNormals();}};
  }
  const pulp=grid(68,64,pulpMat,(t,a)=>[t,a],true);
  for(let i=0;i<=68;i++)for(let j=0;j<=64;j++){
    const l=i/68, t=.008+l*.837,a=j*TAU/64;
    const end=Math.max(0,(l-.958)/.042);
    const taper=Math.min(.045+.955*smooth((t-.008)/.039),Math.sqrt(Math.max(0,1-end*end)));
    const r=Math.max(.002,radius(t,a)-.065)*taper*(.99+.01*Math.cos(5*a+t)+.004*Math.cos(22*a+t*3));
    const c=centre(Math.min(t,.818));
    if(t>.818)c.x+=centre(t).x-c.x;
    pulp.put(i,j,c.addScaledVector(radial(a),r));
  }
  pulp.flush();
  // Three independently curling length-preserving spines. Each carries both
  // surfaces and a perimeter wall; there are no detached leaves at the hinge.
  const configs=[
    {a:.44,delay:0, end:V(-.22,-.80,.56), lift:V(.54,.42,.73)},
    {a:.44+TAU/3,delay:.10,end:V(.92,-.20,.34),lift:V(.48,-.29,.83)},
    {a:.44+2*TAU/3,delay:.19,end:V(.37,-.58,-.72),lift:V(.42,.10,-.90)}
  ];
  const panels=configs.map((c,index)=>{
    const limit=index===0 ? 1 : .932;
    function theta(t,v){
      const crown=mix(TAU/3,TAU-.010,smooth((t-.88)/.05));
      const blade=(TAU-crown)/2;
      const origin=.44+.032*Math.sin(2.8*t);
      return index===0 ? origin+(v-.5)*(crown-.004) : origin+crown/2+(index-1)*blade+v*(blade-.004);
    }
    const uv=(t,v)=>[t,theta(t*limit,v)/TAU];
    const outer=grid(rows,cols,skin,uv,true),inner=grid(rows,cols,lining,uv);
    const walls=[0,1].map(k=>grid(rows,1,rimMat,(t,v)=>[t,v],!!k));
    const ends=[0,1].map(k=>grid(1,cols,rimMat,(t,v)=>[t,v],!!k));
    const bands=[];
    for(let i=0;i<=rows;i++){
      const t=i/rows*limit,mid=theta(t,.5),sp=shell(t,mid),row=[];
      const tan=shell(Math.min(1,t+.002),theta(Math.min(1,t+.002),.5)).sub(shell(Math.max(0,t-.002),theta(Math.max(0,t-.002),.5))).normalize();
      for(let j=0;j<=cols;j++){
        const a=theta(t,j/cols),n=radial(a),outerP=shell(t,a);
        const th=Math.min(.030,radius(t,a)*.28)*(.79+.21*Math.sin(j/cols*Math.PI));
        row.push([outerP.clone().sub(sp),n.multiplyScalar(-th)]);
      }
      bands.push({t,sp,tan,row});
    }
    return {...c,bands,outer,inner,walls,ends};
  });
  // Low-opacity projected contact patches follow each material, shrinking
  // and darkening as its underside approaches the physical surface.
  const canvas=makeCanvas();canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(48,48,0,48,48,47);
  grad.addColorStop(0,'rgba(0,0,0,.72)');grad.addColorStop(.55,'rgba(0,0,0,.34)');grad.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
  const map=keep(new T.CanvasTexture(canvas)),plane=keep(new T.PlaneGeometry(1,1));
  const shadows=[];
  function shadow(x,z,base,height,idx){
    let m=shadows[idx];if(!m){m=new T.Mesh(plane,keep(new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false,color:0x513a2c,toneMapped:false})));m.rotation.x=-Math.PI/2;m.renderOrder=1;group.add(m);shadows[idx]=m;}
    const d=Math.max(0,height-floor);m.position.set(x,floor+.001+idx*.000004,z);
    const spread=base+.54*d;m.scale.set(spread*1.35,spread,1);m.material.opacity= .35*Math.exp(-d*2.6);
  }
  const hemi=new T.HemisphereLight(0xfff4dc,0xbba993,1.64);
  const sun=new T.DirectionalLight(0xfff1dc,2.0);sun.position.set(-3,5,4);
  const rim=new T.DirectionalLight(0xffffff,.65);rim.position.set(3,2,-4);
  group.add(hemi,sun,rim);
  let previous=-1;
  function update(value){
    const progress=clamp(value);if(progress===previous)return;previous=progress;
    let shadowIndex=0;
    for(let i=4;i<65;i+=4){const t=i/72,c=centre(t);shadow(c.x,c.z,.82,c.y-radius(t,Math.PI),shadowIndex++);}
    for(const panel of panels){
      const stage=progress+.21*Math.sin(Math.PI*progress);
      const q=clamp((stage-panel.delay)/(1-panel.delay));
      const hinge=mix(1.005,.18,q+.16*Math.sin(Math.PI*q)), free=1-hinge;
      let pos=panel.bands[0].sp.clone();
      let last=panel.bands[0].tan;
      for(let i=0;i<=rows;i++){
        const {t,sp,tan,row}=panel.bands[i],s=clamp((t-hinge)/Math.max(.001,free));
        const fold=smooth((t-hinge)/(.12+q*.12));
        const goal=panel.lift.clone().lerp(panel.end,smooth((s-.10)/.66)).normalize();
        if(t>hinge && q>0 && pos.y<floor+.21)goal.y=mix(Math.max(goal.y,.035),goal.y,smooth((pos.y-floor-.05)/.16));
        const dt=tan.clone().lerp(goal,fold*smooth(q/.23)).normalize();
        if(i){
          const d=sp.clone().sub(panel.bands[i-1].sp);
          if(t<=hinge || q===0)pos=sp.clone();else pos.addScaledVector(dt.clone().add(last).normalize(),d.length());
        }
        last=dt;
        const rotation=new T.Quaternion().setFromUnitVectors(tan,dt);
        let minY=Infinity;
        const outer=[],inner=[];
        for(let j=0;j<=cols;j++){
          const offset=row[j][0].clone().applyQuaternion(rotation);
          const n=row[j][1].clone().applyQuaternion(rotation);
          const a=pos.clone().add(offset),b=a.clone().add(n);
          minY=Math.min(minY,a.y,b.y);outer.push(a);inner.push(b);
        }
        const delta=Math.max(0,floor+.004-minY);pos.y+=delta;
        for(let j=0;j<=cols;j++){
          outer[j].y+=delta;inner[j].y+=delta;
          panel.outer.put(i,j,outer[j]);panel.inner.put(i,j,inner[j]);
          if(i===0||i===rows){const e=panel.ends[i===rows?1:0];e.put(0,j,outer[j]);e.put(1,j,inner[j]);}
        }
        for(let k=0;k<2;k++){const j=k*cols;panel.walls[k].put(i,0,outer[j]);panel.walls[k].put(i,1,inner[j]);}
        if(i%6===0)shadow(pos.x,pos.z,.48,minY+delta,shadowIndex++);
      }
      for(const layer of [panel.outer,panel.inner,...panel.walls,...panel.ends])layer.flush();
    }
  }
  update(0);
  return {group,update,dispose(){for(const r of resources)r.dispose();group.clear();}};
}
