import {createNewCanvas} from './render-b.mjs';
let surface, model;
self.onmessage=async({data})=>{
  try{
    if(data.type==='init'){
      surface=new OffscreenCanvas(2,2);
      if(!surface.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'}))throw Error('worker WebGL unavailable');
      const response=await fetch(new URL('./scan-peel.json',import.meta.url));
      if(!response.ok)throw Error('scan unavailable');
      model=await createNewCanvas(surface,{scan:await response.json()});
      self.postMessage({type:'ready'});return;
    }
    const {p,yaw,pitch,frame,w,h}=data;
    model.draw(p,yaw,pitch,frame,w,h);
    const image=surface.transferToImageBitmap();self.postMessage({type:'frame',image},[image]);
  }catch{self.postMessage({type:'unavailable'});}
};