// Contrôle les adresses, les images et les vidéos du portail publié.
// S'arrête en erreur si quelque chose manque : GitHub prévient alors le propriétaire du dépôt.
import { APPLIS } from '../donnees/applis.mjs';

const PORTAIL = process.argv[2] ?? 'https://jk-asfc.github.io/portail/';
const soucis = [];

async function verifier(adresse, type) {
  for (let essai = 1; ; essai++) {
    try {
      const r = await fetch(adresse, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'controle-portail' } });
      const recu = r.headers.get('content-type') ?? '';
      const taille = (await r.arrayBuffer()).byteLength;
      if (!r.ok) throw new Error(`réponse ${r.status}`);
      if (type && !recu.startsWith(type)) throw new Error(`type ${recu} au lieu de ${type}`);
      if (!taille) throw new Error('fichier vide');
      return;
    } catch (e) {
      if (essai === 3) return void soucis.push(`${adresse} : ${e.message}`);
      await new Promise((f) => setTimeout(f, essai * 5000));
    }
  }
}

const page = await (await fetch(PORTAIL)).text();
const trouver = (motif) => [...page.matchAll(motif)].map((m) => new URL(m[1].replace(/&amp;/g, '&'), PORTAIL).href);
const liens = trouver(/<a\b[^>]*\bhref="([^"#][^"]*)"/g);
const fichiers = trouver(/\b(?:src|poster|data-video)="([^"]+)"/g).concat(trouver(/<link\b[^>]*\bhref="([^"]+)"/g), trouver(/og:image" content="([^"]+)"/g));
const type = (u) => (/\.(webp|jpg|png|svg)$/.test(u) ? 'image/' : /\.mp4$/.test(u) ? 'video/' : undefined);

for (const { id } of APPLIS) if (!page.includes(`id="${id}"`)) soucis.push(`la porte ${id} manque dans la page`);
const tout = [...new Set([...liens, ...fichiers])];
await Promise.all(tout.map((u) => verifier(u, type(u))));

console.log(`${tout.length} adresses contrôlées, ${soucis.length} souci(s)`);
if (soucis.length) {
  console.error(soucis.map((s) => `- ${s}`).join('\n'));
  process.exit(1);
}
