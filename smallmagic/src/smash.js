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

function crateGeo() {
  return new THREE.BoxGeometry(0.62, 0.62, 0.62);
}

function potGeo() {
  return new THREE.CylinderGeometry(0.2, 0.15, 0.42, 12);
}

function lanternGeo() {
  const box = new THREE.BoxGeometry(0.22, 0.3, 0.22);
  const cap = new THREE.ConeGeometry(0.16, 0.1, 8);
  cap.translate(0, 0.2, 0);
  return mergeGeometries([box, cap]);
}

function dummyGeo() {
  const parts = [];
  const put = (geo, x, y, z) => { geo.translate(x, y, z); parts.push(geo); };
  put(new THREE.BoxGeometry(0.5, 0.08, 0.38), 0, 0.04, 0);
  put(new THREE.CylinderGeometry(0.07, 0.09, 0.86, 7), 0, 0.5, 0);
  put(new THREE.BoxGeometry(0.42, 0.56, 0.24), 0, 1.12, 0);
  put(new THREE.BoxGeometry(0.26, 0.26, 0.26), 0, 1.56, 0);
  return mergeGeometries(parts);
}

export function createSmash({ scene, world, phone, gain }) {
  const phys = new CANNON.World({ gravity: new CANNON.Vec3(0, -12, 0) });
  phys.allowSleep = true;
  phys.solver.iterations = 6;
  const items = [];
  const bits = [];
  let light = !!phone;
  let house = null;
  const count = phone ? 5 : 9;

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
    if (body.position.y >= minY) return false;
    const hard = body.velocity.y < -3.4;
    body.position.y = minY;
    if (body.velocity.y < 0) body.velocity.y *= -0.16;
    body.angularVelocity.x *= 0.84;
    body.angularVelocity.z *= 0.84;
    return hard;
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
      id: spec.id, root: mesh, body, mass: spec.mass, offset: measured.offset, half: measured.half,
      hub: !!spec.hub, breakable: frags.length > 1, frags, broken: false, held: false, drop: spec.drop || 0,
    };
    items.push(item);
    if (house) house.addProp({ id: spec.id, root: mesh, verb: 'Throw' });
    return item;
  }

  function spawnMeadow() {
    const parent = world.root;
    const row = [
      { id: 'meadow-crate', geometry: crateGeo(), outer: wood('#a56b3c'), inner: wood('#e2c08a', 0.55), x: 2.35, z: 33.1, mass: 2.2, drop: 3 },
      { id: 'meadow-pot', geometry: potGeo(), outer: wood('#c4543c', 0.48), inner: wood('#6e2c22', 0.6), x: 3.15, z: 32.15, mass: 1.4, drop: 4 },
      { id: 'meadow-dummy', geometry: dummyGeo(), outer: wood('#c9ad72', 0.66), inner: wood('#8d6a3e', 0.7), x: 1.55, z: 31.35, mass: 3.2, drop: 2 },
      { id: 'meadow-lantern', geometry: lanternGeo(), outer: new THREE.MeshStandardMaterial({ color: '#f0c56a', emissive: '#ffb24a', emissiveIntensity: 0.85, roughness: 0.4 }), inner: wood('#8a5a28'), x: 2.85, z: 30.55, mass: 0.8, bloom: true, drop: 2 },
    ];
    for (const spec of row) addBreakable({ ...spec, parent, hub: false });
  }

  function mountHub(hub) {
    const row = [
      { id: 'hub-crate', geometry: crateGeo(), outer: wood('#8d5a34'), inner: wood('#d7b07a', 0.55), x: 1.15, z: 4.35, mass: 2.2, drop: 3 },
      { id: 'hub-pot', geometry: potGeo(), outer: wood('#b44938', 0.5), inner: wood('#6a2e24', 0.6), x: 2.05, z: 4.15, mass: 1.4, drop: 4 },
    ];
    for (const spec of row) addBreakable({ ...spec, parent: hub, hub: true });
  }

  function adopt(root, hub = true) {
    if (items.some((item) => item.root === root)) return;
    const measured = measure(root);
    const body = bodyFor(measured.center, measured.half, 7, true);
    items.push({
      id: root.userData.houseId || root.name, root, body, mass: 7, offset: measured.offset, half: measured.half,
      hub, breakable: false, frags: [], broken: false, held: false, drop: 0,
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

  function shatter(item, push) {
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
      if (away.lengthSq() < 1e-4) away.set(Math.random() - 0.5, 0.4, Math.random() - 0.5);
      away.normalize();
      body.velocity.set(away.x * 3.4 + (push.x || 0), 2.6 + Math.random() * 1.8, away.z * 3.4 + (push.z || 0));
      body.angularVelocity.set((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 10);
      body.wakeUp();
      bits.push({ mesh: frag, body, age: 0, half: measured.half, hub: item.hub, offset: measured.offset });
    }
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
        shatter(item, { x: mark.kx || 0, z: mark.kz || 0 });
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
    if (item) shatter(item, { x: push.kx || push.x || 0, z: push.kz || push.z || 0 });
  }

  spawnMeadow();

  return {
    mountHub,
    adopt,
    hold,
    toss,
    strike,
    hit,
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
        const hard = land(item.body, item.half.y, floor);
        follow(item);
        if (hard && item.breakable) shatter(item, { x: item.body.velocity.x, z: item.body.velocity.z });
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
        land(bit.body, bit.half.y, bit.hub ? 0 : world.ground(bit.body.position.x, bit.body.position.z));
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
    },
  };
}
