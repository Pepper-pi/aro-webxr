// First-pass Luxor rooms. Primitives and flat materials only, so a phone can draw them.
import * as THREE from 'three';

function mat(color, rough = 0.72) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.04 });
}

function label(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const pen = canvas.getContext('2d');
  pen.fillStyle = 'rgba(16, 8, 20, 0.78)';
  pen.fillRect(8, 12, 496, 72);
  pen.fillStyle = '#f6ead0';
  pen.font = '36px Georgia';
  pen.textAlign = 'center';
  pen.fillText(text, 256, 60);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }));
  sprite.scale.set(1.35, 0.26, 1);
  sprite.position.y = 1.85;
  return sprite;
}

function host(tunic, name) {
  const group = new THREE.Group();
  const cloth = mat(tunic, 0.8);
  const skin = mat('#f0c2a0', 0.86);
  const legs = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.4, 4, 8), cloth);
  legs.position.y = 0.42;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.34, 4, 8), cloth);
  torso.position.y = 0.96;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), skin);
  head.position.y = 1.34;
  group.add(legs, torso, head, label(name));
  return group;
}

function lamp(x, z, color = '#ffd39a') {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.1, 6), mat('#2a241c'));
  pole.position.y = 0.55;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color }));
  bulb.position.y = 1.15;
  const glow = new THREE.PointLight(color, 0.6, 4);
  glow.position.y = 1.15;
  group.add(pole, bulb, glow);
  group.position.set(x, 0, z);
  return group;
}

function box(w, h, d, color, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  mesh.position.set(x, y, z);
  return mesh;
}

function shell(floor, wall) {
  const group = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(8, 24), mat(floor, 0.84));
  ground.rotation.x = -Math.PI / 2;
  group.add(ground);
  group.add(box(8, 2.4, 0.12, wall, 0, 1.2, -3.2));
  return group;
}

function bryce() {
  const group = shell('#5a3a28', '#3a2a32');
  group.add(box(2.1, 0.28, 1.15, '#3a2418', -0.4, 0.28, -1.2));
  group.add(box(1.9, 0.16, 1.0, '#cbb59a', -0.4, 0.46, -1.2));
  group.add(box(1.7, 0.08, 0.9, '#6a3048', -0.35, 0.56, -1.15));
  group.add(box(0.42, 0.1, 0.28, '#f3e6d4', -1.05, 0.62, -1.15));
  group.add(box(0.45, 0.4, 0.4, '#2c221c', 1.15, 0.2, -1.3));
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.1, 16), mat('#7a3a48'));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.2, 0.02, 0.4);
  group.add(rug, lamp(1.15, -1.05));
  group.userData.view = { pos: [2.5, 1.6, 3.3], look: [-0.2, 0.6, -0.6] };
  return group;
}

function pepper() {
  const group = shell('#6a4030', '#4a2a38');
  group.add(box(1.9, 0.28, 1.1, '#4a2830', -1.1, 0.28, -1.3));
  group.add(box(1.7, 0.14, 0.95, '#e7c2c8', -1.1, 0.46, -1.3));
  group.add(box(1.5, 0.08, 0.85, '#c46a7a', -1.05, 0.56, -1.25));
  group.add(box(0.7, 0.55, 0.35, '#3a2428', 1.3, 0.28, -0.2));
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.7), new THREE.MeshStandardMaterial({ color: '#d8e4ee', roughness: 0.15, metalness: 0.35 }));
  mirror.position.set(1.3, 1.15, -0.36);
  group.add(mirror, lamp(1.7, -0.5, '#ffc2d0'));
  group.userData.view = { pos: [1.8, 1.5, 3.4], look: [0.2, 1.05, 0.2], pepper: [0.35, 0, 0.7] };
  return group;
}

