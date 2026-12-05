import {fixedTableFrame} from './table-frame.mjs';

// The exhibition also supports vertical orbit (±1.15 radians). Keep the
// accepted lens where it fits, reserving the full tilt envelope just once.
export function exhibitionFrame(w,h) {
  const base=fixedTableFrame(w,h);
  const pad=Math.max(5,Math.min(w,h)*.028);
  const top=1.99, bottom=2.71;
  const scale=Math.min(base.scale,(h-2*pad)/(top+bottom));
  const cY=Math.max(pad+top*scale,Math.min(base.cY,h-pad-bottom*scale));
  return {w,h,scale,cY};
}

// Closed opaque mesh bounds measured at the two broadside landing angles.
// Static mode uses the same front view as its five approved stills.
export function landingBounds(w,h,theta,staticMode) {
  const bounds=staticMode ? [-1.33916,1.33612,.63911,-.86301]
    : Math.cos(theta)>0 ? [-1.38333,1.38864,.70666,-.85962]
    : [-1.38864,1.38333,.62940,-.85331];
  const [left,right,top,bottom]=bounds;
  const {scale,cY}=exhibitionFrame(w,h);
  return {x:.5+left*scale/w,y:(cY-top*scale)/h,w:(right-left)*scale/w,h:(top-bottom)*scale/h};
}
