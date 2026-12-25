// Un court motif par porte, fabriqué par le navigateur : aucun fichier à charger.
// Coupé par défaut ; un clic est de toute façon exigé par les navigateurs.
let ctx;
let sortie;

function note(type, de, a, debut, duree, volume = 0.5, attaque = 0.01) {
  const t = ctx.currentTime + debut;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(de, t);
  o.frequency.exponentialRampToValueAtTime(a, t + duree);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g).connect(sortie);
  o.start(t);
  o.stop(t + duree + 0.05);
}

function souffle(debut, duree, de, a, volume = 0.4) {
  const t = ctx.currentTime + debut;
  const tampon = ctx.createBuffer(1, ctx.sampleRate * duree, ctx.sampleRate);
  const d = tampon.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  s.buffer = tampon;
  f.type = 'bandpass';
  f.Q.value = 1.4;
  f.frequency.setValueAtTime(de, t);
  f.frequency.exponentialRampToValueAtTime(a, t + duree);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + duree * 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  s.connect(f).connect(g).connect(sortie);
  s.start(t);
}

const MOTIFS = {
  // Des données qui passent.
  netwiki: () => [1320, 1760, 1320, 1980, 2350].forEach((f, i) => note('square', f, f, i * 0.085, 0.06, 0.1)),
  // Une balle qui rebondit de moins en moins haut.
  anigame: () => [0, 0.3, 0.52, 0.67, 0.77].forEach((t, i) => note('sine', 300 + i * 70, 620 + i * 60, t, 0.16, 0.45 - i * 0.07)),
  // Un accord de synthé au coucher du soleil.
  leone: () => [146.8, 220, 277.2, 329.6].forEach((f, i) => note('sawtooth', f, f * 1.003, i * 0.07, 1.8, 0.09, 0.35)),
  // Le buzzer, puis la bonne réponse.
  'burger-quiz': () => { note('sawtooth', 196, 185, 0, 0.32, 0.25); note('triangle', 784, 784, 0.42, 0.14, 0.4); note('triangle', 1047, 1047, 0.55, 0.45, 0.4); },
  // Un loup, au loin.
  'loup-garou': () => { note('triangle', 280, 560, 0, 0.55, 0.26, 0.2); note('triangle', 560, 330, 0.5, 1.3, 0.26, 0.05); souffle(0, 2, 300, 500, 0.12); },
  // Deux coups de marteau et le disjoncteur.
  assistbin: () => { [0, 0.22].forEach((t) => { note('square', 900, 300, t, 0.05, 0.22); note('sine', 190, 90, t, 0.13, 0.6); }); note('sine', 660, 660, 0.55, 0.5, 0.25); },
};

export const sons = {
  actifs: false,
  basculer() {
    this.actifs = !this.actifs;
    if (this.actifs) {
      if (!ctx) {
        ctx = new AudioContext();
        sortie = ctx.createGain();
        sortie.gain.value = 0.22;
        sortie.connect(ctx.destination);
      }
      ctx.resume();
      note('sine', 660, 990, 0, 0.18, 0.3);
    } else ctx?.suspend();
    return this.actifs;
  },
  porte(id) { if (this.actifs && document.visibilityState === 'visible') MOTIFS[id]?.(); },
  passage() { if (this.actifs) souffle(0, 0.9, 240, 1500, 0.5); },
};
