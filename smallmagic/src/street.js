// The Seaside prom, built from a small OpenStreetMap extract (ODbL).
// The file is the layout only. Grass, cobble, roofs, and water are drawn here.
// A public launch needs our own vector source. This extract is for the preview walk.
import * as THREE from 'three';
import { makeWater } from './atmosphere.js';
import town from './prom-town.json';

const WALLS = ['#f4e7cf', '#f7f1e4', '#e7d7c0', '#efe6d4', '#e4efe0'];
const ROOFS = ['#8d4638', '#a85b3e', '#6d8a55', '#5c6d86', '#9a6244'];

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

function ribbon(points, width, y) {
  const pos = [];
  const uv = [];
  const idx = [];
  let dist = 0;
  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    let dx = next[0] - prev[0];
    let dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const px = -dz * width * 0.5;
    const pz = dx * width * 0.5;
    if (i) dist += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    pos.push(points[i][0] + px, y, points[i][1] + pz, points[i][0] - px, y, points[i][1] - pz);
    uv.push(0, dist * 0.28, 1, dist * 0.28);
  }
  for (let i = 0; i < points.length - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function cobbleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#6d5340';
  g.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const ox = (y % 2) * 8;
      g.fillStyle = ((x + y) % 2) ? '#c4a27a' : '#a88462';
      g.fillRect(x * 16 + 1 + ox, y * 16 + 1, 14, 14);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function flagTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#8d7a62';
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#d9c7a4';
  for (let i = 0; i < 3; i++) g.fillRect(2, i * 22 + 2, 60, 16);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const grassFrag = `
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec2 g = vUv * 0.28;
    vec2 i = floor(g);
    vec2 f = fract(g);
    f = f * f * (3.0 - 2.0 * f);
    float n = mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    vec3 moss = mix(vec3(0.27, 0.52, 0.25), vec3(0.40, 0.64, 0.30), n);
    vec2 cell = floor(vUv * 2.4);
    vec2 p = fract(vUv * 2.4) - 0.5;
    float petal = smoothstep(0.12, 0.03, length(p)) * step(0.92, hash(cell));
    vec3 bloom = hash(cell + 2.0) > 0.5 ? vec3(0.93, 0.72, 0.32) : vec3(0.90, 0.48, 0.58);
    moss = mix(moss, bloom, petal);
    float far = distance(cameraPosition, vec3(vUv.x, 0.0, vUv.y));
    moss = mix(moss, vec3(0.55, 0.78, 0.74), smoothstep(55.0, 175.0, far));
    gl_FragColor = vec4(moss, 1.0);
  }
`;

function grassMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vUv = w.xz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: grassFrag,
  });
}

function pushTri(pos, col, a, b, c, color) {
  pos.push(...a, ...b, ...c);
  for (let i = 0; i < 3; i++) col.push(color.r, color.g, color.b);
}

