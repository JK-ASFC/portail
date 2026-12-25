// Photographie et filme l'accueil de chaque site : public/apercus/*.webp et public/videos/*.mp4.
// Une image ou une vidéo n'est remplacée que si la nouvelle a l'air normale ; sinon l'ancienne reste.
// Demande Chromium (npx playwright install chromium) et ffmpeg.
import { execFile } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { chromium } from 'playwright';
import { APPLIS } from '../donnees/applis.mjs';

const lancer = promisify(execFile);
const ffmpeg = (...a) => lancer('ffmpeg', ['-v', 'error', '-y', ...a]);
const public_ = fileURLToPath(new URL('../public/', import.meta.url));
const IPS = 15;
const DUREE = 5;
const voulues = process.argv.slice(2);

// Ce que la vidéo montre. Un geste impossible est ignoré : la page défile quand même.
const GESTES = {
  netwiki: async (p) => { await p.getByText(/Rechercher une commande/).first().click(); await p.keyboard.type('vlan trunk', { delay: 90 }); },
  anigame: async (p) => { await p.locator('input[type=search]:visible').first().click(); await p.keyboard.type('ballon', { delay: 90 }); await p.waitForTimeout(300); await defiler(p); },
  // Pas de défilement sur l'accueil : il affiche les idées des résidents.
  leone: async (p) => { await p.waitForTimeout(900); await p.evaluate(() => { location.hash = '#/jouer'; }); await p.waitForTimeout(500); await defiler(p); },
  'burger-quiz': async (p) => { await p.mouse.move(520, 300, { steps: 12 }); await p.waitForTimeout(900); await p.mouse.move(520, 450, { steps: 12 }); await p.waitForTimeout(900); await p.mouse.move(520, 560, { steps: 12 }); },
  'loup-garou': async (p) => { await p.locator('input:visible').first().click(); await p.keyboard.type('Léa', { delay: 260 }); },
  assistbin: null,
};
const defiler = (p) => p.evaluate(async () => {
  const t0 = performance.now();
  for (let k = 0; k < 1;) {
    await new Promise(requestAnimationFrame);
    k = Math.min(1, (performance.now() - t0) / 3000);
    scrollTo(0, innerHeight * 0.85 * (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2));
  }
});

async function traiter(nav, { id, capture: { url, l, h, style = '' } }) {
  const dossier = await mkdtemp(join(tmpdir(), `capture-${id}-`));
  const page = await nav.newPage({ viewport: { width: l, height: h }, deviceScaleFactor: 1.2, locale: 'fr-FR', timezoneId: 'Europe/Paris', colorScheme: 'dark' });
  try {
    // Sans la base de données : rien de ce que des personnes ont écrit sur ces sites n'est photographié.
    await page.route(/supabase\.co/, (route) => route.abort());
    const r = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    if (!r.ok()) throw new Error(`réponse ${r.status()}`);
    await page.waitForTimeout(6000);
    if ((await page.innerText('body')).trim().length < 40) throw new Error('page vide');
    // Les messages passagers ne doivent pas rester sur la photo.
    await page.addStyleTag({ content: '.toast, [class*="toast"] { display: none !important }' + style });
    const photo = join(dossier, 'photo.png');
    await page.screenshot({ path: photo });
    // Une image presque unie pèse très peu : c'est un écran de chargement ou une erreur.
    if ((await stat(photo)).size < 25000) throw new Error('image presque vide');

    // Le vrai rythme est gardé : chaque image porte son heure.
    const cdp = await page.context().newCDPSession(page);
    const vues = [];
    cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
      vues.push({ t: metadata.timestamp, data });
      await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: l, maxHeight: h });
    const debut = Date.now() / 1000;
    await page.waitForTimeout(500);
    const geste = GESTES[id];
    if (geste) await Promise.race([geste(page), page.waitForTimeout(4000)]).catch((e) => console.warn(`${id} : geste ignoré (${e.message.split('\n')[0]})`));
    else await defiler(page);
    await page.waitForTimeout(Math.max(0, DUREE * 1000 + 200 - (Date.now() / 1000 - debut) * 1000));
    await cdp.send('Page.stopScreencast');

    await lancer('ffmpeg', ['-v', 'error', '-y', '-i', photo, '-vf', "scale='min(1200,iw)':-2", '-c:v', 'libwebp', '-quality', '84', join(dossier, 'photo.webp')]);
    await copyFile(join(dossier, 'photo.webp'), join(public_, 'apercus', `${id}.webp`));
    if (!vues.length) return console.log(`${id} : photo`);
    let v = 0;
    for (let i = 0; i < DUREE * IPS; i++) {
      while (v + 1 < vues.length && vues[v + 1].t <= debut + i / IPS) v++;
      await writeFile(join(dossier, `i${String(i).padStart(3, '0')}.jpg`), Buffer.from(vues[v].data, 'base64'));
    }
    const film = join(dossier, 'film.mp4');
    await ffmpeg('-framerate', String(IPS), '-i', join(dossier, 'i%03d.jpg'), '-vf', `scale=${Math.min(960, l) & ~1}:-2:flags=lanczos,format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', film);
    await copyFile(film, join(public_, 'videos', `${id}.mp4`));
    console.log(`${id} : photo et vidéo (${vues.length} vues, ${Math.round((await stat(film)).size / 1024)} Ko)`);
  } finally {
    await page.close();
    await rm(dossier, { recursive: true, force: true });
  }
}

await mkdir(join(public_, 'videos'), { recursive: true });
const nav = await chromium.launch();
for (const a of APPLIS) {
  if (voulues.length && !voulues.includes(a.id)) continue;
  await traiter(nav, a).catch((e) => console.warn(`${a.id} : ancienne version gardée (${e.message.split('\n')[0]})`));
}
await nav.close();
