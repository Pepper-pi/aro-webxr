// Grab, throw, and smash for a few props. cannon-es (MIT) sleeps the idle bodies.
// @dgreenheck/three-pinata (MIT) pre-fractures the hero props. Characters and story pieces are not broken.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DestructibleMesh, FractureOptions } from '@dgreenheck/three-pinata';

const ROOM = { minX: -4.3, maxX: 4.3, minZ: -5.6, maxZ: 5.1 };

function wood(color, rough = 0.72) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough });
}

function plankMap() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#9a6236';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 5; i++) {
    g.fillStyle = i % 2 ? '#8a552c' : '#c4844c';
    g.fillRect(1, 16 + i * 20, 126, 16);
    g.strokeStyle = '#5c3a22';
    g.strokeRect(1.5, 16.5 + i * 20, 125, 15);
  }
  g.fillStyle = '#3e3934';
  g.fillRect(0, 0, 128, 14);
  g.fillRect(0, 114, 128, 14);
  g.fillStyle = '#6e675e';
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.arc(18 + i * 30, 7, 2.2, 0, Math.PI * 2);
    g.arc(18 + i * 30, 121, 2.2, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

const PLANKS = plankMap();

function put(parts, geo, x, y, z) {
  geo.translate(x, y, z);
  parts.push(geo);
}

function crateGeo() {
  const parts = [];
  const plank = (w, h, d, x, y, z) => put(parts, new THREE.BoxGeometry(w, h, d), x, y, z);
  for (let i = 0; i < 4; i++) {
    const y = -0.24 + i * 0.16;
    plank(0.62, 0.1, 0.04, 0, y, 0.3);
    plank(0.62, 0.1, 0.04, 0, y, -0.3);
    plank(0.04, 0.1, 0.54, 0.3, y, 0);
    plank(0.04, 0.1, 0.54, -0.3, y, 0);
  }
  for (const [x, z] of [[0.3, 0.3], [0.3, -0.3], [-0.3, 0.3], [-0.3, -0.3]]) {
    put(parts, new THREE.BoxGeometry(0.07, 0.66, 0.07), x, 0, z);
  }
  plank(0.66, 0.045, 0.66, 0, 0.18, 0);
  plank(0.66, 0.045, 0.66, 0, -0.22, 0);
  for (let i = 0; i < 4; i++) plank(0.14, 0.03, 0.5, -0.21 + i * 0.14, 0.34, 0);
  return mergeGeometries(parts);
}

function potGeo() {
  const pts = [
    [0.02, 0], [0.12, 0], [0.14, 0.03], [0.1, 0.06], [0.16, 0.16], [0.22, 0.28],
    [0.2, 0.38], [0.14, 0.44], [0.16, 0.48], [0.2, 0.5], [0.2, 0.54], [0.12, 0.54],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, 16);
}

function dummyGeo() {
  const parts = [];
  put(parts, new THREE.BoxGeometry(0.46, 0.06, 0.36), 0, 0.03, 0);
  put(parts, new THREE.CylinderGeometry(0.055, 0.07, 1.15, 8), 0, 0.62, 0);
  put(parts, new THREE.BoxGeometry(0.72, 0.07, 0.07), 0, 1.05, 0);
  put(parts, new THREE.CylinderGeometry(0.16, 0.2, 0.48, 10), 0, 0.78, 0);
  put(parts, new THREE.SphereGeometry(0.16, 10, 8), 0, 1.28, 0);
  return mergeGeometries(parts);
}

function lanternGeo() {
  const pts = [
    [0.02, 0], [0.09, 0], [0.1, 0.04], [0.07, 0.08], [0.11, 0.16], [0.12, 0.28],
    [0.08, 0.36], [0.1, 0.4], [0.06, 0.44], [0.02, 0.52], [0.045, 0.56], [0.02, 0.6],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, 12);
}

export function createSmash({ scene, world, phone, gain }) {
  const phys = new CANNON.World({ gravity: new CANNON.Vec3(0, -12, 0) });
  phys.allowSleep = true;
  phys.solver.iterations = 6;
  const items = [];
  const bits = [];
  const motes = [];
  let light = !!phone;
  let house = null;
  let juice = null;
  const count = phone ? 5 : 9;
  const dustMat = new THREE.PointsMaterial({ color: '#e6d2b4', size: 0.07, transparent: true, depthWrite: false, opacity: 0.85 });
  const sparkMat = new THREE.MeshBasicMaterial({ color: '#ffb15a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

  function visible(obj) {
    let node = obj;
    while (node) {
      if (node.visible === false) return false;
      node = node.parent;
    }
    return true;
  }

  function sit(item) {
    const center = item.offset.clone().applyQuaternion(item.root.quaternion).add(item.root.position);
    item.body.position.set(center.x, center.y, center.z);
    item.body.quaternion.set(item.root.quaternion.x, item.root.quaternion.y, item.root.quaternion.z, item.root.quaternion.w);
  }

  function follow(item) {
    const turned = item.offset.clone().applyQuaternion(new THREE.Quaternion(item.body.quaternion.x, item.body.quaternion.y, item.body.quaternion.z, item.body.quaternion.w));
    item.root.position.set(item.body.position.x - turned.x, item.body.position.y - turned.y, item.body.position.z - turned.z);
    item.root.quaternion.set(item.body.quaternion.x, item.body.quaternion.y, item.body.quaternion.z, item.body.quaternion.w);
  }

  function floorOf(item, x, z) {
    return item.hub ? 0 : world.ground(x, z);
  }

  function land(body, halfY, floor) {
    const minY = floor + halfY;
    if (body.position.y >= minY) return null;
    const falling = -body.velocity.y;
    body.position.y = minY;
    if (body.velocity.y < 0) body.velocity.y *= -0.16;
    body.angularVelocity.x *= 0.84;
    body.angularVelocity.z *= 0.84;
    if (falling > 3.4) return 'hard';
    if (falling > 1.15) return 'thud';
    return null;
  }

  function keepInRoom(body) {
    if (body.position.x < ROOM.minX || body.position.x > ROOM.maxX) {
      body.position.x = THREE.MathUtils.clamp(body.position.x, ROOM.minX, ROOM.maxX);
      body.velocity.x *= -0.35;
    }
    if (body.position.z < ROOM.minZ || body.position.z > ROOM.maxZ) {
      body.position.z = THREE.MathUtils.clamp(body.position.z, ROOM.minZ, ROOM.maxZ);
      body.velocity.z *= -0.35;
    }
  }

  function bodyFor(pos, half, mass, frozen) {
    const body = new CANNON.Body({
      mass: frozen ? 0 : mass,
      shape: new CANNON.Box(new CANNON.Vec3(Math.max(0.06, half.x), Math.max(0.06, half.y), Math.max(0.06, half.z))),
      allowSleep: true,
      sleepSpeedLimit: 0.22,
      sleepTimeLimit: 0.4,
      linearDamping: 0.14,
      angularDamping: 0.38,
    });
    body.position.set(pos.x, pos.y, pos.z);
    body.sleep();
    phys.addBody(body);
    return body;
  }

  function wakeMass(item) {
    if (!item || item.broken) return;
    if (item.body.mass === 0) {
      item.body.mass = item.mass;
      item.body.updateMassProperties();
    }
    item.body.wakeUp();
  }

  function measure(root) {
    if (root.geometry) {
      root.geometry.computeBoundingBox();
      const box = root.geometry.boundingBox;
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const half = new THREE.Vector3(Math.max(0.12, size.x * 0.5), Math.max(0.12, size.y * 0.5), Math.max(0.12, size.z * 0.5));
      const world = center.clone();
      let node = root;
      while (node) {
        world.applyQuaternion(node.quaternion);
        world.add(node.position);
        node = node.parent;
      }
      return { offset: center, half, center: world };
    }
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    const at = new THREE.Vector3();
    root.getWorldPosition(at);
    const size = box.getSize(new THREE.Vector3());
    return {
      offset: center.sub(at),
      half: new THREE.Vector3(Math.max(0.12, size.x * 0.5), Math.max(0.12, size.y * 0.5), Math.max(0.12, size.z * 0.5)),
      center,
    };
  }

  function prebreak(mesh) {
    try {
      const frags = mesh.fracture(new FractureOptions({
        fractureMethod: 'simple',
        fragmentCount: count,
        fracturePlanes: { x: true, y: true, z: true },
        seed: 7,
      }));
      for (const frag of frags) {
        frag.visible = false;
        frag.castShadow = true;
        frag.userData.local = frag.position.clone();
        frag.userData.localQ = frag.quaternion.clone();
        if (Array.isArray(frag.material)) frag.material = frag.material.map((m) => m.clone());
        else if (frag.material) frag.material = frag.material.clone();
      }
      return frags;
    } catch {
      return [];
    }
  }

  function addBreakable(spec) {
    const outer = spec.outer;
    const inner = spec.inner;
    const mesh = new DestructibleMesh(spec.geometry, outer, inner);
    mesh.name = spec.id;
    mesh.castShadow = true;
    mesh.position.set(spec.x, 0, spec.z);
    spec.parent.add(mesh);
    mesh.updateMatrixWorld(true);
    const gy = spec.hub ? 0 : world.ground(spec.x, spec.z);
    const box = new THREE.Box3().setFromObject(mesh);
    const half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
    mesh.position.y = gy + half.y;
    if (spec.bloom) mesh.userData.bloom = true;
    const frags = prebreak(mesh);
    const measured = measure(mesh);
    const body = bodyFor(measured.center, measured.half, spec.mass, !!spec.hub);
    const item = {
      id: spec.id, kind: spec.kind || 'crate', root: mesh, body, mass: spec.mass, offset: measured.offset, half: measured.half,
      hub: !!spec.hub, breakable: frags.length > 1, frags, broken: false, held: false, drop: spec.drop || 0, trail: [],
    };
    items.push(item);
    if (house) house.addProp({ id: spec.id, root: mesh, verb: 'Throw' });
    return item;
  }

  function spawnMeadow() {
    const parent = world.root;
    const row = [
      { id: 'meadow-crate', kind: 'crate', geometry: crateGeo(), outer: new THREE.MeshStandardMaterial({ map: PLANKS, roughness: 0.78 }), inner: wood('#e7c79a', 0.55), x: -1.15, z: 31.7, mass: 2.4, drop: 3 },
      { id: 'meadow-pot', kind: 'pot', geometry: potGeo(), outer: new THREE.MeshStandardMaterial({ color: '#c4513e', roughness: 0.28, metalness: 0.08 }), inner: wood('#f0d2b4', 0.45), x: 1.45, z: 31.15, mass: 1.3, drop: 4 },
      { id: 'meadow-dummy', kind: 'dummy', geometry: dummyGeo(), outer: wood('#d2b56a', 0.9), inner: wood('#8a6238', 0.7), x: 3.15, z: 31.55, mass: 3.4, drop: 2 },
      { id: 'meadow-lantern', kind: 'lantern', geometry: lanternGeo(), outer: new THREE.MeshStandardMaterial({ color: '#f3d7a4', emissive: '#ff9a3a', emissiveIntensity: 0.55, roughness: 0.28, metalness: 0.35 }), inner: wood('#6a4a2c', 0.5), x: 4.7, z: 30.85, mass: 0.7, bloom: true, drop: 2 },
    ];
    for (const spec of row) addBreakable({ ...spec, parent, hub: false });
  }

  function mountHub(hub) {
    const row = [
      { id: 'hub-crate', kind: 'crate', geometry: crateGeo(), outer: new THREE.MeshStandardMaterial({ map: PLANKS, roughness: 0.78 }), inner: wood('#e7c79a', 0.55), x: 1.15, z: 4.35, mass: 2.4, drop: 3 },
      { id: 'hub-pot', kind: 'pot', geometry: potGeo(), outer: new THREE.MeshStandardMaterial({ color: '#c4513e', roughness: 0.28, metalness: 0.08 }), inner: wood('#f0d2b4', 0.45), x: 2.15, z: 4.15, mass: 1.3, drop: 4 },
    ];
    for (const spec of row) addBreakable({ ...spec, parent: hub, hub: true });
  }

  function adopt(root, hub = true) {
    if (items.some((item) => item.root === root)) return;
    const measured = measure(root);
    const body = bodyFor(measured.center, measured.half, 7, true);
    items.push({
      id: root.userData.houseId || root.name, root, body, mass: 7, offset: measured.offset, half: measured.half,
      hub, breakable: false, frags: [], broken: false, held: false, drop: 0, trail: [],
    });
  }

  function find(root) {
    return items.find((item) => item.root === root);
  }

  function hold(root) {
    const item = find(root);
    if (!item || item.broken) return;
    item.held = true;
    item.body.velocity.set(0, 0, 0);
    item.body.angularVelocity.set(0, 0, 0);
    item.body.sleep();
  }

  function toss(root, vel) {
    const item = find(root);
    if (!item || item.broken) return;
    item.held = false;
    item.root.updateMatrixWorld(true);
    wakeMass(item);
    sit(item);
    const floor = floorOf(item, item.body.position.x, item.body.position.z);
    if (item.body.position.y < floor + item.half.y + 0.08) item.body.position.y = floor + item.half.y + 0.2;
    item.air = true;
    item.body.velocity.set(vel.x, vel.y, vel.z);
    item.body.angularVelocity.set((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 7);
    item.body.wakeUp();
  }

  function coin(at) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.025, 12),
      new THREE.MeshStandardMaterial({ color: '#f0d56a', metalness: 0.45, roughness: 0.35 }),
    );
    mesh.position.copy(at);
    mesh.position.y += 0.4;
    scene.add(mesh);
    bits.push({ mesh, body: null, age: 0, coin: true, half: new THREE.Vector3(), hub: false });
  }

  function puff(at, tint, n) {
    const countN = light ? Math.min(6, n) : n;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(countN * 3);
    const vel = [];
    for (let i = 0; i < countN; i++) {
      pos[i * 3] = at.x;
      pos[i * 3 + 1] = at.y + 0.05;
      pos[i * 3 + 2] = at.z;
      vel.push(new THREE.Vector3((Math.random() - 0.5) * 1.8, 0.4 + Math.random() * 1.1, (Math.random() - 0.5) * 1.8));
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = dustMat.clone();
    mat.color.set(tint);
    const points = new THREE.Points(geo, mat);
    scene.add(points);
    motes.push({ points, vel, age: 0, life: 0.45 });
  }

  function splinters(at, kind, fire) {
    if (light) return;
    const parent = scene;
    const n = kind === 'pot' ? 5 : 6;
    const color = kind === 'pot' ? '#e7b89a' : kind === 'lantern' ? '#f3e2b8' : '#c48a52';
    for (let i = 0; i < n; i++) {
      const mesh = new THREE.Mesh(
        kind === 'pot' ? new THREE.TetrahedronGeometry(0.035 + Math.random() * 0.03) : new THREE.BoxGeometry(0.05, 0.012, 0.018),
        new THREE.MeshStandardMaterial({ color, roughness: 0.6 }),
      );
      mesh.position.copy(at);
      parent.add(mesh);
      const away = new THREE.Vector3(Math.random() - 0.5, 0.35 + Math.random() * 0.5, Math.random() - 0.5).normalize();
      motes.push({
        mesh, age: 0, life: 0.55,
        vel: away.multiplyScalar(2.4 + Math.random() * 1.6),
        spin: new THREE.Vector3(Math.random() * 8, Math.random() * 6, Math.random() * 8),
      });
    }
    if (!fire) return;
    const flash = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), sparkMat.clone());
    flash.position.copy(at);
    flash.position.y += 0.2;
    parent.add(flash);
    motes.push({ mesh: flash, age: 0, life: 0.16, flash: true, vel: new THREE.Vector3(0, 0.4, 0), spin: new THREE.Vector3() });
  }

  function ghost(item) {
    if (light || !item.trail || item.trail.length > 4) return;
    const mat = new THREE.MeshBasicMaterial({ color: item.kind === 'pot' ? '#c4513e' : item.kind === 'lantern' ? '#f3d7a4' : '#c49a5a', transparent: true, opacity: 0.35, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), mat);
    mesh.position.copy(item.root.position);
    mesh.scale.set(Math.max(0.4, item.half.x * 2.2), Math.max(0.3, item.half.y * 0.7), Math.max(0.4, item.half.z * 2.2));
    scene.add(mesh);
    item.trail.push(mesh);
    motes.push({ mesh, age: 0, life: 0.28, trail: true, vel: new THREE.Vector3(), spin: new THREE.Vector3() });
  }

  function shatter(item, push, kind) {
    if (!item.breakable || item.broken) return;
    item.broken = true;
    item.held = false;
    item.root.visible = false;
    phys.removeBody(item.body);
    const use = item.frags.slice(0, light ? 5 : item.frags.length);
    const parent = item.root.parent || scene;
    const origin = new THREE.Vector3();
    item.root.getWorldPosition(origin);
    for (const frag of use) {
      frag.position.copy(frag.userData.local).applyQuaternion(item.root.quaternion).add(item.root.position);
      frag.quaternion.copy(item.root.quaternion).multiply(frag.userData.localQ);
      frag.visible = true;
      parent.add(frag);
      const measured = measure(frag);
      const body = bodyFor(measured.center, measured.half, 0.35, false);
      const away = frag.position.clone().sub(origin);
      if (away.lengthSq() < 1e-4) away.set(Math.random() - 0.5, 0.45, Math.random() - 0.5);
      away.normalize();
      body.velocity.set(away.x * 6.2 + (push.x || 0), 3.4 + Math.random() * 2.1, away.z * 6.2 + (push.z || 0));
      body.angularVelocity.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 16);
      body.wakeUp();
      bits.push({ mesh: frag, body, age: 0, half: measured.half, hub: item.hub, offset: measured.offset, thud: false });
    }
    puff(origin, item.kind === 'pot' ? '#e4c2a4' : '#d7c4a4', light ? 8 : 18);
    splinters(origin, item.kind, kind === 'fire');
    juice = kind === 'fire' ? 'fire' : 'break';
    if (item.drop && gain) {
      gain(item.drop);
      coin(origin);
    }
  }

  function strike(marks) {
    if (!marks) return;
    for (const mark of marks) {
      if (!mark || (mark.d || 0) < 8) {
        if (mark && (mark.kx || mark.kz)) shove(mark);
        continue;
      }
      for (const item of items) {
        if (item.broken || item.held || !item.breakable || !visible(item.root)) continue;
        const p = new THREE.Vector3();
        item.root.getWorldPosition(p);
        const dx = p.x - mark.x;
        const dz = p.z - mark.z;
        const reach = (mark.r || 1) + 0.85;
        if (dx * dx + dz * dz > reach * reach) continue;
        shatter(item, { x: mark.kx || 0, z: mark.kz || 0 }, mark.k);
      }
    }
  }

  function shove(mark) {
    for (const item of items) {
      if (item.broken || item.held || !visible(item.root)) continue;
      const p = new THREE.Vector3();
      item.root.getWorldPosition(p);
      const dx = p.x - mark.x;
      const dz = p.z - mark.z;
      if (dx * dx + dz * dz > ((mark.r || 1) + 0.6) ** 2) continue;
      wakeMass(item);
      item.body.velocity.x += mark.kx || 0;
      item.body.velocity.z += mark.kz || 0;
      item.body.velocity.y += 0.6;
    }
  }

  function hit(id, push = {}) {
    const item = items.find((row) => row.id === id);
    if (item) shatter(item, { x: push.kx || push.x || 0, z: push.kz || push.z || 0 }, push.k);
  }

  spawnMeadow();

  return {
    mountHub,
    adopt,
    hold,
    toss,
    strike,
    hit,
    at(id) {
      const item = items.find((row) => row.id === id);
      if (!item) return null;
      const p = new THREE.Vector3();
      item.root.getWorldPosition(p);
      return { x: p.x, y: p.y, z: p.z };
    },
    takeJuice() { const k = juice; juice = null; return k; },
    set light(v) { light = !!v; },
    bind(next) { house = next; for (const item of items) if (item.breakable) house.addProp({ id: item.id, root: item.root, verb: 'Throw' }); },
    roots() { return items.filter((item) => item.breakable).map((item) => item.root); },
    ids() { return items.map((item) => item.id); },
    update(dt) {
      const step = Math.min(0.05, Math.max(0.001, dt || 0.016));
      phys.step(1 / 60, step, 2);
      for (const item of items) {
        if (item.broken || item.held) continue;
        if (!visible(item.root)) { item.body.sleep(); continue; }
        if (item.hub) keepInRoom(item.body);
        const floor = floorOf(item, item.body.position.x, item.body.position.z);
        const hitGround = land(item.body, item.half.y, floor);
        follow(item);
        const speed = item.body.velocity.length();
        if (speed > 2.4) ghost(item);
        if (item.body.position.y > floor + item.half.y + 0.3) item.air = true;
        if (hitGround === 'hard' && item.breakable && item.air) shatter(item, { x: item.body.velocity.x, z: item.body.velocity.z });
        else if (hitGround) {
          const at = new THREE.Vector3();
          item.root.getWorldPosition(at);
          at.y = floor + 0.05;
          puff(at, '#e6d7c4', light ? 5 : 10);
        }
      }
      for (let i = bits.length - 1; i >= 0; i--) {
        const bit = bits[i];
        bit.age += step;
        if (bit.coin) {
          bit.mesh.position.y += step * 0.7;
          bit.mesh.rotation.y += step * 4;
          const fade = Math.max(0, 1 - bit.age / 1.3);
          bit.mesh.material.transparent = true;
          bit.mesh.material.opacity = fade;
          if (bit.age > 1.3) { scene.remove(bit.mesh); bits.splice(i, 1); }
          continue;
        }
        if (bit.hub) keepInRoom(bit.body);
        const settled = land(bit.body, bit.half.y, bit.hub ? 0 : world.ground(bit.body.position.x, bit.body.position.z));
        if (settled === 'thud' && !bit.thud) {
          bit.thud = true;
          puff(new THREE.Vector3(bit.body.position.x, bit.body.position.y - bit.half.y, bit.body.position.z), '#e6d7c4', 4);
        }
        const turned = bit.offset.clone().applyQuaternion(new THREE.Quaternion(bit.body.quaternion.x, bit.body.quaternion.y, bit.body.quaternion.z, bit.body.quaternion.w));
        bit.mesh.position.set(bit.body.position.x - turned.x, bit.body.position.y - turned.y, bit.body.position.z - turned.z);
        bit.mesh.quaternion.set(bit.body.quaternion.x, bit.body.quaternion.y, bit.body.quaternion.z, bit.body.quaternion.w);
        if (bit.age > 2.6) {
          const fade = Math.max(0, 1 - (bit.age - 2.6) / 1.5);
          const mats = [].concat(bit.mesh.material || []);
          for (const mat of mats) { mat.transparent = true; mat.opacity = fade; }
        }
        if (bit.age > 4.2) {
          phys.removeBody(bit.body);
          bit.mesh.parent?.remove(bit.mesh);
          bits.splice(i, 1);
        }
      }
      for (let i = motes.length - 1; i >= 0; i--) {
        const mote = motes[i];
        mote.age += step;
        const k = Math.max(0, 1 - mote.age / mote.life);
        if (mote.points) {
          const attr = mote.points.geometry.attributes.position;
          for (let n = 0; n < mote.vel.length; n++) {
            mote.vel[n].y -= step * 2.2;
            attr.setXYZ(n, attr.getX(n) + mote.vel[n].x * step, attr.getY(n) + mote.vel[n].y * step, attr.getZ(n) + mote.vel[n].z * step);
          }
          attr.needsUpdate = true;
          mote.points.material.opacity = 0.85 * k;
          if (mote.age > mote.life) { scene.remove(mote.points); mote.points.geometry.dispose(); motes.splice(i, 1); }
          continue;
        }
        mote.vel.y -= step * (mote.flash ? 0 : 4);
        mote.mesh.position.addScaledVector(mote.vel, step);
        mote.mesh.rotateX(mote.spin.x * step);
        mote.mesh.rotateY(mote.spin.y * step);
        if (mote.flash) mote.mesh.scale.setScalar(1 + mote.age * 8);
        if (mote.mesh.material) mote.mesh.material.opacity = (mote.trail ? 0.35 : 0.9) * k;
        if (mote.age > mote.life) {
          mote.mesh.parent?.remove(mote.mesh);
          if (mote.trail) {
            for (const item of items) {
              const at = item.trail.indexOf(mote.mesh);
              if (at >= 0) item.trail.splice(at, 1);
            }
          }
          motes.splice(i, 1);
        }
      }
    },
  };
}
