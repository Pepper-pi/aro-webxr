// Outdoor GPS grind. locar (MIT) anchors the nodes. @turf/distance (MIT) is the meter readout.
// Real GPS and device tilt start only from the Enable Outdoor GPS tap, so a phone
// does not ask on load. Simulate Walk uses locar.fakeGps along the Seaside prom.
import * as THREE from 'three';
import { flowWater, makeSky, makeWater, paintSky, paintWater } from './atmosphere.js';
import { SUN } from './air.js';

const townOn = typeof location !== 'undefined' && new URLSearchParams(location.search).get('town') === '1';
import { DeviceOrientationControls, LocAR } from 'locar';
import { distance } from '@turf/distance';
import { createStreet } from './street.js';

const KEY = 'aro-wild';
const WINDOW = 72 * 60 * 60 * 1000;
const COIN_RANGE = 35;
const TAG_RANGE = 40;
const PROM = { lon: -123.9298, lat: 45.9934 };
const BEARING = 8 * Math.PI / 180;

const NODES = [
  { id: 'coin-dune', kind: 'coin', name: 'Dune cache', north: 38, east: 11, coins: 24, timber: 2, shards: 1 },
  { id: 'supply-drift', kind: 'supply', name: 'Drift timber', north: 44, east: -9, coins: 6, timber: 8, shards: 4 },
  { id: 'hex-lush', kind: 'hex', tier: 1, name: 'Lush Patch', north: 22, east: 0, hex: 'meadow' },
  { id: 'hex-relic', kind: 'hex', tier: 2, name: 'Relic Shrine', north: 50, east: 7, hex: 'moss' },
  { id: 'hex-myth', kind: 'hex', tier: 3, name: 'Mythic Oasis', north: 66, east: -5, hex: 'shore' },
];

const FARM = {
  1: { coins: 28, timber: 4, shards: 1, xp: 12 },
  2: { coins: 64, timber: 10, shards: 4, xp: 24 },
  3: { coins: 140, timber: 22, shards: 10, xp: 40 },
};

function blankWallet() {
  return { coins: 0, timber: 0, shards: 0, tagged: [] };
}
function loadWallet() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || '');
    if (!data || typeof data !== 'object') return blankWallet();
    data.coins = Number(data.coins) || 0;
    data.timber = Number(data.timber) || 0;
    data.shards = Number(data.shards) || 0;
    data.tagged = Array.isArray(data.tagged) ? data.tagged : [];
    return data;
  } catch {
    return blankWallet();
  }
}
function saveWallet(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode */ }
}

function shift(north, east) {
  const lat = PROM.lat + north / 111320;
  const lon = PROM.lon + east / (111320 * Math.cos(PROM.lat * Math.PI / 180));
  return { lon, lat };
}
function along(dist, side = 0) {
  const north = dist * Math.cos(BEARING) - side * Math.sin(BEARING);
  const east = dist * Math.sin(BEARING) + side * Math.cos(BEARING);
  return shift(north, east);
}

function labelSprite(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  if (townOn) {
    sprite.scale.set(2.2, 0.55, 1);
    sprite.position.y = 1.55;
    sprite.visible = false;
  } else {
    sprite.scale.set(9.5, 2.35, 1);
    sprite.position.y = 3.2;
  }
  sprite.userData.canvas = canvas;
  sprite.userData.tex = tex;
  sprite.userData.last = '';
  paintLabel(sprite, text);
  return sprite;
}
function paintLabel(sprite, text) {
  if (sprite.userData.last === text) return;
  sprite.userData.last = text;
  const canvas = sprite.userData.canvas;
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, canvas.width, canvas.height);
  if (townOn) {
    g.fillStyle = '#fff4df';
    g.beginPath();
    g.roundRect(28, 28, 456, 76, 22);
    g.fill();
    g.strokeStyle = '#c4a574';
    g.lineWidth = 6;
    g.stroke();
    g.fillStyle = '#3a2a18';
  } else {
    g.fillStyle = 'rgba(20, 16, 28, 0.78)';
    g.fillRect(16, 24, 480, 80);
    g.fillStyle = '#fff6dc';
  }
  g.font = 'bold 36px Georgia, serif';
  g.textAlign = 'center';
  g.fillText(text, 256, townOn ? 78 : 76);
  sprite.userData.tex.needsUpdate = true;
}

