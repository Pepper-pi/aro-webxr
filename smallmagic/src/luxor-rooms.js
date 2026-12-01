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

function trim(w, h, d, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: '#e2b34a', metalness: 1, roughness: 0.28 }),
  );
  mesh.userData.surface = 'gold';
  mesh.position.set(x, y, z);
  return mesh;
}

function shell(floor, wall, ceil = '#2a221c', floorRole = 'tile') {
  const group = new THREE.Group();
  const slab = box(8.2, 0.1, 7.2, floor, 0, -0.05, 0);
  slab.userData.surface = floorRole;
  group.add(slab);
  group.add(box(8.2, 2.7, 0.14, wall, 0, 1.35, -3.5));
  group.add(box(0.14, 2.7, 7.2, wall, -4.05, 1.35, 0));
  group.add(box(0.14, 2.7, 7.2, wall, 4.05, 1.35, 0));
  group.add(box(8.2, 0.1, 7.2, ceil, 0, 2.7, 0));
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.35, 18), mat('#7a3044', 0.9));
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.012;
  rug.userData.surface = 'velvet';
  rug.userData.tint = '#7a3044';
  group.add(rug, lights());
  return group;
}

function limb(radius, length, material, x, y, z, lean) {
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 3, 6), material);
  mesh.position.set(x, y, z);
  mesh.rotation.z = lean;
  return mesh;
}

function chibi(color, name, look = 'dress') {
  const group = new THREE.Group();
  const cloth = mat(color, 0.62);
  const skin = mat('#f3c7a8', 0.82);
  const hairMat = mat(look === 'suit' ? '#241c18' : look === 'vest' ? '#5a3828' : '#7a3a32', 0.68);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.09, 8), skin);
  neck.position.y = 0.76;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), skin);
  head.position.y = 0.96;
  const hair = [];
  if (look === 'suit') {
    const crop = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), hairMat);
    crop.scale.set(1.15, 0.42, 1.05);
    crop.position.set(0, 1.08, -0.02);
    hair.push(crop);
  } else if (look === 'vest') {
    const bob = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), hairMat);
    bob.scale.set(1.08, 0.72, 1.02);
    bob.position.set(0, 1.0, -0.01);
    hair.push(bob);
  } else {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), hairMat);
    cap.scale.set(1.08, 0.55, 1.05);
    cap.position.set(0, 1.08, -0.01);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), hairMat);
    bun.position.set(0.08, 1.18, -0.05);
    hair.push(cap, bun);
  }
  const body = [];
  if (look === 'suit') {
    const pants = mat('#1c2430', 0.7);
    body.push(limb(0.055, 0.2, pants, -0.07, 0.26, 0, 0), limb(0.055, 0.2, pants, 0.07, 0.26, 0, 0));
    const jacket = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.18, 3, 8), cloth);
    jacket.position.y = 0.52;
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.02), glow('#f0d070'));
    tie.position.set(0, 0.56, 0.12);
    body.push(jacket, tie);
  } else if (look === 'vest') {
    body.push(limb(0.1, 0.16, mat('#242a36', 0.72), 0, 0.26, 0, 0));
    const shirt = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.14, 3, 8), mat('#f4efe6', 0.74));
    shirt.position.y = 0.5;
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.1), cloth);
    vest.position.set(0, 0.5, 0.03);
    body.push(shirt, vest);
  } else {
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.36, 10), cloth);
    skirt.position.y = 0.28;
    const bodice = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.12, 3, 8), cloth);
    bodice.position.y = 0.52;
    body.push(skirt, bodice);
  }
  const eye = new THREE.MeshBasicMaterial({ color: '#1c140e' });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eye);
  eyeL.position.set(-0.065, 0.98, 0.16);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.065;
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.02), glow('#c46a6a'));
  mouth.position.set(0, 0.88, 0.17);
  const arms = [-1, 1].map((side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.15, 0.58, 0);
    arm.rotation.z = side * -0.35;
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.08, 3, 6), cloth);
    upper.position.y = -0.07;
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.07, 3, 6), skin);
    fore.position.y = -0.16;
    const hand = new THREE.Group();
    hand.position.y = -0.22;
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.026, 0.016), skin);
    palm.position.y = -0.008;
    const fingers = [0, 1, 2, 3].map((i) => {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.028, 2, 5), skin);
      finger.position.set((i - 1.5) * 0.014, -0.042, 0.004);
      return finger;
    });
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.02, 2, 5), skin);
    thumb.position.set(side * -0.024, -0.004, 0.01);
    thumb.rotation.z = side * 1.05;
    thumb.rotation.x = 0.35;
    hand.add(palm, thumb, ...fingers);
    arm.add(upper, fore, hand);
    return arm;
  });
  group.add(neck, head, ...hair, ...body, eyeL, eyeR, mouth, ...arms);
  if (name) group.add(label(name, 1.42));
  return group;
}

