import {ownsTable} from './handoff.mjs';
import {landingBounds} from './table-camera.mjs';
const clamp = t => Math.max(0, Math.min(1, t));
const mix = (a,b,t) => a+(b-a)*t;

export function pose(y, from, to, a, b) {
  const progress=clamp((y-from)/Math.max(1,to-from));
  const e=progress*progress*(3-2*progress);
  return {
    progress, blend:e, landed:progress===1,
    x:mix(a.x,b.x,e), y:mix(a.y,b.y,progress),
    w:mix(a.w,b.w,e), h:mix(a.h,b.h,e),
  };
}

export function displayTurn(departure, progress) {
  const front=.14;
  const face=front+Math.round((departure-front)/Math.PI)*Math.PI;
  const t=clamp(progress);
  return mix(departure,face,t*t*(3-2*t));
}

export function demoFrame(elapsed,from,to,duration){
  const t=clamp(elapsed/Math.max(1,duration));
  return mix(from,to,t*t*(3-2*t));
}

export function watchFlight({hero, stage, readAngle, scanAppearance, freeze, turnTo, refresh}) {
  const main=hero.parentElement, table=document.querySelector('#table');
  const landing=document.querySelector('#peel-object'), caption=table.querySelector('.theatre-heading');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const surface=document.createElement('div');
  surface.className='flight-surface';surface.setAttribute('aria-hidden','true');
  main.append(surface);
  const trigger=document.querySelector('#journey-trigger'), replay=document.querySelector('#journey-replay');
  const hint=document.querySelector('#journey-hint'), title=table.querySelector('#table-title');
  let optIn=false, demo=0, playing=false;
  const runMotion=()=>!reduce.matches||optIn;
  let frame=0, geometry, active=false, started=false, touched=false, painted=false, requested=false, lastPose, departure;
  const queue=()=>{if(!frame)frame=requestAnimationFrame(draw);};
  function measure(){
    if(!runMotion()){
      if(active){
        // A canvas keeps its context when moved; the original stage still owns input.
        stage.append(...surface.childNodes);active=false;refresh(stage);
      }
      main.classList.remove('has-flight','flight-started','flight-landed','flight-table');
      main.style.removeProperty('--journey-light');main.style.removeProperty('--table-caption');geometry=null;lastPose=null;started=false;return;
    }
    const m=main.getBoundingClientRect(), h=stage.getBoundingClientRect(), t=landing.getBoundingClientRect();
    if(!h.width||!h.height||!t.width||!t.height)return;
    if(!active){
      surface.append(...stage.childNodes);active=true;main.classList.add('has-flight');refresh(surface);
    }
    const compact=window.innerWidth<=800, viewport=document.documentElement.clientHeight;
    const w=h.width,hg=h.height;
    const scale=Math.min(t.width/w,t.height/hg)*(compact?1.10:1.15);
    const b={w:w*scale,h:hg*scale,x:t.left-m.left+(t.width-w*scale)/2,y:t.top-m.top+(t.height-hg*scale)/2};
    const a={x:h.left-m.left,y:h.top-m.top,w,h:hg};
    const docTop=m.top+scrollY;
    const from=Math.max(0,docTop+a.y+hg/2-viewport*(compact?.74:.48));
    const to=Math.max(from+80,docTop+b.y+b.h/2-viewport*.58);
    surface.style.width=w+'px';surface.style.height=hg+'px';refresh(surface);
    geometry={a,b,from,to,compact,captionBottom:caption.getBoundingClientRect().bottom-m.top};lastPose=null;queue();
  }
  // Register the flying gallery scan with the closed table model. Only the
  // final part of the flight moves; the table lens is independent of peeling.
  function matchLanding(endYaw){
    const w=landing.clientWidth,h=landing.clientHeight;
    if(!geometry||!w||!h)return;
    turnTo(endYaw);
    const source=scanAppearance()?.bounds;
    if(!source||!source.w)return;
    const target=landingBounds(w,h,endYaw,stage.dataset.render==='blender'||landing.dataset.render==='stills');
    const box=landing.getBoundingClientRect(),mainBox=main.getBoundingClientRect();
    const width=w*target.w/source.w,height=width*geometry.a.h/geometry.a.w;
    geometry.registered={w:width,h:height,
      x:box.left-mainBox.left+(target.x+target.w/2)*w-(source.x+source.w/2)*width,
      y:box.top-mainBox.top+(target.y+target.h/2)*h-(source.y+source.h/2)*height};
  }
  function draw(){
    frame=0;if(!geometry)return;
    const {from,to,a,b,compact,captionBottom}=geometry;
    const s=pose(scrollY,from,to,a,b);
    if(s.progress>0&&!started){departure=freeze();geometry.registered=null;}
    if(s.progress>0 && departure!=null && !geometry.registered)matchLanding(displayTurn(departure,1));
    if(geometry.registered){
      const t=clamp((s.progress-.65)/.35), blend=t*t*(3-2*t);
      for(const k of ['x','y','w','h'])s[k]+=(geometry.registered[k]-b[k])*blend;
    }
    started=s.progress>0;
    if(!lastPose||s.progress!==lastPose.progress){
      const arc=compact ? Math.sin(Math.PI*s.progress)**1.5 * Math.min(105,innerHeight*.13) : Math.sin(Math.PI*s.progress)*-16;
      surface.style.transform=`translate3d(${s.x.toFixed(2)}px,${(s.y+arc).toFixed(2)}px,0) scale(${(s.w/a.w).toFixed(5)})`;
      if(departure!=null){
        turnTo(displayTurn(departure,s.progress));
        if(!started)departure=null;
      }
      main.style.setProperty('--journey-light',s.blend.toFixed(4));
      const room=s.y+arc+s.h*.20-captionBottom;
      main.style.setProperty('--table-caption',(s.landed?1:clamp(room/44)).toFixed(4));
      main.classList.toggle('flight-started',s.progress>0);
      main.classList.toggle('flight-landed',s.landed);
      if(s.progress<.83&&!touched){requested=false;painted=false;}
      lastPose=s;
      if(s.landed)requestTable();
      updateSurface();
    }
  }
  function updateSurface(){
    main.classList.toggle('flight-table',!!lastPose&&ownsTable(lastPose.progress,touched,painted));
  }
  function requestTable(){
    if(requested||!geometry||!lastPose)return;
    requested=true;
    const m=main.getBoundingClientRect(),t=landing.getBoundingClientRect();
    const b=lastPose;
    const ref=scanAppearance();
    const bounds=ref?{
      x:(m.left+b.x+ref.bounds.x*b.w-t.left)/t.width,
      y:(m.top+b.y+ref.bounds.y*b.h-t.top)/t.height,
      w:ref.bounds.w*b.w/t.width,h:ref.bounds.h*b.h/t.height,
    }:null;
    const frame=ref?{x:(m.left+b.x-t.left)/t.width,y:(m.top+b.y-t.top)/t.height,w:b.w/t.width,h:b.h/t.height}:null;
    table.dispatchEvent(new CustomEvent('specimen-arrived',{detail:{theta:readAngle(),bounds,frame,luma:ref?.luma,image:ref?.image,shot:ref?.shot}}));
  }
  table.addEventListener('specimen-manual',()=>{
    if((lastPose?.progress??0)>=.83)requestTable();
    touched=true;updateSurface();
  });
  table.addEventListener('specimen-painted',()=>{
    if(!requested&&!touched)return;
    painted=true;updateSurface();
  });
  function updateButtons(){
    trigger.firstChild.nodeValue=playing?'停止轉場 ':reduce.matches&&!optIn?'手動播放轉場 ':'播放展場轉場 ';
    replay.textContent=playing?'停止轉場':'重播展場轉場';
  }
  function stopDemo(){
    if(demo)cancelAnimationFrame(demo);
    playing=false;demo=0;updateButtons();
  }
  function launch(event, restart){
    if(playing){stopDemo();return;}
    if(reduce.matches&&!optIn){optIn=true;main.classList.add('motion-opt-in');measure();}
    if(!geometry)return;
    if(restart)scrollTo({top:0,behavior:'instant'});
    const origin=scrollY,start=performance.now(),duration=2600;
    const {to}=geometry;
    const dest=Math.max(to+2,table.getBoundingClientRect().top+origin);
    const keys=event.detail===0;
    playing=true;updateButtons();
    const tick=now=>{
      const elapsed=now-start;
      scrollTo({top:demoFrame(elapsed,origin,dest,duration),behavior:'instant'});
      // Keep animation phase synchronized even when native scroll events are delayed.
      queue();
      if(elapsed<duration)demo=requestAnimationFrame(tick);
      else{stopDemo();if(keys)title.focus({preventScroll:true});}
    };
    demo=requestAnimationFrame(tick);
  }
  trigger.hidden=false;replay.hidden=false;hint.hidden=false;
  trigger.addEventListener('click',event=>launch(event,false));
  replay.addEventListener('click',event=>launch(event,true));
  for(const type of ['wheel','touchstart','pointerdown']){
    addEventListener(type,event=>{if(playing&&!event.target.closest?.('#journey-trigger,#journey-replay'))stopDemo();},{passive:true,capture:true});
  }
  addEventListener('keydown',event=>{
    if(playing&&['Escape','ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key)&&!event.target.closest?.('#journey-trigger,#journey-replay'))stopDemo();
    else if(playing&&event.key==='Escape')stopDemo();
  },{capture:true});
  updateButtons();
  const ro=new ResizeObserver(measure);for(const el of [hero,stage,landing,main])ro.observe(el);
  addEventListener('scroll',queue,{passive:true});addEventListener('resize',measure,{passive:true});
  reduce.addEventListener('change',()=>{stopDemo();optIn=false;main.classList.remove('motion-opt-in');updateButtons();measure();});measure();
  return {mount:()=>active?surface:stage};
}
