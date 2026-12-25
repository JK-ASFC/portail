import * as THREE from 'three';

// Chaque porte a sa silhouette : une baie réseau, une rosace de kermesse,
// une arche de résidence, un burger, une ogive et une maison.
const PROF = 1.5;

function rectArrondi(chemin, x, y, w, h, r) {
  chemin.moveTo(x + r, y);
  chemin.lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r);
  chemin.lineTo(x + w, y + h - r).quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  chemin.lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r);
  chemin.lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y);
  return chemin;
}

function polaire(cx, cy, rayon, n) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const r = rayon(a);
    return new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  });
}

function arc(cx, cy, r, de, a, n = 28) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = de + ((a - de) * i) / n;
    return new THREE.Vector2(cx + Math.cos(t) * r, cy + Math.sin(t) * r);
  });
}

// Porte posée au sol : le contour extérieur puis l'intérieur à rebours.
function enU(dehors, dedans) {
  return { cadre: new THREE.Shape([...dehors, ...[...dedans].reverse()]), ecran: new THREE.Shape(dedans) };
}

// Salade, fromage, steak et graines de sésame, posés sur le pain.
function garnirBurger() {
  const g = new THREE.Group();
  const couche = (couleur, y, h, onde, nb, avance = 0) => {
    const haut = [];
    const bas = [];
    for (let i = 0; i <= 90; i++) {
      const x = -4.55 + (9.1 * i) / 90;
      haut.push(new THREE.Vector2(x, y + h));
      bas.push(new THREE.Vector2(x, y - Math.abs(Math.sin((i / 90) * Math.PI * nb)) * onde));
    }
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape([...haut, ...bas.reverse()]), { depth: 0.28, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.6 }));
    m.position.z = PROF / 2 + avance;
    m.castShadow = true;
    g.add(m);
  };
  couche('#7ed957', 5.55, 0.2, 0.3, 13);
  couche('#e23b2e', 5.85, 0.16, 0, 1);
  couche('#6b3420', 0.68, 0.26, 0, 1);
  couche('#ffd23f', 0.5, 0.1, 0.3, 5, 0.1);
  const graines = [[-2.3, 6.55], [-1.2, 7.05], [-0.3, 6.5], [0.7, 7.1], [1.5, 6.5], [2.5, 6.7], [-3.1, 6.3], [3.2, 6.3]];
  const graine = new THREE.SphereGeometry(0.15, 10, 8);
  const blanc = new THREE.MeshLambertMaterial({ color: '#fff0c9' });
  graines.forEach(([x, y], i) => {
    const m = new THREE.Mesh(graine, blanc);
    m.position.set(x, y, PROF / 2 + 0.06);
    m.scale.set(0.75, 1.25, 0.5);
    m.rotation.z = (i % 3) - 1;
    g.add(m);
  });
  return g;
}

// Toit débordant et cheminée de la maison.
function garnirMaison() {
  const g = new THREE.Group();
  const v = (x, y) => new THREE.Vector2(x, y);
  const poser = (forme, profondeur, couleur, z) => {
    const geo = new THREE.ExtrudeGeometry(forme, { depth: profondeur, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.6 }));
    m.position.z = z;
    m.castShadow = true;
    g.add(m);
  };
  poser(new THREE.Shape([v(2, 6), v(3, 5.6), v(3, 7.7), v(2, 7.7)]), 0.8, '#ffffff', -0.6);
  poser(new THREE.Shape([v(-4.75, 4.68), v(0, 7.42), v(4.75, 4.68), v(4.75, 5.3), v(0, 8.05), v(-4.75, 5.3)]), PROF + 0.5, '#e2445c', -PROF / 2 - 0.25);
  return g;
}

