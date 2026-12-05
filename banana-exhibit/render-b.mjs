import * as THREE from './three.module.min.js';
import {createNewScene} from './new-scene.mjs';

export async function createNewCanvas(canvas, assets) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'low-power'});
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-2,2,1.5,-1.5,.01,30);
  const model = await createNewScene(THREE, assets);
  scene.add(model.group);
  const size = new THREE.Vector2();
  return {
    draw(progress, yaw, pitch, frame, width, height) {
      const start=performance.now();
      // Use reference raster coordinates even when the display pixels have a different density.
      const {w,h,cY,scale}=frame;
      camera.left=-w/(2*scale); camera.right=-camera.left;
      camera.top=cY/scale; camera.bottom=-(h-cY)/scale;
      camera.quaternion.setFromEuler(new THREE.Euler(pitch,yaw,0,'XYZ')).invert();
      camera.position.set(0,0,6).applyQuaternion(camera.quaternion);
      camera.updateProjectionMatrix();
      renderer.getSize(size);
      if (size.x!==width || size.y!==height) renderer.setSize(width,height,false);
      model.update(progress);
      renderer.render(scene,camera);
      return performance.now()-start;
    },
    dispose(){model.dispose?.();renderer.dispose();}
  };
}
