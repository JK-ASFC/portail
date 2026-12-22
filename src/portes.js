import * as THREE from 'three';

// Chaque porte a sa silhouette : une baie réseau, une rosace de kermesse,
// une arche de résidence et une ogive.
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
  'loup-garou'() {
    const v = (x, y) => new THREE.Vector2(x, y);
    const s = 2.3;
    const ogive = (r) => {
      const fin = Math.acos(3.2 / r);
      return [v(r - 3.2, 0), ...arc(-3.2, s, r, 0, fin), ...arc(3.2, s, r, Math.PI - fin, Math.PI), v(3.2 - r, 0)];
    };
    return { ...enU(ogive(6.4), ogive(5.75)), l: 6.4, h: 7.85 };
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
  uniform float temps, onde, choc, opacite;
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
    couleur = max(couleur + vague * 4.0, 0.0);
    couleur = mix(couleur, fogColor, smoothstep(fogNear, fogFar, vLoin));
    gl_FragColor = vec4(couleur, opacite);
    #include <colorspace_fragment>
  }`;

export function creerPorte(monde, image) {
  const { cadre, ecran, l, h } = FORMES[monde.id]();
  const groupe = new THREE.Group();

  const geo = new THREE.ExtrudeGeometry(cadre, { depth: PROF, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 20 });
  geo.translate(0, 0, -PROF / 2);
  const corps = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: monde.porte, roughness: 0.5 }));
  corps.castShadow = corps.receiveShadow = true;
  groupe.add(corps);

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
      temps: { value: 0 }, onde: { value: 0 }, choc: { value: 0 }, opacite: { value: 1 },
      fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 100 },
    },
  }));
  surface.position.z = 0.1;
  groupe.add(surface);

  groupe.userData = { l, h, surface, corps, id: monde.id };
  return groupe;
}
