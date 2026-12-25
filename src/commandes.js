// Fiches, état des sites et réglages : tout ce qui marche avec ou sans la 3D.
const $$ = (s) => [...document.querySelectorAll(s)];
const CLE = 'portail-version';

export const choix = {
  lire() { try { return localStorage.getItem(CLE); } catch { return null; } },
  garder(v) { try { localStorage.setItem(CLE, v); } catch { /* navigation privée : le choix vaut pour cette page */ } },
};

function fiches() {
  document.addEventListener('click', (e) => {
    const ouvrir = e.target.closest('[data-fiche]');
    if (ouvrir) return document.getElementById(`fiche-${ouvrir.dataset.fiche}`).showModal();
    const boite = e.target.closest('dialog');
    // Un clic sur le voile, en dehors du contenu, ferme aussi la fiche.
    if (boite && (e.target === boite || e.target.closest('[data-fermer]'))) boite.close();
  }, true);
}

// Les six sites partagent l'adresse du portail : on peut donc vraiment les interroger.
async function etats() {
  await Promise.all($$('[data-etat]').map(async (p) => {
    const url = document.querySelector(`#${p.dataset.etat} .bouton`).href;
    const essayer = () => fetch(url, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(8000) }).then((r) => r.ok, () => null);
    let ok = await essayer();
    if (ok === null && navigator.onLine) ok = await essayer();
    // Sans réponse et sans réseau, c'est le visiteur qui est hors ligne, pas le site.
    if (ok === null && !navigator.onLine) return;
    p.dataset.ok = !!ok;
    p.textContent = ok ? 'En ligne' : 'En panne';
  }));
}

// Dans la version simple, la vidéo ne tourne que lorsqu'elle est à l'écran.
function videos() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
  const vues = new IntersectionObserver((liste) => liste.forEach(({ target: v, isIntersecting }) => {
    if (!isIntersecting) return v.pause();
    if (!v.src) v.src = v.dataset.video;
    v.play().catch(() => {});
  }), { threshold: 0.5 });
  $$('[data-video]').forEach((v) => vues.observe(v));
}

export function preparerCommandes(en3D) {
  fiches();
  videos();
  etats();
  $$('[data-action="version"]').forEach((b) => {
    b.textContent = en3D ? 'Version légère' : 'Version 3D';
    b.addEventListener('click', () => { choix.garder(en3D ? 'legere' : '3d'); location.reload(); });
  });
  // La 3D reste lente malgré les réductions : on propose l'autre version, sans l'imposer.
  addEventListener('portail:lent', () => {
    const avis = document.createElement('p');
    avis.className = 'avis';
    avis.setAttribute('role', 'status');
    avis.innerHTML = 'La 3D est lente sur cet appareil. <button type="button">Passer en version légère</button><button type="button" aria-label="Fermer">×</button>';
    const [oui, non] = avis.querySelectorAll('button');
    oui.addEventListener('click', () => { choix.garder('legere'); location.reload(); });
    non.addEventListener('click', () => avis.remove());
    document.body.append(avis);
  }, { once: true });
}
