// Outdoor ground. geo-three (MIT) asks tile.openstreetmap.org for the standard map.
// The picture is never drawn. Each pixel is classed as water, park, sand, road, or building,
// and labels and icons fall out. A toon shader paints that mask. A public launch needs our own tiles.
import * as THREE from 'three';
import { MapView, OpenStreetMapsProvider } from 'geo-three';

const HALF = 20037508.34;
const EARTH = 40075016.68;
const TILES = 'https://tile.openstreetmap.org/';

const pov = new THREE.Vector3();
const spot = new THREE.Vector3();

function mercator(lon, lat) {
  const x = lon / 180 * HALF;
  const y = Math.log(Math.tan((90 + lat) * Math.PI / 360)) / (Math.PI / 180) * HALF / 180;
  return { x, y };
}

class NearTiles {
  constructor(maxLevel, reach) {
    this.maxLevel = maxLevel;
    this.reach = reach;
  }
  updateLOD(view, camera) {
    camera.getWorldPosition(pov);
    const cap = Math.min(this.maxLevel, view.provider.maxZoom);
    const root = view.children[0];
    if (!root) return;
    root.traverse((node) => {
      if (typeof node.subdivide !== 'function' || typeof node.level !== 'number') return;
      if (node.userData && node.userData.props) return;
      node.getWorldPosition(spot);
      const span = EARTH / (2 ** node.level);
      const half = span * 0.5 + this.reach;
      const dx = Math.abs(pov.x - spot.x);
      const dz = Math.abs(pov.z - spot.z);
      if (node.level < cap && dx < half && dz < half) node.subdivide();
    });
  }
}

function classify(r, g, b) {
  const l = (r + g + b) / 3;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max === 0 ? 0 : (max - min) / max;
  if (l < 110) return 0;
  if (sat > 0.45 && l < 200) return 0;
  if (b > 160 && g > 150 && r < 200 && b >= g - 8 && (b - r) > 28 && (g - r) > 18) return 1;
  if (g > r + 12 && g > b + 8 && g > 150) return 2;
  if (r > 220 && g > 190 && b < 210 && (r - b) > 40 && (g - b) > 25) return 3;
  if (l > 210 && sat < 0.08) return 4;
  if (r > 210 && g > 120 && g < 200 && b < 180 && r > g && r > b + 30) return 4;
  if (l > 150 && l < 230 && sat < 0.22 && r >= g - 6 && g >= b - 8) return 5;
  return 0;
}

function fillUnknown(grid) {
  const n = grid.length;
  for (let pass = 0; pass < 4; pass++) {
    const next = grid.map((row) => row.slice());
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (grid[y][x]) continue;
        const count = [0, 0, 0, 0, 0, 0];
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const yy = y + dy;
            const xx = x + dx;
            if (yy < 0 || xx < 0 || yy >= n || xx >= n) continue;
            count[grid[yy][xx]] += 1;
          }
        }
        let best = 0;
        let score = 0;
        for (let k = 1; k <= 5; k++) if (count[k] > score) { score = count[k]; best = k; }
        if (best) next[y][x] = best;
      }
    }
    grid = next;
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!grid[y][x]) grid[y][x] = 3;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (grid[y][x] !== 1) continue;
      let near = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const yy = y + dy;
        const xx = x + dx;
        if (yy < 0 || xx < 0 || yy >= n || xx >= n) continue;
        if (grid[yy][xx] === 1) near += 1;
      }
      if (near < 3) grid[y][x] = 4;
    }
  }
  const grown = grid.map((row) => row.slice());
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (grid[y][x] !== 3) continue;
      let grass = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const yy = y + dy;
        const xx = x + dx;
        if (yy < 0 || xx < 0 || yy >= n || xx >= n) continue;
        if (grid[yy][xx] === 2) grass += 1;
      }
      if (grass >= 2) grown[y][x] = 2;
    }
  }
  return grown;
}

function maskFrom(image, cells) {
  const canvas = document.createElement('canvas');
  canvas.width = image.width || image.naturalWidth;
  canvas.height = image.height || image.naturalHeight;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0, canvas.width, canvas.height);
  const data = g.getImageData(0, 0, canvas.width, canvas.height).data;
  const grid = [];
  for (let y = 0; y < cells; y++) {
    const row = [];
    const py = Math.min(canvas.height - 1, Math.floor((y + 0.5) * canvas.height / cells));
    for (let x = 0; x < cells; x++) {
      const px = Math.min(canvas.width - 1, Math.floor((x + 0.5) * canvas.width / cells));
      const i = (py * canvas.width + px) * 4;
      row.push(classify(data[i], data[i + 1], data[i + 2]));
    }
    grid.push(row);
  }
  const filled = fillUnknown(grid);
  const out = document.createElement('canvas');
  out.width = out.height = cells;
  const og = out.getContext('2d');
  const img = og.createImageData(cells, cells);
  const code = [0, 38, 89, 140, 191, 242];
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const i = (y * cells + x) * 4;
      const v = code[filled[y][x]];
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  og.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(out);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return { tex, grid: filled };
}

