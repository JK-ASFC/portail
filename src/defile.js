import gsap from 'gsap';

// Le portail avance seul de porte en porte, pour un forum ou un entretien.
// N'importe quel geste rend la main au visiteur.
export function creerDefile({ sections, arret, lire, couper }) {
  const FIN = sections.length - 1;
  let suite;
  let glisse;
  let veille;

  const carton = document.createElement('aside');
  carton.className = 'carton';
  carton.hidden = true;
  document.body.append(carton);

  function montrer(i) {
    const id = sections[i].id;
    const qr = document.querySelector(`#fiche-${id} figure`);
    carton.hidden = !qr;
    if (qr) carton.replaceChildren(...qr.cloneNode(true).childNodes);
  }

  function aller(i) {
    carton.hidden = true;
    const y = { v: scrollY };
    glisse = gsap.to(y, {
      v: arret(i), duration: 2.6, ease: 'power1.inOut',
      onUpdate: () => scrollTo({ top: y.v, behavior: 'instant' }),
      onComplete: () => { montrer(i); suite = setTimeout(() => (i === FIN ? couper(() => { scrollTo({ top: 0, behavior: 'instant' }); attendre(0); }) : aller(i + 1)), i === FIN ? 6000 : 8000); },
    });
  }
  function attendre(i) { suite = setTimeout(() => aller(i + 1), 4000); }

  const gestes = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  function arreter() {
    clearTimeout(suite);
    glisse?.kill();
    carton.hidden = true;
    veille?.release().catch(() => {});
    veille = null;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    document.documentElement.classList.remove('defile');
    gestes.forEach((g) => removeEventListener(g, arreter, true));
  }

  return async function lancer() {
    document.documentElement.classList.add('defile');
    await document.documentElement.requestFullscreen?.().catch(() => {});
    veille = await navigator.wakeLock?.request('screen').catch(() => null);
    // Le clic qui lance le défilement ne doit pas l'arrêter aussitôt.
    setTimeout(() => gestes.forEach((g) => addEventListener(g, arreter, { capture: true, passive: true })), 300);
    const i = Math.min(FIN, Math.max(0, Math.round(lire())));
    if (i === FIN) scrollTo({ top: 0, behavior: 'instant' });
    attendre(i === FIN ? 0 : i);
  };
}
