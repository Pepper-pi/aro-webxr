// The Seaside prom keeps its OpenStreetMap layout (ODbL).
// The houses, trees, lanterns, and lanes are Kenney Fantasy Town Kit pieces (CC0).
// A public launch needs our own vector source. This extract is for the preview walk.
import * as THREE from 'three';
import { makeWater } from './atmosphere.js';
import town from './prom-town.json';

const PIECES = [
  'wall', 'wall-wood', 'wall-door', 'wall-wood-door',
  'wall-window-shutters', 'wall-wood-window-shutters',
  'wall-window-glass', 'wall-wood-window-glass',
  'roof', 'roof-gable', 'lantern', 'stall-red', 'stall-green',
  'fence', 'stall-bench', 'hedge', 'cart', 'rock-small', 'chimney',
  'tree', 'tree-high', 'tree-crooked', 'tree-high-round', 'road', 'planks',
];

const VARIANTS = [
  { wall: 'wall', win: 'wall-window-shutters', door: 'wall-door', roof: 'roof-gable', stories: 1 },
  { wall: 'wall-wood', win: 'wall-wood-window-shutters', door: 'wall-wood-door', roof: 'roof', stories: 1 },
  { wall: 'wall', win: 'wall-window-glass', door: 'wall-door', roof: 'roof-gable', stories: 2 },
  { wall: 'wall-wood', win: 'wall-wood-window-glass', door: 'wall-wood-door', roof: 'roof', stories: 1 },
  { wall: 'wall', win: 'wall-window-shutters', door: 'wall-wood-door', roof: 'roof-gable', stories: 2 },
  { wall: 'wall-wood', win: 'wall-wood-window-shutters', door: 'wall-door', roof: 'roof', stories: 1 },
];

const TREES = ['tree', 'tree-high', 'tree-crooked', 'tree-high-round'];

function hash(n) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

function shoreLine() {
  const bins = new Map();
  for (const p of town.beach) {
    if (Math.abs(p[1]) > 240) continue;
    const key = Math.round(p[1] / 6);
    const prev = bins.get(key);
    if (!prev || p[0] < prev[0]) bins.set(key, p);
  }
  const line = [...bins.values()].sort((a, b) => a[1] - b[1]);
  return line.length > 4 ? line : [[-40, -180], [-32, 0], [-28, 40], [-40, 180]];
}

function shoreX(line, z) {
  if (z <= line[0][1]) return line[0][0];
  if (z >= line[line.length - 1][1]) return line[line.length - 1][0];
  for (let i = 1; i < line.length; i++) {
    if (z > line[i][1]) continue;
    const a = line[i - 1];
    const b = line[i];
    const t = (z - a[1]) / (b[1] - a[1] || 1);
    return a[0] + (b[0] - a[0]) * t;
  }
  return line[0][0];
}

