// Pepper, standing a step in front of you. AvatarSample A, default outfit. Not CC0.
// Idle and greet are the Quaternius clips already in public/hearth/motion (CC0). No Mixamo.
import * as THREE from 'three';

const HIGH = 'figure/hires/AvatarSample_A_High.vrm';
const PHONE = 'figure/hires/AvatarSample_A_Phone.vrm';

const STAND = 2.4;

function warmSkin(vrm) {
  vrm.scene.traverse((obj) => {
    if (!obj.isMesh) return;
    for (const material of [].concat(obj.material || [])) {
      const name = material.name || '';
      if (/outline/i.test(name)) continue;
      if (!/skin|face|body/i.test(name) || /eye|hair|cloth|bottom|brow/i.test(name)) continue;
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
        float star = step(0.992, h(floor(d.xy * 90.0)));
        col += vec3(1.0, 0.92, 0.75) * star;
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
  group.add(sky);
  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(16, 48),
    new THREE.MeshBasicMaterial({ color: '#07060e' }),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.01;
  group.add(glow);
  const gold = new THREE.Mesh(
    new THREE.RingGeometry(2.4, 2.55, 48),
    new THREE.MeshBasicMaterial({ color: '#e6c27a', side: THREE.DoubleSide }),
  );
  gold.rotation.x = -Math.PI / 2;
  gold.position.y = 0.02;
  group.add(gold);
  const pyramid = new THREE.Mesh(
    new THREE.ConeGeometry(2.2, 3.1, 4),
    new THREE.MeshBasicMaterial({ color: '#140810', transparent: true, opacity: 0.86 }),
  );
  pyramid.position.y = 1.55;
  pyramid.rotation.y = -0.6;
  group.add(pyramid);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(pyramid.geometry),
    new THREE.LineBasicMaterial({ color: '#f0d070' }),
  );
  pyramid.add(edges);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.2, 7, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: '#f3d27a', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  beam.position.y = 6.4;
  group.add(beam);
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
  const hemi = new THREE.HemisphereLight('#ffd0b0', '#c47a62', 0.72);
  const sun = new THREE.DirectionalLight('#ffb080', 0.5);
  sun.position.set(1.6, 3.2, 1.2);
  hemi.visible = false;
  sun.visible = false;
  scene.add(hemi, sun);
  const stage = makeStage();
  const temple = makeTemple();
  scene.add(stage, temple);
  const gaze = new THREE.Object3D();
  gaze.name = 'luxor-gaze';
  scene.add(gaze);
  const keep = new Set([root, stage, temple, hemi, sun, gaze, camera]);
  const menuEl = document.getElementById('luxorMenu');
  const roomEl = document.getElementById('luxorRoom');
  const roomName = document.getElementById('luxorRoomName');
  let menuOpen = false;

  const button = document.getElementById('luxor');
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
        }
      });
      warmSkin(vrm);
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
      const take = async (name) => {
        const clipFile = await motion.loadAsync(new URL(`hearth/motion/${name}`, document.baseURI).href);
        const data = clipFile.userData.vrmAnimations?.[0];
        if (!data) return null;
        const clip = createVRMAnimationClip(data, vrm);
        const action = mixer.clipAction(clip);
        return action;
      };
      idle = await take('Idle_Loop.vrma');
      greet = await take('Interact.vrma');
      if (idle) {
        idle.setLoop(THREE.LoopRepeat, Infinity);
        idle.play();
        vrm.humanoid.autoUpdateHumanBones = true;
      }
      if (greet) {
        greet.setLoop(THREE.LoopOnce, 1);
        greet.clampWhenFinished = true;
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
    camera.position.set(p.x - fx * STAND, p.y + 1.55, p.z - fz * STAND);
    camera.lookAt(p.x, p.y + 1.2, p.z);
  }

  function faceUser() {
    face.set(camera.position.x, root.position.y, camera.position.z);
    if (!vrm) return;
    vrm.scene.position.set(0, vrm.scene.position.y, 0);
    vrm.scene.lookAt(face.x, root.position.y + vrm.scene.position.y, face.z);
    vrm.scene.rotateY(Math.PI);
    gaze.position.copy(camera.position);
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

  function poke(event) {
    if (!on || !vrm || event.target?.closest?.('button, a, input')) return;
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    if (ray.intersectObject(vrm.scene, true).length) reactNow();
  }
  renderer.domElement.addEventListener('pointerup', poke);

  async function set(next, walker) {
    on = !!next;
    host = walker || host;
    hemi.visible = on;
    sun.visible = on;
    paintButton();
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

  function showMenu(next) {
    menuOpen = !!next;
    if (menuEl) menuEl.hidden = !menuOpen;
    if (roomEl) roomEl.hidden = true;
    temple.visible = menuOpen;
    if (world?.root) world.root.visible = !menuOpen && !ar.on;
    if (!menuOpen) {
      if (!on) root.visible = false;
      else { placed = false; stage.visible = true; }
      return;
    }
    stage.visible = false;
    ensure().then(() => {
      if (!menuOpen || !vrm) return;
      root.visible = true;
      root.position.set(0, 0, 1.6);
      reactNow();
    }).catch(() => {});
  }

  function openRoom(name) {
    if (!roomEl || !roomName) return;
    roomName.textContent = name;
    roomEl.hidden = false;
  }

  menuEl?.addEventListener('pointerup', (event) => {
    const door = event.target.closest('[data-room]');
    if (door) { openRoom(door.getAttribute('data-room')); event.preventDefault(); event.stopPropagation(); return; }
    if (event.target.closest('#luxorRoomBack')) { if (roomEl) roomEl.hidden = true; event.preventDefault(); event.stopPropagation(); return; }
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
    if (menuOpen) {
      camera.position.set(5.2, 3.5, 8.4);
      camera.lookAt(0, 1.35, 0);
      if (vrm) {
        root.position.set(1.15, 0, 3.1);
        face.set(camera.position.x, 0, camera.position.z);
        vrm.scene.lookAt(face.x, vrm.scene.position.y, face.z);
        vrm.scene.rotateY(Math.PI);
        gaze.position.copy(camera.position);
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
  }

  paintButton();

  return {
    get on() { return on; },
    get ready() { return !!vrm; },
    get root() { return root; },
    set, update, seal, react: reactNow, menu() { showMenu(!menuOpen); }, get menuOpen() { return menuOpen; },
  };
}
