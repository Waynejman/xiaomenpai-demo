// Only the optional still-image turntable uses the originally photographed angles.
export function mountAngles(cover,button){
  const gallery=cover.parentElement;
  const atlas=new Image(), canvas=document.createElement('canvas');
  canvas.width=480;canvas.height=350;canvas.className='angle-atlas';
  canvas.tabIndex=0;canvas.setAttribute('role','group');
  canvas.setAttribute('aria-label','展品攝影轉台，左右方向鍵逐格觀看');
  const ctx=canvas.getContext('2d');
  let index=0,drag=null;
  function paint(){
    if(!atlas.naturalWidth)return;
    ctx.clearRect(0,0,480,350);
    ctx.drawImage(atlas,(index%8)*480,Math.floor(index/8)*350,480,350,0,0,480,350);
  }
  function step(n){index=(index+n+64)%64;paint();}
  atlas.onload=paint;atlas.src=new URL('./turntable.webp',import.meta.url).href;
  canvas.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();step(e.key==='ArrowRight'?1:-1);}};
  canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];};
  canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];
    if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>7){drag=null;return;}
    if(Math.abs(dx)>9){canvas.setPointerCapture(e.pointerId);step(Math.sign(dx));drag=[e.clientX,e.clientY];}};
  canvas.onpointercancel=canvas.onpointerup=()=>{drag=null;};
  function close(){canvas.remove();gallery.classList.remove('viewing-angles');button.textContent='旋轉展品';}
  function open(){gallery.append(canvas);gallery.classList.add('viewing-angles');button.textContent='關閉攝影轉台';paint();canvas.focus({preventScroll:true});}
  return{open,close,get visible(){return canvas.isConnected;}};
}