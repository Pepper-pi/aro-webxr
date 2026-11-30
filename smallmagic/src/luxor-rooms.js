// Luxor rooms: a few primitives, warm lights, and clothed chibi hosts. Light enough for a phone.
import * as THREE from 'three';

function mat(color, rough = 0.7) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.05 });
}

function glow(color) {
  return new THREE.MeshBasicMaterial({ color });
}

function label(text, y = 1.55) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const pen = canvas.getContext('2d');
  pen.fillStyle = 'rgba(12, 8, 18, 0.82)';
  pen.fillRect(6, 14, 500, 68);
  pen.fillStyle = '#fff6dc';
  pen.font = '34px Georgia';
  pen.textAlign = 'center';
  pen.fillText(text, 256, 58);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }));
  sprite.scale.set(1.2, 0.22, 1);
  sprite.position.y = y;
  return sprite;
}

function box(w, h, d, color, x, y, z, basic = false) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), basic ? glow(color) : mat(color));
  mesh.position.set(x, y, z);
  return mesh;
}

function lights(warm = '#fff0d2') {
  const group = new THREE.Group();
  group.add(new THREE.HemisphereLight('#fff8ee', '#b89878', 0.9));
  const key = new THREE.DirectionalLight(warm, 1.35);
  key.position.set(2.4, 4.4, 2.6);
  const fill = new THREE.DirectionalLight('#ffd8c8', 0.75);
  fill.position.set(-2.6, 2.4, 2.2);
  group.add(key, fill);
  return group;
}

function shell(floor, wall, ceil = '#2a221c') {
  const group = new THREE.Group();
  group.add(box(8.2, 0.1, 7.2, floor, 0, -0.05, 0));
  group.add(box(8.2, 2.7, 0.14, wall, 0, 1.35, -3.5));
  group.add(box(0.14, 2.7, 7.2, wall, -4.05, 1.35, 0));
  group.add(box(0.14, 2.7, 7.2, wall, 4.05, 1.35, 0));
  group.add(box(8.2, 0.1, 7.2, ceil, 0, 2.7, 0));
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.35, 18), mat('#7a3044', 0.9));
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.012;
  group.add(rug, lights());
  return group;
}

function chibi(color, name) {
  const group = new THREE.Group();
  const cloth = mat(color, 0.62);
  const skin = mat('#f3c7a8', 0.82);
  const hair = mat('#3a2a28', 0.7);
  const tunic = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.22, 3, 8), cloth);
  tunic.position.y = 0.46;
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.32, 8), cloth);
  skirt.position.y = 0.28;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), skin);
  head.position.y = 0.92;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), hair);
  cap.scale.set(1, 0.5, 1);
  cap.position.y = 1.06;
  const eye = new THREE.MeshBasicMaterial({ color: '#1c140e' });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eye);
  eyeL.position.set(-0.07, 0.94, 0.19);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.07;
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.02), glow('#c46a6a'));
  mouth.position.set(0, 0.84, 0.2);
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.16, 3, 6), cloth);
  armL.position.set(-0.22, 0.48, 0);
  armL.rotation.z = 0.55;
  const armR = armL.clone();
  armR.position.x = 0.22;
  armR.rotation.z = -0.55;
  group.add(tunic, skirt, head, cap, eyeL, eyeR, mouth, armL, armR);
  if (name) group.add(label(name, 1.48));
  return group;
}

function starWindow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#140c28';
  pen.fillRect(0, 0, 128, 128);
  pen.fillStyle = '#fff4d0';
  for (let i = 0; i < 28; i += 1) {
    const x = (i * 47) % 120 + 4;
    const y = (i * 29) % 110 + 6;
    pen.fillRect(x, y, 2, 2);
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.85), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas) }));
  mesh.position.set(-1.7, 1.55, -3.4);
  return mesh;
}

function bryce() {
  const group = shell('#6a4630', '#4a342c', '#3a2c28');
  group.add(box(2.2, 0.32, 1.25, '#3a2418', -0.7, 0.2, -1.5));
  group.add(box(2.0, 0.16, 1.05, '#e6d2b4', -0.7, 0.42, -1.5));
  group.add(box(1.7, 0.08, 0.9, '#6a3050', -0.6, 0.54, -1.45));
  group.add(box(0.48, 0.1, 0.28, '#f6ead8', -1.4, 0.6, -1.45));
  group.add(box(0.48, 0.42, 0.42, '#2c2218', 0.85, 0.24, -1.7));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), glow('#ffe0a0'));
  bulb.position.set(0.85, 0.85, -1.7);
  const lamp = new THREE.PointLight('#ffe0a0', 1.1, 4.5);
  lamp.position.copy(bulb.position);
  group.add(box(0.05, 0.4, 0.05, '#1c140c', 0.85, 0.62, -1.7), bulb, lamp);
  group.add(starWindow());
  group.add(box(0.7, 0.42, 0.08, '#1a1418', 2.1, 0.7, -1.2));
  group.add(box(0.58, 0.32, 0.04, '#9ec8ff', 2.1, 0.74, -1.14, true));
  group.userData.view = { pos: [1.5, 1.45, 2.15], look: [-0.2, 0.7, -1.2] };
  return group;
}

