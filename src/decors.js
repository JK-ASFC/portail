import * as THREE from 'three';

// Décors en volumes simples, instanciés pour rester légers sur téléphone.
// À gauche des portes, ils passent derrière la plaque de verre du texte.
const mat = (color, plus) => new THREE.MeshLambertMaterial({ color, ...plus });
const lumineux = (color, force = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(Math.min(force, 1.1)) });

function semis(graine) {
  let s = graine;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function instances(geo, materiau, liste, ombre = true) {
  const m = new THREE.InstancedMesh(geo, materiau, liste.length);
  const o = new THREE.Object3D();
  liste.forEach(({ p, s = [1, 1, 1], ry = 0, c }, i) => {
    o.position.set(...p);
    o.scale.set(...s);
    o.rotation.set(0, ry, 0);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    if (c) m.setColorAt(i, new THREE.Color(c));
  });
  m.castShadow = ombre;
  m.receiveShadow = ombre;
  return m;
}

const cube = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);

function netwiki() {
  const g = new THREE.Group();
  const h = semis(7);
  const baies = [];
  const voyants = [];
  for (const cote of [-1, 1]) for (let i = 0; i < 7; i++) {
    const x = cote * (7.6 + (i % 2) * 2.6);
    const z = -3 - i * 2.4;
    const haut = 3 + h() * 5;
    baies.push({ p: [x, 0, z], s: [2, haut, 1.7], c: '#4b55ff' });
    for (let y = 0.5; y < haut - 0.3; y += 0.42) {
      for (let k = 0; k < 4; k++) if (h() > 0.45) voyants.push({ p: [x - 0.66 + k * 0.4, y, z + 0.87], s: [0.24, 0.09, 0.03] });
    }
  }
  g.add(instances(cube, mat('#ffffff'), baies));
  g.add(instances(cube, lumineux('#9af0ff', 1.5), voyants, false));
  const cable = mat('#5fe0ff');
  for (let i = 0; i < 6; i++) {
    const cote = i % 2 ? 1 : -1;
    const y = 1 + i * 0.75;
    const courbe = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cote * 4.2, y, 0), new THREE.Vector3(cote * 5.6, y - 0.6, -0.9),
      new THREE.Vector3(cote * 5.7, y * 0.3, -1.7), new THREE.Vector3(cote * 5.2, 0.05, -3),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(courbe, 24, 0.07, 6), cable);
    tube.castShadow = true;
    g.add(tube);
  }
  return g;
}