function beacon(tier) {
  const g = new THREE.Group();
  const color = tier === 3 ? '#f0d060' : tier === 2 ? '#d7a15a' : '#7dcc6a';
  if (!townOn) {
    const scale = tier === 3 ? 2.05 : tier === 2 ? 1.45 : 1;
    const height = tier === 3 ? 6.4 : tier === 2 ? 4.1 : 2.4;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08 * scale, 0.16 * scale, height, 8),
      new THREE.MeshBasicMaterial({ color: '#f4efe4' }),
    );
    stem.position.y = height * 0.5;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.42 * scale, 16, 12),
      new THREE.MeshBasicMaterial({ color }),
    );
    bulb.position.y = height + 0.2;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.72 * scale, 0.045 * scale, 8, 20),
      new THREE.MeshBasicMaterial({ color: tier === 3 ? '#9ee7ff' : '#fff6dc' }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.15;
    g.add(stem, bulb, ring);
    return g;
  }
  const colorTown = tier === 3 ? '#f0d060' : tier === 2 ? '#e7a15a' : '#7dcc6a';
  const size = tier === 3 ? 0.36 : tier === 2 ? 0.28 : 0.22;
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(size),
    new THREE.MeshBasicMaterial({ color: colorTown, transparent: true, opacity: 0.92 }),
  );
  crystal.position.y = 0.72 + size;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.55 + size, 0.035, 8, 24),
    new THREE.MeshBasicMaterial({ color: '#fff1c9' }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.04;
  g.add(crystal, ring);
  return g;
}
function cacheMesh(kind) {
  const g = new THREE.Group();
  if (kind === 'coin') {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 20), new THREE.MeshBasicMaterial({ color: '#e7c56a' }));
    disc.position.y = 0.7;
    const pile = disc.clone();
    pile.position.y = 0.86;
    pile.scale.setScalar(0.72);
    g.add(disc, pile);
  } else {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.7), new THREE.MeshBasicMaterial({ color: '#8a5a32' }));
    box.position.y = 0.4;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.08, 0.74), new THREE.MeshBasicMaterial({ color: '#c4a574' }));
    band.position.y = 0.55;
    g.add(box, band);
  }
  return g;
}

