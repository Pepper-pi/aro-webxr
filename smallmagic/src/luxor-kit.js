// CC0 dressings for Luxor. 1K maps only. The plain rooms stay if a file fails.
import * as THREE from 'three';

const BASE = 'luxor/cc0/';

async function mapOf(url, rx, ry) {
  const map = await new THREE.TextureLoader().loadAsync(url);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(rx, ry);
  map.anisotropy = 2;
  return map;
}

function sit(obj) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const parent = obj.parent;
  if (parent) {
    const inv = new THREE.Matrix4().copy(parent.matrixWorld).invert();
    box.applyMatrix4(inv);
  }
  const center = box.getCenter(new THREE.Vector3());
  obj.position.x -= center.x;
  obj.position.z -= center.z;
  obj.position.y -= box.min.y;
}

function measure(obj) {
  obj.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
}

export function createLuxorKit(renderer, light) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const cache = new Map();
  let royal = null;
  let venice = null;
  let mats = null;
  let dressing = null;

  async function gltf(url) {
    if (!cache.has(url)) {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      cache.set(url, new GLTFLoader().loadAsync(url));
    }
    const file = await cache.get(url);
    return file.scene.clone(true);
  }

  async function hdr(url) {
    const { RGBELoader } = await import('three/addons/loaders/RGBELoader.js');
    const tex = await new RGBELoader().loadAsync(url);
    const env = pmrem.fromEquirectangular(tex).texture;
    tex.dispose();
    return env;
  }

  async function materials() {
    if (mats) return mats;
    const marble = new THREE.MeshStandardMaterial({
      map: await mapOf(`${BASE}marble_01_diff_1k.jpg`, 2.2, 2.2),
      roughness: 0.38,
      metalness: 0.06,
    });
    const tile = new THREE.MeshStandardMaterial({
      map: await mapOf(`${BASE}floor_tiles_06_diff_1k.jpg`, 3, 3),
      roughness: 0.62,
      metalness: 0.02,
    });
    const velvet = new THREE.MeshStandardMaterial({
      map: await mapOf(`${BASE}velour_velvet_diff_1k.jpg`, 1.6, 1.6),
      roughness: 0.82,
      metalness: 0,
    });
    const carpet = new THREE.MeshStandardMaterial({
      map: await mapOf(`${BASE}carpet008_color_1k.jpg`, 2.4, 2.4),
      roughness: 0.92,
      metalness: 0,
    });
    const gold = new THREE.MeshStandardMaterial({
      color: '#e2b34a',
      metalness: 1,
      roughness: 0.28,
      envMapIntensity: 1,
    });
    mats = { marble, tile, velvet, carpet, gold };
    return mats;
  }

  async function envFor(room) {
    if (!royal) royal = await hdr(`${BASE}royal_esplanade_1k.hdr`);
    if (room === 'Waterway') {
      if (!venice) venice = await hdr(`${BASE}venice_sunset_1k.hdr`);
      return venice;
    }
    return royal;
  }

  async function place(url, parent, kind) {
    const obj = await gltf(url);
    parent.add(obj);
    if (kind === 'arcade') {
      const size = measure(obj);
      const s = 1.55 / Math.max(0.001, size.y);
      obj.scale.setScalar(s);
    } else if (kind === 'wheel') {
      const size = measure(obj);
      obj.scale.setScalar(1.7 / Math.max(0.001, size.y));
    } else if (kind === 'bed') {
      const size = measure(obj);
      const span = Math.max(size.x, size.z) || 1;
      obj.scale.setScalar(1.85 / span);
    } else if (kind === 'furn') {
      const size = measure(obj);
      obj.scale.setScalar(0.7 / Math.max(0.001, size.y));
    } else if (kind === 'shop') {
      const size = measure(obj);
      const tall = size.y > size.x * 1.4;
      obj.scale.setScalar((tall ? 2.35 : 2.15) / Math.max(0.001, tall ? size.y : Math.max(size.x, size.z)));
      if (size.z < size.x) obj.rotation.y = 0;
    } else if (kind === 'awning') {
      const size = measure(obj);
      obj.scale.setScalar(1.5 / Math.max(0.001, Math.max(size.x, size.z)));
    } else if (kind === 'rug') {
      const size = measure(obj);
      obj.scale.setScalar(1.6 / Math.max(0.001, Math.max(size.x, size.z, size.y)));
    } else if (kind === 'bottle') {
      const size = measure(obj);
      obj.scale.setScalar(0.32 / Math.max(0.001, size.y));
    } else if (kind === 'boat') {
      const size = measure(obj);
      if (size.x > size.z) obj.rotation.y = Math.PI / 2;
      const sized = measure(obj);
      const s = 2.5 / Math.max(0.001, sized.z);
      obj.scale.set(s * 0.58, s * 0.85, s);
      obj.traverse((mesh) => {
        if (!mesh.isMesh) return;
        mesh.material = new THREE.MeshStandardMaterial({ color: '#141218', metalness: 0.42, roughness: 0.4 });
      });
    }
    sit(obj);
    return obj;
  }

  async function dress(root, temple) {
    const pack = await materials();
    root.traverse((obj) => {
      if (!obj.isMesh) return;
      const role = obj.userData.surface;
      if (role === 'marble') obj.material = pack.marble;
      else if (role === 'tile') obj.material = pack.tile;
      else if (role === 'velvet') {
        const next = pack.velvet.clone();
        if (obj.userData.tint) next.color.set(obj.userData.tint);
        obj.material = next;
      } else if (role === 'carpet') {
        const next = pack.carpet.clone();
        if (obj.userData.tint) next.color.set(obj.userData.tint);
        obj.material = next;
      } else if (role === 'gold') obj.material = pack.gold;
    });
    const plaza = temple.getObjectByName('luxor-plaza');
    if (plaza) plaza.material = pack.tile;
    temple.traverse((obj) => {
      if (obj.userData.surface === 'gold' && obj.isMesh) obj.material = pack.gold;
    });
    const hosts = [];
    root.traverse((obj) => { if (obj.userData.kit) hosts.push(obj); });
    for (const host of hosts) {
      const kit = host.userData.kit;
      host.traverse((child) => { if (child.userData.standIn) child.visible = false; });
      try {
        if (kit === 'kenney-bed') {
          await place('hearth/furniture/bed.glb', host, 'bed');
          const lamp = await place('hearth/furniture/lamp.glb', host, 'furn');
          lamp.position.x += 1.2;
          lamp.position.z += 0.2;
          if (!light) {
            const chair = await place('hearth/furniture/chair.glb', host, 'furn');
            chair.position.x += 1.2;
            chair.position.z += 0.95;
          }
        } else if (kit === 'kaykit-bed') {
          await place(`${BASE}kaykit/bed_single_A.gltf`, host, 'bed');
          const lamp = await place(`${BASE}kaykit/lamp_table.gltf`, host, 'furn');
          lamp.position.x += 1.05;
          const chair = await place(`${BASE}kaykit/chair_A.gltf`, host, 'furn');
          chair.position.x += 1.15;
          chair.position.z += 0.85;
          if (!light) {
            const cab = await place(`${BASE}kaykit/cabinet_small.gltf`, host, 'furn');
            cab.position.x -= 1.15;
            cab.position.z += 0.7;
            const rug = await place(`${BASE}kaykit/rug_rectangle_A.gltf`, host, 'rug');
            rug.position.z += 0.9;
          }
        } else if (kit === 'shelf') {
          const bottles = ['bottle-oil.glb', 'wine-red.glb', 'wine-white.glb', 'glass-wine.glb', 'soda-bottle.glb', 'glass.glb'];
          let x = -1.15;
          for (const name of bottles) {
            const item = await place(`${BASE}models/food/${name}`, host, 'bottle');
            item.position.x = x;
            x += 0.46;
          }
        } else if (kit === 'gondola') {
          await place(`${BASE}models/boat/boat-row-large.glb`, host, 'boat');
        } else if (kit.endsWith('.glb')) {
          const kind = kit.startsWith('prize') ? 'wheel'
            : kit.startsWith('detail-awning') ? 'awning'
              : kit.startsWith('low-detail') || kit.startsWith('building') ? 'shop'
                : 'arcade';
          const folder = kind === 'shop' || kind === 'awning' ? 'city' : 'arcade';
          await place(`${BASE}models/${folder}/${kit}`, host, kind);
        }
      } catch (error) {
        host.traverse((child) => { if (child.userData.standIn) child.visible = true; });
        console.warn('luxor kit', kit, error);
      }
    }
  }

  function whenReady(root, temple) {
    if (!dressing) {
      dressing = dress(root, temple).catch((error) => {
        dressing = null;
        console.warn('luxor kit', error);
        throw error;
      });
    }
    return dressing;
  }

  return { envFor, whenReady, get light() { return light; } };
}
