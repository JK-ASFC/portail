import { existsSync } from 'node:fs';
import qrcode from 'qrcode-generator';
import { APPLIS } from './applis.mjs';

const html = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const jour = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(/^1 /, '1er ');
const icone = (a) => `<svg viewBox="0 0 24 24" aria-hidden="true">${a.icone}</svg>`;
const code = (a) => `https://github.com/JK-ASFC/${a.repo}`;
const deNom = (a) => (/^[aeiou]/i.test(a.nom) ? `d’${a.nom}` : `de ${a.nom}`);

function qr(texte) {
  const q = qrcode(0, 'M');
  q.addData(texte);
  q.make();
  const t = q.getModuleCount();
  let d = '';
  for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg class="qr" viewBox="-3 -3 ${t + 6} ${t + 6}" role="img" aria-label="QR code vers ${html(texte)}" shape-rendering="crispEdges"><path fill="#fff" d="M-3-3h${t + 6}v${t + 6}h-${t + 6}z"/><path d="${d}"/></svg>`;
}

function apercu(a) {
  const { l, h } = a.capture;
  const image = `./apercus/${a.id}.webp`;
  return existsSync(new URL(`../public/videos/${a.id}.mp4`, import.meta.url))
    ? `<video data-video="./videos/${a.id}.mp4" poster="${image}" width="${l}" height="${h}" muted loop playsinline preload="none"></video>`
    : `<img src="${image}" width="${l}" height="${h}" alt="" loading="lazy">`;
}

const porte = (a, r) => `    <section class="app" id="${a.id}" data-monde="${a.id}">
      <div class="panneau">
        <a class="apercu" href="${a.url}" tabindex="-1" aria-hidden="true">${apercu(a)}</a>
        <div class="texte">
          <h2>${a.nom}</h2>
          <p class="etat"><span class="pastille" data-etat="${a.id}"></span><span>Mis à jour le <time datetime="${r.date}">${jour(r.date)}</time></span></p>
          <p class="phrase">${html(a.phrase)}</p>
          <ul class="faits">
${[...a.faits(r.chiffres), a.court].map((f) => `            <li>${html(f)}</li>`).join('\n')}
          </ul>
          <p class="actions">
            <a class="bouton" data-entrer="${a.id}" href="${a.url}">Ouvrir ${a.nom}</a>
            <button type="button" class="lien" data-fiche="${a.id}">En savoir plus<span class="cache"> sur ${a.nom}</span></button>
          </p>
        </div>
      </div>
    </section>`;

function fiche(a, r) {
  const ami = APPLIS.find((b) => b.id === a.avec[0]);
  return `  <dialog class="fiche" id="fiche-${a.id}" data-monde="${a.id}" aria-labelledby="titre-${a.id}">
    <button type="button" class="fermer" data-fermer aria-label="Fermer">×</button>
    <h2 id="titre-${a.id}">${a.nom}</h2>
    <div class="colonnes">
      <div>
        <h3>Dernières nouveautés</h3>
        <ul class="nouveautes">
${r.nouveautes.map((v) => `          <li><time datetime="${v.date}">${jour(v.date)}</time>${html(v.texte)}</li>`).join('\n')}
        </ul>
        <h3>Ce qu'il faut</h3>
        <dl>
${Object.entries(a.besoins).map(([k, v]) => `          <div><dt>${k}</dt><dd>${html(v)}</dd></div>`).join('\n')}
        </dl>
        <h3>Va bien avec</h3>
        <p>${html(a.avec[1])} <a href="#${ami.id}" data-fermer>Voir ${ami.nom}</a></p>
      </div>
      <figure>
        ${qr(a.url)}
        <figcaption>À scanner pour ouvrir ${a.nom} sur un téléphone</figcaption>
      </figure>
    </div>
    <p class="actions">
      <a class="bouton" href="${a.url}">Ouvrir ${a.nom}</a>
${a.plus ? `      <a class="lien" href="${a.plus[1]}">${a.plus[0]}</a>\n` : ''}      <a class="lien" href="${code(a)}">Voir le code<span class="cache"> ${deNom(a)}</span></a>
    </p>
  </dialog>`;
}

export function remplir(gabarit, releve) {
  const liste = (f) => APPLIS.map((a) => f(a, releve[a.id])).join('\n');
  const morceaux = {
    menu: liste((a) => `      <a href="#${a.id}">${icone(a)}<span>${a.nom}</span></a>`),
    acces: liste((a) => `            <li><a href="${a.url}">${icone(a)}${a.nom}</a></li>`),
    vitrine: liste((a) => `        <img src="./apercus/${a.id}.webp" alt="" data-monde="${a.id}">`),
    portes: APPLIS.map((a) => porte(a, releve[a.id])).join('\n\n'),
    liste: liste((a) => `          <li><a data-entrer="${a.id}" href="${a.url}">${icone(a)}${a.nom}</a><a class="lien" href="${code(a)}">Code<span class="cache"> ${deNom(a)}</span></a></li>`),
    fiches: APPLIS.map((a) => fiche(a, releve[a.id])).join('\n'),
  };
  return gabarit.replace(/<!--(\w+)-->/g, (tout, cle) => morceaux[cle] ?? tout);
}