function wallPanels(group, tint = '#5a2840') {
  const panels = [
    [6.6, 2.05, 0, 1.25, -3.4, 0],
    [6.4, 2.05, -3.95, 1.25, 0, Math.PI / 2],
    [6.4, 2.05, 3.95, 1.25, 0, -Math.PI / 2],
  ];
  for (const [w, h, x, y, z, yaw] of panels) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(tint, 0.84));
    panel.position.set(x, y, z);
    panel.rotation.y = yaw;
    panel.userData.surface = 'velvet';
    panel.userData.tint = tint;
    group.add(panel);
    const frame = [
      [w + 0.08, 0.045, 0.04, 0, h / 2],
      [w + 0.08, 0.045, 0.04, 0, -h / 2],
      [0.045, h, 0.04, -w / 2, 0],
      [0.045, h, 0.04, w / 2, 0],
    ];
    for (const [fw, fh, fd, fx, fy] of frame) {
      const bar = trim(fw, fh, fd, 0, 0, 0);
      bar.position.set(fx, fy, 0.03);
      panel.add(bar);
    }
  }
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

function bed(blanket) {
  const group = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.16, 1.2), mat('#3a2418'));
  frame.position.y = 0.12;
  const mattress = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), mat('#ead6bc', 0.85));
  mattress.scale.set(1.7, 0.28, 0.95);
  mattress.position.y = 0.32;
  const pillow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mat('#f7efe4', 0.8));
  pillow.scale.set(1.5, 0.55, 0.85);
  pillow.position.set(-0.72, 0.46, 0);
  const cover = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), mat(blanket, 0.82));
  cover.scale.set(1.25, 0.2, 0.78);
  cover.position.set(0.2, 0.42, 0);
  group.add(frame, mattress, pillow, cover);
  return group;
}

function bryce() {
  const group = shell('#6a4630', '#4a342c', '#3a2c28');
  wallPanels(group, '#5a3040');
  const sleep = bed('#6a3050');
  sleep.userData.kit = 'kenney-bed';
  sleep.traverse((obj) => { if (obj.isMesh) obj.userData.standIn = true; });
  sleep.position.set(-0.7, 0, -1.5);
  group.add(sleep);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.42, 10), mat('#2c2218'));
  stand.position.set(0.85, 0.24, -1.7);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), mat('#1c140c'));
  pole.position.set(0.85, 0.62, -1.7);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), glow('#ffe0a0'));
  bulb.position.set(0.85, 0.88, -1.7);
  const lamp = new THREE.PointLight('#ffe0a0', 1.1, 4.5);
  lamp.position.copy(bulb.position);
  group.add(stand, pole, bulb, lamp);
  const night = starWindow();
  night.position.set(0.4, 1.45, -3.28);
  night.scale.set(1.5, 1.15, 1);
  group.add(night);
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
  wallPanels(group, '#6a3050');
  const night = starWindow();
  night.position.set(-1.15, 1.45, -3.28);
  group.add(night);
  const sleep = bed('#d06078');
  sleep.userData.kit = 'kaykit-bed';
  sleep.traverse((obj) => { if (obj.isMesh) obj.userData.standIn = true; });
  sleep.position.set(-1.3, 0, -1.6);
  group.add(sleep);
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
  group.userData.view = { pos: [0.4, 1.55, 2.35], look: [-1.1, 0.55, -1.3], pepper: [0.7, 0, 0.9] };
  return group;
}

function hostLine(who, line) {
  who.userData.hostLine = line;
  who.traverse((obj) => { obj.userData.hostLine = line; });
  return who;
}

function brain() {
  const group = shell('#2a2438', '#221c30', '#1a1624', 'marble');
  const bots = [
    [-2.2, '#3d8a5a', 'Beatrix', '#3dff8a', 'Beatrix: The tea is warm, and the fruit is cut.', 'beatrix'],
    [0, '#e08a32', 'Kitten', '#ff9a3a', 'Kitten: One more round. I saved your place.', 'kitten'],
    [2.2, '#3a6ab0', 'Nami', '#4aa0ff', 'Nami: The map says the canal is clear.', 'nami'],
  ];
  for (const [x, cloth, name, sign, hello, kind] of bots) {
    const barTop = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.62, 12), mat('#2a2634'));
    barTop.position.set(x, 0.32, -1.15);
    barTop.userData.surface = 'marble';
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 12), glow(sign));
    lip.position.set(x, 0.64, -1.15);
    const who = hostLine(chibi(cloth, name, kind === 'kitten' ? 'vest' : kind === 'nami' ? 'suit' : 'dress'), hello);
    who.position.set(x, 0.15, -1.7);
    const board = box(1.05, 0.22, 0.05, sign, x, 1.85, -3.38, true);
    const lamp = new THREE.PointLight(sign, 0.85, 3.4);
    lamp.position.set(x, 1.55, -2.2);
    group.add(barTop, lip, who, board, lamp, trim(1.15, 0.03, 0.03, x, 1.72, -3.36));
    if (kind === 'beatrix') {
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat('#f3e2c4'));
      bowl.scale.y = 0.45;
      bowl.position.set(x - 0.22, 0.74, -1.05);
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), mat('#c4473a'));
      fruit.position.set(x - 0.18, 0.82, -1.02);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.07, 8), mat('#efe8dc'));
      cup.position.set(x + 0.22, 0.72, -1.02);
      group.add(bowl, fruit, cup);
    } else if (kind === 'kitten') {
      const console = box(0.16, 0.04, 0.1, '#7fd0ff', x + 0.18, 0.78, -1.45, true);
      group.add(console);
    } else {
      const compass = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 6, 12), glow('#d8ecff'));
      compass.rotation.x = -Math.PI / 2;
      compass.position.set(x + 0.16, 0.72, -1.05);
      const map = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.16), mat('#e7d7b0'));
      map.rotation.x = -Math.PI / 2;
      map.position.set(x - 0.12, 0.7, -1.02);
      group.add(compass, map);
    }
  }
  group.userData.view = { pos: [0, 1.45, 1.7], look: [0, 1.05, -1.4] };
  return group;
}

