// Pepper, standing a step in front of you. AvatarSample A. Not CC0.
// Cardigan keeps the sample clothes. Base is a plain fitted bodysuit on the same body.
// Idle and greet are the Quaternius clips already in public/hearth/motion (CC0). No Mixamo.
import * as THREE from 'three';
import { createLuxorRooms } from './luxor-rooms.js';
import { createLuxorKit } from './luxor-kit.js';

const HIGH = 'figure/hires/AvatarSample_A_High.vrm';
const PHONE = 'figure/hires/AvatarSample_A_Phone.vrm';
const OUTFIT_KEY = 'luxor-outfit';

const STAND = 2.4;
const FRAME = 1.72;

function warmSkin(vrm) {
  vrm.scene.traverse((obj) => {
    if (!obj.isMesh) return;
    for (const material of [].concat(obj.material || [])) {
      const name = material.name || '';
      if (/outline/i.test(name)) continue;
      if (!/skin|body/i.test(name) || /face|eye|hair|cloth|bottom|brow/i.test(name)) continue;
      if (material.color?.isColor) material.color.set('#ffd0b4');
      if (material.shadeColorFactor?.isColor) material.shadeColorFactor.set('#e8aa84');
    }
  });
}

function makeTemple() {
  const group = new THREE.Group();
  group.name = 'luxor-temple';
  group.visible = false;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(36, 20, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec3 vP;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 d = normalize(vP);
        float up = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(vec3(0.10, 0.04, 0.18), vec3(0.28, 0.12, 0.42), pow(up, 0.65));
        col = mix(col, vec3(0.55, 0.18, 0.22), smoothstep(0.0, 0.18, d.y) * 0.35);
        vec2 cell = floor(d.xy * 26.0);
        vec2 f = fract(d.xy * 26.0) - 0.5;
        float star = smoothstep(0.12, 0.0, length(f)) * step(0.972, h(cell));
        col += vec3(1.0, 0.9, 0.75) * star * 0.45;
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
  group.add(sky);
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(14, 72),
    new THREE.MeshPhysicalMaterial({ color: '#c8c2b8', metalness: 0.08, roughness: 0.55, envMapIntensity: 0.4 }),
  );
  plaza.name = 'luxor-plaza';
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.01;
  group.add(plaza);
  const gold = new THREE.MeshStandardMaterial({ color: '#e2b34a', metalness: 1, roughness: 0.28, envMapIntensity: 1, side: THREE.DoubleSide });
  const rim = new THREE.Mesh(
    new THREE.RingGeometry(12.6, 12.82, 72),
    gold,
  );
  rim.userData.surface = 'gold';
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.02;
  group.add(rim);
  const inlay = new THREE.Mesh(
    new THREE.RingGeometry(1.7, 1.84, 4),
    gold,
  );
  inlay.userData.surface = 'gold';
  inlay.rotation.x = -Math.PI / 2;
  inlay.rotation.z = Math.PI / 4;
  inlay.position.y = 0.025;
  group.add(inlay);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.55, 2.7, 64),
    gold,
  );
  ring.userData.surface = 'gold';
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;
  group.add(ring);
  const wash = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 48),
    new THREE.MeshBasicMaterial({ color: '#e6c27a', transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  wash.rotation.x = -Math.PI / 2;
  wash.position.y = 0.03;
  group.add(wash);
  const pyramid = new THREE.Mesh(
    new THREE.ConeGeometry(2.35, 3.3, 4),
    new THREE.MeshPhysicalMaterial({
      color: '#07060c',
      metalness: 0.18,
      roughness: 0.11,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
      reflectivity: 0.45,
      envMapIntensity: 0.48,
    }),
  );
  pyramid.name = 'luxor-pyramid';
  pyramid.position.y = 1.65;
  pyramid.rotation.y = -0.6;
  group.add(pyramid);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(pyramid.geometry),
    new THREE.LineBasicMaterial({ color: '#f0d070' }),
  );
  pyramid.add(edges);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.7, 5.5, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: '#f0d090', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  beam.position.y = 5.6;
  group.add(beam);
  const goldShaft = new THREE.MeshStandardMaterial({ color: '#e2b34a', metalness: 1, roughness: 0.28, envMapIntensity: 1 });
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2 + 0.4;
    const obelisk = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, 1.2, 4), goldShaft);
    shaft.position.y = 0.6;
    shaft.userData.surface = 'gold';
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 4), goldShaft);
    cap.position.y = 1.32;
    cap.userData.surface = 'gold';
    obelisk.add(shaft, cap);
    obelisk.position.set(Math.cos(angle) * 4.4, 0, Math.sin(angle) * 4.4);
    group.add(obelisk);
  }
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2;
    const palm = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.28, 8), new THREE.MeshStandardMaterial({ color: '#6a4030', roughness: 0.7 }));
    pot.position.y = 0.16;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.7, 6), new THREE.MeshStandardMaterial({ color: '#8a6840', roughness: 0.75 }));
    trunk.position.y = 0.55;
    palm.add(pot, trunk);
    for (let frond = 0; frond < 5; frond += 1) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 4), new THREE.MeshStandardMaterial({ color: '#2f6a3a', roughness: 0.7 }));
      leaf.position.set(0, 0.95, 0);
      leaf.rotation.z = 1.05;
      leaf.rotation.y = frond * (Math.PI * 2 / 5);
      palm.add(leaf);
    }
    palm.position.set(Math.cos(angle) * 7.2, 0, Math.sin(angle) * 7.2);
    group.add(palm);
  }
  return group;
}