function anigame() {
  const g = new THREE.Group();
  const couleurs = ['#ef3e4a', '#2f6fe4', '#1c9a5b', '#ffffff', '#7a3fd0'];
  const h = semis(23);
  const balles = [];
  const sphere = new THREE.SphereGeometry(1, 28, 18);
  for (let i = 0; i < 16; i++) {
    const cote = i % 2 ? 1 : -1;
    const r = 0.35 + h() * 0.85;
    const b = new THREE.Mesh(sphere, new THREE.MeshStandardMaterial({ color: couleurs[Math.floor(i / 2) % 5], roughness: 0.35 }));
    b.scale.setScalar(r);
    b.position.set(cote * (5 + h() * 7), r, -1.5 - h() * 11);
    b.castShadow = true;
    b.userData = { r, saut: 0.6 + h() * 2.6, phase: h() * 6 };
    balles.push(b);
    g.add(b);
  }
  // Marelle au pied de la porte.
  const cases = [[0, 2], [0, 3.3], [-0.65, 4.6], [0.65, 4.6]].map(([x, z]) => ({ p: [x, 0, z], s: [1.2, 0.09, 1.2] }));
  cases.forEach((c, i) => (c.c = couleurs[i]));
  g.add(instances(cube, mat('#ffffff'), cases));
  // Le campement : trois tentes et un feu, comme un soir de colo.
  const toile = new THREE.CylinderGeometry(1.9, 1.9, 4.2, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI).translate(0, 0.95, 0);
  [[-9.4, -7.5, '#2f6fe4', 0.55], [9.2, -6.5, '#1c9a5b', -0.5], [14, -10, '#ef3e4a', -0.8]].forEach(([x, z, c, ry]) => {
    const tente = new THREE.Mesh(toile, new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
    const entree = new THREE.Mesh(new THREE.CircleGeometry(1.15, 3, Math.PI / 2), mat('#22143f'));
    entree.position.set(0, 0.6, 2.12);
    tente.add(entree);
    tente.position.set(x, 0, z);
    tente.rotation.y = ry;
    tente.scale.setScalar(1.25);
    tente.castShadow = true;
    g.add(tente);
  });
  const feu = new THREE.Group();
  const buches = [0, 1, 2, 3].map((i) => ({ p: [Math.cos(i * 0.785) * 0.1, 0.05, Math.sin(i * 0.785) * 0.1], s: [2.1, 0.3, 0.3], ry: i * 0.785, c: '#6b3b22' }));
  const pierres = Array.from({ length: 11 }, (_, i) => ({ p: [Math.cos(i * 0.571) * 1.45, 0, Math.sin(i * 0.571) * 1.45], s: [0.5, 0.34, 0.42], ry: -i * 0.571, c: '#8d8798' }));
  feu.add(instances(cube, mat('#ffffff'), [...buches, ...pierres]));
  const flammes = [['#ff6a1f', 0.78, 2.3], ['#ffb02e', 0.52, 1.7], ['#fff0a8', 0.28, 1.05]].map(([c, r, haut], i) => {
    const f = new THREE.Mesh(new THREE.ConeGeometry(r, haut, 9).translate(0, haut / 2, 0), lumineux(c, 1.1));
    f.position.set(0, 0.25, i * 0.22);
    feu.add(f);
    return f;
  });
  feu.position.set(3.9, 0, 2.2);
  feu.scale.setScalar(0.85);
  g.add(feu);
  g.userData.animer = (t) => {
    flammes.forEach((f, i) => {
      f.scale.set(1 + Math.sin(t * 7 + i) * 0.08, 1 + Math.sin(t * 9 + i * 2) * 0.13, 1);
      f.rotation.z = Math.sin(t * 4 + i * 1.7) * 0.07;
    });
    for (const b of balles) {
      const { r, saut, phase } = b.userData;
      b.position.y = r + Math.abs(Math.sin(t * 1.5 + phase)) * saut;
    }
  };
  return g;
}

function leone() {
  const g = new THREE.Group();
  const soleil = lumineux('#ffe08a', 1.05);
  const R = 9;
  let y = 0.2;
  while (y < R * 1.75) {
    const bande = 0.5 + y * 0.13;
    const haut = Math.min(y + bande, R * 1.78);
    const pts = [];
    const bord = (yy) => Math.sqrt(Math.max(0, R * R - (yy - R * 0.78) ** 2));
    for (let i = 0; i <= 10; i++) { const yy = y + ((haut - y) * i) / 10; pts.push(new THREE.Vector2(bord(yy), yy)); }
    for (let i = 10; i >= 0; i--) { const yy = y + ((haut - y) * i) / 10; pts.push(new THREE.Vector2(-bord(yy), yy)); }
    g.add(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts)), soleil));
    y = haut + Math.max(0.06, 0.42 - y * 0.028);
  }
  g.children.forEach((m) => m.position.set(1.5, 0, -13));
  const tours = [];
  const fenetres = [];
  const h = semis(11);
  [[-9, -9, 3.2, 5], [-13.5, -12, 3.6, 8], [7.6, -4, 3, 7.5], [11.4, -7, 3.6, 5.2]].forEach(([x, z, l, haut]) => {
    tours.push({ p: [x, 0, z], s: [l, haut, 2.6], c: '#c13a5e' });
    for (let yy = 0.7; yy < haut - 0.7; yy += 1.05) for (let k = 0; k < 3; k++) {
      if (h() > 0.25) fenetres.push({ p: [x + (k - 1) * l * 0.29, yy, z + 1.31], s: [l * 0.17, 0.58, 0.04] });
    }
  });
  g.add(instances(cube, mat('#ffffff'), tours));
  g.add(instances(cube, lumineux('#ffe9b0', 1.1), fenetres, false));
  return g;
}