const FORMES = {
  netwiki() {
    const cadre = rectArrondi(new THREE.Shape(), -4.3, 0.15, 8.6, 6.1, 0.35);
    cadre.holes.push(rectArrondi(new THREE.Path(), -3.7, 0.7, 7.4, 5, 0.12));
    return { cadre, ecran: rectArrondi(new THREE.Shape(), -3.7, 0.7, 7.4, 5, 0.12), l: 8.6, h: 6.25 };
  },
  anigame() {
    const cy = 3.75;
    const trou = polaire(0, cy, (a) => 2.4 / (Math.abs(Math.cos(a)) ** 10 + Math.abs(Math.sin(a)) ** 10) ** 0.1, 96);
    const cadre = new THREE.Shape(polaire(0, cy, (a) => 3.52 + 0.2 * Math.cos(a * 14), 224));
    cadre.holes.push(new THREE.Path(trou));
    return { cadre, ecran: new THREE.Shape(trou), l: 7.4, h: 7.5 };
  },
  leone() {
    const v = (x, y) => new THREE.Vector2(x, y);
    const f = enU(
      [v(3.5, 0), ...arc(0, 3.7, 3.5, 0, Math.PI), v(-3.5, 0)],
      [v(2.9, 0), ...arc(0, 3.7, 2.9, 0, Math.PI), v(-2.9, 0)],
    );
    return { ...f, l: 7, h: 7.2 };
  },
  'burger-quiz'() {
    const v = (x, y) => new THREE.Vector2(x, y);
    const dome = Array.from({ length: 41 }, (_, i) => {
      const a = (i / 40) * Math.PI;
      return v(Math.cos(a) * 4.3, 5.5 + Math.sin(a) ** 0.8 * 2.2);
    });
    const cadre = new THREE.Shape([v(4.3, 1.1), ...dome, v(-4.3, 1.1), ...arc(-3.2, 1.1, 1.1, Math.PI, Math.PI * 1.5, 10), ...arc(3.2, 1.1, 1.1, -Math.PI / 2, 0, 10)]);
    cadre.holes.push(rectArrondi(new THREE.Path(), -3.45, 1, 6.9, 4.6, 0.15));
    return { cadre, ecran: rectArrondi(new THREE.Shape(), -3.45, 1, 6.9, 4.6, 0.15), l: 8.8, h: 7.7, garnir: garnirBurger };
  },
  'loup-garou'() {
    const v = (x, y) => new THREE.Vector2(x, y);
    const s = 2.3;
    const ogive = (r) => {
      const fin = Math.acos(3.2 / r);
      return [v(r - 3.2, 0), ...arc(-3.2, s, r, 0, fin), ...arc(3.2, s, r, Math.PI - fin, Math.PI), v(3.2 - r, 0)];
    };
    return { ...enU(ogive(6.4), ogive(5.75)), l: 6.4, h: 7.85 };
  },
  assistbin() {
    const v = (x, y) => new THREE.Vector2(x, y);
    const cadre = new THREE.Shape([v(-4, 0), v(4, 0), v(4, 5.2), v(0, 7.5), v(-4, 5.2)]);
    cadre.holes.push(rectArrondi(new THREE.Path(), -3.45, 0.45, 6.9, 4.4, 0.12));
    cadre.holes.push(new THREE.Path(polaire(0, 6.05, () => 0.48, 32)));
    return { cadre, ecran: rectArrondi(new THREE.Shape(), -3.45, 0.45, 6.9, 4.4, 0.12), l: 9.2, h: 8, garnir: garnirMaison };
  },
};

const sommet = /* glsl */ `
  varying vec2 vUv;
  varying float vLoin;
  void main() {
    vUv = uv;
    vec4 vue = modelViewMatrix * vec4(position, 1.0);
    vLoin = -vue.z;
    gl_Position = projectionMatrix * vue;
  }`;

// L'aperçu ondule comme une surface d'eau autour du pointeur et quand on la traverse.
const fragment = /* glsl */ `
  uniform sampler2D image;
  uniform vec2 pointeur;
  uniform float temps, onde, choc, opacite, film;
  uniform vec3 fogColor;
  uniform float fogNear, fogFar;
  varying vec2 vUv;
  varying float vLoin;
  void main() {
    vec2 d = vUv - pointeur;
    float r = length(d);
    float vague = sin(r * 34.0 - temps * 5.0) * exp(-r * 5.0) * onde * 0.007;
    vec2 c = vUv - 0.5;
    float rc = length(c);
    vague += sin(rc * 26.0 - choc * 14.0) * choc * 0.035;
    vec2 dir = normalize(d * onde + c * choc + 1e-4);
    vec3 couleur = texture2D(image, clamp(vUv + dir * vague, 0.0, 1.0)).rgb;
    // Three.js ne décode pas la gamme d'une vidéo dans un shader maison.
    if (film > 0.5) couleur = mix(couleur / 12.92, pow((couleur + 0.055) / 1.055, vec3(2.4)), step(0.04045, couleur));
    couleur = max(couleur + vague * 4.0, 0.0);
    couleur = mix(couleur, fogColor, smoothstep(fogNear, fogFar, vLoin));
    gl_FragColor = vec4(couleur, opacite);
    #include <colorspace_fragment>
  }`;

export function creerPorte(monde, image) {
  const { cadre, ecran, l, h, garnir } = FORMES[monde.id]();
  const groupe = new THREE.Group();

  const geo = new THREE.ExtrudeGeometry(cadre, { depth: PROF, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 20 });
  geo.translate(0, 0, -PROF / 2);
  const corps = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: monde.porte, roughness: 0.5 }));
  corps.castShadow = corps.receiveShadow = true;
  groupe.add(corps);
  if (garnir) corps.add(garnir());

  const geoEcran = new THREE.ShapeGeometry(ecran, 24);
  geoEcran.computeBoundingBox();
  const { min, max } = geoEcran.boundingBox;
  const p = geoEcran.attributes.position;
  const uv = geoEcran.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y));
  const surface = new THREE.Mesh(geoEcran, new THREE.ShaderMaterial({
    vertexShader: sommet, fragmentShader: fragment, transparent: true, fog: true, side: THREE.DoubleSide,
    uniforms: {
      image: { value: image }, pointeur: { value: new THREE.Vector2(0.5, 0.5) },
      temps: { value: 0 }, onde: { value: 0 }, choc: { value: 0 }, opacite: { value: 1 }, film: { value: 0 },
      fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 100 },
    },
  }));
  surface.position.z = 0.1;
  groupe.add(surface);

  groupe.userData = { l, h, surface, corps, id: monde.id };
  return groupe;
}