function addHouse(pos, col, win, door, pts, levels, index, rich) {
  const n = pts.length;
  if (n < 3) return;
  let cx = 0;
  let cz = 0;
  for (const p of pts) { cx += p[0]; cz += p[1]; }
  cx /= n;
  cz /= n;
  let best = 0;
  let axis = [1, 0];
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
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
    u0 = Math.min(u0, u);
    u1 = Math.max(u1, u);
    v0 = Math.min(v0, v);
    v1 = Math.max(v1, v);
  }
  const wallH = (levels === 2 ? 5.4 : 3.3) + (rich ? hash(index + 2) * 0.4 : 0);
  const roofH = rich ? 2.4 : 1.5;
  const wall = new THREE.Color(WALLS[index % WALLS.length]);
  const roof = new THREE.Color(ROOFS[index % ROOFS.length]);
  const trim = wall.clone().multiplyScalar(0.72);
  const scratch = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const a0 = [a[0], 0, a[1]];
    const b0 = [b[0], 0, b[1]];
    const a1 = [a[0], wallH, a[1]];
    const b1 = [b[0], wallH, b[1]];
    pushTri(pos, col, a0, b0, b1, wall);
    pushTri(pos, col, a0, b1, a1, wall);
    const skirt = 0.22;
    pushTri(pos, col, a0, [b[0], skirt, b[1]], [a[0], skirt, a[1]], trim);
  }
  const overhang = 0.45;
  const uu0 = u0 - overhang;
  const uu1 = u1 + overhang;
  const vv0 = v0 - overhang;
  const vv1 = v1 + overhang;
  const at = (u, v, y) => [cx + axis[0] * u + perp[0] * v, y, cz + axis[1] * u + perp[1] * v];
  const y0 = wallH;
  const y1 = wallH + roofH;
  const ridgeL = at(uu0, 0, y1);
  const ridgeR = at(uu1, 0, y1);
  const e00 = at(uu0, vv0, y0);
  const e01 = at(uu1, vv0, y0);
  const e10 = at(uu0, vv1, y0);
  const e11 = at(uu1, vv1, y0);
  pushTri(pos, col, e00, e01, ridgeR, roof);
  pushTri(pos, col, e00, ridgeR, ridgeL, roof);
  pushTri(pos, col, e11, e10, ridgeL, roof);
  pushTri(pos, col, e11, ridgeL, ridgeR, roof);
  pushTri(pos, col, e00, ridgeL, e10, roof);
  pushTri(pos, col, e01, e11, ridgeR, roof);
  let front = pts[0];
  let back = pts[1] || pts[0];
  let longest = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len > longest) { longest = len; front = a; back = b; }
  }
  let fx = back[0] - front[0];
  let fz = back[1] - front[1];
  const fl = Math.hypot(fx, fz) || 1;
  fx /= fl;
  fz /= fl;
  const nx = -fz;
  const nz = fx;
  const mx = (front[0] + back[0]) * 0.5 + nx * 0.06;
  const mz = (front[1] + back[1]) * 0.5 + nz * 0.06;
  const glow = new THREE.Color('#ffd9a0');
  const wood = new THREE.Color('#6a4330');
  for (let edge = 0; edge < n; edge++) {
    const a = pts[edge];
    const b = pts[(edge + 1) % n];
    let ex = b[0] - a[0];
    let ez = b[1] - a[1];
    const el = Math.hypot(ex, ez) || 1;
    ex /= el;
    ez /= el;
    const ox = -ez;
    const oz = ex;
    const panes = Math.max(1, Math.min(3, Math.round(el / 4)));
    for (let p = 0; p < panes; p++) {
      const t = (p + 1) / (panes + 1);
      const px = a[0] + (b[0] - a[0]) * t + ox * 0.22;
      const pz = a[1] + (b[1] - a[1]) * t + oz * 0.22;
      const wy = wallH * 0.55;
      pushTri(win, scratch, [px - ex * 0.32, wy, pz - ez * 0.32], [px + ex * 0.32, wy, pz + ez * 0.32], [px + ex * 0.32, wy + 0.62, pz + ez * 0.62], glow);
      pushTri(win, scratch, [px - ex * 0.32, wy, pz - ez * 0.32], [px + ex * 0.32, wy + 0.62, pz + ez * 0.62], [px - ex * 0.32, wy + 0.62, pz - ez * 0.62], glow);
    }
  }
  pushTri(door, scratch, [mx - fx * 0.38, 0, mz - fz * 0.38], [mx + fx * 0.38, 0, mz + fz * 0.38], [mx + fx * 0.38, 1.7, mz + fz * 0.38], wood);
  pushTri(door, scratch, [mx - fx * 0.38, 0, mz - fz * 0.38], [mx + fx * 0.38, 1.7, mz + fz * 0.38], [mx - fx * 0.38, 1.7, mz - fz * 0.38], wood);
}

function meshFrom(pos, col) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (col.length) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