function stringLights() {
  const group = new THREE.Group();
  for (let i = 0; i < 8; i += 1) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), glow(i % 2 ? '#ffb0c8' : '#ffe6a0'));
    bulb.position.set(-1.6 + i * 0.45, 2.15, -1.2);
    group.add(bulb);
  }
  return group;
}

function pepper() {
  const group = shell('#7a5040', '#5a3844', '#3a2834');
  group.add(box(1.9, 0.3, 1.15, '#4a2830', -1.3, 0.18, -1.6));
  group.add(box(1.7, 0.14, 1.0, '#f0c8d0', -1.3, 0.4, -1.6));
  group.add(box(1.5, 0.08, 0.85, '#d06078', -1.25, 0.5, -1.55));
  group.add(box(0.7, 0.62, 0.36, '#3a2830', 1.5, 0.32, -0.4));
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.7), new THREE.MeshStandardMaterial({ color: '#d5e6f2', roughness: 0.12, metalness: 0.4 }));
  mirror.position.set(1.5, 1.25, -0.56);
  const plant = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 6), mat('#2f6a3a'));
  plant.position.set(2.3, 0.7, 0.6);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.22, 8), mat('#c47a4a'));
  pot.position.set(2.3, 0.14, 0.6);
  const plant2 = plant.clone();
  plant2.position.set(-2.4, 0.55, 0.4);
  const pot2 = pot.clone();
  pot2.position.set(-2.4, 0.12, 0.4);
  group.add(mirror, plant, pot, plant2, pot2, stringLights());
  group.userData.view = { pos: [0.9, 1.4, 2.5], look: [-0.2, 0.95, -0.2], pepper: [-0.15, 0, 0.35] };
  return group;
}

function brain() {
  const group = shell('#2a2438', '#221c30', '#1a1624');
  const bots = [
    [-2.3, '#3d8a5a', 'Beatrix · health', '#7dffb0'],
    [0, '#e08a32', 'Kitten · games', '#ffd0a0'],
    [2.3, '#3a6ab0', 'Nami · hand', '#9fd0ff'],
  ];
  for (const [x, cloth, name, sign] of bots) {
    group.add(box(1.35, 0.95, 0.5, '#2c2636', x, 0.48, -1.15));
    const who = chibi(cloth, name);
    who.position.set(x, 0, -1.85);
    const board = box(0.9, 0.28, 0.04, sign, x, 1.7, -3.4, true);
    const lamp = new THREE.PointLight(sign, 0.7, 3.2);
    lamp.position.set(x, 1.6, -2.4);
    group.add(who, board, lamp);
  }
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mat('#f0e0c8'));
  bowl.scale.y = 0.5;
  bowl.position.set(-2.3, 1.02, -1.05);
  const screen = box(0.4, 0.26, 0.04, '#7fd0ff', 0, 1.15, -0.88, true);
  const glove = box(0.2, 0.08, 0.14, '#f4efe4', 2.3, 1.02, -1.0);
  group.add(bowl, screen, glove);
  group.userData.view = { pos: [0, 1.7, 2.4], look: [0, 1.15, -1.4] };
  return group;
}

function theater() {
  const group = shell('#1c1620', '#241820', '#161018');
  group.add(box(4.4, 0.4, 1.7, '#3a2840', 0, 0.28, -2.15));
  group.add(box(3.3, 0.08, 1.5, '#ffd8a0', 0, 0.5, -2.1, true));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.45), glow('#efe6ff'));
  screen.position.set(0, 1.65, -3.4);
  group.add(screen);
  group.add(box(0.35, 2.2, 0.2, '#6a1830', -1.9, 1.2, -2.6));
  group.add(box(0.35, 2.2, 0.2, '#6a1830', 1.9, 1.2, -2.6));
  const stageLamp = new THREE.PointLight('#ffe6c0', 1.4, 6);
  stageLamp.position.set(0, 2.3, -1.4);
  group.add(stageLamp);
  for (let row = 0; row < 3; row += 1) {
    for (let seat = 0; seat < 5; seat += 1) {
      group.add(box(0.4, 0.36, 0.38, row === 1 ? '#7a2840' : '#4a2434', -1.6 + seat * 0.8, 0.2, 0.15 + row * 0.7));
    }
  }
  group.userData.view = { pos: [0.2, 1.7, 3.1], look: [0, 1.2, -1.6] };
  return group;
}

