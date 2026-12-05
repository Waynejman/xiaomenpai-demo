import {exhibitionFrame} from './table-camera.mjs';
import {fixedTableFrame} from './table-frame.mjs';

const slot=document.querySelector('#table-slot'), object=document.querySelector('#peel-object');
const cover=document.querySelector('#first-fruit'), poster=document.querySelector('#still-poster');
const entry=document.querySelector('#journey-trigger'), heading=document.querySelector('#table-title');
const table=document.querySelector('#table'), rotate=document.querySelector('#rotation-toggle');
const ticket=table.querySelector('.table-ticket');
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
const source=fixedTableFrame(576,432);
let angles, visit=0;
const clamp=t=>Math.max(0,Math.min(1,t));
let path, frame=0, demo=0, auto=0, activeTurn=false, last=0, position=0;
function stopTurn(){
  activeTurn=false;cancelAnimationFrame(auto);auto=last=0;rotate.textContent='旋轉展品';rotate.setAttribute('aria-pressed','false');
}
function stopTrip(){
  if(demo)cancelAnimationFrame(demo);
  demo=0;entry.textContent='去剝香蕉';
}
function draw(){
  frame=0;if(!path)return;
  const {x,y,scale,from,to,fruitWidth,centerX,fruitY,slotTop,fruitHeight}=path;
  // A fractional anchor can lie just beyond the browser's rounded scroll offset.
  const t=scrollY>=to-.5?1:clamp((scrollY-from)/(to-from));
  const blend=t*t*(3-2*t);
  const settle=t*t*(2-t);
  position=reduce.matches?1:t;
  // The position is a function of actual scroll. Reversing a swipe retraces it exactly.
  if(reduce.matches||t>=1){
    object.style.transform='none';ticket.style.opacity='';
  }else{
    const sizing=innerWidth<=720?1-Math.pow(1-t,2.5):blend;
    const k=scale+(1-scale)*sizing;
    const side=innerWidth<=720?innerWidth*.28:18;
    const offset=Math.min(innerWidth-8-centerX-fruitWidth*k/2,x*(1-blend)+side*Math.sin(Math.PI*t));
    // Only yield the label when the moving fruit actually crosses it.
    const objectY=slotTop+fruitY+y*(1-settle), objectX=centerX+offset;
    const halfW=fruitWidth*k/2,halfH=fruitHeight*k/2;
    const clear=Math.max(path.ticketLeft-objectX-halfW,objectX-halfW-path.ticketRight,
      path.ticketTop-objectY-halfH,objectY-halfH-path.ticketBottom);
    ticket.style.opacity=String(clamp((clear-9)/24));
    object.style.transform='translate3d('+offset+'px,'+y*(1-settle)+'px,0) scale('+k+')';
  }
  object.style.pointerEvents=t===0||t===1||reduce.matches?'auto':'none';
  const travelling=!reduce.matches&&t>0&&t<1;
  document.querySelector('.gallery-caption').style.visibility=travelling?'hidden':'';
  cover.style.visibility=reduce.matches?'visible':'hidden';
  if(t>0&&activeTurn)stopTurn();
  if(t>0&&angles?.visible){angles.close();object.style.visibility='';}
}
function measure(){
  const a=cover.getBoundingClientRect(), b=slot.getBoundingClientRect();
  const f=exhibitionFrame(b.width,b.height);
  // Fixed poster: opaque closed fruit centre measured from the approved 576 × 432 image.
  const u=f.scale/source.scale, fruitY=f.cY+(124.5-source.cY)*u;
  const scale=a.width/(287*u);
  const x=a.left+a.width/2-b.left-b.width/2;
  const y=a.top+a.height/2-b.top-fruitY;
  object.style.transformOrigin='50% '+fruitY+'px';
  Object.assign(poster.style,{width:576*u+'px',height:432*u+'px',left:(b.width-576*u)/2+'px',top:f.cY-source.cY*u+'px'});
  poster.hidden=object.dataset.ready==='true';
  const from=Math.max(0,a.top+scrollY+a.height/2-innerHeight*.62);
  const to=Math.max(from+1,Math.min(table.getBoundingClientRect().top+scrollY,b.top+scrollY+fruitY-innerHeight*.50));
  const ticketBox=ticket.getBoundingClientRect();
  path={x,y,scale,from,to,fruitWidth:281*u,fruitHeight:157*u,fruitY,
    centerX:b.left+b.width/2,slotTop:b.top+scrollY,
    ticketTop:ticketBox.top+scrollY,ticketBottom:ticketBox.bottom+scrollY,
    ticketLeft:ticketBox.left,ticketRight:ticketBox.right};draw();
}
function clock(){if(!frame)frame=requestAnimationFrame(draw);}
function arrive(){
  heading.focus({preventScroll:true});
  if(location.hash!=='#table')history.pushState(null,'','#table');
  object.dispatchEvent(new Event('prepare-model'));
}
entry.addEventListener('click',event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button>0)return;
  event.preventDefault();
  if(demo){stopTrip();return;}
  const origin=scrollY,dest=Math.max(0,table.getBoundingClientRect().top+origin);
  if(reduce.matches||event.detail===0){scrollTo(0,dest);arrive();return;}
  const start=performance.now(),duration=1050;
  entry.textContent='停在這裡';
  function step(now){
    const t=clamp((now-start)/duration);
    scrollTo(0,origin+(dest-origin)*t*t*(3-2*t));
    if(t<1)demo=requestAnimationFrame(step);else{stopTrip();arrive();}
  }
  demo=requestAnimationFrame(step);
});
document.querySelector('#restart-exhibit').addEventListener('click',event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button>0)return;
  event.preventDefault();
  visit++;stopTrip();stopTurn();
  if(angles){angles.close();angles=undefined;}
  object.style.visibility='';
  table.querySelector('.view-angle').open=false;
  object.dispatchEvent(new Event('specimen-restart'));
  if(location.hash!=='#top')history.pushState(null,'','#top');
  scrollTo({top:0,behavior:'instant'});measure();
  document.querySelector('#title').focus({preventScroll:true});
});
for(const event of ['wheel','touchstart','pointerdown','keydown'])addEventListener(event,e=>{
  if(demo&&(e.type==='keydown'||!entry.contains(e.target)))stopTrip();
},{passive:true,capture:true});
rotate.hidden=false;rotate.setAttribute('aria-pressed','false');
async function toggleAtlas(){
  if(angles?.visible){angles.close();object.style.visibility='';return;}
  if(!angles){
    const startVisit=visit;
    const {mountAngles}=await import('./gallery-angles.js');
    if(startVisit!==visit)return;
    angles=mountAngles(cover,rotate);
  }
  angles.open();if(!reduce.matches)object.style.visibility='hidden';
}
rotate.addEventListener('click',()=>{
  if(reduce.matches||object.dataset.render==='stills'||angles?.visible){void toggleAtlas();return;}
  if(activeTurn){stopTurn();return;}
  object.dispatchEvent(new Event('prepare-model'));
  activeTurn=true;rotate.textContent='停止旋轉';rotate.setAttribute('aria-pressed','true');
  function next(now){
    if(!activeTurn)return;
    if(object.dataset.render==='stills'){stopTurn();void toggleAtlas();return;}
    if(object.dataset.ready&&last){object.dispatchEvent(new CustomEvent('gallery-turn',{detail:Math.min(60,now-last)*.0005}));}
    last=now;auto=requestAnimationFrame(next);
  }
  auto=requestAnimationFrame(next);
});
object.addEventListener('pointerdown',stopTurn);object.addEventListener('keydown',stopTurn);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopTrip();stopTurn();}});
const ro=new ResizeObserver(measure);for(const el of [slot,ticket,cover,document.querySelector('.hero-layout'),document.querySelector('.catalog')])ro.observe(el);
addEventListener('scroll',clock,{passive:true});addEventListener('resize',measure);
reduce.addEventListener('change',()=>{stopTrip();stopTurn();measure();});measure();