function paintTown(root, rich) {
  const shore = shoreLine();
  const landA = [];
  const landB = [];
  let shoreSum = 0;
  let shoreN = 0;
  for (let z = -200; z <= 200; z += 8) {
    const x = shoreX(shore, z);
    landA.push([x + 4, z]);
    landB.push([x + 210, z]);
    shoreSum += x;
    shoreN += 1;
  }
  const grass = grassMaterial();
  grass.side = THREE.DoubleSide;
  root.add(new THREE.Mesh(strip(landA, landB, 0), grass));
  root.add(new THREE.Mesh(strip(
    landA.map((p) => [shoreX(shore, p[1]) - 2, p[1]]),
    landA.map((p) => [p[0] + 16, p[1]]),
    0.025,
  ), new THREE.MeshBasicMaterial({ color: '#e7d4a6' })));
  const sea = makeWater(rich ? 1500 : 700, rich ? 520 : 360, !rich);
  sea.position.set(shoreSum / shoreN - 70, -0.08, 0);
  root.add(sea);
  root.userData.sea = sea;

  const cobble = cobbleTexture();
  const flags = flagTexture();
  const streetMat = new THREE.MeshBasicMaterial({ map: cobble });
  const pathMat = new THREE.MeshBasicMaterial({ map: flags });
  const edgeMat = new THREE.MeshBasicMaterial({ color: '#6f8f52' });
  for (const road of town.roads) {
    if (road.pts.length < 2) continue;
    const wide = road.kind === 'prom' ? 8 : road.kind === 'street' ? 4.6 : 1.7;
    const y = road.kind === 'path' ? 0.08 : 0.12;
    root.add(new THREE.Mesh(ribbon(road.pts, wide + 1.6, y - 0.01), edgeMat));
    root.add(new THREE.Mesh(ribbon(road.pts, wide, y), road.kind === 'path' ? pathMat : streetMat));
  }

  const cottages = town.buildings.filter((house) => {
    let max = 0;
    const pts = house.pts;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      max = Math.max(max, Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    return max > 4 && max < 22;
  });
  const houses = rich ? cottages.slice(0, 36) : cottages.slice(0, 16);
  const pos = [];
  const col = [];
  const win = [];
  const door = [];
  houses.forEach((house, i) => addHouse(pos, col, win, door, house.pts, house.levels, i, rich));
  const painted = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  if (pos.length) root.add(new THREE.Mesh(meshFrom(pos, col), painted));
  const windows = new THREE.MeshBasicMaterial({ color: '#ffd7a1', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  windows.name = 'prom-windows';
  if (win.length) {
    const glow = new THREE.Mesh(meshFrom(win, []), windows);
    glow.name = 'prom-windows';
    root.add(glow);
  }
  if (door.length) root.add(new THREE.Mesh(meshFrom(door, []), new THREE.MeshBasicMaterial({ color: '#6b4330' })));

  dressPaths(root, rich);
  return windows;
}

function strip(left, right, y) {
  const pos = [];
  const idx = [];
  for (let i = 0; i < left.length; i++) {
    pos.push(left[i][0], y, left[i][1], right[i][0], y, right[i][1]);
  }
  for (let i = 0; i < left.length - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  return geo;
}

function along(points, step) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.floor(len / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, b[0] - a[0], b[1] - a[1]]);
    }
  }
  return out;
}

