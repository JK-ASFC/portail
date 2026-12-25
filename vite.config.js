import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { remplir } from './donnees/page.mjs';

// index.html est un gabarit : les portes, la liste et les fiches sont écrites à la
// construction, avec les derniers chiffres de donnees/releve.json.
const page = {
  name: 'portail-page',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => remplir(html, JSON.parse(readFileSync(new URL('./donnees/releve.json', import.meta.url)))),
  },
};

// Chemins relatifs : le site marche sous /portail/ comme à la racine d'un domaine.
export default defineConfig({ base: './', plugins: [page], build: { chunkSizeWarningLimit: 900 } });