function waterway() {
  const group = new THREE.Group();
  group.add(lights('#fff0d4'));
  group.add(new THREE.Mesh(new THREE.SphereGeometry(16, 12, 8), new THREE.MeshBasicMaterial({ color: '#241838', side: THREE.BackSide })));
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 8),
    new THREE.MeshStandardMaterial({ color: '#1a4a68', roughness: 0.12, metalness: 0.35, emissive: new THREE.Color('#0c3048'), emissiveIntensity: 0.35 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.02;
  water.name = 'luxor-water';
  group.add(water);
  group.add(box(2.6, 0.55, 8, '#d2c0a4', -2.8, 0.28, 0));
  group.add(box(2.6, 0.55, 8, '#c8b494', 2.8, 0.28, 0));
  group.add(box(2.2, 0.9, 0.35, '#6a5344', -2.8, 1.0, -3.6));
  group.add(box(2.2, 0.9, 0.35, '#6a5344', 2.8, 1.0, -3.6));
  group.add(box(2.6, 0.18, 1.15, '#5a4034', 0, 0.7, 0.2));
  group.add(box(0.1, 0.7, 1.15, '#3a2c24', -1.15, 1.15, 0.2));
  group.add(box(0.1, 0.7, 1.15, '#3a2c24', 1.15, 1.15, 0.2));
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.06, 6, 10, Math.PI), mat('#efe0c4'));
  arch.position.set(0, 1.15, 0.2);
  group.add(arch);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 1.8), mat('#1c140c'));
  hull.position.set(0.85, 0.16, -1.5);
  const prow = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 4), mat('#1c140c'));
  prow.rotation.x = Math.PI / 2;
  prow.position.set(0.85, 0.18, -2.5);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 5), mat('#c4a06a'));
  pole.position.set(1.05, 0.7, -1.3);
  pole.rotation.z = 0.35;
  group.add(hull, prow, pole);
  [-2.2, 2.2].forEach((x, i) => {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), glow('#ffe0a0'));
    bulb.position.set(x, 1.35, i ? -1.4 : 1.2);
    const point = new THREE.PointLight('#ffe0a0', 1.2, 5);
    point.position.copy(bulb.position);
    group.add(box(0.05, 1.1, 0.05, '#24180e', x, 0.75, bulb.position.z), bulb, point);
  });
  group.userData.view = { pos: [3.4, 2.2, 3.6], look: [0.2, 0.5, -0.6] };
  group.userData.water = water;
  return group;
}

function bar() {
  const group = shell('#3a2820', '#2a1c18', '#1c1412');
  group.add(box(3.6, 1.05, 0.6, '#6a4030', 0, 0.55, -1.35));
  group.add(box(3.4, 0.7, 0.08, '#1a120e', 0, 1.7, -3.35));
  for (let i = 0; i < 6; i += 1) {
    const bottle = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.2, 3, 6), mat(i % 2 ? '#6a9a58' : '#e0b45a', 0.28));
    bottle.position.set(-1.25 + i * 0.5, 1.55, -3.2);
    const back = new THREE.PointLight(i % 2 ? '#9dff9a' : '#ffe0a0', 0.25, 1.4);
    back.position.copy(bottle.position);
    group.add(bottle, back);
  }
  const neon = box(1.6, 0.28, 0.06, '#ff5a8a', 0, 2.25, -3.35, true);
  const neonLight = new THREE.PointLight('#ff5a8a', 0.8, 4);
  neonLight.position.set(0, 2.1, -2.4);
  group.add(neon, neonLight);
  const tender = chibi('#8a2438', 'Bartender');
  tender.position.set(0, 0, -2.05);
  group.add(tender);
  [-1.15, 1.15].forEach((x, i) => {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.48, 8), mat('#2a2018'));
    stool.position.set(x, 0.26, -0.45);
    const guest = chibi(i ? '#2a4a78' : '#2a5a40', i ? 'Patron' : 'Regular');
    guest.position.set(x, 0, -0.15);
    group.add(stool, guest);
  });
  group.add(box(1.5, 0.9, 0.7, '#4a2830', -2.5, 0.5, 0.8));
  group.add(box(1.5, 0.35, 0.7, '#6a3840', -2.5, 1.05, 0.8));
  group.userData.view = { pos: [0.2, 1.55, 2.6], look: [0, 1.15, -1.3] };
  group.userData.bar = true;
  return group;
}

