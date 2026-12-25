import { animate, motionValue, springValue } from 'motion';
import { creerVerre } from './verre.js';

const milieu = (r, rayon) => [r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2, Math.min(rayon, r.height / 2)];

// Place les plaques de verre derrière le menu et les textes, et anime les gouttes.
export function creerPlaques(rendu) {
  const verre = creerVerre(rendu);
  const opaque = matchMedia('(prefers-reduced-transparency: reduce)').matches;
  const passage = verre.plaque({ biseau: 170, force: 150 });
  const gouttes = verre.plaque({ biseau: 46, force: 62, fusion: 70 });
  const textes = [...document.querySelectorAll('.app .texte, .fin .texte')].map((el) => ({
    el, plaque: verre.plaque({ biseau: 30, force: 44, flou: 6, voile: opaque ? 0.94 : 0.6 }),
  }));
  const nav = document.querySelector('header nav');
  const barre = verre.plaque({ biseau: 20, force: 26, flou: 4, voile: opaque ? 0.94 : 0.55 });
  const bulle = verre.plaque({ biseau: 17, force: 20, voile: 0.3 });
  const loupe = verre.plaque({ biseau: 34, force: 38, loupe: 1.3, voile: 0.45 });

  const etat = { sale: true };
  const salir = () => { etat.sale = true; };

  // La bulle du menu : le bord qui mène part plus vite que celui qui suit, donc elle s'étire.
  const bul = { g: 0, d: 0, a: 0 };
  let lien = null;
  const suivre = (cle, v, stiffness, damping) => {
    bul[`${cle}_`]?.stop();
    bul[`${cle}_`] = animate(bul[cle], v, { type: 'spring', stiffness, damping, onUpdate: (x) => { bul[cle] = x; salir(); } });
  };
  function viser(id, direct) {
    lien = [...nav.children].find((a) => a.hash === `#${id}`) ?? null;
    if (!lien) return suivre('a', 0, 260, 32);
    const n = nav.getBoundingClientRect();
    const r = lien.getBoundingClientRect();
    const [g, d] = [r.left - n.left, r.right - n.left];
    if (direct || bul.a < 0.05) { bul.g_?.stop(); bul.d_?.stop(); Object.assign(bul, { g: g + 14, d: d - 14 }); }
    const droite = g > bul.g;
    suivre('g', g, droite ? 170 : 420, droite ? 19 : 27);
    suivre('d', d, droite ? 420 : 170, droite ? 27 : 19);
    suivre('a', 1, 260, 32);
  }

  // La goutte qui suit la souris devant une porte.
  const etiquette = document.createElement('span');
  etiquette.className = 'goutte';
  etiquette.textContent = 'Entrer';
  etiquette.setAttribute('aria-hidden', 'true');
  document.body.append(etiquette);
  const x = motionValue(0);
  const y = motionValue(0);
  const presence = motionValue(0);
  const sx = springValue(x, { stiffness: 260, damping: 22 });
  const sy = springValue(y, { stiffness: 260, damping: 22 });
  const sp = springValue(presence, { stiffness: 300, damping: 20 });
  [sx, sy, sp].forEach((v) => v.on('change', salir));
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    x.set(e.clientX);
    y.set(e.clientY);
    if (sp.get() < 0.05) { sx.jump(e.clientX); sy.jump(e.clientY); }
  });

  return {
    etat,
    viser,
    taille() { verre.taille(); if (lien) viser(lien.hash.slice(1), true); salir(); },
    preparer: verre.preparer,
    survoler(oui) { if (presence.get() !== +oui) presence.set(+oui); },
    // reste : 1, puis 0 quand le visiteur entre dans l'écran. u : avancée dans la page ; choc : 0 à 1 pendant la traversée d'une porte.
    afficher({ u, t, choc, px, py, fond, encre, leger, reste }) {
      etat.sale = false;
      const [w, h] = [document.documentElement.clientWidth, innerHeight];
      const etroit = w <= 800;
      verre.lumiere.set(-0.5 + px * 0.5, -0.86).normalize();

      // Onde de verre plein écran au passage d'une porte.
      const r = choc * Math.hypot(w, h) * 0.62;
      passage.poser(leger || choc < 0.02 ? 0 : 1, [w / 2, h / 2, r, r, r]);

      // Gouttes de l'accueil : elles tournent, se touchent et fusionnent.
      const vif = Math.max(0, Math.min(1, 1 - (u - 0.12) / 0.3));
      const e = etroit ? w * 0.13 : Math.min(w * 0.052, h * 0.095);
      const cx = etroit ? w * 0.6 : w * 0.755;
      const cy = etroit ? h * 0.29 : h * 0.53;
      const goutte = (a, dx, dy, k) => {
        const m = e * k * (0.4 + 0.6 * vif);
        return [cx + Math.cos(t * 0.42 + a) * e * dx - px * 16 * k, cy + Math.sin(t * 0.55 + a * 1.7) * e * dy + py * 14 * k, m, m, m];
      };
      gouttes.poser(vif, goutte(0, 2.5, 0.9, 1.1), goutte(2.6, 1.9, 1.15, 0.8), goutte(4.4, 2.9, 0.8, 0.55));

      textes.forEach(({ el, plaque }) => {
        const o = +(el.style.opacity || 0) * reste;
        if (!o) return plaque.poser(0);
        plaque.teinter(fond);
        plaque.poser(o, milieu(el.getBoundingClientRect(), 34));
      });

      const n = nav.getBoundingClientRect();
      barre.teinter(fond);
      barre.poser(reste, milieu(n, 99));
      bulle.teinter({ r: 1, g: 1, b: 1 });
      bulle.regler('voile', encre.r + encre.g > 1 ? 0.14 : 0.34); // le texte clair demande un fond plus sombre
      const demi = Math.max(8, (bul.d - bul.g) / 2) + 2;
      const haut = n.height / 2 + 3 - Math.min(5, Math.abs(demi * 2 - (lien?.offsetWidth ?? demi * 2)) * 0.05);
      bulle.poser(Math.max(0, Math.min(1, bul.a)) * reste, [n.left + (bul.g + bul.d) / 2, n.top + n.height / 2, demi, haut, Math.min(demi, haut)]);

      const p = Math.max(0, sp.get());
      loupe.teinter({ r: 0.05, g: 0.03, b: 0.16 });
      loupe.poser(Math.min(1, p * 1.4), [sx.get(), sy.get(), 58 * p, 58 * p, 58 * p]);
      etiquette.style.opacity = Math.min(1, p);
      etiquette.style.transform = `translate(${sx.get()}px, ${sy.get()}px) translate(-50%, -50%) scale(${p})`;

      verre.dessiner();
    },
  };
}
