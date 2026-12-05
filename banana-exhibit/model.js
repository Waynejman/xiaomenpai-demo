import {alphaAppearance} from './handoff.mjs';
import {watchFlight} from './morph.mjs';
const stage=document.querySelector('#model-stage');
let flight=null;
const mount=()=>flight?.mount()??stage;
const hero=document.querySelector('.hero');
const toggle=document.querySelector('#rotation-toggle');
const angle=document.querySelector('#rotation-angle');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let renderer, rig, camera, scene, atlas, ctx, fallback=false, frame=0, last=0, theta=-0.48, auto=!reduce.matches, visible=true, drag=null, loaded=false;
const turn=2*Math.PI;
const atlasIndex=()=> (Math.round((theta%turn+turn)%turn/turn*64)+64)%64;
const atlasScale=(w,h)=>Math.min(w/480,h/350)*1.01;
function scanAppearance(){
  const source=mount().querySelector('canvas'),w=source?.width,h=source?.height;
  if(!w||!h)return null;
  const sample=document.createElement('canvas'),ctx=sample.getContext('2d',{willReadFrequently:true});
  if(!ctx)return null;
  const k=Math.min(1,640/Math.max(w,h));
  sample.width=Math.max(1,Math.round(w*k));sample.height=Math.max(1,Math.round(h*k));
  const a=sample.width,b=sample.height;
  try{
    if(fallback){
      const i=atlasIndex(),d=atlasScale(a,b);
      ctx.drawImage(atlas,i%8*480,Math.floor(i/8)*350,480,350,(a-480*d)/2,(b-350*d)/2,480*d,350*d);
    }else{
      if(!rig||!renderer)return null;
      rig.rotation.y=theta;renderer.render(scene,camera);
      ctx.drawImage(source,0,0,a,b);
    }
    const shot=ctx.getImageData(0,0,a,b),pix=shot.data;
    // Match the landing presentation filter without depending on Canvas filter support.
    for(let i=0;i<pix.length;i+=4)if(pix[i+3]){
      const [r,g,b]=[pix[i],pix[i+1],pix[i+2]],s=.13,v=.925;
      pix[i]=(r*(1-s)+s*(.393*r+.769*g+.189*b))*v;
      pix[i+1]=(g*(1-s)+s*(.349*r+.686*g+.168*b))*v;
      pix[i+2]=(b*(1-s)+s*(.272*r+.534*g+.131*b))*v;
    }
    const measured=alphaAppearance(pix,a,b);
    if(!measured)return null;
    ctx.putImageData(shot,0,0);
    return {...measured,image:sample,shot};
  }catch{return null;}
}
function syncControl(){
  toggle.textContent=auto?'暫停旋轉':'播放旋轉';
  toggle.setAttribute('aria-label',toggle.textContent);
  angle.textContent=String(Math.round((theta%turn+turn)%turn/turn*360)%360).padStart(3,'0')+'°';
}
function render(now){
  frame=0;
  if(!loaded||(!visible&&!hero.parentElement.classList.contains('has-flight'))||document.hidden)return;
  if(auto&&!drag&&last&&visible)theta+=Math.min(.07,(now-last)/1000)*turn/9;
  last=now;
  if(fallback){
    const i=atlasIndex();
    const w=ctx.canvas.width,h=ctx.canvas.height,k=atlasScale(w,h);
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(atlas,i%8*480,Math.floor(i/8)*350,480,350,(w-480*k)/2,(h-350*k)/2,480*k,350*k);
  }else{
    rig.rotation.y=theta;
    renderer.render(scene,camera);
  }
  syncControl();
  if(auto&&!drag&&visible)frame=requestAnimationFrame(render);
}
function redraw(){
  if(!frame)frame=requestAnimationFrame(render);
}
function resize(){
  const target=mount();
  const w=target.clientWidth,h=target.clientHeight;
  if(!w||!h)return;
  if(fallback){const d=Math.min(1.5,devicePixelRatio);ctx.canvas.width=Math.round(w*d);ctx.canvas.height=Math.round(h*d);redraw();return;}
  renderer.setPixelRatio(Math.min(1.65,devicePixelRatio));
  renderer.setSize(w,h,false);
  const a=w/h,r=a<1?.99/a:Math.max(.93,1.12/a);
  camera.left=-r*a;camera.right=r*a;camera.bottom=-r;camera.top=r;camera.updateProjectionMatrix();redraw();
}
async function useFallback(){
  if(fallback)return;
  loaded=false;
  renderer?.domElement.remove();
  renderer?.dispose();
  atlas=new Image();
  atlas.src=new URL('./turntable.webp',import.meta.url).href;
  await atlas.decode();
  fallback=true;
  const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');mount().append(canvas);
  ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas not available');
  loaded=true;resize();syncControl();
  hero.classList.add('has-model');stage.tabIndex=0;
  stage.setAttribute('aria-label','3D 香蕉 360 度預覽。拖曳或按左右方向鍵旋轉');
  stage.dataset.render='blender';
  redraw();
}
try{
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'});
  if(!context)throw new Error('WebGL2 unavailable');
  const [T,{GLTFLoader}]=await Promise.all([import('./three.module.min.js'),import('./GLTFLoader.js')]);
  renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
  renderer.setClearAlpha(0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07;
  renderer.domElement.setAttribute('aria-hidden','true');
  mount().append(renderer.domElement);
  scene=new T.Scene();
  camera=new T.OrthographicCamera(-1,1,1,-1,.1,15);camera.position.set(0,1.12,4.4);camera.lookAt(0,0,0);
  rig=new T.Group();scene.add(rig);
  function light(c,p,x,y,z){const o=new T.DirectionalLight(c,p);o.position.set(x,y,z);scene.add(o);}
  scene.add(new T.HemisphereLight(0xffeed0,0x575876,1.7));
  light(0xffe1a5,1.85,-3,4,2); light(0xf4f1dc,2.15,1,2,-3);light(0xedf8ff,.32,3,1,2);
  const model=await new GLTFLoader().loadAsync(new URL('./banana-scan.glb',import.meta.url).href);
  const fruit=model.scene;
  fruit.rotation.y=0;fruit.rotation.x=.12;fruit.rotation.z=-.04;
  fruit.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(fruit);
  const c=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
  const k=2.48/Math.max(size.x,size.y,size.z);
  const holder=new T.Group();holder.scale.setScalar(k);holder.position.copy(c).multiplyScalar(-k);holder.add(fruit);rig.add(holder);
  renderer.domElement.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    hero.classList.remove('has-model');stage.tabIndex=-1;
    useFallback().catch(()=>{loaded=false;});
  });
  loaded=true;resize();syncControl();rig.rotation.y=theta;renderer.render(scene,camera);
  hero.classList.add('has-model');stage.tabIndex=0;stage.dataset.render='webgl';redraw();
}catch(err){
  try{await useFallback();}
  catch{console.info('360 view unavailable; showing illustration.');}
}
  if(loaded)flight=watchFlight({
    hero,stage,scanAppearance,readAngle:()=>theta,
    freeze:()=>{auto=false;drag=null;stage.classList.remove('grabbing');last=0;syncControl();redraw();return theta;},
    turnTo:value=>{theta=value;syncControl();redraw();},
    refresh:()=>requestAnimationFrame(resize)
  });
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;if(visible)redraw();}).observe(hero);
  document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden)redraw();});
  reduce.addEventListener('change',()=>{auto=!reduce.matches;last=0;redraw();});
  stage.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,pending:e.pointerType==='touch'};
    if(!drag.pending){stage.setPointerCapture(e.pointerId);stage.classList.add('grabbing');}
    last=0;
  });
  stage.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    if(drag.pending){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(Math.max(Math.abs(dx),Math.abs(dy))<7)return;
      if(Math.abs(dy)>=Math.abs(dx)){drag=null;return;}
      drag.pending=false;stage.setPointerCapture(e.pointerId);stage.classList.add('grabbing');
    }
    theta+=(e.clientX-drag.x)*.012;drag.x=e.clientX;redraw();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,e=>{if(drag?.id!==e.pointerId)return;drag=null;stage.classList.remove('grabbing');last=0;redraw();});
  stage.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();auto=false;theta+=(e.key==='ArrowLeft'?-1:1)*Math.PI/12;redraw();});
  toggle.addEventListener('click',()=>{if(hero.parentElement.classList.contains('flight-started'))return;auto=!auto;last=0;redraw();});
