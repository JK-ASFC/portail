import * as THREE from 'three';

// Verre liquide : l'image 3D déjà dessinée est copiée, puis chaque plaque la redessine
// en la courbant sur ses bords, comme une lentille. Contrairement à backdrop-filter,
// la réfraction est réelle et identique dans tous les navigateurs.
const sommet = /* glsl */ `
  uniform vec4 zone;
  uniform vec2 ecran;
  void main() {
    vec2 p = mix(zone.xy, zone.zw, position.xy * 0.5 + 0.5) / ecran;
    gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
  }`;

const fragment = /* glsl */ `
  uniform sampler2D fond, petit;
  uniform vec2 ecran, lumiere;
  uniform vec4 formes[3];
  uniform float rayons[3];
  uniform int nombre;
  uniform float dpr, fusion, biseau, force, flou, voile, loupe, alpha;
  uniform vec3 teinte;

  float boite(vec2 p, vec4 b, float r) {
    vec2 q = abs(p - b.xy) - b.zw + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
  // Les formes proches fusionnent comme des gouttes d'eau.
  float distance2(vec2 p) {
    float d = boite(p, formes[0], rayons[0]);
    for (int i = 1; i < 3; i++) {
      if (i >= nombre) break;
      float e = boite(p, formes[i], rayons[i]);
      float h = clamp(0.5 + 0.5 * (d - e) / fusion, 0.0, 1.0);
      d = mix(d, e, h) - fusion * h * (1.0 - h);
    }
    return d;
  }
  vec3 lireFlou(vec2 p) {
    return texture2D(petit, clamp(vec2(p.x, ecran.y - p.y) / ecran, 0.004, 0.996)).rgb;
  }
  vec3 lire(vec2 p) {
    return texture2D(fond, clamp(vec2(p.x, ecran.y - p.y) / ecran, 0.001, 0.999)).rgb;
  }
  void main() {
    vec2 p = vec2(gl_FragCoord.x, ecran.y * dpr - gl_FragCoord.y) / dpr;
    float d = distance2(p);
    if (d > 26.0) discard;
    // Le milieu des plaques est plat : inutile d'y calculer la courbure.
    vec2 n = d < -biseau ? vec2(0.0) : normalize(vec2(distance2(p + vec2(1.0, 0.0)) - d, distance2(p + vec2(0.0, 1.0)) - d) + 1e-5);
    float bord = clamp(1.0 + d / biseau, 0.0, 1.0);
    vec2 pli = -n * bord * bord * bord * force;
    vec2 q = formes[0].xy + (p - formes[0].xy) / loupe;

    vec3 c = vec3(0.0);
    if (flou > 0.0) {
      vec2 s = q + pli;
      c = 0.25 * (lireFlou(s + vec2(flou, flou * 0.4)) + lireFlou(s + vec2(-flou * 0.4, flou))
        + lireFlou(s - vec2(flou, flou * 0.4)) + lireFlou(s + vec2(flou * 0.4, -flou)));
    } else if (bord <= 0.0) {
      c = lire(q);
    } else {
      c = vec3(lire(q + pli * 0.82).r, lire(q + pli).g, lire(q + pli * 1.18).b);
    }
    c = mix(c, teinte, voile);

    // Arête brillante, plus vive face à la lumière et à l'opposé.
    float face = dot(n, lumiere);
    float arete = smoothstep(2.0, 0.0, abs(d + 1.1));
    c += arete * (0.16 + 0.74 * face * face);
    c += bord * bord * 0.13 * max(-face, 0.0);
    c -= bord * bord * 0.07 * max(face, 0.0);

    float dedans = smoothstep(0.6, -0.6, d);
    float ombre = 0.17 * exp(-max(d, 0.0) * 0.16);
    gl_FragColor = vec4(mix(vec3(0.04, 0.02, 0.16), c, dedans), mix(ombre, 1.0, dedans) * alpha);
  }`;

export function creerVerre(rendu) {
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const geo = new THREE.PlaneGeometry(2, 2);
  const communs = {
    fond: { value: null }, petit: { value: null }, ecran: { value: new THREE.Vector2() },
    dpr: { value: 1 }, lumiere: { value: new THREE.Vector2(-0.5, -0.86) },
  };
  let copie = null;

  // Copie au quart de la taille : le flou des plaques n'y lit que quatre points.
  const petit = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  communs.petit.value = petit.texture;
  const reduire = new THREE.Scene();
  const reduction = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { fond: communs.fond, pas: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 v; void main() { v = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D fond; uniform vec2 pas; varying vec2 v;
      void main() {
        gl_FragColor = 0.25 * (texture2D(fond, v + pas) + texture2D(fond, v - pas)
          + texture2D(fond, v + pas * vec2(1.0, -1.0)) + texture2D(fond, v + pas * vec2(-1.0, 1.0)));
      }`,
    depthTest: false, depthWrite: false,
  }));
  reduction.frustumCulled = false;
  reduire.add(reduction);

  function plaque(reglages) {
    const u = {
      ...communs,
      zone: { value: new THREE.Vector4() },
      formes: { value: [0, 1, 2].map(() => new THREE.Vector4()) },
      rayons: { value: [0, 0, 0] },
      nombre: { value: 1 }, fusion: { value: 40 }, biseau: { value: 26 }, force: { value: 34 },
      flou: { value: 0 }, voile: { value: 0 }, loupe: { value: 1 }, alpha: { value: 0 },
      teinte: { value: new THREE.Vector3() },
    };
    for (const k in reglages) u[k].value = reglages[k];
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      vertexShader: sommet, fragmentShader: fragment, uniforms: u,
      transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    }));
    m.frustumCulled = false;
    m.renderOrder = scene.children.length;
    scene.add(m);
    return {
      // formes : [centre x, centre y, demi-largeur, demi-hauteur, rayon], en pixels CSS.
      poser(alpha, ...formes) {
        m.visible = alpha > 0.004;
        u.alpha.value = alpha;
        if (!m.visible) return;
        const z = u.zone.value.set(1e5, 1e5, -1e5, -1e5);
        u.nombre.value = formes.length;
        formes.forEach(([x, y, l, h, r], i) => {
          u.formes.value[i].set(x, y, l, h);
          u.rayons.value[i] = r;
          z.set(Math.min(z.x, x - l - 28), Math.min(z.y, y - h - 28), Math.max(z.z, x + l + 28), Math.max(z.w, y + h + 28));
        });
      },
      regler(k, v) { u[k].value = v; },
      teinter(c) { u.teinte.value.set(c.r, c.g, c.b); },
    };
  }

  return {
    plaque,
    lumiere: communs.lumiere.value,
    taille() {
      const c = rendu.domElement;
      copie?.dispose();
      copie = new THREE.FramebufferTexture(c.width, c.height);
      copie.minFilter = copie.magFilter = THREE.LinearFilter;
      communs.fond.value = copie;
      petit.setSize(Math.ceil(c.width / 4), Math.ceil(c.height / 4));
      reduction.material.uniforms.pas.value.set(1 / c.width, 1 / c.height);
      communs.ecran.value.set(document.documentElement.clientWidth, innerHeight);
      communs.dpr.value = c.height / innerHeight;
    },
    dessiner() {
      if (!scene.children.some((m) => m.visible)) return;
      rendu.copyFramebufferToTexture(copie);
      rendu.setRenderTarget(petit);
      rendu.render(reduire, camera);
      rendu.setRenderTarget(null);
      rendu.autoClear = false;
      rendu.render(scene, camera);
      rendu.autoClear = true;
    },
    preparer: () => rendu.compileAsync(scene, camera),
  };
}