const vert = `
  varying vec2 vUv;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const frag = `
  uniform sampler2D mask;
  uniform float uRich;
  varying vec2 vUv;
  varying vec3 vWorld;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    float k = texture2D(mask, vUv).r;
    float water = step(0.05, k) * step(k, 0.22);
    float grass = step(0.22, k) * step(k, 0.45);
    float sand = step(0.45, k) * step(k, 0.65);
    float road = step(0.65, k) * step(k, 0.85);
    float house = step(0.85, k);
    if (water > 0.5) discard;
    vec2 w = vWorld.xz;
    float n = hash(floor(w * 0.35));
    vec3 moss = mix(vec3(0.36, 0.62, 0.32), vec3(0.55, 0.74, 0.38), n);
    float flower = step(0.965, hash(floor(w * 1.7)));
    moss = mix(moss, vec3(0.93, 0.72, 0.42), flower * uRich);
    vec3 beach = vec3(0.86, 0.76, 0.52) * (0.94 + 0.08 * hash(floor(w * 2.4)));
    vec2 cob = fract(w * 2.8);
    float mortar = smoothstep(0.04, 0.1, min(min(cob.x, 1.0 - cob.x), min(cob.y, 1.0 - cob.y)));
    vec3 stone = mix(vec3(0.52, 0.40, 0.28), vec3(0.78, 0.64, 0.46), hash(floor(w * 2.8)));
    stone = mix(vec3(0.45, 0.36, 0.28), stone, mortar);
    vec3 pad = vec3(0.64, 0.56, 0.46);
    vec3 col = moss * grass + beach * sand + stone * road + pad * house;
    if (uRich < 0.5) col = mix(col, vec3(0.78, 0.74, 0.6), 0.28);
    float far = length(vWorld - cameraPosition);
    float fog = smoothstep(uRich > 0.5 ? 42.0 : 22.0, uRich > 0.5 ? 130.0 : 72.0, far);
    col = mix(col, vec3(0.80, 0.91, 0.93), fog);
    gl_FragColor = vec4(col, 1.0);
  }
