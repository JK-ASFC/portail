// Relève sur les sites en ligne les chiffres, la date et les nouveautés affichés par le portail.
// Lancé avant chaque construction : si un site ne répond pas, ses dernières valeurs sont gardées.
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { APPLIS } from '../donnees/applis.mjs';

const lancer = promisify(execFile);
const FICHIER = new URL('../donnees/releve.json', import.meta.url);
const lire = async (adresse) => {
  const r = await fetch(adresse, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${r.status} ${adresse}`);
  return r.text();
};
const compter = (texte, motif) => [...texte.matchAll(motif)].length;
const nombre = (texte, motif) => Number(texte.match(motif)?.[1].replace(/\D/g, ''));

const CHIFFRES = {
  async netwiki(site) {
    const page = await lire(site);
    return { articles: nombre(page, /(\d[\d\s]*) articles en français/), aides: nombre(page, /(\d[\d\s]*) aide-mémoires/) };
  },
  async anigame(site) {
    const [jeux, societe] = await Promise.all(['jeux', 'societe'].map((f) => lire(`${site}data/dist/liste-${f}.js`)));
    return { jeux: compter(jeux, /"id":/g), societe: compter(societe, /"id":/g) };
  },
  async leone(site) {
    const [page, i18n] = await Promise.all([lire(site), lire(`${site}js/i18n.js`)]);
    const langues = i18n.match(/LEONE_LANGS = \[(.*?)\n\]/s)?.[1] ?? '';
    const cuisine = [...new Set(page.match(/js\/kitchen-(?:data|more-|plus-)[\w-]*\.js/g))];
    const fichiers = await Promise.all(cuisine.map((f) => lire(site + f)));
    // Une recette : ["identifiant", "Nom", "emoji", "catégorie", …
    return { langues: compter(langues, /code:/g), recettes: fichiers.reduce((s, f) => s + compter(f, /\["[\w-]+",\s*"[^"]+",\s*"[^"]+",\s*"(?:petitdej|entree|plat|dessert|apero|boisson)"/g), 0) };
  },
  async 'burger-quiz'(site) {
    const [equipes, banque] = await Promise.all([lire(`${site}equipes.js`), lire(`${site}data/banque.json`)]);
    return { min: nombre(equipes, /MIN = (\d+)/), max: nombre(equipes, /MAX = (\d+)/), questions: JSON.parse(banque).items.length };
  },
  async 'loup-garou'(site) {
    const [moteur, i18n] = await Promise.all([lire(`${site}js/engine.js`), lire(`${site}js/i18n.js`)]);
    return { roles: compter(moteur.match(/const ROLES = \{(.*?)\n\s*\};/s)?.[1] ?? '', /team:/g), langues: compter(i18n.match(/const LANGS = \[(.*?)\];/s)?.[1] ?? '', /code:/g) };
  },
  async assistbin(site) {
    const liste = [...new Set((await lire(`${site}sw.js`)).match(/js\/tools\/[\w-]+\.js/g))];
    const fichiers = await Promise.all(liste.map((f) => lire(site + f)));
    return { outils: fichiers.reduce((s, f) => s + compter(f, /(?:^|[^\w.])tool\('/g), 0) };
  },
};

// Messages trop techniques pour un visiteur.
const TECHNIQUE = /^(merge|version|veille|test|docs?|chore|build|ci|refactor|style|revert|wip|readme)\b|^\w+(\([^)]*\))?!?:\s|[<>`{}]|\.(m?js|css|html|json|ya?ml)\b|aria-|workflow|checkout|\blots? \d/i;
const resumer = (message) => {
  const t = message.replace(/\s*\(#\d+\)$/, '').trim();
  if (t.length <= 120) return t;
  const court = t.slice(0, 118);
  const coupe = [',', ';', ' et '].map((c) => court.lastIndexOf(c)).filter((i) => i > 50);
  return `${court.slice(0, coupe.length ? Math.max(...coupe) : court.lastIndexOf(' ')).trim()}…`;
};

async function histoire(repo) {
  const dossier = await mkdtemp(join(tmpdir(), 'histoire-'));
  try {
    await lancer('git', ['clone', '-q', '--bare', '--depth', '60', '--filter=blob:none', `https://github.com/JK-ASFC/${repo}`, dossier], { timeout: 60000 });
    const { stdout } = await lancer('git', ['-C', dossier, 'log', '--no-merges', '--format=%cs%x09%s']);
    const lignes = stdout.trim().split('\n').map((l) => l.split('\t'));
    const nouveautes = lignes
      .filter(([, m]) => !TECHNIQUE.test(m.replace(/^[^\p{L}\d]+/u, '')))
      .slice(0, 3).map(([date, m]) => ({ date, texte: resumer(m) }));
    return { date: lignes[0][0], nouveautes };
  } finally {
    await rm(dossier, { recursive: true, force: true });
  }
}

const releve = JSON.parse(await readFile(FICHIER, 'utf8').catch(() => '{}'));
await Promise.all(APPLIS.map(async ({ id, repo, url }) => {
  const garde = releve[id] ?? {};
  const [chiffres, passe] = await Promise.allSettled([CHIFFRES[id](url), histoire(repo)]);
  for (const r of [chiffres, passe]) if (r.status === 'rejected') console.warn(`${id} : ${r.reason.message}`);
  const lus = Object.entries(chiffres.value ?? {});
  // Un zéro ou une valeur illisible signale que le site a changé de forme : on garde l'ancienne.
  const bons = lus.filter(([, v]) => v > 0);
  if (bons.length < lus.length) console.warn(`${id} : chiffre illisible (${lus.filter(([, v]) => !(v > 0)).map(([k]) => k)})`);
  releve[id] = { ...garde, ...passe.value, chiffres: { ...garde.chiffres, ...Object.fromEntries(bons) } };
  if (!releve[id].nouveautes?.length && garde.nouveautes) releve[id].nouveautes = garde.nouveautes;
}));
const trie = Object.fromEntries(APPLIS.map(({ id }) => [id, releve[id]]));
await writeFile(FICHIER, `${JSON.stringify(trie, null, 2)}\n`);
console.log(APPLIS.map(({ id }) => `${id} ${JSON.stringify(trie[id].chiffres)} ${trie[id].date}`).join('\n'));