function station(x, tunic, name, prop) {
  const group = new THREE.Group();
  group.add(box(1.15, 0.9, 0.45, '#2a2430', 0, 0.45, 0));
  const who = host(tunic, name);
  who.position.set(0, 0, -0.55);
  group.add(who, prop);
  group.position.x = x;
  return group;
}

function brain() {
  const group = shell('#241c30', '#1a1424');
  const runner = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 6), mat('#3a3050'));
  runner.rotation.x = -Math.PI / 2;
  runner.position.y = 0.02;
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat('#e8d8c0'));
  bowl.scale.y = 0.55;
  bowl.position.set(0, 0.98, 0.05);
  const apple = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat('#c4473a'));
  apple.position.set(0.22, 1.02, 0.02);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.04), new THREE.MeshBasicMaterial({ color: '#7fd0ff' }));
  screen.position.set(0, 1.15, 0.02);
  const glove = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.16), mat('#f4efe6'));
  glove.position.set(0, 0.98, 0.04);
  group.add(runner);
  group.add(station(-2.3, '#3d6a52', 'Beatrix · health', bowl));
  group.add(apple);
  apple.position.x = -2.08;
  group.add(station(0, '#c47a3a', 'Kitten · games', screen));
  group.add(station(2.3, '#3a5a88', 'Nami · hand', glove));
  group.userData.view = { pos: [0, 1.85, 5.6], look: [0, 1.15, 0] };
  return group;
}

function theater() {
  const group = shell('#1a1420', '#120e16');
  group.add(box(4.2, 0.35, 1.6, '#2a2030', 0, 0.35, -2.1));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshBasicMaterial({ color: '#d8c4ff' }));
  screen.position.set(0, 1.7, -2.7);
  group.add(screen);
  for (let row = 0; row < 3; row += 1) {
    for (let seat = 0; seat < 5; seat += 1) {
      group.add(box(0.42, 0.38, 0.4, row === 1 ? '#6a3040' : '#4a2838', -1.6 + seat * 0.8, 0.2, 0.2 + row * 0.85));
    }
  }
  group.userData.view = { pos: [0.2, 2.3, 6.2], look: [0, 1.4, -1.4] };
  return group;
}

function waterway() {
  const group = new THREE.Group();
  const water = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), new THREE.MeshStandardMaterial({ color: '#163044', roughness: 0.18, metalness: 0.25 }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.05;
  group.add(water);
  group.add(box(3.2, 0.35, 7, '#cbb59a', -3.2, 0.18, 0));
  group.add(box(3.2, 0.35, 7, '#c4ad90', 3.2, 0.18, 0));
  group.add(box(2.4, 0.16, 1.1, '#6a5344', 0, 0.55, 0.2));
  group.add(box(0.08, 0.45, 1.1, '#3a2c24', -1.1, 0.85, 0.2));
  group.add(box(0.08, 0.45, 1.1, '#3a2c24', 1.1, 0.85, 0.2));
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 2.1), mat('#1c140c'));
  hull.position.set(1.15, 0.12, -1.4);
  const prow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 4), mat('#1c140c'));
  prow.rotation.x = Math.PI / 2;
  prow.position.set(1.15, 0.16, -2.55);
  group.add(hull, prow, lamp(-2.4, 1.6, '#ffe0a0'), lamp(2.4, -1.2, '#ffe0a0'));
  group.userData.view = { pos: [4.6, 2.3, 5.2], look: [0.4, 0.4, -0.4] };
  return group;
}

