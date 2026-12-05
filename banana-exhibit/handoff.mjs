const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

export function ownsTable(progress, touched, painted){
  return painted&&(progress===1||(touched&&progress>=.83));
}

export function alphaAppearance(pixels,w,h){
  let l=w,t=h,r=-1,b=-1,n=0,luma=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4;
    if(pixels[i+3]<128)continue;
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    if(pixels[i+3]>230){luma+=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];n++;}
  }
  return r>=l?{bounds:{x:l/w,y:t/h,w:(r-l+1)/w,h:(b-t+1)/h},luma:n?luma/n:null}:null;
}

export function fitFrame(source,target){
  if(![source,target].every(r=>r&&[r.x,r.y,r.w,r.h].every(Number.isFinite)&&r.w>0&&r.h>0))return null;
  const sx=clamp(target.w/source.w,.72,1.35),sy=clamp(target.h/source.h,.72,1.35);
  return {sx,sy,dx:target.x+target.w/2-(source.x+source.w/2)*sx,dy:target.y+target.h/2-(source.y+source.h/2)*sy};
}

export function photoCarry(progress,yawDifference,pitchDifference=0){
  const angle=Math.abs(Math.atan2(Math.sin(yawDifference),Math.cos(yawDifference)));
  const blend=t=>{const a=clamp(t,0,1);return a*a*(3-2*a);};
  return (1-blend(progress/.18))*(1-blend(angle/.40))*(1-blend(Math.abs(pitchDifference)/.30));
}
