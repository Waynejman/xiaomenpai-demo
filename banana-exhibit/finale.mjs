export function finale(progress){
  const t=Math.min(1,Math.max(0,(progress-.82)/.18));
  return {light:t*t*(3-2*t),reveal:progress===1};
}

export function touchIntent(dx,dy){
  const x=Math.abs(dx),y=Math.abs(dy);
  if(y>=8&&y>x*1.15)return 'vertical';
  if(x>=8&&x>y*1.15)return 'horizontal';
  return 'pending';
}

export function peelTarget(progress,pausedTarget){
  return pausedTarget===0||pausedTarget===1?pausedTarget:progress===1?0:1;
}

export function playLabel(progress,target,running){
  if(running)return target===0?'暫停合回':'暫停剝皮';
  if(target===0)return '繼續合回';
  if(target===1)return '繼續剝皮';
  return progress===1?'合回去':'播放剝皮';
}