function makeStage() {
  const group = new THREE.Group();
  group.name = 'luxor-stage';
  group.visible = false;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(28, 18, 10), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec3 vP;
      void main() {
        float up = clamp(normalize(vP).y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(vec3(0.16, 0.08, 0.22), vec3(0.42, 0.18, 0.48), pow(up, 0.7));
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
  group.add(sky);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(8, 36),
    new THREE.MeshBasicMaterial({ color: '#e6b06a', transparent: true, opacity: 0.34, depthWrite: false }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.015;
  group.add(floor);
  return group;
}

export function createLuxor(scene, camera, renderer, ar, lightOf, world) {
  const root = new THREE.Group();
  root.name = 'luxor';
  root.visible = false;
  scene.add(root);
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 24),
    new THREE.MeshBasicMaterial({ color: '#1a120c', transparent: true, opacity: 0.38, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  shadow.name = 'luxor-shadow';
  root.add(shadow);
  const hemi = new THREE.HemisphereLight('#fff6ee', '#cbb8aa', 0.95);
  const sun = new THREE.DirectionalLight('#fff4ea', 0.28);
  sun.position.set(0.4, 2.4, 1.4);
  const fill = new THREE.DirectionalLight('#fff8f2', 0.9);
  fill.position.set(0, 1.7, 2);
  fill.target.position.set(0, 1.4, 0);
  scene.add(fill.target);
  hemi.visible = false;
  sun.visible = false;
  fill.visible = false;
  scene.add(hemi, sun, fill);
  const stage = makeStage();
  const temple = makeTemple();
  scene.add(stage, temple);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(new THREE.SphereGeometry(8, 16, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec3 vP;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 d = normalize(vP);
        float up = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(vec3(0.03, 0.015, 0.05), vec3(0.16, 0.05, 0.22), pow(up, 0.8));
        float star = step(0.985, h(floor(d.xy * 40.0)));
        col += vec3(0.85, 0.75, 0.55) * star * 0.55;
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
  envScene.add(envSky);
  const env = pmrem.fromScene(envScene, 0.02).texture;
  pmrem.dispose();
  envSky.geometry.dispose();
  envSky.material.dispose();
  temple.traverse((obj) => {
    const mats = [].concat(obj.material || []);
    for (const material of mats) {
      if (material.isMeshPhysicalMaterial) material.envMap = env;
    }
  });
  const gaze = new THREE.Object3D();
  gaze.name = 'luxor-gaze';
  scene.add(gaze);
  const phoneLight = matchMedia('(pointer: coarse)').matches || innerWidth < 820;
  const rooms = createLuxorRooms(phoneLight);
  const kit = createLuxorKit(renderer, phoneLight);
  let dressed = false;
  let envHeld = false;
  let envSaved = null;
  let envToken = 0;
  scene.add(rooms.root);
  const keep = new Set([root, stage, temple, rooms.root, hemi, sun, fill, fill.target, gaze, camera]);
  const menuEl = document.getElementById('luxorMenu');
  const roomEl = document.getElementById('luxorRoom');
  const roomName = document.getElementById('luxorRoomName');
  let menuOpen = false;
  let roomView = null;
  let drink = 0;
  let sips = 0;
  let pour = 0;
  let serve = 0;
  let served = false;
  let cheerClock = 0;
  let helloFor = 0;
  let glass = null;
  let charm = null;
  let wear = null;
  const COIN_KEY = 'luxor-coins';
  let coins = 8;
  try {
    const raw = localStorage.getItem(COIN_KEY);
    const saved = raw == null ? NaN : Number(raw);
    if (Number.isFinite(saved) && saved >= 0) coins = saved;
  } catch { /* start with the house coins */ }

  const button = document.getElementById('luxor');
  const outfitBtn = document.getElementById('luxorOutfit');
  let outfit = 'cardigan';
  try {
    const saved = localStorage.getItem(OUTFIT_KEY);
    outfit = saved === 'base' || saved === 'navigator' ? saved : 'cardigan';
  } catch { /* keep the sample look */ }
  let slots = [];
  let vrm = null;
  let mixer = null;
  let idle = null;
  let greet = null;
  let loading = null;
  let on = false;
  let host = null;
  let openedPark = false;
  let placed = false;
  let aimed = false;
  let react = 0;
  let blinkIn = 2.4;
  let blink = 0;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const ahead = new THREE.Vector3();
  const face = new THREE.Vector3();

  function paintButton() {
    if (!button) return;
    button.classList.toggle('on', on);
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
    button.textContent = 'Luxor';
  }

  function paintOutfit() {
    if (!outfitBtn) return;
    outfitBtn.hidden = !(on && !menuOpen);
    const names = { base: 'Outfit · Base', cardigan: 'Outfit · Cardigan', navigator: 'Outfit · Navigator' };
    outfitBtn.textContent = names[outfit] || names.cardigan;
    outfitBtn.setAttribute('aria-pressed', outfit === 'cardigan' ? 'false' : 'true');
  }

  function setSlot(mesh, index, material) {
    if (Array.isArray(mesh.material)) {
      const next = mesh.material.slice();
      next[index] = material;
      mesh.material = next;
    } else mesh.material = material;
  }

  function plainCloth(color, name) {
    const suit = new THREE.MeshStandardMaterial({ color, roughness: 0.68, metalness: 0.04 });
    suit.name = name;
    suit.skinning = true;
    return suit;
  }

  function suitMaterial() {
    return plainCloth('#4a3d62', 'luxor-bodysuit');
  }

  function bindOutfit(model) {
    slots = [];
    model.scene.traverse((obj) => {
      if (!obj.isMesh) return;
      [].concat(obj.material || []).forEach((material, index) => {
        const name = material.name || '';
        if (/CLOTH/i.test(name)) slots.push({ mesh: obj, index, material, cloth: true, skirt: plainCloth('#8a3a32', 'luxor-nav-skirt') });
        else if (/outline/i.test(name)) return;
        else if (/HAIR/i.test(name)) slots.push({ mesh: obj, index, material, hair: true });
        else if (/Body_00_SKIN/i.test(name)) slots.push({ mesh: obj, index, material, cloth: false, suit: suitMaterial(), skin: plainCloth('#f0c2a8', 'luxor-nav-skin') });
      });
    });
    ensureCharm();
    applyOutfit();
  }

  function tintHair(material, on) {
    if (!material?.color) return;
    if (!material.userData.baseColor) material.userData.baseColor = material.color.clone();
    if (material.shadeColorFactor && !material.userData.baseShade) material.userData.baseShade = material.shadeColorFactor.clone();
    material.color.copy(on ? new THREE.Color('#d2652a') : material.userData.baseColor);
    if (material.shadeColorFactor) material.shadeColorFactor.copy(on ? new THREE.Color('#8a3a18') : material.userData.baseShade);
  }

  function clothMesh(geometry, color, rough = 0.62) {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color, roughness: rough, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }));
    mesh.renderOrder = 2;
    return mesh;
  }

  function ensureCharm() {
    if (wear || !vrm?.humanoid) return;
    const human = vrm.humanoid;
    const chest = human.getRawBoneNode('chest') || human.getRawBoneNode('spine');
    const hips = human.getRawBoneNode('hips');
    const wrist = human.getRawBoneNode('leftLowerArm') || human.getRawBoneNode('leftHand');
    if (!chest || !hips) return;
    wear = new THREE.Group();
    wear.name = 'luxor-navigator';
    const top = clothMesh(new THREE.BoxGeometry(0.28, 0.36, 0.08), '#e26a32');
    top.position.set(0, -0.02, -0.16);
    const panel = clothMesh(new THREE.BoxGeometry(0.12, 0.24, 0.02), '#f7f1e6');
    panel.position.set(0, -0.01, -0.21);
    const jacket = clothMesh(new THREE.BoxGeometry(0.34, 0.18, 0.08), '#1a3058');
    jacket.position.set(0, 0.1, -0.19);
    const lapelL = clothMesh(new THREE.BoxGeometry(0.05, 0.15, 0.02), '#f7f1e6');
    lapelL.position.set(-0.07, 0.1, -0.24);
    lapelL.rotation.z = 0.12;
    const lapelR = lapelL.clone();
    lapelR.position.x = 0.07;
    lapelR.rotation.z = -0.12;
    chest.add(top, panel, jacket, lapelL, lapelR);
    const skirt = clothMesh(new THREE.CylinderGeometry(0.24, 0.2, 0.42, 16), '#1a3058');
    skirt.position.set(0, -0.06, 0.06);
    const belt = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.016, 6, 18),
      new THREE.MeshStandardMaterial({ color: '#e2b34a', metalness: 1, roughness: 0.3 }),
    );
    belt.rotation.x = Math.PI / 2;
    belt.position.set(0, 0.12, 0.06);
    const buckle = clothMesh(new THREE.BoxGeometry(0.045, 0.03, 0.02), '#f0d070', 0.35);
    buckle.position.set(0, 0.12, 0.22);
    hips.add(skirt, belt, buckle);
    charm = new THREE.Group();
    charm.name = 'luxor-compass';
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 6, 12), new THREE.MeshBasicMaterial({ color: '#f0d070' }));
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.032, 0.004), new THREE.MeshBasicMaterial({ color: '#fff8e8' }));
    charm.add(ring, needle);
    charm.position.set(0, -0.02, -0.25);
    chest.add(charm);
    if (wrist) {
      const bangle = new THREE.Mesh(
        new THREE.TorusGeometry(0.055, 0.012, 6, 14),
        new THREE.MeshStandardMaterial({ color: '#e2b34a', metalness: 1, roughness: 0.28 }),
      );
      bangle.rotation.x = Math.PI / 2;
      bangle.position.set(0, -0.12, 0);
      bangle.name = 'luxor-bangle';
      wrist.add(bangle);
      wear.userData.bangle = bangle;
    }
    wear.userData.pieces = [top, panel, jacket, lapelL, lapelR, skirt, belt, buckle, charm];
  }

  function applyOutfit() {
    for (const slot of slots) {
      if (slot.hair) {
        tintHair(slot.material, outfit === 'navigator');
        continue;
      }
      if (slot.cloth) {
        slot.material.visible = outfit === 'cardigan';
        setSlot(slot.mesh, slot.index, slot.material);
      } else {
        const next = outfit === 'base' ? slot.suit : outfit === 'navigator' ? slot.skin : slot.material;
        setSlot(slot.mesh, slot.index, next);
      }
    }
    const show = outfit === 'navigator';
    for (const piece of wear?.userData.pieces || []) piece.visible = show;
    if (wear?.userData.bangle) wear.userData.bangle.visible = show;
    if (charm) charm.visible = show;
  }

  function chooseOutfit(next) {
    const order = ['cardigan', 'base', 'navigator'];
    outfit = order.includes(next) ? next : order[(Math.max(0, order.indexOf(outfit)) + 1) % order.length];
    try { localStorage.setItem(OUTFIT_KEY, outfit); } catch { /* the button still swaps this visit */ }
    if (vrm) applyOutfit();
    paintOutfit();
  }

  function calmSprings(model) {
    const joints = model.springBoneManager?.joints;
    if (!joints) return;
    for (const joint of joints) {
      const bone = joint.bone?.name || '';
      if (!/hair/i.test(bone)) continue;
      const settings = joint.settings;
      if (!settings) continue;
      settings.stiffness = Math.min(3, Math.max(1.4, (settings.stiffness || 1) * 2));
      settings.dragForce = Math.min(0.92, Math.max(0.78, settings.dragForce || 0.5));
      settings.gravityPower *= 0.4;
    }
  }

  function lightFace() {
    const p = root.position;
    fill.position.set((camera.position.x * 2 + p.x) / 3, p.y + 1.75, (camera.position.z * 2 + p.z) / 3);
    fill.target.position.set(p.x, p.y + 1.45, p.z);
    fill.target.updateMatrixWorld();
  }

  function relax() {
    if (!roomView?.pepper || !vrm?.humanoid) return;
    const human = vrm.humanoid;
    const left = human.getRawBoneNode('leftUpperArm');
    const right = human.getRawBoneNode('rightUpperArm');
    if (left) {
      left.rotation.z = 1.15;
      left.rotation.x = 0.2;
    }
    if (right) {
      right.rotation.z = -1.15;
      right.rotation.x = 0.2;
    }
    const sway = Math.sin(performance.now() * 0.0016);
    const spine = human.getRawBoneNode('spine');
    const chest = human.getRawBoneNode('chest');
    if (spine) spine.rotation.x = sway * 0.045;
    if (chest) chest.rotation.x = sway * 0.02;
    if (pour > 0 && rooms.name === 'Bar') {
      const arm = human.getRawBoneNode('rightUpperArm');
      const fore = human.getRawBoneNode('rightLowerArm');
      if (arm) arm.rotation.x = -0.9;
      if (fore) fore.rotation.z = 0.6;
    }
  }

  function levelHead() {
    const human = vrm?.humanoid;
    if (!human) return;
    for (const name of ['head', 'neck']) {
      const bone = human.getRawBoneNode(name);
      if (!bone) continue;
      bone.rotation.x = 0;
      bone.rotation.z = 0;
    }
    if (react <= 0) return;
    for (const name of ['spine', 'chest', 'upperChest']) {
      const bone = human.getRawBoneNode(name);
      if (bone) bone.rotation.x *= 0.2;
    }
  }

  async function ensure() {
    if (vrm) return vrm;
    if (loading) return loading;
    loading = (async () => {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const { VRMLoaderPlugin, VRMUtils } = await import('@pixiv/three-vrm');
      const { VRMAnimationLoaderPlugin, createVRMAnimationClip, VRMLookAtQuaternionProxy } = await import('@pixiv/three-vrm-animation');
      const loader = new GLTFLoader();
      loader.register((parser) => new VRMLoaderPlugin(parser));
      const file = lightOf && lightOf() ? PHONE : HIGH;
      const gltf = await loader.loadAsync(new URL(file, document.baseURI).href);
      vrm = gltf.userData.vrm;
      VRMUtils.rotateVRM0(vrm);
      vrm.scene.traverse((obj) => {
        obj.frustumCulled = false;
        if (!obj.isMesh) return;
        obj.castShadow = false;
        for (const material of [].concat(obj.material || [])) {
          if (material.outlineWidthFactor != null) material.outlineWidthFactor = 0;
          material.toneMapped = false;
        }
      });
      warmSkin(vrm);
      bindOutfit(vrm);
      calmSprings(vrm);
      const box = new THREE.Box3().setFromObject(vrm.scene);
      const height = box.getSize(new THREE.Vector3()).y || 1.6;
      if (height > 0.3 && height < 20) vrm.scene.scale.setScalar(1.55 / height);
      vrm.scene.updateMatrixWorld(true);
      vrm.scene.position.y -= new THREE.Box3().setFromObject(vrm.scene).min.y;
      root.add(vrm.scene);
      if (vrm.lookAt) {
        const proxy = new VRMLookAtQuaternionProxy(vrm.lookAt);
        proxy.name = 'VRMLookAtQuaternionProxy';
        vrm.scene.add(proxy);
        vrm.lookAt.target = gaze;
      }
      const motion = new GLTFLoader();
      motion.register((parser) => new VRMAnimationLoaderPlugin(parser));
      mixer = new THREE.AnimationMixer(vrm.scene);
      const take = async (name, stillHead) => {
        const clipFile = await motion.loadAsync(new URL(`hearth/motion/${name}`, document.baseURI).href);
        const data = clipFile.userData.vrmAnimations?.[0];
        if (!data) return null;
        const clip = createVRMAnimationClip(data, vrm);
        if (stillHead) clip.tracks = clip.tracks.filter((track) => !/head|neck|lookAt|lookat/i.test(track.name));
        return mixer.clipAction(clip);
      };
      idle = await take('Idle_Loop.vrma');
      greet = await take('Interact.vrma', true);
      if (idle) {
        idle.setLoop(THREE.LoopRepeat, Infinity);
        idle.play();
        vrm.humanoid.autoUpdateHumanBones = true;
      }
      if (greet) {
        greet.setLoop(THREE.LoopOnce, 1);
        greet.clampWhenFinished = true;
        greet.timeScale = 0.62;
      }
      mixer.addEventListener('finished', (event) => {
        if (!greet || event.action !== greet) return;
        greet.fadeOut(0.25);
        idle?.reset().fadeIn(0.25).play();
        vrm.expressionManager?.setValue('happy', 0);
      });
      return vrm;
    })();
    try {
      return await loading;
    } catch (err) {
      loading = null;
      throw err;
    }
  }

  function place() {
    const yaw = host ? host.yaw : 0;
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const feet = host?.feet;
    const hit = ar.xr ? ar.hitPoint(camera) : null;
    const y = hit ? hit.y : (feet ? feet.y : ar.floorY);
    const x = feet ? feet.x : camera.position.x;
    const z = feet ? feet.z : camera.position.z;
    root.position.set(x + fx * STAND, y, z + fz * STAND);
    stage.position.copy(root.position);
    placed = true;
  }

  function frame() {
    const p = root.position;
    const yaw = host ? host.yaw : 0;
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    camera.position.set(p.x - fx * FRAME, p.y + 0.86, p.z - fz * FRAME);
    camera.lookAt(p.x, p.y + 0.78, p.z);
  }

  function faceUser() {
    face.set(camera.position.x, root.position.y, camera.position.z);
    if (!vrm) return;
    vrm.scene.position.set(0, vrm.scene.position.y, 0);
    vrm.scene.lookAt(face.x, root.position.y + vrm.scene.position.y, face.z);
    vrm.scene.rotateY(Math.PI);
    gaze.position.set(camera.position.x, root.position.y + 1.42, camera.position.z);
  }

  function reactNow() {
    if (!vrm || react > 0.2) return;
    react = 1.8;
    vrm.expressionManager?.setValue('happy', 1);
    if (greet && idle) {
      greet.reset().fadeIn(0.15).play();
      idle.fadeOut(0.15);
    }
  }

  function showHello(line) {
    const el = document.getElementById('luxorHello');
    if (!el) return;
    el.hidden = false;
    el.textContent = line;
    helloFor = 2.8;
  }

  function poke(event) {
    if (event.target?.closest?.('button, a, input')) return;
    const casino = rooms.name === 'Casino Floor';
    const inRoom = menuOpen && rooms.root.visible;
    if ((!on || !vrm) && !casino && !inRoom) return;
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    if (on && vrm && ray.intersectObject(vrm.scene, true).length) reactNow();
    if (!inRoom) return;
    const hit = ray.intersectObject(rooms.root, true).find((item) => {
      let node = item.object;
      while (node && !node.userData?.cab && !node.userData?.hostLine) node = node.parent;
      item.cab = node?.userData?.cab ? node : null;
      item.line = node?.userData?.hostLine || '';
      return item.cab || item.line;
    });
    if (hit?.line) showHello(hit.line);
    else if (hit?.cab && casino) playCab();
  }
  renderer.domElement.addEventListener('pointerup', poke);

  async function set(next, walker) {
    on = !!next;
    host = walker || host;
    hemi.visible = on;
    sun.visible = on;
    fill.visible = on;
    paintButton();
    paintOutfit();
    if (!on) {
      root.visible = menuOpen;
      stage.visible = false;
      placed = false;
      aimed = false;
      ar.veil(false);
      if (openedPark) {
        ar.set(false, walker, renderer);
        openedPark = false;
      }
      return;
    }
    if (!ar.on) {
      ar.set(true, walker, renderer);
      openedPark = true;
    }
    ar.veil(true);
    stage.visible = true;
    try {
      await ensure();
    } catch {
      on = false;
      paintButton();
      if (openedPark) {
        ar.set(false, walker, renderer);
        openedPark = false;
      }
      return;
    }
    if (!on) return;
    root.visible = true;
    placed = false;
    aimed = false;
    reactNow();
  }

  function tuneGlass(tex) {
    const pyramid = temple.getObjectByName('luxor-pyramid');
    if (!pyramid?.material?.isMeshPhysicalMaterial) return;
    if (tex) pyramid.material.envMap = tex;
    pyramid.material.color.set('#07060c');
    pyramid.material.roughness = 0.11;
    pyramid.material.metalness = 0.18;
    pyramid.material.envMapIntensity = 0.48;
    pyramid.material.needsUpdate = true;
  }

  function useEnv(room) {
    const token = ++envToken;
    kit.envFor(room).then((tex) => {
      if (token !== envToken || (!menuOpen && !on)) return;
      if (!envHeld) {
        envSaved = scene.environment || null;
        envHeld = true;
      }
      scene.environment = tex;
      if ('environmentIntensity' in scene) scene.environmentIntensity = room === 'Waterway' ? 0.85 : 0.4;
      fill.intensity = 0.46;
      hemi.intensity = 0.4;
      sun.intensity = 0.3;
      tuneGlass(tex);
    }).catch((error) => console.warn('luxor env', error));
    kit.whenReady(rooms.root, temple).then(() => { dressed = true; }).catch(() => {});
  }

  function clearEnv() {
    if (!envHeld) return;
    scene.environment = envSaved;
    if ('environmentIntensity' in scene) scene.environmentIntensity = 1;
    envHeld = false;
    fill.intensity = 0.9;
    hemi.intensity = 0.95;
    sun.intensity = 0.28;
  }

  function showMenu(next) {
    menuOpen = !!next;
    if (menuEl) menuEl.hidden = !menuOpen;
    document.body.classList.toggle('luxor-menu', menuOpen);
    paintOutfit();
    if (roomEl) roomEl.hidden = true;
    temple.visible = menuOpen;
    if (world?.root) world.root.visible = !menuOpen && !ar.on;
    if (!menuOpen) {
      rooms.hide();
      roomView = null;
      menuEl?.classList.remove('in-room');
      document.getElementById('view')?.style.removeProperty('filter');
      clearEnv();
      if (!on) root.visible = false;
      else { placed = false; stage.visible = true; }
      return;
    }
    useEnv('menu');
    stage.visible = false;
    ensure().then(() => {
      if (!menuOpen || !vrm || roomView) return;
      root.visible = true;
      root.position.set(0, 0, 1.6);
      reactNow();
    }).catch(() => {});
  }

  function openRoom(name) {
    if (!roomEl || !roomName) return;
    roomName.textContent = name;
    roomEl.hidden = false;
    menuEl?.classList.add('in-room');
    const order = document.getElementById('luxorOrder');
    if (order) order.hidden = name !== 'Bar';
    roomView = rooms.show(name);
    useEnv(name);
    paintCoins();
    paintSips();
    temple.visible = false;
    if (roomView?.pepper) {
      ensure().then(() => {
        if (!roomView?.pepper) return;
        greet?.stop();
        idle?.reset().play();
      }).catch(() => {});
    } else root.visible = false;
  }

  function closeRoom() {
    if (roomEl) roomEl.hidden = true;
    menuEl?.classList.remove('in-room');
    const order = document.getElementById('luxorOrder');
    if (order) order.hidden = true;
    rooms.hide();
    roomView = null;
    if (menuOpen) useEnv('menu');
    temple.visible = menuOpen;
    document.getElementById('view')?.style.removeProperty('filter');
    drink = 0;
  }

  function paintSips() {
    const el = document.getElementById('luxorSips');
    if (!el) return;
    el.hidden = rooms.name !== 'Bar' && sips < 1;
    el.textContent = `Drink ×${sips}`;
  }

  function paintCoins(note) {
    const el = document.getElementById('luxorCoins');
    if (!el) return;
    const casino = rooms.name === 'Casino Floor';
    el.hidden = !casino;
    el.textContent = note ? `${note} · Coins ${coins}` : `Coins ${coins}`;
  }

  function playCab() {
    if (rooms.name !== 'Casino Floor') return null;
    if (coins < 1) {
      paintCoins('No coins');
      return { coins, result: 'empty' };
    }
    coins -= 1;
    const win = Math.random() < 0.45;
    if (win) coins += 2;
    try { localStorage.setItem(COIN_KEY, String(coins)); } catch { /* the counter still changes this visit */ }
    const result = win ? 'win' : 'lose';
    paintCoins(win ? 'Win 2' : 'Lose');
    return { coins, result };
  }

  function makeGlass() {
    const group = new THREE.Group();
    group.name = 'luxor-glass';
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.05, 0.16, 10),
      new THREE.MeshBasicMaterial({ color: '#ffe7a8', transparent: true, opacity: 0.92 }),
    );
    const shine = new THREE.PointLight('#ffd080', 0.4, 0.8);
    group.add(cup, shine);
    group.visible = false;
    scene.add(group);
    keep.add(group);
    return group;
  }

  function placeGlass() {
    if (!glass || sips < 1) return;
    glass.visible = true;
    if (ar.xr) {
      const hit = ar.hitPoint(camera);
      if (hit) {
        glass.position.set(hit.x, hit.y + 0.08, hit.z);
        glass.lookAt(camera.position);
        return;
      }
    }
    camera.getWorldDirection(ahead);
    const right = new THREE.Vector3().crossVectors(ahead, camera.up).normalize();
    glass.position.copy(camera.position).addScaledVector(ahead, 0.62).addScaledVector(right, -0.16);
    glass.position.y -= 0.16;
    glass.quaternion.copy(camera.quaternion);
  }

  function holdSpot() {
    camera.getWorldDirection(ahead);
    const right = new THREE.Vector3().crossVectors(ahead, camera.up).normalize();
    const hold = camera.position.clone().addScaledVector(ahead, 0.62).addScaledVector(right, -0.16);
    hold.y -= 0.16;
    return hold;
  }

  function handSpot() {
    const feet = root.position;
    return new THREE.Vector3(feet.x + 0.22, feet.y + 1.02, feet.z + 0.28);
  }

  function orderDrink() {
    if (serve > 0 && serve < 1.75) return;
    serve = 0.001;
    served = false;
    pour = 1;
    if (!glass) glass = makeGlass();
    glass.visible = true;
    glass.position.copy(handSpot());
  }

  menuEl?.addEventListener('click', (event) => {
    const door = event.target.closest('[data-room]');
    if (door) { openRoom(door.getAttribute('data-room')); event.preventDefault(); event.stopPropagation(); return; }
    if (event.target.closest('#luxorRoomBack')) { closeRoom(); event.preventDefault(); event.stopPropagation(); return; }
    if (event.target.closest('#luxorOrder')) { orderDrink(); event.preventDefault(); event.stopPropagation(); return; }
    if (event.target.closest('#luxorMenuX')) { showMenu(false); event.preventDefault(); event.stopPropagation(); }
  });

  function seal() {
    const active = on || menuOpen;
    for (const child of scene.children) {
      if (keep.has(child)) continue;
      if (active) {
        if (child.visible) {
          child.userData.luxorHid = true;
          child.visible = false;
        }
      } else if (child.userData.luxorHid) {
        child.visible = true;
        child.userData.luxorHid = false;
      }
    }
  }

  function update(dt) {
    if ((on || menuOpen) && world?.root) world.root.visible = false;
    if (menuOpen && roomView) {
      camera.position.set(roomView.pos[0], roomView.pos[1], roomView.pos[2]);
      camera.lookAt(roomView.look[0], roomView.look[1], roomView.look[2]);
      if (roomView.pepper && vrm) {
        root.visible = true;
        root.position.set(roomView.pepper[0], roomView.pepper[1] || 0, roomView.pepper[2]);
        face.set(camera.position.x, 0, camera.position.z);
        vrm.scene.lookAt(face.x, vrm.scene.position.y, face.z);
        vrm.scene.rotateY(Math.PI);
        gaze.position.set(camera.position.x, root.position.y + 1.42, camera.position.z);
      } else root.visible = false;
      rooms.tick(performance.now() * 0.001);
      if (helloFor > 0) {
        helloFor = Math.max(0, helloFor - dt);
        if (helloFor === 0) {
          const el = document.getElementById('luxorHello');
          if (el) el.hidden = true;
        }
      }
      if (rooms.name === 'Bar') {
        cheerClock += dt;
        if (cheerClock > 4.2) {
          cheerClock = 0;
          const line = rooms.cheer();
          if (line) showHello(line);
        }
      } else cheerClock = 0;
      if (serve > 0 && serve < 1.75) {
        serve += dt;
        pour = serve < 1 ? 1 : 0;
        const hand = handSpot();
        const hold = holdSpot();
        if (!glass) glass = makeGlass();
        glass.visible = true;
        const bone = vrm?.humanoid?.getRawBoneNode('rightHand');
        if (serve <= 1 && bone) {
          if (glass.parent !== bone) bone.add(glass);
          const scale = new THREE.Vector3();
          bone.getWorldScale(scale);
          const fit = scale.x > 1e-4 ? 1 / scale.x : 1;
          glass.scale.setScalar(fit);
          glass.position.set(0.0, 0.06, 0.04);
          glass.rotation.set(0.6, 0, 0.2);
        } else {
          if (glass.parent !== scene) {
            const world = new THREE.Vector3();
            glass.getWorldPosition(world);
            glass.userData.slideFrom = world.clone();
            scene.add(glass);
            glass.position.copy(world);
            glass.scale.set(1, 1, 1);
            glass.rotation.set(0, 0, 0);
          }
          const from = glass.userData.slideFrom || hand;
          glass.position.lerpVectors(from, hold, Math.min(1, (serve - 1) / 0.7));
          glass.quaternion.copy(camera.quaternion);
        }
        if (serve >= 1.7 && !served) {
          served = true;
          drink = 8;
          sips += 1;
          paintSips();
        }
      } else if (sips > 0) placeGlass();
      if (drink > 0) {
        drink = Math.max(0, drink - dt);
        const k = drink / 8;
        const t = performance.now() * 0.003;
        camera.position.x += Math.sin(t) * 0.16 * k;
        camera.position.y += Math.cos(t * 1.4) * 0.06 * k;
        camera.rotateZ(Math.sin(t * 0.9) * 0.07 * k);
      }
    } else if (menuOpen) {
      camera.position.set(5.2, 3.5, 8.4);
      camera.lookAt(0, 1.35, 0);
      if (vrm) {
        root.position.set(1.15, 0, 3.1);
        face.set(camera.position.x, 0, camera.position.z);
        vrm.scene.lookAt(face.x, vrm.scene.position.y, face.z);
        vrm.scene.rotateY(Math.PI);
        gaze.position.set(camera.position.x, root.position.y + 1.42, camera.position.z);
      }
    } else if (on && vrm) {
      if (!placed) place();
      if (!ar.xr) frame();
      else {
        const hit = ar.hitPoint(camera);
        if (hit) root.position.y = hit.y;
      }
      stage.position.copy(root.position);
      faceUser();
    }
    seal();
    if (!vrm || (!on && !menuOpen)) return;
    hemi.visible = true;
    sun.visible = true;
    fill.visible = true;
    lightFace();
    blinkIn -= dt;
    const expr = vrm.expressionManager;
    if (blink > 0) {
      blink = Math.max(0, blink - dt);
      expr?.setValue('blink', blink > 0.06 ? 1 : blink / 0.06);
    } else if (blinkIn <= 0) {
      blink = 0.14;
      blinkIn = 2.2 + Math.random() * 2.4;
    }
    if (react > 0) react = Math.max(0, react - dt);
    mixer?.update(dt);
    vrm.update(dt);
    levelHead();
    relax();
  }

  outfitBtn?.addEventListener('pointerup', (event) => {
    chooseOutfit();
    event.preventDefault();
    event.stopPropagation();
  });

  paintButton();

  return {
    get on() { return on; },
    get ready() { return !!vrm; },
    get root() { return root; },
    set, update, seal, react: reactNow, menu() { showMenu(!menuOpen); }, get menuOpen() { return menuOpen; },
    outfit: chooseOutfit, get outfitName() { return outfit; },
    get dressed() { return dressed; },
    play: playCab, get coins() { return coins; },
    get wave() { return drink > 0 ? drink / 8 : 0; },
    order: orderDrink,
  };
}