function theater() {
  const group = shell('#1c1620', '#241820', '#161018');
  group.add(box(4.4, 0.4, 1.7, '#3a2840', 0, 0.28, -2.15));
  group.add(box(3.3, 0.08, 1.5, '#ffd8a0', 0, 0.5, -2.1, true));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.45), new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 vUv;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 col = mix(vec3(0.04, 0.03, 0.1), vec3(0.16, 0.08, 0.24), vUv.y);
        float star = step(0.993, h(floor(vUv * 36.0)));
        col += vec3(0.95, 0.9, 0.75) * star * 0.55;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  screen.position.set(0, 1.65, -3.4);
  group.add(screen);
  const curtainL = box(1.35, 2.15, 0.08, '#7a1830', -0.2, 1.35, -2.55);
  const curtainR = box(1.35, 2.15, 0.08, '#7a1830', 0.2, 1.35, -2.55);
  curtainL.userData.surface = 'velvet';
  curtainL.userData.tint = '#6a1830';
  curtainR.userData.surface = 'velvet';
  curtainR.userData.tint = '#6a1830';
  const spot = new THREE.Mesh(
    new THREE.ConeGeometry(0.85, 1.7, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: '#ffc48a', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }),
  );
  spot.position.set(0, 1.85, -2.05);
  spot.rotation.x = Math.PI;
  const stageLamp = new THREE.SpotLight('#ffc48a', 8, 7, 0.38, 0.35);
  stageLamp.position.set(0, 2.55, -1.2);
  stageLamp.target.position.set(0, 1.1, -2.05);
  group.add(curtainL, curtainR, spot, stageLamp, stageLamp.target);
  group.userData.curtains = [curtainL, curtainR];
  for (let row = 0; row < 3; row += 1) {
    for (let seat = 0; seat < 5; seat += 1) {
      const color = row === 1 ? '#7a2840' : '#4a2434';
      const chair = new THREE.Group();
      const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(color, 0.72));
      cushion.scale.set(1.2, 0.42, 0.9);
      cushion.position.y = 0.2;
      cushion.userData.surface = 'velvet';
      cushion.userData.tint = color;
      const back = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mat(color, 0.72));
      back.userData.surface = 'velvet';
      back.userData.tint = color;
      back.scale.set(1.15, 0.75, 0.32);
      back.position.set(0, 0.38, -0.08);
      chair.add(cushion, back);
      chair.position.set(-1.6 + seat * 0.8, 0, 0.15 + row * 0.7);
      group.add(chair);
    }
  }
  group.userData.view = { pos: [0.15, 1.7, 2.8], look: [0, 1.25, -1.8], pepper: [0, 0.55, -2.05] };
  return group;
}