function burgerQuiz() {
  const g = new THREE.Group();
  const h = semis(31);
  const flacon = (x, z, couleur, t) => {
    const m = mat(couleur);
    const corps = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 4, 24).translate(0, 2, 0), m);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.72, 1.7, 20).translate(0, 4.95, 0), m);
    const f = new THREE.Group();
    f.add(corps, col);
    f.children.forEach((c) => { c.castShadow = true; });
    f.position.set(x, 0, z);
    f.scale.setScalar(t);
    g.add(f);
  };
  flacon(6.6, -3, '#e8372c', 1.35);
  flacon(9.6, -4.6, '#ffcc2e', 1.15);
  flacon(12.4, -7, '#e8372c', 1);
  flacon(-8.4, -9, '#ffcc2e', 1.2);
  flacon(-11.6, -11, '#e8372c', 1.6);
  // Plateau télé : rampe de projecteurs, faisceaux et deux pupitres à buzzer.
  const metal = [{ p: [0, 10.6, -5], s: [30, 0.28, 0.28], c: '#20342c' }, { p: [0, 11.5, -5], s: [30, 0.28, 0.28], c: '#20342c' }];
  for (let i = 0; i < 16; i++) metal.push({ p: [-15 + i * 2, 10.6, -5], s: [0.16, 1.1, 0.16], c: '#20342c' });
  for (const x of [-15, 15]) metal.push({ p: [x, 0, -5], s: [0.45, 11.6, 0.45], c: '#20342c' });
  g.add(instances(cube, mat('#ffffff'), metal));
  const faisceau = new THREE.ConeGeometry(2.3, 11, 24, 1, true).translate(0, -5.5, 0);
  [[-11, 0.3, '#ffcc2e'], [-6, 0.12, '#ff5b4d'], [6, -0.12, '#ffcc2e'], [11, -0.3, '#ff5b4d']].forEach(([x, rz, c]) => {
    const f = new THREE.Mesh(faisceau, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
    f.position.set(x, 10.5, -5);
    f.rotation.z = rz;
    const tete = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.6, 1, 16), mat('#14241d'));
    tete.position.y = -0.1;
    f.add(tete);
    g.add(f);
  });
  [[-6.7, 1.2, '#e8372c'], [6.5, 1, '#ffcc2e']].forEach(([x, z, c]) => {
    const p = new THREE.Group();
    const pied = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.75, 2, 24).translate(0, 1, 0), mat('#fff4dc'));
    const plateau = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.22, 28).translate(0, 2.1, 0), mat(c));
    const bouton = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 2.2, 0), mat(c === '#e8372c' ? '#ffcc2e' : '#e8372c'));
    p.add(pied, plateau, bouton);
    p.children.forEach((m) => { m.castShadow = true; });
    p.position.set(x, 0, z);
    g.add(p);
  });
  // Frites debout, comme une palissade.
  const frites = [];
  for (let i = 0; i < 34; i++) {
    const x = -15 + i * 0.95;
    frites.push({ p: [x, 0, -15 - h() * 2], s: [0.6, 3.5 + h() * 4.5, 0.6], ry: h() * 0.6, c: '#ffc94d' });
  }
  g.add(instances(cube, mat('#ffffff'), frites));
  return g;
}