function dressPaths(root, rich) {
  const lamps = [];
  const trees = [];
  const flowers = [];
  const tufts = [];
  for (const road of town.roads) {
    if (road.kind === 'prom' || road.kind === 'path' || road.kind === 'street') {
      const step = road.kind === 'prom' ? 15 : road.kind === 'street' ? 22 : 28;
      for (const p of along(road.pts, step)) {
        const len = Math.hypot(p[2], p[3]) || 1;
        const side = road.kind === 'prom' ? 4.6 : 3.2;
        lamps.push([p[0] + (-p[3] / len) * side, p[1] + (p[2] / len) * side]);
        if (road.kind !== 'path' && trees.length < (rich ? 36 : 10) && hash(p[0] + p[1]) > 0.45) {
          trees.push([p[0] + (p[3] / len) * (side + 1.4), p[1] + (-p[2] / len) * (side + 1.4)]);
        }
      }
    }
  }
  const lampCap = rich ? 28 : 10;
  const lampGeo = new THREE.CylinderGeometry(0.06, 0.08, 1.6, 5);
  const glowGeo = new THREE.SphereGeometry(0.16, 8, 6);
  const posts = new THREE.InstancedMesh(lampGeo, new THREE.MeshBasicMaterial({ color: '#5c4632' }), Math.min(lamps.length, lampCap));
  const glows = new THREE.InstancedMesh(glowGeo, new THREE.MeshBasicMaterial({ color: '#ffd27a' }), Math.min(lamps.length, lampCap));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < Math.min(lamps.length, lampCap); i++) {
    m.compose(new THREE.Vector3(lamps[i][0], 0.8, lamps[i][1]), q, s);
    posts.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(lamps[i][0], 1.7, lamps[i][1]), q, s);
    glows.setMatrixAt(i, m);
  }
  root.add(posts, glows);

  const treeCap = Math.min(trees.length, rich ? 36 : 10);
  if (treeCap) {
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 1.6, 5), new THREE.MeshBasicMaterial({ color: '#6b4a30' }), treeCap);
    const crowns = new THREE.InstancedMesh(new THREE.SphereGeometry(1.15, 8, 6), new THREE.MeshBasicMaterial({ color: '#3f8f45' }), treeCap);
    for (let i = 0; i < treeCap; i++) {
      const h = 0.85 + hash(i + 4) * 0.45;
      m.compose(new THREE.Vector3(trees[i][0], 0.8 * h, trees[i][1]), q, new THREE.Vector3(1, h, 1));
      trunks.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(trees[i][0], 1.7 * h + 0.6, trees[i][1]), q, new THREE.Vector3(1, 0.85, 1));
      crowns.setMatrixAt(i, m);
    }
    root.add(trunks, crowns);
  }

  const flowerCap = rich ? 70 : 18;
  const tuftCap = rich ? 50 : 14;
  const shore = shoreLine();
  for (let i = 0; i < flowerCap; i++) {
    const z = -90 + hash(i * 3) * 180;
    const x = shoreX(shore, z) + 30 + hash(i * 5) * 70;
    flowers.push([x, z]);
  }
  for (let i = 0; i < tuftCap; i++) {
    const z = -100 + hash(i * 7) * 200;
    const x = shoreX(shore, z) + 22 + hash(i * 9) * 80;
    tufts.push([x, z]);
  }
  const blooms = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 5), new THREE.MeshBasicMaterial({ color: '#f0b4c4' }), flowerCap);
  blooms.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(flowerCap * 3), 3);
  const pink = new THREE.Color('#f0b4c4');
  const gold = new THREE.Color('#f0d070');
  for (let i = 0; i < flowerCap; i++) {
    m.compose(new THREE.Vector3(flowers[i][0], 0.16, flowers[i][1]), q, s);
    blooms.setMatrixAt(i, m);
    blooms.setColorAt(i, i % 2 ? pink : gold);
  }
  const tuftMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.55, 4), new THREE.MeshBasicMaterial({ color: '#2f7a38' }), tuftCap);
  for (let i = 0; i < tuftCap; i++) {
    m.compose(new THREE.Vector3(tufts[i][0], 0.28, tufts[i][1]), q, s);
    tuftMesh.setMatrixAt(i, m);
  }
  root.add(blooms, tuftMesh);
}

export function createStreet(light) {
  const root = new THREE.Group();
  root.name = 'prom-town';
  let windows = null;
  let rich = !light;

  function fill(nextRich) {
    rich = nextRich;
    for (const child of [...root.children]) {
      root.remove(child);
      child.traverse?.((obj) => {
        obj.geometry?.dispose?.();
        if (obj.material && obj.material.name !== 'prom-windows') obj.material.dispose?.();
      });
    }
    windows = paintTown(root, rich);
  }
  fill(rich);

  return {
    map: root,
    get water() { return root.userData.sea; },
    grade() {},
    shown() { return town.buildings.length; },
    seat() {},
    set dusk(on) {
      if (windows) windows.color.set(on ? '#ff9a3c' : '#ffd7a1');
    },
    set light(next) {
      const want = !next;
      if (want === rich) return;
      fill(want);
    },
  };
}
