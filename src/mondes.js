// Couleurs et position de chaque monde. `cote` choisit d'où la caméra regarde la
// porte (-1 gauche, 1 droite) ; sans lui, les côtés alternent. Pour ajouter une appli : une entrée ici,
// une porte dans portes.js, un décor dans decors.js et une <section> dans index.html.
export const PALE = { fond: '#dcdff0', encre: '#17143a' };

export const MONDES = [
  { id: 'netwiki', x: 0, fond: '#2b2fe0', encre: '#f1f4ff', porte: '#5fe0ff' },
  { id: 'anigame', x: 4, fond: '#ffc91f', encre: '#22143f', porte: '#ef3e4a' },
  { id: 'leone', x: -3, fond: '#ff7a4d', encre: '#260f3d', porte: '#3a1a72' },
  { id: 'burger-quiz', x: 3, fond: '#0c7048', encre: '#fff4dc', porte: '#f0a03a' },
  { id: 'loup-garou', x: -2, fond: '#1b1240', encre: '#f8ead0', porte: '#ff5b2e', cote: 1 },
  { id: 'assistbin', x: 2, fond: '#3cc8bd', encre: '#0e2140', porte: '#2352d0', cote: -1 },
].map((m, i) => ({ ...m, z: -i * 30 }));

export const FIN_Z = -MONDES.length * 30 - 14;