function loupGarou() {
  const g = new THREE.Group();
  const h = semis(5);
  const maisons = [];
  const toits = [];
  const fenetres = [];
  [[-6.6, -3.5], [-10, -6], [-13.5, -4], [6.4, -4], [9.6, -7], [12.6, -4.5], [-7.5, -10], [7, -12]].forEach(([x, z]) => {
    const l = 2.1 + h() * 0.9;
    const haut = 1.8 + h() * 1.4;
    maisons.push({ p: [x, 0, z], s: [l, haut, 2.2], c: '#3b2a78' });
    toits.push({ p: [x, haut, z], s: [l * 0.82, 1.5 + h(), 1.75], c: '#58347f' });
    for (const k of [-1, 1]) if (h() > 0.2) fenetres.push({ p: [x + k * l * 0.22, haut * 0.42, z + 1.11], s: [0.4, 0.58, 0.04] });
  });
  g.add(instances(cube, mat('#ffffff'), maisons));
  g.add(instances(new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), mat('#ffffff'), toits));
  g.add(instances(cube, lumineux('#ffb84a', 2.2), fenetres, false));
  const pins = [];
  for (let i = 0; i < 26; i++) {
    const cote = i % 2 ? 1 : -1;
    pins.push({ p: [cote * (5 + h() * 14), 0, -13 - h() * 7], s: [1 + h() * 0.7, 3.5 + h() * 4.5, 1 + h() * 0.7] });
  }
  g.add(instances(new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0), mat('#241a55'), pins));
  const lune = new THREE.Mesh(new THREE.SphereGeometry(2, 32, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffeec2').multiplyScalar(1.25), fog: false }));
  lune.position.set(-5.6, 8, -16);
  g.add(lune);
  g.userData.rond = lune;
  // Halo peint plutôt que calculé : bien moins lourd qu'un effet plein écran.
  const toile = document.createElement('canvas');
  toile.width = toile.height = 128;
  const c = toile.getContext('2d');
  const d = c.createRadialGradient(64, 64, 22, 64, 64, 64);
  d.addColorStop(0, 'rgba(255,226,160,.55)');
  d.addColorStop(1, 'rgba(255,226,160,0)');
  c.fillStyle = d;
  c.fillRect(0, 0, 128, 128);
  const carte = new THREE.CanvasTexture(toile);
  carte.colorSpace = THREE.SRGBColorSpace;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: carte, fog: false, depthWrite: false }));
  halo.scale.setScalar(4.6);
  lune.add(halo);
  return g;
}

// Le plan d'une maison répété étage par étage, un réseau par couche.
function assistbin() {
  const g = new THREE.Group();
  const couches = ['#ffffff', '#1c8a52', '#2352d0', '#7a4fc4', '#ffc132', '#e2445c'];
  const pile = (x, z, cote, nb, pas) => {
    const murs = [];
    const appareils = [];
    const h = semis(17 + nb);
    for (let i = 0; i < nb; i++) {
      const y = 0.05 + i * pas;
      const c = couches[i];
      const e = i ? 0.13 : 0.3;
      const mur = (mx, mz, lx, lz) => murs.push({ p: [mx, y, mz], s: [lx, e, lz], c });
      const d = cote / 2;
      for (const k of [-1, 1]) {
        mur(k * d, 0, e, cote + e);
        mur(0, k * d, cote + e, e);
      }
      mur(-cote * 0.1, -cote * 0.2, e, cote * 0.6);
      mur(cote * 0.2, cote * 0.1, cote * 0.6, e);
      if (i) for (let k = 0; k < 4; k++) {
        appareils.push({ p: [(k % 2 ? 1 : -1) * d, y, (h() - 0.5) * cote], s: [0.5, 0.42, 0.5], c });
      }
    }
    const p = new THREE.Group();
    p.add(instances(cube, mat('#ffffff'), murs), instances(cube, mat('#ffffff'), appareils));
    p.rotation.y = Math.PI / 4;
    // Penchée vers la caméra, pour qu'on lise les plans et pas seulement leur tranche.
    const penche = new THREE.Group();
    penche.add(p);
    penche.position.set(x, 1, z);
    penche.rotation.x = 0.5;
    g.add(penche);
  };
  pile(-11, -10, 5.6, 6, 1.7);
  pile(10.5, -9, 5, 6, 1.6);
  // Câbles au sol, des plans jusqu'à la porte.
  const cables = [];
  couches.slice(1).forEach((c, i) => {
    const z = -1.2 - i * 0.42;
    for (const k of [-1, 1]) cables.push({ p: [k * 6.2, 0, z], s: [5, 0.12, 0.16], c });
  });
  g.add(instances(cube, mat('#ffffff'), cables));
  return g;
}

export const DECORS = { netwiki, anigame, leone, 'burger-quiz': burgerQuiz, 'loup-garou': loupGarou, assistbin };
