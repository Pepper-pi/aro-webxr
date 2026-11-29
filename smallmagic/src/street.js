// Painted street ground for the outdoor walk. geo-three (MIT) loads the tiles.
// The pictures come from tile.openstreetmap.org, the standard map, not a satellite.
// They are requested only for the ground under the camera, then graded into cobble and moss.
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
      node.getWorldPosition(spot);
      const span = EARTH / (2 ** node.level);
      const half = span * 0.5 + this.reach;
      const dx = Math.abs(pov.x - spot.x);
      const dz = Math.abs(pov.z - spot.z);
      if (node.level < cap && dx < half && dz < half) node.subdivide();
    });
  }
}

const vert = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragRich = `
  uniform sampler2D map;
  varying vec2 vUv;
  float grain(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  void main() {
    vec3 c = texture2D(map, vUv).rgb;
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    float g = smoothstep(0.01, 0.14, c.g - max(c.r, c.b));
    float water = smoothstep(0.02, 0.16, c.b - max(c.r, c.g));
    vec3 col = vec3(l * 0.92 + 0.1, l * 0.86 + 0.08, l * 0.62 + 0.06);
    col = mix(col, vec3(0.46, 0.66, 0.36) * (0.55 + l), g);
    col = mix(col, vec3(0.36, 0.66, 0.74) * (0.6 + l), water);
    float n = grain(vUv * 20.0);
    col *= 0.94 + n * 0.08;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const fragLite = `
  uniform sampler2D map;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(map, vUv).rgb;
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    float g = smoothstep(0.02, 0.18, c.g - max(c.r, c.b));
    float water = smoothstep(0.03, 0.18, c.b - max(c.r, c.g));
    vec3 col = vec3(0.9, 0.84, 0.7) * (0.82 + l * 0.22);
    col = mix(col, vec3(0.78, 0.88, 0.72), g * 0.35);
    col = mix(col, vec3(0.7, 0.86, 0.88), water * 0.4);
    gl_FragColor = vec4(col, 1.0);
  }
`;

function paintMaterial(rich) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: null } },
    vertexShader: vert,
    fragmentShader: rich ? fragRich : fragLite,
  });
}

export function createStreet(light) {
  const provider = new OpenStreetMapsProvider(TILES);
  provider.minZoom = 0;
  provider.maxZoom = light ? 14 : 17;
  const map = new MapView(MapView.PLANAR, provider);
  map.scale.set(EARTH, 1, EARTH);
  map.name = 'street-tiles';
  map.frustumCulled = false;
  map.cacheTiles = true;
  map.lod = new NearTiles(provider.maxZoom, light ? 24 : 70);
  map.position.y = -0.05;
  let seated = false;
  let rich = !light;

  function dress(node) {
    const basic = node.material;
    const tex = basic && basic.map;
    if (!tex || !tex.image) return;
    if (node.userData.paint === (rich ? 'rich' : 'lite') && node.userData.tex === tex) return;
    const mat = paintMaterial(rich);
    mat.uniforms.map.value = tex;
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = 1;
    mat.polygonOffsetUnits = 1;
    if (basic && basic !== mat && !basic.userData?.kept) basic.dispose?.();
    node.material = mat;
    node.userData.paint = rich ? 'rich' : 'lite';
    node.userData.tex = tex;
  }

  function grade() {
    map.traverse((node) => {
      if (node.isMesh && node !== map) dress(node);
    });
  }

  return {
    map,
    grade,
    shown() {
      let n = 0;
      map.traverse((node) => { if (node.userData && node.userData.tex) n += 1; });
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
      provider.maxZoom = next ? 14 : 17;
      map.lod.maxLevel = provider.maxZoom;
      map.lod.reach = next ? 24 : 70;
      map.traverse((node) => {
        if (node.isMesh) node.userData.paint = '';
      });
    },
  };
}
