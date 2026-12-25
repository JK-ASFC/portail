import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { choix, preparerCommandes } from './commandes.js';
import { creerDefile } from './defile.js';
import { sons } from './sons.js';

const html = document.documentElement;
const $$ = (s) => [...document.querySelectorAll(s)];
const sections = $$('main > section');
const liens = $$('header nav a');
const FIN = sections.length - 1;

function marquer(id) {
  liens.forEach((a) => (a.hash === `#${id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
}

function webgl() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

async function lancer3D() {
  const [{ creerMonde }, { creerLettres }] = await Promise.all([import('./monde.js'), import('./lettres.js')]);
  // La page simple reste affichée et utilisable pendant que la 3D se prépare.
  const monde = await creerMonde(document.getElementById('scene'));
  // On rouvre à la section que le visiteur lisait : les deux mises en page n'ont pas la même hauteur.
  const lue = sections.findLast((s) => s.getBoundingClientRect().top < innerHeight * 0.4);
  const ancre = scrollY > 40 ? lue : sections.find((s) => `#${s.id}` === location.hash);
  html.classList.add('monde');
  monde.taille();
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const haut = (s) => s.getBoundingClientRect().top + scrollY;
  const arret = (i) => haut(sections[i]) + (i > 0 && i < FIN ? sections[i].offsetHeight * 0.18 : 0);

  let bornes = [];
  const position = (y) => {
    const n = bornes.length - 1;
    for (let i = n; i > 0; i--) if (y >= bornes[i]) return i === n ? n : i + (y - bornes[i]) / (bornes[i + 1] - bornes[i]);
    return Math.max(0, y / bornes[1]);
  };
  const mesurer = () => {
    bornes = sections.map(haut);
    bornes[FIN] = Math.min(bornes[FIN], html.scrollHeight - innerHeight);
  };
  ScrollTrigger.create({
    start: 0, end: 'max',
    onRefresh: () => { mesurer(); monde.aller(position(scrollY)); },
    onUpdate: () => monde.aller(position(scrollY)),
  });
  mesurer();

  // Chaque texte apparaît devant sa porte et s'efface au passage.
  const textes = sections.map((s) => s.querySelector('.texte'));
  const { clamp } = gsap.utils;
  let courante = -1;
  const titres = sections.map((s) => s.querySelector('h1, h2'));
  const reveler = creerLettres(titres);
  gsap.ticker.add(() => {
    const u = monde.lire();
    textes.forEach((el, i) => {
      const k = u - i;
      const o = i === 0 ? clamp(0, 1, 1 - (k - 0.25) / 0.3)
        : i === FIN ? clamp(0, 1, (k + 0.12) / 0.1)
          : Math.min(clamp(0, 1, (k + 0.06) / 0.12), clamp(0, 1, (0.58 - k) / 0.08));
      if (el._o === o) return;
      if (!el._o && o) reveler(i);
      el._o = o;
      el.style.opacity = o;
      el.classList.toggle('absent', o === 0);
      if (i) el.style.transform = `translateY(${k < 0.2 ? (1 - o) * 28 : 0}px)`;
    });
    const i = Math.min(FIN, Math.floor(u + 0.2));
    if (i !== courante) { courante = i; marquer(sections[i].id); monde.marquer(sections[i].id); sons.porte(sections[i].id); }
  });

  const viser = (id, doux = true) => {
    const i = sections.findIndex((s) => s.id === id);
    if (i < 0) return false;
    scrollTo({ top: arret(i), behavior: doux ? 'smooth' : 'instant' });
    return true;
  };

  let depart = false;
  const entrer = (id, url) => {
    if (depart) return;
    depart = true;
    sons.passage();
    monde.plonger(id, () => { location.href = url; });
  };

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    const simple = e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
    if (!simple) return;
    if (a?.hash && a.pathname === location.pathname && a.host === location.host) {
      if (viser(a.hash.slice(1))) {
        e.preventDefault();
        history.replaceState(null, '', a.hash);
        const cible = document.getElementById(a.hash.slice(1)).querySelector('h1, h2');
        cible.tabIndex = -1;
        if (e.detail === 0) setTimeout(() => cible.focus({ preventScroll: true }), 900);
      }
    } else if (a?.dataset.entrer) {
      e.preventDefault();
      entrer(a.dataset.entrer, a.href);
    } else if (!a) {
      const id = monde.porteVisee(e);
      if (id) entrer(id, document.querySelector(`#${id} [data-entrer]`).href);
    }
  });
  // Retour arrière depuis une appli : la page peut être restaurée telle quelle.
  addEventListener('pageshow', (e) => { if (e.persisted) { depart = false; monde.revenir(); } });

  // Sur téléphone, un balayage de côté passe d'une porte à l'autre.
  let doigt = null;
  addEventListener('touchstart', (e) => { doigt = e.touches.length === 1 && !e.target.closest('dialog') ? e.touches[0] : null; }, { passive: true });
  addEventListener('touchend', (e) => {
    if (!doigt) return;
    const dx = e.changedTouches[0].clientX - doigt.clientX;
    const dy = e.changedTouches[0].clientY - doigt.clientY;
    if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    viser(sections[Math.max(0, Math.min(FIN, courante + (dx < 0 ? 1 : -1)))].id);
  }, { passive: true });

  // Saut sans traverser toutes les portes à reculons.
  const couverture = document.createElement('div');
  couverture.className = 'couverture';
  document.body.append(couverture);
  const couper = (faire) => gsap.timeline()
    .to(couverture, { opacity: 1, duration: 0.4 })
    .call(() => { faire(); monde.poser(position(scrollY)); })
    .to(couverture, { opacity: 0, duration: 0.6 }, '+=0.2');
  const lancerDefile = creerDefile({ sections, arret, lire: monde.lire, couper });
  $$('[data-action="presentation"]').forEach((b) => b.addEventListener('click', lancerDefile));
  $$('[data-action="sons"]').forEach((b) => b.addEventListener('click', () => {
    const oui = sons.basculer();
    b.setAttribute('aria-pressed', oui);
    b.textContent = oui ? 'Sons activés' : 'Sons coupés';
  }));

  if (ancre) viser(ancre.id, false);
  ScrollTrigger.refresh();
  monde.poser(position(scrollY));
  monde.demarrer();
}

// Le choix du visiteur passe avant le réglage du système.
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const en3D = webgl() && (choix.lire() ?? (calme ? 'legere' : '3d')) === '3d';
preparerCommandes(en3D);
if (en3D) {
  lancer3D().catch((err) => {
    console.error('Version 3D indisponible, affichage simple.', err);
    html.classList.remove('monde');
  });
}
