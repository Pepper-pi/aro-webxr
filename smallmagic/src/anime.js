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

function inkRim() {
  return new THREE.ShaderMaterial({
    uniforms: {
      maskTexture: { value: null },
      edgeTexture1: { value: null },
      edgeTexture2: { value: null },
      patternTexture: { value: null },
      edgeStrength: { value: 1 },
      edgeGlow: { value: 0 },
      usePatternTexture: { value: 0 },
    },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D maskTexture;
      uniform sampler2D edgeTexture1;
      uniform sampler2D edgeTexture2;
      uniform float edgeStrength;
      uniform float edgeGlow;
      void main() {
        vec4 edgeValue = texture2D(edgeTexture1, vUv) + texture2D(edgeTexture2, vUv) * edgeGlow;
        float mask = texture2D(maskTexture, vUv).r;
        float ink = clamp(mask * max(edgeValue.r, max(edgeValue.g, edgeValue.b)) * edgeStrength, 0.0, 1.0);
        gl_FragColor = vec4(0.05, 0.03, 0.07, smoothstep(0.08, 0.42, ink));
      }
    `,
    blending: THREE.NormalBlending,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
}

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
    outline.edgeStrength = 2.4;
    outline.edgeGlow = 0.55;
    outline.edgeThickness = 3.4;
    outline.pulsePeriod = 0;
    outline.visibleEdgeColor.set('#ffffff');
    outline.hiddenEdgeColor.set('#d9d3dc');
    outline.overlayMaterial = inkRim();
    beauty.addPass(outline);
    const bloomRt = new THREE.WebGLRenderTarget(Math.max(1, draw.x >> 1), Math.max(1, draw.y >> 1), { type: THREE.HalfFloatType });
    bloomComp = new EffectComposer(renderer, bloomRt);
    bloomComp.renderToScreen = false;
    bloomRender = new RenderPass(renderPass.scene, renderPass.camera);
    bloomComp.addPass(bloomRender);
    const bloom = new UnrealBloomPass(new THREE.Vector2(Math.max(1, draw.x >> 1), Math.max(1, draw.y >> 1)), 0.82, 0.78, 0.14);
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
