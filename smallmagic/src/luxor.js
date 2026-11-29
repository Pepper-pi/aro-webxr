// Pepper, standing a step in front of you. AvatarSample A, default outfit. Not CC0.
// Idle and greet are the Quaternius clips already in public/hearth/motion (CC0). No Mixamo.
import * as THREE from 'three';

const HIGH = 'figure/hires/AvatarSample_A_High.vrm';
const PHONE = 'figure/hires/AvatarSample_A_Phone.vrm';

export function createLuxor(scene, camera, renderer, ar, lightOf) {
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
  const hemi = new THREE.HemisphereLight('#fff4e8', '#c4b09a', 0.45);
  const sun = new THREE.DirectionalLight('#ffe2b8', 0.35);
  sun.position.set(1.6, 3.2, 1.2);
  hemi.visible = false;
  sun.visible = false;
  scene.add(hemi, sun);

  const gaze = new THREE.Object3D();
  gaze.name = 'luxor-gaze';
  scene.add(gaze);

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
    camera.getWorldDirection(ahead);
    ahead.y = 0;
    if (ahead.lengthSq() < 1e-6) ahead.set(0, 0, -1);
    ahead.normalize();
    const hit = ar.xr ? ar.hitPoint(camera) : null;
    const y = hit ? hit.y : ar.floorY;
    root.position.set(camera.position.x + ahead.x * 1.5, y, camera.position.z + ahead.z * 1.5);
    placed = true;
  }

  function faceUser() {
    face.set(camera.position.x, root.position.y, camera.position.z);
    root.lookAt(face);
    root.rotateY(Math.PI);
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
      root.visible = false;
      placed = false;
      aimed = false;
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
    place();
    faceUser();
  }

  function update(dt) {
    if (!on || !vrm) return;
    if (!placed) {
      if (!aimed && host && !ar.xr) {
        host.pitch = 0.42;
        aimed = true;
        return;
      }
      place();
    }
    if (ar.xr) {
      const hit = ar.hitPoint(camera);
      if (hit) root.position.y = hit.y;
    } else root.position.y = ar.floorY;
    faceUser();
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
    set, update, react: reactNow,
  };
}
