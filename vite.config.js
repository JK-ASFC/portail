import { defineConfig } from 'vite';

// Chemins relatifs : le site marche sous /portail/ comme à la racine d'un domaine.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900 } });
