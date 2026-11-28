// Official three.js anime post, High and desktop only.
// OutlinePass, a selective UnrealBloomPass, SMAAPass, and OutputPass.
// All four already ship in three (MIT). Nothing else is installed.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { TexturePass } from 'three/addons/postprocessing/TexturePass.js';

export function createAnime(renderer) {
  const selected = [];
  const dark = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const savedMat = new Map();
  const hidden = [];
  let dead = false;
  let beauty = null;
  let bloomComp = null;
  let present = null;
  let outline = null;
  let renderPass = null;
  let bloomRender = null;
  let texPass = null;
  const logical = new THREE.Vector2();

  function bloomable(obj) {
    let node = obj;
    while (node) {
      if (node.userData && node.userData.bloom) return true;
      if (node.name === 'reach-cue') return false;
      node = node.parent;
    }
    const list = [].concat(obj.material || []);
    return list.some((mat) => mat && mat.blending === THREE.AdditiveBlending);
  }

  function skyOrWater(obj) {
    return obj.name === 'official-water' || !!(obj.material && obj.material.uniforms && obj.material.uniforms.turbidity);
  }

  function inside(obj, root) {
    let node = obj;
    while (node) {
      if (node === root) return true;
      node = node.parent;
    }
    return false;
  }

  function ensure() {
    if (beauty) return;
    renderer.getSize(logical);
    const draw = renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(Math.max(1, draw.x), Math.max(1, draw.y), {
      type: THREE.HalfFloatType, depthBuffer: true,
    });
    rt.depthTexture = new THREE.DepthTexture(Math.max(1, draw.x), Math.max(1, draw.y));
    beauty = new EffectComposer(renderer, rt);
    beauty.renderToScreen = false;
    renderPass = new RenderPass(new THREE.Scene(), new THREE.Camera());
    beauty.addPass(renderPass);
    outline = new OutlinePass(new THREE.Vector2(draw.x, draw.y), renderPass.scene, renderPass.camera, []);
    outline.edgeStrength = 2.6;
    outline.edgeGlow = 0.0;
    outline.edgeThickness = 1.0;
    outline.pulsePeriod = 0;
    outline.visibleEdgeColor.set('#161018');
    outline.hiddenEdgeColor.set('#161018');
    beauty.addPass(outline);
    const bloomRt = new THREE.WebGLRenderTarget(Math.max(1, draw.x >> 1), Math.max(1, draw.y >> 1), { type: THREE.HalfFloatType });
    bloomComp = new EffectComposer(renderer, bloomRt);
    bloomComp.renderToScreen = false;
    bloomRender = new RenderPass(renderPass.scene, renderPass.camera);
    bloomComp.addPass(bloomRender);
    const bloom = new UnrealBloomPass(new THREE.Vector2(Math.max(1, draw.x >> 1), Math.max(1, draw.y >> 1)), 0.45, 0.36, 0.22);
    bloom.renderToScreen = false;
    bloomComp.addPass(bloom);
    const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    blank.needsUpdate = true;
    texPass = new TexturePass(blank);
    present = new EffectComposer(renderer);
    present.renderToScreen = true;
    present.addPass(texPass);
    // SMAA wants a 0–1 linear image. The sky is HDR, so this stays after the grade and before OutputPass.
    present.addPass(new SMAAPass(draw.x, draw.y));
    present.addPass(new OutputPass());
    beauty.setSize(logical.x, logical.y);
    bloomComp.setSize(Math.max(1, logical.x * 0.5), Math.max(1, logical.y * 0.5));
    present.setSize(logical.x, logical.y);
  }

  function darken(root) {
    root.traverse((obj) => {
      if (skyOrWater(obj)) {
        hidden.push({ obj, visible: obj.visible });
        obj.visible = false;
        return;
      }
      if (!(obj.isMesh || obj.isSprite) || !obj.material || bloomable(obj)) return;
      savedMat.set(obj, obj.material);
      obj.material = dark;
    });
  }

  function restore() {
    savedMat.forEach((mat, obj) => { obj.material = mat; });
    savedMat.clear();
    for (const item of hidden) item.obj.visible = item.visible;
    hidden.length = 0;
  }

  return {
    get failed() { return dead; },
    watch(obj) {
      if (obj && !selected.includes(obj)) selected.push(obj);
    },
    resize() {
      if (!beauty) return;
      renderer.getSize(logical);
      beauty.setSize(logical.x, logical.y);
      bloomComp.setSize(Math.max(1, logical.x * 0.5), Math.max(1, logical.y * 0.5));
      present.setSize(logical.x, logical.y);
    },
    render(world, camera) {
      try {
        ensure();
        renderPass.scene = world;
        renderPass.camera = camera;
        bloomRender.scene = world;
        bloomRender.camera = camera;
        outline.renderScene = world;
        outline.renderCamera = camera;
        outline.selectedObjects = selected.filter((obj) => inside(obj, world));
        darken(world);
        try { bloomComp.render(); }
        finally { restore(); }
        beauty.render();
        const color = beauty.readBuffer.texture;
        const depth = beauty.readBuffer.depthTexture || (beauty.writeBuffer && beauty.writeBuffer.depthTexture);
        const glow = bloomComp.readBuffer.texture;
        const buffer = beauty.readBuffer;
        return {
          color, depth, bloom: glow, buffer,
          present(target) {
            texPass.map = target.texture;
            const prevTone = renderer.toneMapping;
            const prevSpace = renderer.outputColorSpace;
            renderer.toneMapping = THREE.NoToneMapping;
            renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
            present.render();
            renderer.toneMapping = prevTone;
            renderer.outputColorSpace = prevSpace;
          },
        };
      } catch (err) {
        dead = true;
        restore();
        throw err;
      }
    },
  };
}