function bar() {
  const group = shell('#2a1c18', '#1a1214');
  group.add(box(3.4, 1.05, 0.55, '#4a3024', 0, 0.52, -1.5));
  group.add(box(3.2, 0.08, 0.35, '#6a4030', 0, 1.08, -1.35));
  for (let i = 0; i < 5; i += 1) {
    const bottle = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.16, 3, 6), mat(i % 2 ? '#6a8a58' : '#c4a15a', 0.4));
    bottle.position.set(-1.2 + i * 0.45, 1.28, -1.55);
    group.add(bottle);
  }
  const tender = host('#6a2430', 'Bartender');
  tender.position.set(0, 0, -2.15);
  group.add(tender);
  [-1.1, 1.15].forEach((x, i) => {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.45, 8), mat('#2a2018'));
    stool.position.set(x, 0.25, -0.55);
    const guest = host(i ? '#2a4060' : '#3a5040', i ? 'Patron' : 'Regular');
    guest.position.set(x, 0, -0.35);
    group.add(stool, guest);
  });
  group.add(lamp(-2.2, -1.6, '#ffb080'));
  group.userData.view = { pos: [0.3, 1.6, 3.6], look: [0, 1.1, -1.2] };
  group.userData.bar = true;
  return group;
}

function carpet() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#3a1424';
  pen.fillRect(0, 0, 128, 128);
  pen.strokeStyle = '#c4a15a';
  pen.lineWidth = 3;
  pen.strokeRect(18, 18, 36, 36);
  pen.strokeRect(74, 74, 36, 36);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88 });
}

function casino() {
  const group = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(8, 28), carpet());
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  [[0, '#6a2438', 2.2], [2.1, '#2a4060', 1.6], [-2.2, '#3a5a30', 1.5]].forEach(([x, color, r]) => {
    const zone = new THREE.Mesh(new THREE.RingGeometry(r - 0.08, r, 28), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    zone.rotation.x = -Math.PI / 2;
    zone.position.set(x, 0.03, 0);
    group.add(zone);
  });
  const cabs = [
    [-2.1, -1.7, '#f0d070', 'Moon Reel'],
    [0, -1.9, '#ffb080', 'Lantern Drop'],
    [2.1, -1.7, '#9fd4ff', 'Star Wheel'],
  ];
  for (const [x, z, color, title] of cabs) {
    const cab = new THREE.Group();
    cab.name = 'luxor-cab';
    cab.userData.cab = title;
    cab.add(box(0.72, 1.45, 0.48, '#161018', 0, 0.72, 0));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), new THREE.MeshBasicMaterial({ color }));
    screen.position.set(0, 1.05, 0.25);
    const marquee = box(0.62, 0.16, 0.12, color, 0, 1.4, 0.16);
    const tag = label(title);
    tag.position.y = 1.9;
    cab.add(screen, marquee, tag);
    cab.position.set(x, 0, z);
    group.add(cab);
  }
  const dealer = host('#6a2430', 'Dealer');
  dealer.position.set(-1.4, 0, 0.4);
  const guest = host('#2a4060', 'Guest');
  guest.position.set(1.6, 0, -0.3);
  group.add(dealer, guest, lamp(0, -2.4, '#ffd39a'));
  group.userData.view = { pos: [0.6, 3.3, 7.4], look: [0, 0.4, 0] };
  return group;
}

export function createLuxorRooms() {
  const root = new THREE.Group();
  root.name = 'luxor-rooms';
  root.visible = false;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(18, 12, 8), new THREE.MeshBasicMaterial({ color: '#140e18', side: THREE.BackSide }));
  root.add(sky);
  const made = {
    "Bryce's Room": bryce(),
    "Pepper's Room": pepper(),
    'Brain Rooms': brain(),
    Theater: theater(),
    Waterway: waterway(),
    Bar: bar(),
    'Casino Floor': casino(),
  };
  for (const [name, group] of Object.entries(made)) {
    group.name = `luxor-room-${name}`;
    group.visible = false;
    root.add(group);
  }
  let current = null;
  return {
    root,
    get name() { return current?.name?.replace('luxor-room-', '') || ''; },
    get casino() { return current },
    show(name) {
      root.visible = true;
      if (current) current.visible = false;
      current = made[name] || null;
      if (current) current.visible = true;
      return current?.userData.view || null;
    },
    hide() {
      root.visible = false;
      if (current) current.visible = false;
      current = null;
    },
  };
}