function strip(left, right, y) {
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i < left.length; i++) {
    pos.push(left[i][0], y, left[i][1], right[i][0], y, right[i][1]);
    const v = i / Math.max(1, left.length - 1);
    uv.push(0, v, 1, v);
  }
  for (let i = 0; i < left.length - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

function grassMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vUv = w.xz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float g = n(vUv * 0.07);
        float m = n(vUv * 0.19 + 4.0);
        vec3 fresh = vec3(0.24, 0.52, 0.22);
        vec3 lush = vec3(0.38, 0.66, 0.28);
        vec3 moss = vec3(0.16, 0.36, 0.18);
        vec3 col = mix(fresh, lush, smoothstep(0.36, 0.64, g));
        col = mix(col, moss, smoothstep(0.55, 0.78, m) * 0.7);
        vec2 cell = floor(vUv * 1.8);
        vec2 f = fract(vUv * 1.8) - 0.5;
        float petal = smoothstep(0.08, 0.02, length(f)) * step(0.93, h(cell));
        vec3 bloom = h(cell + 2.0) > 0.5 ? vec3(0.93, 0.72, 0.32) : vec3(0.90, 0.48, 0.58);
        col = mix(col, bloom, petal);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function sandMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        vec3 sand = mix(vec3(0.86, 0.78, 0.58), vec3(0.62, 0.74, 0.38), smoothstep(0.45, 0.95, vUv.x));
        float fade = 1.0 - smoothstep(0.55, 1.0, vUv.x);
        gl_FragColor = vec4(sand, fade);
      }
    `,
  });
}

function cottages(rich) {
  const list = town.buildings.filter((house) => {
    let max = 0;
    const pts = house.pts;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      max = Math.max(max, Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    return max > 4 && max < 22;
  });
  return rich ? list.slice(0, 28) : list.slice(0, 12);
}

function span(pts) {
  let cx = 0;
  let cz = 0;
  for (const p of pts) { cx += p[0]; cz += p[1]; }
  cx /= pts.length;
  cz /= pts.length;
  let best = 0;
  let axis = [1, 0];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len > best) {
      best = len;
      axis = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    }
  }
  const perp = [-axis[1], axis[0]];
  let u0 = Infinity;
  let u1 = -Infinity;
  let v0 = Infinity;
  let v1 = -Infinity;
  for (const p of pts) {
    const u = (p[0] - cx) * axis[0] + (p[1] - cz) * axis[1];
    const v = (p[0] - cx) * perp[0] + (p[1] - cz) * perp[1];
    u0 = Math.min(u0, u); u1 = Math.max(u1, u);
    v0 = Math.min(v0, v); v1 = Math.max(v1, v);
  }
  return { cx, cz, w: Math.max(2, Math.min(5, Math.round(u1 - u0))), d: Math.max(2, Math.min(4, Math.round(v1 - v0))) };
}

function faceYaw(x, z) {
  let best = Infinity;
  let yaw = 0;
  for (const road of town.roads) {
    if (road.kind === 'path') continue;
    for (const p of road.pts) {
      const dx = p[0] - x;
      const dz = p[1] - z;
      const d = dx * dx + dz * dz;
      if (d < best && d > 9) {
        best = d;
        yaw = Math.atan2(dx, -dz);
      }
    }
  }
  return yaw;
}

function walk(points, step, far) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.floor(len / step));
    const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const px = -(b[1] - a[1]) / (len || 1);
    const pz = (b[0] - a[0]) / (len || 1);
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const x = a[0] + (b[0] - a[0]) * t;
      const z = a[1] + (b[1] - a[1]) * t;
      if (Math.hypot(x, z) > far) continue;
      out.push({ x, z, yaw, px, pz });
    }
  }
  return out;
}

let kitPromise = null;
function loadKit() {
  if (kitPromise) return kitPromise;
  kitPromise = (async () => {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const loader = new GLTFLoader();
    const out = {};
    await Promise.all(PIECES.map(async (name) => {
      const gltf = await loader.loadAsync(new URL(`city/kenney/${name}.glb`, document.baseURI).href);
      gltf.scene.updateMatrixWorld(true);
      let mesh = null;
      gltf.scene.traverse((obj) => { if (!mesh && obj.isMesh) mesh = obj; });
      const geo = mesh.geometry.clone();
      geo.applyMatrix4(mesh.matrixWorld);
      const mat = mesh.material.clone();
      if (mat.map) mat.map.anisotropy = 4;
      if (mat.metalness !== undefined) mat.metalness = 0;
      if (mat.roughness !== undefined) mat.roughness = 1;
      out[name] = { geo, mat };
    }));
    return out;
  })();
  return kitPromise;
}

function paintGround(root, rich) {
  const shore = shoreLine();
  const landA = [];
  const landB = [];
  const sandL = [];
  const sandR = [];
  let shoreSum = 0;
  let shoreN = 0;
  for (let z = -200; z <= 200; z += 8) {
    const x = shoreX(shore, z);
    landA.push([x + 2, z]);
    landB.push([x + 210, z]);
    sandL.push([x - 6, z]);
    sandR.push([x + 28, z]);
    shoreSum += x;
    shoreN += 1;
  }
  root.add(new THREE.Mesh(strip(landA, landB, 0), grassMaterial()));
  root.add(new THREE.Mesh(strip(sandL, sandR, 0.02), sandMaterial()));
  const sea = makeWater(rich ? 1500 : 700, rich ? 520 : 360, !rich);
  sea.position.set(shoreSum / shoreN - 70, -0.08, 0);
  root.add(sea);
  root.userData.sea = sea;
}

export function createStreet(light) {
  const root = new THREE.Group();
  root.name = 'prom-town';
  const rich = !light;
  paintGround(root, rich);
  const glow = new THREE.MeshBasicMaterial({ color: '#ffd7a1', side: THREE.DoubleSide, depthWrite: false });
  let dressed = false;
  const holder = new THREE.Object3D();
  const piece = new THREE.Object3D();
  const buckets = new Map();
  const decals = [];

  function put(name, lx, ly, lz, pyaw, origin, houseYaw, scale = 1) {
    holder.position.set(origin[0], 0, origin[1]);
    holder.rotation.set(0, houseYaw, 0);
    holder.scale.set(1, 1, 1);
    holder.updateMatrix();
    piece.position.set(lx, ly, lz);
    piece.rotation.set(0, pyaw, 0);
    piece.scale.set(scale, scale, scale);
    piece.updateMatrix();
    const matrix = new THREE.Matrix4().multiplyMatrices(holder.matrix, piece.matrix);
    if (!buckets.has(name)) buckets.set(name, []);
    buckets.get(name).push(matrix);
    return matrix;
  }

  function putWorld(name, x, y, z, yaw, scale = 1) {
    piece.position.set(x, y, z);
    piece.rotation.set(0, yaw, 0);
    piece.scale.set(scale, scale, scale);
    piece.updateMatrix();
    if (!buckets.has(name)) buckets.set(name, []);
    buckets.get(name).push(piece.matrix.clone());
  }

  function addHouse(house, index) {
    const box = span(house.pts);
    const variant = VARIANTS[index % VARIANTS.length];
    const stories = house.levels === 2 ? 2 : variant.stories;
    const yaw = faceYaw(box.cx, box.cz);
    const origin = [box.cx, box.cz];
    const { w, d } = box;
    const x0 = -w / 2;
    const z0 = -d / 2;
    const edge = (name, lx, lz, py, floor) => {
      const matrix = put(name, lx, floor + 0.05, lz, py, origin, yaw);
      if (!name.includes('window')) return;
      const local = new THREE.Matrix4().makeRotationY(Math.PI / 2);
      local.setPosition(0.62, 0.55, 0);
      decals.push(new THREE.Matrix4().multiplyMatrices(matrix, local));
    };
    for (let i = 0; i < w; i++) {
      const lx = x0 + i + 0.5;
      for (let s = 0; s < stories; s++) {
        const front = s === 0 && i === Math.floor((w - 1) / 2) ? variant.door : variant.win;
        edge(front, lx, z0, -Math.PI / 2, s);
        edge(s === 0 && i % 2 ? variant.wall : variant.win, lx, z0 + d, Math.PI / 2, s);
      }
    }
    for (let j = 0; j < d; j++) {
      const lz = z0 + j + 0.5;
      for (let s = 0; s < stories; s++) {
        edge(j % 2 ? variant.win : variant.wall, x0, lz, Math.PI, s);
        edge(variant.win, x0 + w, lz, 0, s);
      }
    }
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < d; j++) {
        put(variant.roof, x0 + i + 0.5, stories + 0.02, z0 + j + 0.5, i % 2 ? Math.PI / 2 : 0, origin, yaw);
      }
    }
    if (index % 2 === 0) put('chimney', 0.2, stories + 0.15, 0.2, 0, origin, yaw);
    put('hedge', x0 + 0.4, 0.05, z0 - 0.8, 0, origin, yaw);
  }

  function addLanes() {
    let roads = 0;
    const roadCap = rich ? 520 : 160;
    const lampCap = rich ? 36 : 12;
    const treeCap = rich ? 28 : 8;
    let lamps = 0;
    let trees = 0;
    let benches = 0;
    town.roads.forEach((road, index) => {
      const wide = road.kind === 'prom' ? 4 : road.kind === 'street' ? 2 : 1;
      const pieceName = road.kind === 'path' ? 'planks' : 'road';
      const step = road.kind === 'path' ? 1.4 : 1.05;
      for (const p of walk(road.pts, step, rich ? 180 : 90)) {
        if (roads >= roadCap) break;
        for (let s = 0; s < wide && roads < roadCap; s++) {
          const side = (s - (wide - 1) / 2) * 1.02;
          putWorld(pieceName, p.x + p.px * side, 0.045, p.z + p.pz * side, p.yaw);
          roads += 1;
        }
        const stride = road.kind === 'prom' ? 14 : 18;
        if ((road.kind === 'prom' || road.kind === 'street') && lamps < lampCap && hash(p.x * 0.2 + p.z) > 0.72) {
          putWorld('lantern', p.x + p.px * (wide * 0.55 + 0.8), 0.05, p.z + p.pz * (wide * 0.55 + 0.8), p.yaw);
          lamps += 1;
          if (trees < treeCap) {
            const tree = TREES[trees % TREES.length];
            putWorld(tree, p.x - p.px * (wide * 0.7 + 1.6), 0.02, p.z - p.pz * (wide * 0.7 + 1.6), p.yaw, 1.7 + hash(trees + 3) * 0.5);
            trees += 1;
          }
        }
        if (road.kind === 'prom' && benches < (rich ? 8 : 3) && hash(p.z + 2) > 0.86) {
          putWorld('stall-bench', p.x + p.px * 2.4, 0.05, p.z + p.pz * 2.4, p.yaw);
          benches += 1;
        }
        if (road.kind !== 'path' && index % 5 === 0 && hash(p.x + p.z) > 0.8) {
          putWorld('fence', p.x - p.px * 2.2, 0.05, p.z - p.pz * 2.2, p.yaw + Math.PI / 2);
        }
      }
    });
    const prom = town.roads.find((road) => road.kind === 'prom');
    if (prom) {
      const spots = walk(prom.pts, 30, 80).slice(0, rich ? 2 : 1);
      spots.forEach((p, i) => {
        putWorld(i ? 'stall-green' : 'stall-red', p.x + 3, 0.05, p.z, p.yaw);
        putWorld('cart', p.x + 1.2, 0.05, p.z + 1.4, p.yaw);
        putWorld('rock-small', p.x - 2, 0.02, p.z + 1, 0, 0.45);
      });
    }
  }

  const ready = loadKit().then((lib) => {
    cottages(rich).forEach(addHouse);
    addLanes();
    for (const [name, mats] of buckets) {
      const src = lib[name];
      if (!src || !mats.length) continue;
      const mesh = new THREE.InstancedMesh(src.geo, src.mat, mats.length);
      mats.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.frustumCulled = false;
      mesh.name = `kit-${name}`;
      root.add(mesh);
    }
    if (decals.length) {
      const glowMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.46, 0.38), glow, decals.length);
      decals.forEach((matrix, i) => glowMesh.setMatrixAt(i, matrix));
      glowMesh.instanceMatrix.needsUpdate = true;
      glowMesh.frustumCulled = false;
      glowMesh.name = 'window-glow';
      root.add(glowMesh);
    }
    dressed = true;
  });

  return {
    map: root,
    get water() { return root.userData.sea; },
    get dressed() { return dressed; },
    ready,
    grade() {},
    shown() { return cottages(rich).length; },
    seat() {},
    set dusk(on) { glow.color.set(on ? '#ff9a3c' : '#ffd7a1'); },
    set light(_) {},
  };
}
