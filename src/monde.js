import * as THREE from 'three';
import gsap from 'gsap';
import { FIN_Z, HEURE, MONDES, PALE } from './mondes.js';
import { creerPorte } from './portes.js';
import { DECORS } from './decors.js';
import { creerPlaques } from './plaques.js';

const FOV = 38;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

function creerNuit() {
  const g = new THREE.Group();
  const points = [];
  for (let i = 0; i < 260; i++) points.push(Math.sin(i * 12.99) * 95, 6 + Math.abs(Math.sin(i * 78.23)) * 52, -Math.abs(Math.sin(i * 37.7)) * 12);
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const etoiles = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#c9d0ff', size: 2, sizeAttenuation: false, fog: false }));
  const lune = new THREE.Mesh(new THREE.SphereGeometry(3.4, 32, 24), new THREE.MeshBasicMaterial({ color: '#fff1cf', fog: false }));
  lune.position.set(30, 25, 2);
  g.add(etoiles, lune);
  return g;
}

export async function creerMonde(canvas) {
  const etroit = () => innerWidth <= 800;
  // Sans la barre de défilement, sinon la 3D se décale par rapport au texte.
  const large = () => document.documentElement.clientWidth;
  const rendu = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: false, powerPreference: 'high-performance' });
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = THREE.PCFShadowMap;
  rendu.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALE.fond);
  scene.fog = new THREE.Fog(PALE.fond, 16, 80);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 160);
  const plaques = creerPlaques(rendu);

  const ciel = new THREE.HemisphereLight('#ffffff', '#b9b4e6', 2.1);
  scene.add(ciel);
  const soleil = new THREE.DirectionalLight('#ffffff', 2.2);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(1024, 1024);
  soleil.shadow.radius = 5;
  soleil.shadow.normalBias = 0.05;
  Object.assign(soleil.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 60 });
  scene.add(soleil, soleil.target);

  // La nuit, la lune et quelques étoiles au-dessus de la façade.
  const nuit = HEURE === 'nuit' ? creerNuit() : null;
  if (nuit) scene.add(nuit);

  // Le sol ne reçoit que les ombres : il se confond avec le fond, sans ligne d'horizon.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(200, 320), new THREE.ShadowMaterial({ color: '#0b0633', opacity: 0.26 }));
  sol.rotation.x = -Math.PI / 2;
  sol.position.z = -70;
  sol.receiveShadow = true;
  scene.add(sol);

  const chargeur = new THREE.TextureLoader();
  const images = await Promise.all(MONDES.map((m) => chargeur.loadAsync(`./apercus/${m.id}.webp`)));
  images.forEach((t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, rendu.capabilities.getMaxAnisotropy());
  });

  // Une vidéo de cinq secondes remplace la capture devant la porte, puis elle s'arrête :
  // trois passages suffisent, et la page peut de nouveau se reposer.
  const film = { i: -1, video: null, texture: null, passages: 0 };
  function projeter(i, image, film) {
    const u = portes[i].userData.surface.material.uniforms;
    u.image.value = image;
    u.film.value = film;
  }
  function arreterFilm() {
    if (!film.video) return;
    film.video.pause();
    film.video.removeAttribute('src');
    film.video.load();
    projeter(film.i, images[film.i], 0);
    film.texture.dispose();
    Object.assign(film, { i: -1, video: null, texture: null, passages: 0 });
  }
  function filmer(i) {
    if (i === film.i) return;
    arreterFilm();
    film.i = i;
    if (i < 0 || eco || navigator.connection?.saveData || !document.querySelector(`#${MONDES[i].id} [data-video]`)) return;
    const v = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto', src: `./videos/${MONDES[i].id}.mp4` });
    const texture = new THREE.VideoTexture(v);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    Object.assign(film, { video: v, texture });
    v.addEventListener('playing', () => { if (film.video === v) projeter(i, texture, 1); }, { once: true });
    v.addEventListener('ended', () => { if (film.video === v && ++film.passages < 3) v.play().catch(() => {}); });
    v.play().catch(() => {});
  }

  const portes = MONDES.map((m, i) => {
    const porte = creerPorte(m, images[i]);
    porte.position.set(m.x, 0, m.z);
    scene.add(porte);
    return porte;
  });
  const decors = MONDES.map((m) => {
    const d = DECORS[m.id]();
    d.position.set(m.x, 0, m.z);
    scene.add(d);
    return d;
  });
  // À la fin, les portes sont réunies.
  const rappel = new THREE.Group();
  portes.forEach((p, i) => {
    const c = new THREE.Group();
    c.add(p.userData.corps.clone());
    const s = new THREE.Mesh(p.userData.surface.geometry, p.userData.surface.material.clone());
    s.material.uniforms.image.value = images[i];
    s.position.z = 0.1;
    c.add(s);
    rappel.add(c);
  });
  rappel.position.z = FIN_Z;
  scene.add(rappel);

  // Trajet de la caméra. Le temps de la timeline suit les sections :
  // 0 l'accueil, puis une unité par porte, et N + 1 la fin.
  const N = MONDES.length;
  const cam = {};
  const teinte = {};
  let trajet;
  const etat = { u: 0, cible: 0, choc: 0, plonge: 0, px: 0, py: 0, entree: 0 };

  function tracer() {
    const mobile = etroit();
    const ratio = large() / innerHeight;
    const distance = (l, h) => Math.max(l / ((mobile ? 0.84 : 0.43) * 2 * TAN * ratio), h / ((mobile ? 0.4 : 0.7) * 2 * TAN));
    const dx = mobile ? 0 : 0.21;
    const dy = mobile ? 0.215 : 0;

    Object.assign(cam, { x: -7, y: 7.5, z: Math.max(26, mobile ? 27.3 / ratio : 30 * (1.6 / ratio) ** 1.7), vx: mobile ? 6 : 5, vy: 3.4, vz: -8, dx: mobile ? 0 : 0.265, dy: mobile ? 0.2 : 0 });
    Object.assign(teinte, { fond: PALE.fond, encre: PALE.encre, lumiere: PALE.lumiere, pres: cam.z + 8, brume: cam.z + 110 });

    trajet?.kill();
    trajet = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });
    MONDES.forEach((m, i) => {
      const { l, h } = portes[i].userData;
      const d = distance(l, h);
      const cote = m.cote ?? (i % 2 ? 1 : -1);
      const milieu = h * 0.5;
      const t = i + 1;
      trajet
        .to(cam, { x: m.x + cote * d * 0.26, y: milieu + 0.7, z: m.z + d * 0.97, vx: m.x, vy: milieu, vz: m.z, dx, dy, duration: i ? 0.36 : 1.02 }, i ? t - 0.26 : 0.06)
        .to(teinte, { fond: m.fond, encre: m.encre, lumiere: 1, pres: d + 5, brume: d + 45, duration: i ? 0.12 : 0.5, ease: 'none' }, i ? t - 0.34 : 0.4)
        .to(cam, { x: m.x + cote * d * 0.12, z: m.z + d * 0.93, duration: 0.36, ease: 'none' }, t + 0.1)
        .to(cam, { x: m.x, y: 3.1, z: m.z - 1.6, vy: 3.1, vz: m.z - 12, dx: 0, dy: 0, duration: 0.26, ease: 'power2.in' }, t + 0.47);
    });
    const colonnes = mobile ? 3 : 2;
    const rangs = Math.ceil(N / colonnes);
    const recul = Math.max((colonnes * 9) / ((mobile ? 0.92 : 0.4) * 2 * TAN * ratio), (rangs * 7.6) / ((mobile ? 0.27 : 0.78) * 2 * TAN));
    trajet
      .to(teinte, { fond: PALE.fond, encre: PALE.encre, lumiere: PALE.lumiere, pres: 80, brume: 300, duration: 0.12, ease: 'none' }, N + 0.66)
      .set(cam, { x: 0, y: 13, z: FIN_Z + recul + 14, vx: 0, vy: rangs * 3, vz: FIN_Z }, N + 0.74)
      .to(cam, { z: FIN_Z + recul, dx: mobile ? 0 : 0.26, dy: mobile ? 0.24 : 0, duration: 0.26, ease: 'power2.out' }, N + 0.74);

    rappel.children.forEach((c, i) => {
      const rang = rangs - 1 - Math.floor(i / colonnes);
      const dansRang = rang ? colonnes : N - (rangs - 1) * colonnes;
      c.position.set(((i % colonnes) - (dansRang - 1) / 2) * 8.9, rang * 5.9, 3 - rang * 10);
    });
  }

  // Quand les images sont lentes, on essaie une résolution plus basse. Si le rythme
  // ne change pas, c'est l'écran ou l'économie d'énergie qui le limite, pas le rendu :
  // on revient à l'image nette et on n'essaie plus.
  let finesse = 1;
  let avant = 0;
  let regle = false;
  let eco = false;
  let durees = [];
  let sale = true;
  function resolution() {
    rendu.setPixelRatio(Math.min(devicePixelRatio, etroit() ? 1.75 : 1.5) * finesse);
    rendu.setSize(large(), innerHeight, false);
    plaques.taille();
    sale = true;
  }
  function surveiller(ms) {
    if (regle || ms > 200) return; // onglet en pause ou chargement
    durees.push(ms);
    if (durees.length < 45) return;
    const mediane = durees.sort((a, b) => a - b)[22];
    durees = [];
    if (avant && mediane > avant * 0.85) {
      finesse = Math.min(1, finesse / 0.75);
      regle = true;
      resolution();
    } else if (mediane > 21 && finesse > 0.6) {
      avant = mediane;
      finesse *= 0.75;
      resolution();
    } else if (mediane > 30 && !eco) {
      // Déjà au plus bas : on coupe les ombres et l'onde plein écran, puis on prévient.
      eco = true;
      rendu.shadowMap.enabled = false;
      scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
      sale = true;
    } else if (mediane > 40) {
      regle = true;
      dispatchEvent(new Event('portail:lent'));
    } else avant = 0;
  }

  function taille() {
    resolution();
    camera.aspect = large() / innerHeight;
    camera.updateProjectionMatrix();
    tracer();
  }

  const vise = new THREE.Vector3();
  const rayon = new THREE.Raycaster();
  const souris = new THREE.Vector2(9, 9);
  const racine = document.documentElement.style;
  let couleur = '';
  let enchaine = false;
  let ondeActive = false;

  // Numéro de la porte devant laquelle se trouve la caméra, ou -1.
  const active = () => {
    const i = Math.floor(etat.u) - 1;
    return i >= 0 && i < N && etat.u - i - 1 < 0.6 ? i : -1;
  };

  // Rien n'est redessiné tant que rien ne bouge.
  let signature = '';
  let dernier = 0;
  let ombres = '';
  let geste = 0;
  const couleurVerre = new THREE.Color();
  const couleurTexte = new THREE.Color();
  function image(t, dt, ms) {
    etat.u += (etat.cible - etat.u) * (1 - Math.exp(-dt * 7));
    if (Math.abs(etat.cible - etat.u) < 0.0002) etat.u = etat.cible;
    const balles = decors.some((d) => d.visible && d.userData.animer);
    // Les gouttes de l'accueil s'endorment après quinze secondes sans geste.
    const filme = !!film.video && !film.video.paused && film.video.readyState > 1;
    const vivant = balles || filme || (etat.u < 0.42 && t - geste < 15);
    const s = [etat.u, etat.cible, etat.plonge, etat.entree, etat.px.toFixed(3), etat.py.toFixed(3), souris.x, souris.y].join();
    const bouge = s !== signature || sale || ondeActive || plaques.etat.sale;
    if (s !== signature) geste = t;
    signature = s;
    if (!bouge && !(vivant && t - dernier > 0.03)) { enchaine = false; return; }
    if (bouge && enchaine) surveiller(ms);
    enchaine = bouge;
    dernier = t;
    sale = false;
    trajet.time(etat.u);

    // Les couleurs calculées servent aussi au texte et au bouton.
    if (couleur !== teinte.fond + teinte.encre) {
      couleur = teinte.fond + teinte.encre;
      racine.setProperty('--fond', teinte.fond);
      racine.setProperty('--encre', teinte.encre);
      scene.background.set(teinte.fond);
      scene.fog.color.set(teinte.fond);
    }
    scene.fog.far = teinte.brume;
    scene.fog.near = teinte.pres;

    ciel.intensity = 2.1 * teinte.lumiere;
    soleil.intensity = 2.2 * teinte.lumiere;
    if (nuit) {
      nuit.visible = etat.u < 0.7 || etat.u > N + 0.7;
      nuit.position.z = etat.u < 1 ? -62 : FIN_Z - 45;
    }

    const calme = 1 - etat.plonge;
    camera.position.set(cam.x + etat.px * 0.5 * calme, Math.max(0.6, cam.y - etat.py * 0.3 * calme), cam.z);
    vise.set(cam.vx, cam.vy, cam.vz);
    if (etat.plonge) {
      // On s'arrête quand l'écran de la porte remplit exactement la fenêtre : la page
      // de l'appli s'ouvre alors à la place de sa propre image.
      const p = portes[etat.porte];
      const { min, max } = p.userData.surface.geometry.boundingBox;
      const [x, y] = [p.position.x + (min.x + max.x) / 2, (min.y + max.y) / 2];
      const recul = Math.min((max.y - min.y) / (2 * TAN), (max.x - min.x) / (2 * TAN * camera.aspect)) * 0.97;
      camera.position.lerp({ x, y, z: p.position.z + 0.1 + recul }, etat.plonge);
      vise.lerp({ x, y, z: p.position.z }, etat.plonge);
    }
    camera.lookAt(vise);
    camera.setViewOffset(large(), innerHeight, -cam.dx * calme * large(), cam.dy * calme * innerHeight, large(), innerHeight);

    portes.forEach((porte, i) => {
      const k = etat.u - (i + 1);
      porte.visible = k < 0.8;
      // À l'accueil les portes sont en file serrée, puis elles s'écartent.
      const file = 1 - gsap.parseEase('sine.inOut')(gsap.utils.clamp(0, 1, (etat.u - 0.06) / 0.9));
      porte.position.x = MONDES[i].x + (i * (20 / (N - 1)) - MONDES[i].x) * file;
      porte.position.z = MONDES[i].z + (-i * 6 - MONDES[i].z) * file;
      porte.position.y = -9 * (1 - gsap.parseEase('power3.out')(gsap.utils.clamp(0, 1, etat.entree * (1 + 0.2 * (N - 1)) - i * 0.2)));
      const proche = camera.position.z - porte.position.z;
      const un = porte.userData.surface.material.uniforms;
      un.temps.value = t;
      un.choc.value = !etat.plonge && (i === active() || k > 0.5) ? gsap.utils.clamp(0, 1, 1 - proche / 5.5) : 0;
      un.opacite.value = etat.plonge ? 1 : gsap.utils.clamp(0, 1, (proche - 0.4) / 2.6);

      const d = decors[i];
      const leve = gsap.utils.clamp(0, 1, k < 0 ? (k + 0.34) / 0.3 : (0.72 - k) / 0.04);
      d.visible = leve > 0.001;
      d.scale.y = Math.max(0.001, k < 0 ? 1 - (1 - leve) ** 3 : 1);
      if (d.userData.rond) d.userData.rond.scale.y = 1 / d.scale.y;
      if (d.visible) d.userData.animer?.(t);
    });
    const chocs = portes.map((p) => p.userData.surface.material.uniforms.choc.value);
    rappel.visible = etat.u > N + 0.7;

    // Les ombres ne sont recalculées que si un objet a bougé.
    const n = Math.floor(etat.u + 0.28);
    if (n > N) soleil.target.position.set(0, 0, FIN_Z);
    else if (n < 1) soleil.target.position.set(8, 0, -9);
    else soleil.target.position.set(MONDES[n - 1].x, 0, MONDES[n - 1].z - 5);
    soleil.position.copy(soleil.target.position).add({ x: -9, y: 17, z: 14 });
    const o = [n, etat.entree, Math.min(etat.u, 1), ...decors.map((d) => d.visible && d.scale.y)].join();
    if (o !== ombres || balles) { ombres = o; rendu.shadowMap.needsUpdate = true; }

    // Survol de l'aperçu
    const i = active();
    if (!etat.plonge) filmer(Math.abs(etat.cible - etat.u) < 0.02 ? i : i === film.i ? i : -1);
    else film.video?.pause();
    let touche = false;
    if (i >= 0 && !etat.plonge) {
      rayon.setFromCamera(souris, camera);
      const h = rayon.intersectObject(portes[i].userData.surface)[0];
      const un = portes[i].userData.surface.material.uniforms;
      if (h) un.pointeur.value.lerp(h.uv, 0.25);
      un.onde.value += ((h ? 1 : 0) - un.onde.value) * 0.08;
      touche = !!h;
      ondeActive = un.onde.value > 0.01;
    } else ondeActive = false;
    document.documentElement.classList.toggle('porte-visee', touche);
    plaques.survoler(touche);
    rendu.render(scene, camera);
    plaques.afficher({
      u: etat.u, t, px: etat.px, py: etat.py, reste: Math.max(0, 1 - etat.plonge * 2.5), leger: eco || (finesse < 0.8 && regle),
      choc: Math.max(Math.sin(Math.min(1, etat.plonge * 1.25) * Math.PI) * 0.9, ...chocs),
      fond: couleurVerre.set(teinte.fond).convertLinearToSRGB(),
      encre: couleurTexte.set(teinte.encre).convertLinearToSRGB(),
    });
  }

  taille();
  let largeur = large();
  addEventListener('resize', () => {
    sale = true;
    // Sur téléphone, la barre d'adresse change la hauteur sans arrêt : on garde le trajet.
    if (large() === largeur && matchMedia('(pointer: coarse)').matches && Math.abs(innerHeight - rendu.domElement.clientHeight) < 1) return;
    largeur = large();
    taille();
  });
  addEventListener('pointermove', (e) => {
    souris.set((e.clientX / large()) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    if (e.pointerType === 'mouse') gsap.to(etat, { px: souris.x, py: souris.y, duration: 0.9, ease: 'power2.out', overwrite: 'auto' });
  });

  await rendu.compileAsync(scene, camera);
  await plaques.preparer();
  // Tout préparer avant la première image, pour éviter les à-coups pendant le défilement.
  images.forEach((t) => rendu.initTexture(t));
  const coupes = [];
  scene.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; coupes.push(o); } });
  rendu.shadowMap.needsUpdate = true;
  rendu.render(scene, camera);
  coupes.forEach((o) => { o.frustumCulled = true; });

  return {
    aller: (u) => { etat.cible = u; },
    poser: (u) => { etat.cible = etat.u = u; },
    lire: () => etat.u,
    marquer: plaques.viser,
    taille,
    demarrer() {
      gsap.ticker.add((t, ms) => image(t, Math.min(ms / 1000, 0.05), ms));
      gsap.to(etat, { entree: 1, duration: 1.5, ease: 'none' });
    },
    // Porte sous le pointeur au moment du clic.
    porteVisee(e) {
      const i = active();
      if (i < 0) return null;
      souris.set((e.clientX / large()) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
      rayon.setFromCamera(souris, camera);
      return rayon.intersectObject(portes[i].userData.surface).length ? MONDES[i].id : null;
    },
    plonger(id, fini) {
      const i = active();
      if (i < 0 || MONDES[i].id !== id) return fini();
      etat.porte = i;
      gsap.killTweensOf(etat);
      document.documentElement.classList.add('plongee');
      gsap.to(etat, { plonge: 1, duration: 0.95, ease: 'power2.inOut', onComplete: fini });
    },
    // Retour arrière : on ressort de l'écran.
    revenir() {
      gsap.killTweensOf(etat);
      etat.entree = 1;
      document.documentElement.classList.remove('plongee');
      gsap.to(etat, { plonge: 0, duration: 0.7, ease: 'power2.out' });
    },
  };
}