function carpet() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#6a2038';
  pen.fillRect(0, 0, 128, 128);
  pen.strokeStyle = '#f0d070';
  pen.lineWidth = 4;
  pen.strokeRect(16, 16, 40, 40);
  pen.strokeRect(72, 72, 40, 40);
  pen.fillStyle = '#ffd98a';
  pen.fillRect(58, 58, 12, 12);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return new THREE.MeshBasicMaterial({ map: tex });
}

function cabinet(x, z, color, title) {
  const group = new THREE.Group();
  group.name = 'luxor-cab';
  group.userData.cab = title;
  group.add(box(0.78, 1.55, 0.5, '#1a1220', 0, 0.78, 0));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.34), glow(color));
  screen.position.set(0, 1.05, 0.26);
  const marquee = box(0.7, 0.18, 0.08, color, 0, 1.5, 0.18, true);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.04), glow('#ffe9a0'));
  slot.position.set(0, 0.42, 0.26);
  const lamp = new THREE.PointLight(color, 0.55, 2.4);
  lamp.position.set(0, 1.2, 0.5);
  group.add(screen, marquee, slot, lamp, label(title, 1.9));
  group.position.set(x, 0, z);
  return group;
}

function casino() {
  const group = new THREE.Group();
  group.add(lights('#fff4e0'));
  const floor = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.08, 7.2), carpet());
  floor.position.y = -0.02;
  group.add(floor);
  group.add(box(8.2, 2.6, 0.12, '#2a1830', 0, 1.3, -3.5));
  group.add(box(0.12, 2.6, 7.2, '#2a1830', -4.05, 1.3, 0));
  group.add(box(0.12, 2.6, 7.2, '#2a1830', 4.05, 1.3, 0));
  group.add(box(8.2, 0.08, 7.2, '#1a1020', 0, 2.6, 0));
  [-2.2, 0, 2.2].forEach((x, i) => {
    const strip = box(0.12, 0.06, 5.4, i === 1 ? '#ffd56a' : '#ff4d8a', x, 2.5, -0.2, true);
    const lamp = new THREE.PointLight(i === 1 ? '#ffd56a' : '#ff4d8a', 0.7, 4.5);
    lamp.position.set(x, 2.3, 0);
    group.add(strip, lamp);
  });
  const chandelier = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), glow('#fff1c4'));
  chandelier.position.set(0, 2.25, 0.4);
  const drop = new THREE.PointLight('#fff1c4', 1.3, 7);
  drop.position.copy(chandelier.position);
  group.add(chandelier, drop);
  [[0, '#ff5a7a', 1.7], [2.2, '#4aa0ff', 1.25], [-2.2, '#46c46a', 1.2]].forEach(([x, color, r]) => {
    const zone = new THREE.Mesh(new THREE.RingGeometry(r - 0.08, r, 28), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    zone.rotation.x = -Math.PI / 2;
    zone.position.set(x, 0.03, 0.3);
    group.add(zone);
  });
  group.add(cabinet(-2.1, -1.6, '#ffd56a', 'Moon Reel'));
  group.add(cabinet(0, -1.85, '#ff9a4a', 'Lantern Drop'));
  group.add(cabinet(2.1, -1.6, '#7fd0ff', 'Star Wheel'));
  const dealer = chibi('#8a2434', 'Dealer');
  dealer.position.set(-1.3, 0, 0.7);
  const guest = chibi('#2a4a78', 'Guest');
  guest.position.set(1.5, 0, 0.5);
  group.add(dealer, guest);
  group.userData.view = { pos: [0.2, 2.15, 3.3], look: [0, 1.0, -0.8] };
  return group;
}

export function createLuxorRooms() {
  const root = new THREE.Group();
  root.name = 'luxor-rooms';
  root.visible = false;
  const made = {
    "Bryce's Room": bryce(),
    "Pepper's Room": pepper(),
    'Brain Rooms': brain(),
    Theater: theater(),
    Waterway: waterway(),
    Bar: bar(),
    'Casino Floor': casino(),
  };
  let water = null;
  for (const [name, group] of Object.entries(made)) {
    group.name = `luxor-room-${name}`;
    group.visible = false;
    root.add(group);
    if (group.userData.water) water = group.userData.water;
  }
  let current = null;
  return {
    root,
    get name() { return current ? current.name.replace('luxor-room-', '') : ''; },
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
    tick(t) {
      if (water) water.position.y = 0.02 + Math.sin(t * 1.6) * 0.015;
    },
  };
}