function meadowSky() {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: {
      uNow: { value: 0 },
      uSun: { value: SUN.clone() },
      uZenith: { value: new THREE.Color('#2f79e6') },
      uHorizon: { value: new THREE.Color('#b9e2ff') },
      uCloud: { value: new THREE.Color('#fffaf0').multiplyScalar(1.45) },
      uCloudMid: { value: new THREE.Color('#f6e4ee') },
      uCloudShade: { value: new THREE.Color('#9fb4ea') },
      uNight: { value: 0 },
    },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec3 vDir; uniform float uNow; uniform float uNight; uniform vec3 uSun; uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uCloud; uniform vec3 uCloudMid; uniform vec3 uCloudShade;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
      float cloud(vec3 d) {
        vec2 p = d.xz / (d.y + 0.2) * 1.35 + vec2(uNow * 0.006, 0.0);
        float m = fbm(p * 0.9 + 3.0) + 0.22 * fbm(p * 3.3);
        return smoothstep(0.6, 0.76, m) * smoothstep(0.0, 0.07, d.y);
      }
      void main() {
        vec3 d = normalize(vDir);
        float up = clamp(d.y, 0.0, 1.0), toSun = max(dot(d, uSun), 0.0);
        vec3 col = mix(uHorizon, uZenith, pow(up, 0.55));
        col = mix(col, vec3(1.0, 0.93, 0.8), pow(toSun, 6.0) * 0.5);
        col += vec3(1.0, 0.9, 0.7) * (pow(toSun, 900.0) * 30.0 + pow(toSun, 60.0) * 0.5);
        float c = cloud(d);
        if (c > 0.0) {
          vec3 toS = normalize(uSun - d * dot(uSun, d));
          float c2 = cloud(normalize(d + toS * 0.045)), c3 = cloud(normalize(d - vec3(0.0, 0.05, 0.0)));
          float light = clamp((c - c2) * 2.2 + 0.55, 0.0, 1.0), under = clamp((c3 - c) * 1.5 + 0.2, 0.0, 1.0);
          vec3 cc = mix(uCloudShade, uCloudMid, smoothstep(0.15, 0.5, light));
          cc = mix(cc, uCloud, smoothstep(0.5, 0.85, light));
          cc = mix(cc, uCloudShade * 0.9, under * 0.5);
          col = mix(col, cc, c * 0.96);
        }
        if (uNight > 0.5) {
          col = mix(uHorizon, uZenith, pow(up, 0.45));
          float star = step(0.996, h2(floor(d.xy * 220.0 + d.zx * 90.0)));
          col += vec3(0.9, 0.93, 1.0) * star * smoothstep(0.02, 0.2, up);
          float band = exp(-pow((d.y - 0.42 - d.x * 0.22) * 5.5, 2.0));
          col += vec3(0.55, 0.28, 0.85) * band * 0.85 * smoothstep(0.05, 0.25, up);
          col += vec3(0.35, 0.45, 0.95) * band * 0.35 * fbm(d.xz * 3.0 + 2.0);
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  sky.name = 'meadow-sky';
  return sky;
}

export function createOutdoor(scene, renderer, zones, hexes, lightOf, phoneHint = false) {
  const outdoorScene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(58, 1, 0.1, 800);
  cam.rotation.set(townOn ? -0.22 : -0.04, townOn ? 0.15 : 0.5, 0);
  outdoorScene.add(cam);
  const promSky = townOn ? meadowSky() : makeSky(160);
  cam.add(promSky);
  outdoorScene.fog = null;
  let hemi = null;
  let sunLight = null;
  let street = null;
  let sea;
  if (townOn) {
    hemi = new THREE.HemisphereLight('#b9e2ff', '#3d6a32', 0.9);
    sunLight = new THREE.DirectionalLight('#ffd7a4', 1.25);
    sunLight.position.copy(SUN).multiplyScalar(30);
    outdoorScene.add(hemi, sunLight);
    street = createStreet(!!phoneHint);
    outdoorScene.add(street.map);
    sea = street.water;
  } else {
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(16, 28),
      new THREE.MeshBasicMaterial({ color: '#e4d2a4' }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.35;
    cam.add(ground);
    sea = makeWater(200, 460, false);
    sea.position.set(-78, -1.05, 0);
    outdoorScene.add(sea);
  }

  const locar = new LocAR(outdoorScene, cam, { gpsMinDistance: 0, gpsMinAccuracy: 30 });
  locar.on('gpserror', () => {
    const read = document.getElementById('wildRead');
    if (read) read.textContent = 'GPS needs another tap outdoors';
  });

  let wallet = loadWallet();
  if (!wallet.stipend) {
    if (wallet.coins < 15) {
      wallet.coins += 24;
      wallet.timber += 8;
    }
    wallet.stipend = true;
    saveWallet(wallet);
  }
  let open = false;
  let walking = false;
  let gpsLive = false;
  let walked = 0;
  let side = 0;
  let here = { ...PROM };
  let orientation = null;
  let spawned = false;
  const nodes = [];
  let tagTarget = null;
  let pose = null;

  const bar = document.getElementById('wildBar');
  const gpsBtn = document.getElementById('wildGps');
  const walkBtn = document.getElementById('wildWalk');
  const backBtn = document.getElementById('wildBack');
  const tagBtn = document.getElementById('wildTag');
  const walletEl = document.getElementById('wildWallet');
  const readEl = document.getElementById('wildRead');
  const board = document.getElementById('wildBoard');
  const queue = document.getElementById('wildQueue');
  const credit = document.getElementById('wildCredit');

  function toast(text) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.hidden = false;
    el.textContent = text;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.hidden = true; }, 2200);
  }
  function persist() {
    const now = Date.now();
    wallet.tagged = wallet.tagged.filter((tag) => tag.until > now);
    saveWallet(wallet);
    paintWallet();
    paintBoard();
  }
  function paintWallet() {
    if (!walletEl) return;
    walletEl.textContent = `${wallet.coins} coins · ${wallet.timber} timber · ${wallet.shards} shards`;
  }
function hoursLeft(until) {
  const h = Math.max(1, Math.ceil((until - Date.now()) / 3600000));
  return `${h}h`;
}
  function paintBoard() {
    if (!queue) return;
    const now = Date.now();
    const live = wallet.tagged.filter((tag) => tag.until > now);
    if (!live.length) {
      queue.innerHTML = '<p>No tagged hexes yet. Walk one in, then bring it home.</p>';
      return;
    }
    queue.innerHTML = live.map((tag) => {
      const roman = tag.tier === 3 ? 'III' : tag.tier === 2 ? 'II' : 'I';
      return `<button type="button" data-farm="${tag.id}">${tag.name} · Tier ${roman} · ${hoursLeft(tag.until)} left<br>Enter &amp; Farm from Home</button>`;
    }).join('');
  }
  function paintChrome() {
    const hub = zones.name === 'hub';
    const meadow = zones.name === 'meadow' && !zones.atLake;
    if (bar) bar.hidden = !(open || meadow);
    if (backBtn) backBtn.hidden = !open;
    if (walkBtn) {
      walkBtn.classList.toggle('on', walking);
      walkBtn.textContent = walking ? 'Walking the Prom' : 'Simulate Walk';
    }
    if (gpsBtn) gpsBtn.classList.toggle('on', gpsLive);
    if (readEl) readEl.hidden = !open;
    if (credit) credit.hidden = !(open && townOn);
    if (walletEl) walletEl.hidden = !(hub || open);
    if (board) board.hidden = !hub;
    if (tagBtn) tagBtn.hidden = !(open && tagTarget);
    const quest = document.getElementById('quest');
    const way = document.getElementById('wayfinder');
    if (quest) quest.style.visibility = open ? 'hidden' : '';
    if (way && open) way.hidden = true;
    paintWallet();
  }

  function spawn() {
    if (spawned) return;
    locar.fakeGps(PROM.lon, PROM.lat, 4, 8);
    for (const spec of NODES) {
      const at = along(spec.north, spec.east);
      const root = new THREE.Group();
      root.name = spec.id;
      root.add(spec.kind === 'hex' ? beacon(spec.tier) : cacheMesh(spec.kind));
      const sprite = labelSprite(spec.name);
      if (spec.kind === 'hex') sprite.position.y = townOn ? (spec.tier === 3 ? 1.85 : 1.55) : (spec.tier === 3 ? 8.2 : spec.tier === 2 ? 5.6 : 3.6);
      root.add(sprite);
      locar.add(root, at.lon, at.lat, 0);
      nodes.push({ ...spec, ...at, root, sprite, taken: false });
    }
    spawned = true;
    here = { ...PROM };
  }

  function metersTo(node) {
    return distance([here.lon, here.lat], [node.lon, node.lat], { units: 'meters' });
  }

  function collect(node) {
    node.taken = true;
    node.root.visible = false;
    wallet.coins += node.coins || 0;
    wallet.timber += node.timber || 0;
    wallet.shards += node.shards || 0;
    persist();
    toast(`${node.name} · +${node.coins || 0} coins`);
  }

  function tag(node) {
    if (!node || node.kind !== 'hex') return false;
    const now = Date.now();
    if (wallet.tagged.some((item) => item.id === node.id && item.until > now)) {
      toast(`${node.name} is already queued at home`);
      return true;
    }
    wallet.tagged.push({
      id: node.id,
      name: node.name,
      tier: node.tier,
      hex: node.hex,
      at: now,
      until: now + WINDOW,
    });
    persist();
    toast(`${node.name} tagged for the home portal`);
    return true;
  }

  function enableGps() {
    if (!orientation) {
      orientation = new DeviceOrientationControls(cam, { enablePermissionDialog: false, smoothingFactor: 0.22 });
      orientation.on('deviceorientationerror', () => {
        if (readEl && open) readEl.textContent = 'Tilt stayed off. The prom walk still runs.';
      });
    }
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then((state) => {
        if (state === 'granted') orientation.connect();
      }).catch(() => {});
    } else {
      try { orientation.connect(); } catch { /* a desktop has no tilt */ }
    }
    locar.startGps().catch(() => {});
    gpsLive = true;
    open = true;
    walking = false;
    spawn();
    if (readEl) readEl.textContent = 'Outdoor GPS · waiting for a fix';
    paintChrome();
  }

  function simulate() {
    open = true;
    walking = true;
    gpsLive = false;
    walked = 0;
    side = 0;
    spawn();
    locar.fakeGps(PROM.lon, PROM.lat, 4, 8);
    here = { ...PROM };
    if (readEl) readEl.textContent = 'Simulate Walk · Seaside Prom';
    paintChrome();
  }

  function close() {
    open = false;
    walking = false;
    if (tagBtn) tagBtn.hidden = true;
    paintChrome();
  }

  function farm(id) {
    const now = Date.now();
    const tagItem = wallet.tagged.find((item) => item.id === id && item.until > now);
    if (!tagItem) return;
    const pay = FARM[tagItem.tier] || FARM[1];
    wallet.coins += pay.coins;
    wallet.timber += pay.timber;
    wallet.shards += pay.shards;
    wallet.tagged = wallet.tagged.filter((item) => item.id !== id);
    persist();
    close();
    zones.enter('meadow');
    const hex = hexes.list.find((item) => item.id === tagItem.hex);
    if (hex) {
      hexes.grant(hex.id, pay.xp);
      hexes.enter(hex);
    }
    toast(`${tagItem.name} farmed · +${pay.coins} coins`);
  }

  gpsBtn?.addEventListener('pointerup', (e) => {
    enableGps();
    e.preventDefault();
    e.stopPropagation();
  });
  walkBtn?.addEventListener('pointerup', (e) => {
    if (walking) close();
    else simulate();
    e.preventDefault();
    e.stopPropagation();
  });
  backBtn?.addEventListener('pointerup', (e) => {
    close();
    e.preventDefault();
    e.stopPropagation();
  });
  tagBtn?.addEventListener('pointerup', (e) => {
    if (tagTarget) tag(tagTarget);
    e.preventDefault();
    e.stopPropagation();
  });
  queue?.addEventListener('pointerup', (e) => {
    const btn = e.target.closest('[data-farm]');
    if (!btn) return;
    farm(btn.dataset.farm);
    e.preventDefault();
    e.stopPropagation();
  });

  locar.on('gpsupdate', (ev) => {
    here = { lon: ev.position.coords.longitude, lat: ev.position.coords.latitude };
    if (street) street.seat(here.lon, here.lat);
    if (gpsLive && readEl && open) {
      readEl.textContent = `Outdoor GPS · ${here.lat.toFixed(4)}, ${here.lon.toFixed(4)}`;
    }
  });

  function update(dt, move) {
    paintChrome();
    if (!open) return;
    if (street) {
      street.light = !!(lightOf && lightOf());
      street.grade();
    }
    if (walking) {
      let step = 1.15 * dt;
      const push = move || { x: 0, y: 0 };
      if (push.x || push.y) {
        step += push.y * 3.2 * dt;
        side += push.x * 2.4 * dt;
      }
      walked = Math.max(0, walked + step);
      const at = along(walked, side);
      locar.fakeGps(at.lon, at.lat, 4, 8);
      if (readEl) readEl.textContent = `Simulate Walk · Seaside Prom · ${Math.round(walked)} m`;
    }
    if (pose) {
      cam.position.set(pose.eye[0], pose.eye[1], pose.eye[2]);
      cam.lookAt(pose.at[0], pose.at[1], pose.at[2]);
    } else if (orientation && gpsLive) orientation.update();
    else cam.rotation.set(townOn ? -0.22 : -0.04, townOn ? 0.15 : 0.5, 0);
    const mood = zones.dusk ? 'dusk' : 'day';
    if (townOn) {
      const skyU = promSky.material.uniforms;
      skyU.uNow.value += dt;
      skyU.uSun.value.copy(SUN);
      skyU.uNight.value = zones.dusk ? 1 : 0;
      skyU.uZenith.value.set(zones.dusk ? '#050814' : '#2f79e6');
      skyU.uHorizon.value.set(zones.dusk ? '#1c1038' : '#b9e2ff');
      if (hemi) hemi.intensity = zones.dusk ? 0.35 : 0.9;
      if (sunLight) {
        sunLight.intensity = zones.dusk ? 0.45 : 1.25;
        sunLight.color.set(zones.dusk ? '#ff8a45' : '#ffd7a4');
      }
      if (street) street.dusk = zones.dusk;
    } else paintSky(promSky, mood);
    paintWater(sea, mood);
    if (promSky.material.uniforms.time) promSky.material.uniforms.time.value += dt;
    flowWater(sea, dt);
    tagTarget = null;
    let nearest = Infinity;
    for (const node of nodes) {
      if (node.taken) continue;
      const meters = metersTo(node);
      const near = `${node.name} · ${Math.max(1, Math.round(meters))} m`;
      paintLabel(node.sprite, near);
      if (townOn) {
        const camD = cam.position.distanceTo(node.root.position);
        node.sprite.visible = meters < 16 || camD < 9;
      }
      if ((node.kind === 'coin' || node.kind === 'supply') && meters <= COIN_RANGE) collect(node);
      if (node.kind === 'hex' && meters <= TAG_RANGE && meters < nearest && !wallet.tagged.some((item) => item.id === node.id && item.until > Date.now())) {
        nearest = meters;
        tagTarget = node;
      }
    }
    if (tagBtn) {
      tagBtn.hidden = !tagTarget;
      if (tagTarget) tagBtn.textContent = `Tag ${tagTarget.name} for Home Portal`;
    }
  }

  function fit() {
    const canvas = renderer.domElement;
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    if (cam.aspect !== w / Math.max(1, h)) {
      cam.aspect = w / Math.max(1, h);
      cam.updateProjectionMatrix();
    }
  }

  function render() {
    fit();
    renderer.setRenderTarget(null);
    renderer.autoClear = true;
    renderer.setClearColor(townOn ? (zones.dusk ? '#1c1038' : '#b9e2ff') : '#9ec8ea', 1);
    renderer.clear(true, true, true);
    renderer.render(outdoorScene, cam);
  }

  paintBoard();
  paintChrome();

  return {
    get open() { return open; },
    get wallet() { return wallet; },
    get scene() { return outdoorScene; },
    get camera() { return cam; },
    tiles() { return street ? street.shown() : 0; },
    get dressed() { return street ? street.dressed : true; },
    get town() { return townOn; },
    update,
    fit,
    render,
    simulate,
    look(eye, at) { pose = eye && at ? { eye, at } : null; },
    enableGps,
    close,
    tag,
    farm,
    spend(coins, timber) {
      if (wallet.coins < coins || wallet.timber < timber) return false;
      wallet.coins -= coins;
      wallet.timber -= timber;
      persist();
      return true;
    },
    gain(coins) {
      wallet.coins += Math.max(0, coins | 0);
      persist();
    },
  };
}