function waterMat() {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vH;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.z += sin(p.x * 2.4 + uTime * 1.5) * 0.045 + sin(p.y * 3.2 - uTime) * 0.03;
        vH = p.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vH;
      void main() {
        vec2 uv = vUv * 5.0 + vec2(uTime * 0.07, uTime * 0.03);
        float rip = sin(uv.x * 9.0 + uTime) * sin(uv.y * 7.0 - uTime * 0.8);
        vec3 col = mix(vec3(0.04, 0.16, 0.3), vec3(0.2, 0.5, 0.58), rip * 0.5 + 0.5);
        col += vec3(1.0, 0.86, 0.55) * smoothstep(0.25, 0.75, rip) * 0.35;
        col += vec3(0.7, 0.85, 1.0) * vH * 2.0;
        gl_FragColor = vec4(col, 0.94);
      }
    `,
  });
}

function facade(x, z, yaw) {
  const group = new THREE.Group();
  group.add(box(1.7, 2.3, 0.28, '#6a5044', 0, 1.25, 0));
  group.add(box(1.7, 0.28, 0.32, '#8a6854', 0, 2.35, 0));
  for (let i = 0; i < 3; i += 1) {
    const win = box(0.26, 0.34, 0.04, '#ffe4a8', -0.42 + i * 0.42, 1.45, 0.16, true);
    const glowL = new THREE.PointLight('#ffe4a8', 0.25, 1.6);
    glowL.position.set(-0.42 + i * 0.42, 1.45, 0.35);
    group.add(win, glowL);
  }
  group.position.set(x, 0, z);
  group.rotation.y = yaw;
  return group;
}

function waterway() {
  const group = new THREE.Group();
  group.add(lights('#fff0d4'));
  const sky = new THREE.Mesh(new THREE.SphereGeometry(18, 16, 10), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec3 vP;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        float up = clamp(normalize(vP).y * 0.5 + 0.5, 0.0, 1.0);
        vec3 horizon = vec3(0.96, 0.48, 0.24);
        vec3 zenith = vec3(0.16, 0.12, 0.34);
        vec3 col = mix(horizon, zenith, pow(up, 0.55));
        col = mix(col, vec3(0.98, 0.74, 0.46), smoothstep(0.02, 0.28, normalize(vP).y) * (1.0 - up));
        float star = smoothstep(0.993, 0.999, h(floor(normalize(vP).xy * 36.0))) * smoothstep(0.55, 0.85, up);
        col += vec3(1.0, 0.92, 0.8) * star * 0.22;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  group.add(sky);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 9, 24, 40), waterMat());
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.08;
  water.name = 'luxor-water';
  group.add(water);
  for (let i = 0; i < 4; i += 1) {
    const brick = i % 2 ? '#8a5a48' : '#6e6a62';
    const stone = i % 2 ? '#6e6a62' : '#8a5a48';
    group.add(box(0.42, 0.16, 8.4, brick, -1.35, 0.08 + i * 0.16, 0));
    group.add(box(0.42, 0.16, 8.4, stone, 1.35, 0.08 + i * 0.16, 0));
  }
  group.add(box(2.2, 0.12, 8.6, '#d8c6aa', -2.5, 0.72, 0));
  group.add(box(2.2, 0.12, 8.6, '#d2c0a4', 2.5, 0.72, 0));
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 1.05), mat('#6a5344'));
  deck.position.set(0, 0.95, 0.15);
  const railL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 6), mat('#efe0c4'));
  railL.rotation.z = Math.PI / 2;
  railL.position.set(0, 1.25, -0.3);
  const railR = railL.clone();
  railR.position.z = 0.6;
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.07, 8, 14, Math.PI), mat('#f3e6c8'));
  arch.position.set(0, 1.05, 0.15);
  group.add(deck, railL, railR, arch);
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), mat('#0c0a0e'));
  hull.userData.standIn = true;
  hull.scale.set(0.5, 0.2, 2.35);
  const prow = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 8), mat('#0c0a0e'));
  prow.userData.standIn = true;
  prow.rotation.x = -Math.PI / 2;
  prow.rotation.z = 0.55;
  prow.position.set(0, 0.22, 1.35);
  const stern = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 8), mat('#0c0a0e'));
  stern.userData.standIn = true;
  stern.rotation.x = Math.PI / 2;
  stern.rotation.z = -0.4;
  stern.position.set(0, 0.18, -1.25);
  const seat = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), mat('#7a2438', 0.8));
  seat.scale.set(1.2, 0.35, 0.7);
  seat.position.set(0, 0.16, -0.2);
  const pilot = chibi('#c4473a', '', 'vest');
  pilot.scale.setScalar(0.72);
  pilot.position.set(0, 0.32, 0.2);
  pilot.add(box(0.32, 0.05, 0.06, '#f6ead0', 0, 0.52, 0.14, true));
  const stripe = document.createElement('canvas');
  stripe.width = 8;
  stripe.height = 64;
  const pen = stripe.getContext('2d');
  for (let i = 0; i < 8; i += 1) {
    pen.fillStyle = i % 2 ? '#c4473a' : '#f6ead0';
    pen.fillRect(0, i * 8, 8, 8);
  }
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 1.7, 6),
    new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(stripe), roughness: 0.45 }),
  );
  pole.position.set(0.05, 0.15, 0.42);
  pole.rotation.x = 1.05;
  pilot.add(pole);
  const gunwaleL = box(0.04, 0.04, 2.3, '#f0d070', -0.22, 0.16, 0);
  const gunwaleR = box(0.04, 0.04, 2.3, '#f0d070', 0.22, 0.16, 0);
  gunwaleL.userData.surface = 'gold';
  gunwaleR.userData.surface = 'gold';
  boat.userData.kit = 'gondola';
  boat.add(hull, prow, stern, seat, pilot, gunwaleL, gunwaleR);
  boat.position.set(0.02, 0.2, 1.35);
  group.add(boat);
  [-2.15, 2.15].forEach((x, i) => {
    const z = i ? -1.5 : 1.3;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), glow('#ffe0a0'));
    bulb.position.set(x, 1.55, z);
    const point = new THREE.PointLight('#ffe0a0', 1.35, 6);
    point.position.copy(bulb.position);
    group.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.2, 6), mat('#24180e')).translateX(x).translateY(0.9).translateZ(z), bulb, point);
  });
  group.add(facade(-2.55, -2.6, 0), facade(-2.55, 1.6, 0), facade(2.55, -2.2, Math.PI), facade(2.55, 1.8, Math.PI));
  group.userData.view = { pos: [0.35, 2.55, 5.1], look: [0.15, 0.85, -0.6] };
  group.userData.water = water;
  group.userData.boat = boat;
  return group;
}

function bar() {
  const group = shell('#3a2820', '#2a1c18', '#1c1412', 'tile');
  wallPanels(group, '#4a2430');
  const counter = box(3.5, 0.9, 0.5, '#6a4030', 0, 0.48, -1.4);
  counter.userData.surface = 'marble';
  group.add(counter, trim(3.55, 0.045, 0.06, 0, 0.96, -1.12));
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.5, 12), mat('#8a5840', 0.45));
  lip.rotation.z = Math.PI / 2;
  lip.position.set(0, 0.98, -1.12);
  group.add(lip);
  group.add(box(3.4, 0.7, 0.08, '#1a120e', 0, 1.7, -3.35));
  for (let i = 0; i < 6; i += 1) {
    const bottle = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.2, 3, 6), mat(i % 2 ? '#6a9a58' : '#e0b45a', 0.28));
    bottle.userData.standIn = true;
    bottle.position.set(-1.25 + i * 0.5, 1.55, -3.2);
    const back = new THREE.PointLight(i % 2 ? '#9dff9a' : '#ffe0a0', 0.25, 1.4);
    back.position.copy(bottle.position);
    group.add(bottle, back);
  }
  const sign = document.createElement('canvas');
  sign.width = 640;
  sign.height = 140;
  const ink = sign.getContext('2d');
  ink.fillStyle = '#2a0616';
  ink.fillRect(0, 0, 640, 140);
  ink.fillStyle = '#ff4d88';
  ink.font = '72px Georgia';
  ink.textAlign = 'center';
  ink.fillText('LUXOR LOUNGE', 320, 92);
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.48), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sign) }));
  neon.position.set(0, 2.58, -3.42);
  const neonLight = new THREE.PointLight('#ff5a8a', 0.45, 3.2);
  neonLight.position.set(0, 2.35, -2.9);
  const shelf = new THREE.Group();
  shelf.userData.kit = 'shelf';
  shelf.position.set(0, 1.48, -3.18);
  group.add(neon, neonLight, shelf, trim(2.5, 0.04, 0.04, 0, 2.32, -3.4));
  [-1.15, 1.15].forEach((x, i) => {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 10), mat('#2a2018'));
    stool.position.set(x, 0.22, -0.45);
    const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(i ? '#6a3848' : '#3a5044', 0.8));
    cushion.scale.y = 0.35;
    cushion.position.set(x, 0.46, -0.45);
    const guest = chibi(i ? '#2a4a78' : '#2a5a40', i ? 'Patron' : 'Regular', i ? 'suit' : 'vest');
    guest.position.set(x, 0.15, -0.15);
    guest.userData.sway = 0.15;
    guest.userData.cheer = i ? 'Patron: Another round!' : 'Regular: To the lounge!';
    group.add(stool, cushion, guest);
  });
  const booth = box(1.5, 0.9, 0.7, '#4a2830', -2.5, 0.5, 0.8);
  const boothBack = box(1.5, 0.35, 0.7, '#6a3840', -2.5, 1.05, 0.8);
  booth.userData.surface = 'velvet';
  booth.userData.tint = '#5a2434';
  boothBack.userData.surface = 'velvet';
  boothBack.userData.tint = '#6a3040';
  group.add(booth, boothBack);
  group.userData.view = { pos: [0.1, 1.62, 2.85], look: [0, 1.35, -1.8], pepper: [0, 0.62, -2.05] };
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

function cabinet(x, z, color, title, model) {
  const group = new THREE.Group();
  group.name = 'luxor-cab';
  group.userData.cab = title;
  group.userData.kit = model;
  const body = box(0.78, 1.55, 0.5, '#1a1220', 0, 0.78, 0);
  body.userData.standIn = true;
  group.add(body);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.34), glow(color));
  screen.position.set(0, 1.05, 0.26);
  screen.userData.standIn = true;
  const marquee = box(0.7, 0.18, 0.08, color, 0, 1.5, 0.18, true);
  marquee.userData.standIn = true;
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.04), glow('#ffe9a0'));
  slot.position.set(0, 0.42, 0.26);
  slot.userData.standIn = true;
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
  group.add(box(8.2, 0.08, 4.4, '#1a1020', 0, 3.7, -1.4));
  wallPanels(group, '#4a1830');
  const cove = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.035, 8, 24), mat('#e2b34a', 0.28));
  cove.rotation.x = Math.PI / 2;
  cove.position.y = 2.72;
  cove.userData.surface = 'gold';
  const coveLight = new THREE.PointLight('#ffe6b0', 0.28, 5);
  coveLight.position.set(0, 2.05, -0.2);
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 20),
    new THREE.MeshBasicMaterial({ color: '#ffd8a0', transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.04;
  const floorGlow = new THREE.PointLight('#ffe0b0', 0.7, 4.5);
  floorGlow.position.set(0, 0.55, 0.15);
  group.add(cove, coveLight, pool, floorGlow);
  const zones = [
    [-2.05, 1.15, '#3a2860', '#d8c8ff', 'Moon Lounge'],
    [2.05, 1.15, '#5a3018', '#ffb060', 'Lantern Row'],
    [-2.05, -0.85, '#143848', '#7fd0c8', 'High Tide'],
    [2.05, -0.85, '#1a2858', '#9fd0ff', 'Star Pit'],
  ];
  const crowd = [];
  for (const [x, z, floorColor, signColor, title] of zones) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.04, 2.2), mat(floorColor, 0.8));
    pad.position.set(x, 0.04, z);
    pad.userData.surface = 'carpet';
    pad.userData.tint = floorColor;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const pen = canvas.getContext('2d');
    pen.fillStyle = '#140c18';
    pen.fillRect(0, 0, 512, 96);
    pen.fillStyle = signColor;
    pen.font = '42px Georgia';
    pen.textAlign = 'center';
    pen.fillText(title, 256, 62);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.28), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas) }));
    board.position.set(x, 1.55, z + 0.95);
    group.add(pad, board);
    const lamp = new THREE.PointLight(signColor, 0.35, 3);
    lamp.position.set(x, 1.5, z);
    group.add(lamp);
  }
  const roster = [
    ['#8a2434', 'Dealer', 'dealer', -2.3, 1.2],
    ['#f0d070', 'Roller', 'roller', -1.5, 0.7],
    ['#1a1a1a', 'Server', 'server', 2.2, 1.3],
    ['#e08a32', 'Lantern', 'server', 1.5, 0.75],
    ['#e6d2a0', 'Tourist', 'tourist', -2.2, -0.7],
    ['#2a6a58', 'Tide', 'tourist', -1.4, -1.2],
    ['#3a6ab0', 'Star', 'roller', 2.3, -0.6],
    ['#c4a15a', 'Pit', 'dealer', 1.4, -1.15],
  ];
  roster.forEach(([color, name, kind, x, z], index) => {
    const who = chibi(color, '', ['dress', 'vest', 'suit'][index % 3]);
    if (kind === 'dealer' || kind === 'roller') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(kind === 'roller' ? 0.16 : 0.26, kind === 'roller' ? 0.16 : 0.26, 0.04, 10), mat(kind === 'roller' ? '#f0d070' : '#1a120e'));
      brim.position.y = 1.16;
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, kind === 'roller' ? 0.28 : 0.14, 8), mat(kind === 'roller' ? '#f0d070' : '#1a120e'));
      crown.position.y = 1.26;
      who.add(brim, crown);
    } else if (kind === 'tourist') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 10), mat('#e6d2a0'));
      brim.position.y = 1.16;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.18, 8), mat('#e6d2a0'));
      cone.position.y = 1.28;
      who.add(brim, cone);
    } else {
      const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 8), glow('#f0d070'));
      tray.position.set(0.26, 0.72, 0.08);
      who.add(tray);
    }
    who.position.set(x, 0, z);
    who.userData.sway = 0;
    crowd.push(who);
    group.add(who);
  });
  group.add(cabinet(-2.1, -1.55, '#ffd56a', 'Moon Reel', 'arcade-machine.glb'));
  group.add(cabinet(0.1, -1.7, '#ff9a4a', 'Lantern Drop', 'claw-machine.glb'));
  group.add(cabinet(2.15, -1.55, '#7fd0ff', 'Star Wheel', 'gambling-machine.glb'));
  const wheel = new THREE.Group();
  wheel.userData.kit = 'prize-wheel.glb';
  wheel.position.set(3.15, 0, 0.2);
  group.add(wheel, trim(1.6, 0.04, 0.04, 0.05, 1.72, 0.35));
  group.userData.crowd = crowd;
  group.userData.view = { pos: [0.05, 2.15, 4.3], look: [0, 1.05, -0.4] };
  return group;
}

function shopSign(text, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#140812';
  pen.fillRect(0, 0, 512, 128);
  pen.strokeStyle = '#e2b34a';
  pen.lineWidth = 8;
  pen.strokeRect(8, 8, 496, 112);
  pen.fillStyle = color;
  pen.font = '64px Georgia';
  pen.textAlign = 'center';
  pen.fillText(text, 256, 84);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.34), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas) }));
  const lamp = new THREE.PointLight(color, 0.55, 3.2);
  return { mesh, lamp };
}

function stripeMat(a, b) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 16;
  const pen = canvas.getContext('2d');
  for (let i = 0; i < 8; i += 1) {
    pen.fillStyle = i % 2 ? a : b;
    pen.fillRect(i * 8, 0, 8, 16);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.55 });
}

function shopFront(x, title, glowColor, stripeA, stripeB) {
  const group = new THREE.Group();
  group.add(box(1.85, 2.35, 0.16, '#f3eadc', 0, 1.2, 0));
  const warm = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.25), glow('#ffb56a'));
  warm.position.set(0, 1.2, -0.02);
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 1.32),
    new THREE.MeshPhysicalMaterial({ color: '#140e10', metalness: 0.15, roughness: 0.08, transparent: true, opacity: 0.38 }),
  );
  glass.position.set(0, 1.22, 0.12);
  const lamp = new THREE.PointLight(glowColor, 0.45, 2.4);
  lamp.position.set(0, 1.35, 0.45);
  group.add(warm, glass, lamp, trim(1.28, 0.04, 0.04, 0, 1.9, 0.14), trim(1.28, 0.04, 0.04, 0, 0.54, 0.14));
  group.add(trim(0.04, 1.36, 0.04, -0.62, 1.22, 0.14), trim(0.04, 1.36, 0.04, 0.62, 1.22, 0.14));
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.05, 0.72), stripeMat(stripeA, stripeB));
  awning.position.set(0, 2.02, 0.42);
  awning.rotation.x = 0.42;
  const valance = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.04), stripeMat(stripeB, stripeA));
  valance.position.set(0, 1.86, 0.72);
  group.add(awning, valance);
  const sign = shopSign(title, glowColor);
  sign.mesh.position.set(0, 2.28, 0.2);
  group.add(sign.mesh);
  const doll = chibi(glowColor, '', 'dress');
  doll.scale.setScalar(0.5);
  doll.position.set(-0.22, 0.58, 0.08);
  const shelf = box(0.7, 0.04, 0.16, '#e2b34a', 0.32, 0.85, 0.05);
  shelf.userData.surface = 'gold';
  group.add(doll, shelf);
  [-0.05, 0.22, 0.42].forEach((dx, i) => {
    const good = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 8), mat(i === 1 ? '#c4473a' : '#f4efe6', 0.4));
    good.position.set(dx, 0.96, 0.05);
    group.add(good);
  });
  group.position.set(x, 0, -2.15);
  return group;
}

function cafeSet(x, z) {
  const group = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 12), mat('#f4efe6', 0.45));
  top.position.y = 0.62;
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.58, 6), mat('#1c140e'));
  leg.position.y = 0.3;
  group.add(top, leg, trim(0.66, 0.02, 0.02, 0, 0.6, 0));
  [-0.38, 0.38].forEach((dx) => {
    const chair = new THREE.Group();
    chair.add(box(0.22, 0.04, 0.22, '#6a3040', 0, 0.4, 0));
    chair.add(box(0.22, 0.28, 0.04, '#6a3040', 0, 0.56, -0.1));
    chair.position.x = dx;
    group.add(chair);
  });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.06, 8), mat('#f7f1e6', 0.4));
  cup.position.set(0.08, 0.68, 0);
  group.add(cup);
  group.position.set(x, 0, z);
  return group;
}

function streetLamp(x, z) {
  const group = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.7, 6), mat('#1a140e'));
  post.position.y = 0.85;
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glow('#ffe0a0'));
  globe.position.y = 1.78;
  const light = new THREE.PointLight('#ffe0a0', 0.7, 4.2);
  light.position.copy(globe.position);
  group.add(post, globe, light);
  group.position.set(x, 0, z);
  return group;
}

function rue(light) {
  const group = new THREE.Group();
  group.add(lights('#fff0dc'));
  const floor = box(8.2, 0.1, 7.2, '#d8d0c4', 0, -0.05, 0);
  floor.userData.surface = 'marble';
  group.add(floor);
  group.add(box(0.14, 2.8, 7.2, '#2a2428', -4.05, 1.4, 0));
  group.add(box(0.14, 2.8, 7.2, '#2a2428', 4.05, 1.4, 0));
  group.add(box(8.2, 2.8, 0.14, '#2a2428', 0, 1.4, -3.5));
  wallPanels(group, '#6a3044');
  const shops = light
    ? [[-1.35, 'ATELIER', '#ff4d88', '#f4efe6', '#c4473a'], [1.35, 'SOIE', '#f0d070', '#1a3a5c', '#f4efe6']]
    : [
      [-2.15, 'ATELIER', '#ff4d88', '#f4efe6', '#c4473a'],
      [0, 'SOIE', '#f0d070', '#1a3a5c', '#f4efe6'],
      [2.15, 'ORFEVRE', '#7fd0ff', '#14243a', '#e2b34a'],
    ];
  for (const [x, title, glowColor, stripeA, stripeB] of shops) group.add(shopFront(x, title, glowColor, stripeA, stripeB));
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#d7e7f4',
    emissive: '#8eb4cc',
    emissiveIntensity: 0.55,
    metalness: 0.04,
    roughness: 0.16,
    transparent: true,
    opacity: 0.5,
    side: THREE.DoubleSide,
  });
  const iron = new THREE.MeshStandardMaterial({ color: '#3a342f', metalness: 0.62, roughness: 0.42 });
  // A half cylinder, axis along the street, so the roof is one curve instead of two slopes.
  // Stop short of the camera so the arch reads as a curve, not a sheet across the lens.
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(1.66, 1.66, 4.3, 36, 1, true, 0, Math.PI), glass);
  vault.rotation.x = -Math.PI / 2;
  vault.position.set(0, 2.05, -0.85);
  group.add(vault);
  for (let i = 0; i < 5; i += 1) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.03, 6, 28, Math.PI), iron);
    rib.position.set(0, 2.05, -2.55 + i * 0.85);
    group.add(rib);
  }
  for (const tilt of [-0.7, 0, 0.7]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 4.2, 6), iron);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(Math.sin(tilt) * 1.66, 2.05 + Math.cos(tilt) * 1.66, -0.85);
    group.add(rail);
  }
  // In from the walls, and forward of the crowd, so both lamps stay inside the Rue Luxe frame.
  group.add(streetLamp(-0.62, 2.35), streetLamp(0.68, 2.2));
  group.add(cafeSet(1.15, 0.95));
  if (!light) group.add(cafeSet(-1.45, 0.7));
  const shoppers = [
    [-0.7, 0.55, 'dress', '#8a2434'],
    [0.45, 1.15, 'vest', '#2a4a78'],
    [-1.35, 1.55, 'suit', '#c4a15a'],
  ];
  for (const [x, z, look, color] of shoppers) {
    const who = chibi(color, '', look);
    who.position.set(x, 0, z);
    who.rotation.y = z > 1 ? 0.4 : -0.6;
    who.userData.sway = 0;
    group.add(who);
  }
  group.userData.view = { pos: [0.05, 1.7, 3.55], look: [0, 1.45, -1.1] };
  return group;
}

export function createLuxorRooms(light = false) {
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
    'Rue Luxe': rue(light),
  };
  let water = null;
  let boat = null;
  for (const [name, group] of Object.entries(made)) {
    group.name = `luxor-room-${name}`;
    group.visible = false;
    root.add(group);
    if (group.userData.water) water = group.userData.water;
    if (group.userData.boat) boat = group.userData.boat;
  }
  let current = null;
  return {
    root,
    get name() { return current ? current.name.replace('luxor-room-', '') : ''; },
    show(name) {
      root.visible = true;
      if (current) current.visible = false;
      current = made[name] || null;
      if (current) {
        current.visible = true;
        if (current.userData.curtains) current.userData.curtainAt = null;
      }
      return current?.userData.view || null;
    },
    hide() {
      root.visible = false;
      if (current) current.visible = false;
      current = null;
    },
    tick(t) {
      if (water?.material?.uniforms?.uTime) water.material.uniforms.uTime.value = t;
      if (boat) {
        boat.position.y = 0.2 + Math.sin(t * 1.4) * 0.04;
        boat.position.z = 1.35 + Math.sin(t * 0.28) * 0.7;
        boat.rotation.z = Math.sin(t * 0.9) * 0.03;
      }
      const room = current;
      if (!room) return;
      room.traverse((obj) => {
        if (obj.userData?.sway == null) return;
        const base = obj.userData.baseY ?? obj.userData.sway;
        if (obj.userData.baseY == null) obj.userData.baseY = obj.position.y;
        obj.position.y = obj.userData.baseY + Math.sin(t * 1.8 + obj.position.x) * 0.045;
        obj.rotation.z = Math.sin(t * 0.9 + obj.position.z) * 0.07;
      });
      const curtains = room.userData.curtains;
      if (curtains) {
        if (room.userData.curtainAt == null) room.userData.curtainAt = t;
        const k = Math.min(1, (t - room.userData.curtainAt) / 1.4);
        curtains[0].position.x = -0.15 - k * 1.2;
        curtains[1].position.x = 0.15 + k * 1.2;
      }
    },
    cheer() {
      if (!current) return '';
      let line = '';
      current.traverse((obj) => {
        if (obj.userData?.cheer) line = obj.userData.cheer;
      });
      return line;
    },
  };
}