`;

function groundMaterial(mask, rich) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      mask: { value: mask },
      uRich: { value: rich ? 1 : 0 },
    },
    vertexShader: vert,
    fragmentShader: frag,
  });
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = 1;
  mat.polygonOffsetUnits = 1;
  return mat;
}

const WALLS = ['#f3e6cf', '#e7d3b4', '#efe2cc', '#d9c4a6'];
const ROOFS = ['#8d4a3a', '#6d8f62', '#a36b45', '#5e6e86'];

function shade(color) {
  return new THREE.MeshBasicMaterial({ color });
}

function hash01(n) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

function placeTown(node, grid, rich) {
  if (node.userData.props) return;
  const cells = grid.length;
  const span = EARTH / (2 ** node.level);
  const group = new THREE.Group();
  group.name = 'town-dress';
  const maxHouses = rich ? 40 : 12;
  const maxTrees = rich ? 14 : 4;
  const maxLamps = rich ? 16 : 6;
  let houses = 0;
  let trees = 0;
  let lamps = 0;
  const seen = grid.map((row) => row.map(() => false));
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      if (grid[y][x] !== 5 || seen[y][x] || houses >= maxHouses) continue;
      let x1 = x;
      while (x1 + 1 < cells && grid[y][x1 + 1] === 5 && !seen[y][x1 + 1] && (x1 - x) < 4) x1 += 1;
      for (let i = x; i <= x1; i++) seen[y][i] = true;
      const u0 = x / cells;
      const u1 = (x1 + 1) / cells;
      const v0 = 1 - (y + 1) / cells;
      const v1 = 1 - y / cells;
      const cx = (u0 + u1) * 0.5 - 0.5;
      const cz = (1 - (v0 + v1) * 0.5) - 0.5;
      const ww = Math.max(2.2, (u1 - u0) * span * 0.82);
      const dd = Math.max(2.2, (v1 - v0) * span * 0.82);
      const h = 2.4 + hash01(x * 13 + y * 7) * (rich ? 2.4 : 1.2);
      const wall = shade(WALLS[(x + y) % WALLS.length]);
      const roof = shade(ROOFS[(x * 3 + y) % ROOFS.length]);
      const body = new THREE.Mesh(new THREE.BoxGeometry(ww, h, dd), wall);
      body.scale.set(1 / span, 1, 1 / span);
      body.position.set(cx, h * 0.5, cz);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(ww * 1.12, 0.7, dd * 1.12), roof);
      cap.scale.copy(body.scale);
      cap.position.set(cx, h + 0.28, cz);
      group.add(body, cap);
      houses += 1;
    }
  }
  for (let y = 1; y < cells - 1 && (trees < maxTrees || lamps < maxLamps); y += rich ? 2 : 3) {
    for (let x = 1; x < cells - 1 && (trees < maxTrees || lamps < maxLamps); x += rich ? 2 : 3) {
      const here = grid[y][x];
      const u = (x + 0.5) / cells;
      const v = 1 - (y + 0.5) / cells;
      const cx = u - 0.5;
      const cz = (1 - v) - 0.5;
      const beside = grid[y - 1][x] === 4 || grid[y + 1][x] === 4 || grid[y][x - 1] === 4 || grid[y][x + 1] === 4;
      if (here === 2 && trees < maxTrees && !beside && hash01(x * 9 + y) > 0.72) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 2.1, 6), shade('#6b4a30'));
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(1.7, 8, 6), shade(hash01(y + 3) > 0.5 ? '#3f8f45' : '#6a9a3e'));
        trunk.scale.set(1 / span, 1, 1 / span);
        leaf.scale.copy(trunk.scale);
        trunk.position.set(cx, 1.05, cz);
        leaf.position.set(cx, 2.7, cz);
        group.add(trunk, leaf);
        trees += 1;
      }
      if ((here === 4 || beside) && here !== 5 && here !== 1 && lamps < maxLamps && hash01(x * 5 + y * 11) > 0.86) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 6), shade('#5c4632'));
        const glow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), shade('#ffd27a'));
        post.scale.set(1 / span, 1, 1 / span);
        glow.scale.copy(post.scale);
        post.position.set(cx, 1.1, cz);
        glow.position.set(cx, 2.25, cz);
        group.add(post, glow);
        lamps += 1;
      }
    }
  }
  if (!group.children.length) return;
  node.add(group);
  node.userData.props = group;
}

function dropProps(node) {
  if (!node.userData || !node.userData.props) return;
  node.remove(node.userData.props);
  node.userData.props = null;
}

export function createStreet(light) {
  const provider = new OpenStreetMapsProvider(TILES);
  provider.minZoom = 0;
  provider.maxZoom = light ? 16 : 18;
  const fetchTile = provider.fetchTile.bind(provider);
  provider.fetchTile = (zoom, x, y) => new Promise((resolve, reject) => {
    const image = document.createElement('img');
    image.crossOrigin = 'anonymous';
    image.referrerPolicy = 'strict-origin-when-cross-origin';
    const timer = setTimeout(() => reject(new Error('tile')), 8000);
    image.onload = () => { clearTimeout(timer); resolve(image); };
    image.onerror = () => { clearTimeout(timer); reject(new Error('tile')); };
    image.src = `${TILES}${zoom}/${x}/${y}.png`;
    void fetchTile;
  });
  const map = new MapView(MapView.PLANAR, provider);
  map.scale.set(EARTH, 1, EARTH);
  map.name = 'street-tiles';
  map.frustumCulled = false;
  map.cacheTiles = false;
  map.lod = new NearTiles(provider.maxZoom, light ? 18 : 36);
  map.position.y = 0;
  let seated = false;
  let rich = !light;

  function dress(node) {
    const basic = node.material;
    const image = basic && basic.map && basic.map.image;
    if (!image) return;
    const mode = rich ? 'rich' : 'lite';
    if (node.userData.paint === mode && node.userData.tex === image) return;
    const cells = rich ? 64 : 32;
    let mask;
    try {
      mask = maskFrom(image, cells);
    } catch {
      return;
    }
    const mat = groundMaterial(mask.tex, rich);
    if (basic && basic !== mat) {
      if (basic.map && basic.map !== image) basic.map.dispose?.();
      basic.dispose?.();
    }
    node.material = mat;
    node.userData.paint = mode;
    node.userData.tex = image;
    dropProps(node);
    if (node.level === provider.maxZoom && !node.subdivided) placeTown(node, mask.grid, rich);
  }

  function grade() {
    map.traverse((node) => {
      if (!node.isMesh || node === map) return;
      if (node.userData.props && (node.subdivided || node.level !== provider.maxZoom)) dropProps(node);
      dress(node);
    });
  }

  return {
    map,
    grade,
    shown() {
      let n = 0;
      map.traverse((node) => { if (node.userData && node.userData.paint) n += 1; });
      return n;
    },
    seat(lon, lat) {
      if (seated) return;
      const at = mercator(lon, lat);
      map.position.x = -at.x;
      map.position.z = at.y;
      seated = true;
    },
    set light(next) {
      const want = !next;
      if (want === rich) return;
      rich = want;
      provider.maxZoom = next ? 16 : 18;
      map.lod.maxLevel = provider.maxZoom;
      map.lod.reach = next ? 18 : 36;
      map.traverse((node) => {
        if (!node.isMesh) return;
        dropProps(node);
        node.userData.paint = '';
      });
    },
  };
}
