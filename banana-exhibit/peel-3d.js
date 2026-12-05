import {finale,touchIntent,peelTarget,playLabel} from './finale.mjs';
import {exhibitionFrame} from './table-camera.mjs';
import {fixedTableFrame} from './table-frame.mjs';

const table=document.querySelector('#table');
const stage=document.querySelector('#peel-object');
let canvas=stage.querySelector('canvas');
const progress=document.querySelector('#peel-progress'),read=document.querySelector('#peel-value');
const angle=document.querySelector('#peel-angle'),angleValue=document.querySelector('#angle-value');
const play=document.querySelector('#peel-play');
const poster=document.querySelector('#still-poster'), closedSrcset=poster.srcset;
const note=table.querySelector('.tasting-label'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const tau=Math.PI*2, frontYaw=-.31, frontPitch=.20;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
let yaw=frontYaw,pitch=frontPitch,p=0,target=null,animation=0,request=0,drag=null;
let shown=false,manual=false,paintDue=true,starting=false,model=null,ctx=null,stills=null;

let pause=0, epoch=0, submittedEpoch=0;
const plaqueText={closed:'展品狀況：未剝皮。',opening:'展品狀況：剝皮中。',edible:'展品狀況：可食用。'};
function showPlaque(state){
  if(note.dataset.state===state)return;
  note.dataset.state=state;
  note.querySelector('span').textContent=plaqueText[state];
  note.querySelector('a').hidden=state!=='edible';
}
function updatePunchline(done){
  if(!done){
    clearTimeout(pause);pause=0;
    showPlaque(p===0?'closed':'opening');return;
  }
  if(note.dataset.state==='edible'||pause)return;
  const reveal=()=>{pause=0;showPlaque('edible');};
  if(reduce.matches)reveal();else pause=setTimeout(reveal,380);
}
function queue(){
  if(shown&&!document.hidden&&!request)request=requestAnimationFrame(draw);
}
function takeOver(){
  prepare();if(!manual){table.dispatchEvent(new Event('specimen-manual'));manual=true;paintDue=true;}
}
function setYaw(v){
  yaw=((v+Math.PI)%tau+tau)%tau-Math.PI;
  angle.value=String(Math.round(yaw/tau*360+180)%360);
  angleValue.value=stills?'固定':angle.value+'°';angle.setAttribute('aria-valuetext',angleValue.value);
  queue();
}
const cover=document.querySelector('#first-fruit'), galleryStill=cover.querySelector('.gallery-peel');
function updateGalleryStill(){
  if(!reduce.matches)return;
  const step=Math.round(p*4)*25;
  if(cover.dataset.step===String(step))return;
  if(step)galleryStill.src=new URL('./'+step+'.webp',import.meta.url).href;
  cover.dataset.step=String(step);
}
reduce.addEventListener('change',updateGalleryStill);
function setPeel(v){
  p=clamp(v,0,1);
  const value=stills?Math.round(p*4)*25:p===1?100:Math.min(99,Math.round(p*100));
  const finish=finale(stills?value/100:p);
  updatePunchline(finish.reveal);
  stage.style.setProperty('--final-light',String(finish.light));
  if(!stage.dataset.ready){
    const img=document.querySelector('#still-poster');
    const url=new URL('./'+Math.round(p*4)*25+'.webp',import.meta.url).href;
    if(img.src!==url){
      img.removeAttribute('srcset');img.src=url;
    }
  }
  updateGalleryStill();
  progress.value=String(value);read.value=value+'%';
  progress.setAttribute('aria-valuetext',value+'% 剝開');
  play.textContent=playLabel(p,target,!!animation);queue();
}
function stop(keepDirection=false){
  cancelAnimationFrame(animation);animation=0;if(!keepDirection)target=null;
  play.textContent=playLabel(p,target,false);
}
function animate(){
  if(animation){stop(true);return;}
  const to=peelTarget(p,target);
  if(reduce.matches){target=null;setPeel(to);return;}
  const from=p,start=performance.now(),duration=520+830*Math.abs(to-from);
  target=to;
  function tick(now){
    const t=clamp((now-start)/duration,0,1);
    if(t>=1){animation=0;target=null;setPeel(to);return;}
    setPeel(from+(to-from)*t*t*(3-2*t));animation=requestAnimationFrame(tick);
  }
  animation=requestAnimationFrame(tick);play.textContent=playLabel(p,target,true);
}
async function useStills(){
  if(stills||stage.dataset.render==='loading-stills')return;
  stage.dataset.render='loading-stills';
  const images=await Promise.all([0,25,50,75,100].map(async n=>{
    const image=new Image();image.src=new URL('./'+n+'.webp',import.meta.url);
    await image.decode();return image;
  }));
  const replacement=document.createElement('canvas');replacement.setAttribute('aria-hidden','true');
  ctx=replacement.getContext('2d');canvas.replaceWith(replacement);canvas=replacement;
  model?.dispose();model=null;stills=images;angle.disabled=true;angleValue.value='固定';
  stage.tabIndex=-1;stage.setAttribute('aria-label','五段剝皮定格，可使用下方剝皮進度切換');
  table.querySelector('.theatre-heading>p:last-child').textContent='拉動進度條，觀看五個剝皮階段。';
  table.querySelector('.rotation-tools').dataset.fixed='';
  table.querySelector('.view-angle').hidden=true;
  table.querySelector('.rotation-hint').textContent='固定視角・五段定格';
  progress.step='25';stage.dataset.render='stills';setPeel(p);queue();
}
let worker=null,workerReady=false,busy=false,pending=false;
function replaceCanvas(){
  const replacement=document.createElement('canvas');replacement.setAttribute('aria-hidden','true');
  canvas.replaceWith(replacement);canvas=replacement;
}
function workerFallback(){
  worker?.terminate();worker=null;workerReady=busy=pending=false;replaceCanvas();void mainRenderer();
}
function init(){
  starting=true;
  if(typeof OffscreenCanvas==='undefined'||typeof Worker==='undefined'){void mainRenderer();return;}
  try{
    worker=new Worker(new URL('./table-worker.mjs',import.meta.url),{type:'module'});
    worker.onerror=workerFallback;
    worker.onmessage=({data})=>{
      if(data.type==='unavailable'){workerFallback();return;}
      if(data.type==='ready'){workerReady=true;stage.dataset.render='webgl';queue();return;}
      const image=data.image;
      if(submittedEpoch!==epoch){
        image.close();busy=false;pending=false;queue();return;
      }
      if(canvas.width!==image.width||canvas.height!==image.height){canvas.width=image.width;canvas.height=image.height;}
      const context=canvas.getContext('2d');
      context.clearRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0);image.close();
      stage.dataset.ready='true';canvas.style.visibility='';poster.hidden=true;
      busy=false;if(pending){pending=false;queue();}
    };
    worker.postMessage({type:'init'});
  }catch{workerFallback();}
}
async function mainRenderer(){
  try{
    if(!canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'}))throw Error('WebGL2 unavailable');
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();void useStills();},{once:true});
    const [{createNewCanvas},scan]=await Promise.all([import('./render-b.mjs'),
      fetch(new URL('./scan-peel.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('scan unavailable');return r.json();})]);
    model=await createNewCanvas(canvas,{scan});stage.dataset.render='webgl';queue();
  }catch{await useStills();}
}
function draw(){
  request=0;if(!shown||document.hidden)return;
  if(!workerReady&&!model&&!stills)return;
  if(stage.dataset.render==='loading-stills')return;
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
  const frame=exhibitionFrame(w,h),dpr=Math.min(devicePixelRatio||1,1.5,1050/w);
  const width=Math.round(w*dpr),height=Math.round(h*dpr);
  if(workerReady){
    if(busy){pending=true;return;}
    busy=true;submittedEpoch=epoch;worker.postMessage({type:'draw',p,yaw,pitch,frame,w:width,h:height});return;
  }
  if(stills){
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const image=stills[Math.round(p*4)],src=fixedTableFrame(image.width,image.height);
    const k=frame.scale/src.scale;
    ctx.setTransform(width/w,0,0,height/h,0,0);ctx.clearRect(0,0,w,h);
    ctx.drawImage(image,(w-image.width*k)/2,frame.cY-src.cY*k,image.width*k,image.height*k);
  }else model.draw(p,yaw,pitch,frame,width,height);
  stage.dataset.ready='true';canvas.style.visibility='';poster.hidden=true;
  if(paintDue){paintDue=false;table.dispatchEvent(new Event('specimen-painted'));}
}
table.addEventListener('specimen-arrived',({detail})=>{
  if(!manual&&!stills&&Number.isFinite(detail?.theta))setYaw(detail.theta);
  paintDue=true;queue();
});
stage.addEventListener('pointerdown',e=>{
  if(stills||drag||!e.isPrimary||e.button!==0)return;prepare();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,gesture:e.pointerType==='touch'?'pending':'free'};
  if(drag.gesture==='free'){stage.setPointerCapture(e.pointerId);stage.classList.add('holding');}
});
stage.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(drag.gesture==='pending'){
    const intent=touchIntent(dx,dy);
    if(intent==='vertical'){drag=null;return;}
    if(intent!=='horizontal')return;
    drag.gesture='horizontal';stage.setPointerCapture(e.pointerId);stage.classList.add('holding');
  }
  drag.x=e.clientX;drag.y=e.clientY;takeOver();
  if(drag.gesture==='free')pitch=clamp(pitch+dy*.009,-1.15,1.15);
  setYaw(yaw+dx*.012);
});
function end(e){if(drag?.id===e.pointerId){drag=null;stage.classList.remove('holding');}}
for(const name of ['pointerup','pointercancel'])stage.addEventListener(name,end);
stage.addEventListener('lostpointercapture',e=>{if(e.target===stage)end(e);});
stage.addEventListener('pointerleave',e=>{if(drag?.gesture==='pending')end(e);});
const keys={ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]};
stage.addEventListener('keydown',e=>{
  const delta=keys[e.key];if(!delta||stills)return;
  e.preventDefault();takeOver();pitch=clamp(pitch+delta[1],-1.15,1.15);setYaw(yaw+delta[0]);
});
angle.addEventListener('input',()=>{takeOver();setYaw((Number(angle.value)-180)*tau/360);});
progress.addEventListener('input',()=>{takeOver();stop();setPeel(Number(progress.value)/100);});
play.addEventListener('click',()=>{takeOver();animate();});
stage.addEventListener('specimen-restart',()=>{
  epoch++;stop();
  if(drag&&stage.hasPointerCapture(drag.id))stage.releasePointerCapture(drag.id);
  drag=null;stage.classList.remove('holding');manual=false;paintDue=true;
  // The worker may still return a frame of the previous pose. Show the approved
  // closed poster until a frame rendered after this restart is ready.
  delete stage.dataset.ready;canvas.style.visibility='hidden';
  pitch=frontPitch;setYaw(frontYaw);setPeel(0);
  poster.srcset=closedSrcset;poster.hidden=false;
});
new IntersectionObserver(([i])=>{shown=i.isIntersecting;if(shown)queue();else if(animation)stop(true);},{rootMargin:'100px'}).observe(stage);
function prepare(){if(!starting&&!stills)void init();}
stage.addEventListener('prepare-model',prepare);
stage.addEventListener('gallery-turn',e=>{if(!stills)setYaw(yaw+e.detail);});
new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting)prepare();
},{rootMargin:'0px',threshold:.08}).observe(document.querySelector('.controls'));
new ResizeObserver(queue).observe(stage);
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(animation)stop(true);}else queue();});
setPeel(0);setYaw(frontYaw);
