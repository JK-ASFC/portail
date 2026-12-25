// Tout ce que le portail dit de chaque appli. Les textes reçoivent les chiffres relevés
// sur les sites par scripts/releve.mjs : ne pas écrire de nombre en dur ici.
// « capture » décrit la page à photographier et à filmer (scripts/captures.mjs).
const n = (x) => x.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0');

export const APPLIS = [
  {
    id: 'netwiki', nom: 'NetWiki', repo: 'netwiki', url: 'https://jk-asfc.github.io/netwiki/',
    plus: ['Essayer le wiki en ligne', 'https://jk-asfc.github.io/netwiki/app/'],
    icone: '<path fill-rule="evenodd" d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm1.500 3.500v9h13v-9Z"/>',
    phrase: "Le wiki de l'architecte réseau. Installer, configurer et dépanner les services d'infrastructure, même sans Internet.",
    faits: (c) => [`${n(c.articles)} articles, tous en français`, `${n(c.aides)} aide-mémoires de commandes`],
    court: 'Sans compte, marche sans Internet',
    besoins: {"Internet": "Inutile une fois l'appli installée", "Compte": "Aucun", "Appareil": "Windows, macOS, Linux, Android ou navigateur"},
    avec: ['assistbin', "La baie réseau dessinée dans Assistbin se configure avec les articles de NetWiki."],
    capture: { url: 'https://jk-asfc.github.io/netwiki/app/', l: 1184, h: 800 },
  },
  {
    id: 'anigame', nom: 'AniGame', repo: 'anigame', url: 'https://jk-asfc.github.io/anigame/',
    icone: '<path fill-rule="evenodd" d="M22.8 12.0L22.3 12.9L21.2 13.6L20.3 14.2L20.0 14.9L20.3 15.9L20.8 17.1L20.8 18.2L20.1 18.8L18.8 18.8L17.6 18.6L16.8 18.9L16.5 19.8L16.2 21.1L15.7 22.1L14.8 22.3L13.7 21.7L12.8 20.8L12.0 20.4L11.2 20.8L10.3 21.7L9.2 22.3L8.3 22.1L7.8 21.1L7.5 19.8L7.2 18.9L6.4 18.6L5.2 18.8L3.9 18.8L3.2 18.2L3.2 17.1L3.7 15.9L4.0 14.9L3.7 14.2L2.8 13.6L1.7 12.9L1.2 12.0L1.7 11.1L2.8 10.4L3.7 9.8L4.0 9.1L3.7 8.1L3.2 6.9L3.2 5.8L3.9 5.2L5.2 5.2L6.4 5.4L7.2 5.1L7.5 4.2L7.8 2.9L8.3 1.9L9.2 1.7L10.3 2.3L11.2 3.2L12.0 3.6L12.8 3.2L13.7 2.3L14.8 1.7L15.7 1.9L16.2 2.9L16.5 4.2L16.8 5.1L17.6 5.4L18.8 5.2L20.1 5.2L20.8 5.8L20.8 6.9L20.3 8.1L20.0 9.1L20.3 9.8L21.2 10.4L22.3 11.1ZM8.500 6h7a2.500 2.500 0 0 1 2.500 2.500v7a2.500 2.500 0 0 1-2.500 2.500h-7A2.500 2.500 0 0 1 6 15.500v-7A2.500 2.500 0 0 1 8.500 6Z"/>',
    phrase: "La banque de jeux des animateurs et animatrices de colo. Un groupe, un âge, un lieu : le bon jeu sort en quelques secondes.",
    faits: (c) => [`${n(c.jeux + c.societe)} fiches : ${n(c.jeux)} jeux et chants, ${n(c.societe)} jeux de société`, 'À imprimer ou à partager'],
    court: 'Sans compte, marche sans Internet',
    besoins: {"Internet": "Seulement pour la première visite", "Compte": "Aucun pour jouer, un compte pour modifier les fiches", "Appareil": "Téléphone, tablette ou ordinateur"},
    avec: ['burger-quiz', "Une veillée de prévue ? Burger Quiz a un mode Colo."],
    capture: { url: 'https://jk-asfc.github.io/anigame/', l: 760, h: 760 },
  },
  {
    id: 'leone', nom: 'LEONE', repo: 'portfolio', url: 'https://jk-asfc.github.io/portfolio/',
    icone: '<path d="M2 22V12a10 10 0 0 1 20 0v10h-3.500V12a6.500 6.500 0 0 0-13 0v10Z"/>',
    phrase: "Le site d'une résidence et de ses habitants : les événements à venir, la salle de cinéma, la cuisine et les soirées jeux.",
    faits: (c) => [`Traduit en ${n(c.langues)} langues`, `${n(c.recettes)} recettes et une boîte à jeux`],
    court: 'Sans compte, sur téléphone ou ordinateur',
    besoins: {"Internet": "Nécessaire pour les événements et les réservations", "Compte": "Aucun", "Appareil": "Téléphone, tablette ou ordinateur"},
    avec: ['loup-garou', "Le Loup Garou est né dans cette résidence, pour ses soirées."],
    capture: { url: 'https://jk-asfc.github.io/portfolio/', l: 760, h: 852, style: '.next-card, #topbar { display: none !important } .hero { padding-top: 215px !important }' },
  },
  {
    id: 'burger-quiz', nom: 'Burger Quiz', repo: 'burger-quiz', url: 'https://jk-asfc.github.io/burger-quiz/',
    icone: '<path d="M2 11a10 8 0 0 1 20 0ZM2 13h20v3H2ZM2 18h20a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4Z"/>',
    phrase: "Un quiz à animer entre amis, inspiré de l'émission. La partie se lance sur un ordinateur relié à la télé, et chacun buzze avec son téléphone.",
    faits: (c) => [`De ${c.min} à ${c.max} équipes, en mode Colo, Tous publics ou Adultes`, `${n(c.questions)} questions et idées prêtes`],
    court: 'Ordinateur nécessaire, téléphones en buzzers',
    besoins: {"Internet": "Pour les buzzers sur téléphone ; sans Internet, on joue au clavier", "Compte": "Aucun pour jouer", "Appareil": "Un ordinateur pour préparer et afficher le jeu, un téléphone par candidat"},
    avec: ['anigame', "AniGame a de quoi remplir le reste de la soirée."],
    capture: { url: 'https://jk-asfc.github.io/burger-quiz/', l: 1040, h: 693 },
  },
  {
    id: 'loup-garou', nom: 'Loup Garou', repo: 'loup-garou', url: 'https://jk-asfc.github.io/loup-garou/',
    icone: '<path d="M3 22v-8C3 8 7 4 12 1c5 3 9 7 9 13v8h-3.500v-8c0-4-2-6.500-5.500-9-3.500 2.500-5.500 5-5.500 9v8Z"/>',
    phrase: "La partie se joue autour de la table, un téléphone par joueur. L'appli distribue les cartes, raconte la nuit et compte les votes.",
    faits: (c) => [`${n(c.roles)} rôles, avec ou sans narrateur`, `${n(c.langues)} langues, rôles chiffrés de bout en bout`],
    court: 'Sans compte, un téléphone par joueur',
    besoins: {"Internet": "Nécessaire pendant la partie", "Compte": "Aucun", "Appareil": "Un téléphone par joueur"},
    avec: ['leone', "LEONE est le site de la résidence pour laquelle ce jeu a été créé."],
    capture: { url: 'https://jk-asfc.github.io/loup-garou/', l: 600, h: 778 },
  },
  {
    id: 'assistbin', nom: 'Assistbin', repo: 'Assistbin', url: 'https://jk-asfc.github.io/Assistbin/',
    icone: '<path fill-rule="evenodd" d="M12 1.5 23 10.500h-3V22H4V10.500H1ZM7.500 11v7.500h9V11Z"/>',
    phrase: "Les plans techniques d'une maison : caméras, alarme, réseau et électricité, jusqu'au triphasé. On dessine une fois, l'appli propose où tout placer.",
    faits: (c) => ['Schémas électroniques et simulation de circuits', `${n(c.outils)} outils, câbles et budget calculés`],
    court: 'Sans compte, ordinateur conseillé',
    besoins: {"Internet": "Seulement pour la première visite", "Compte": "Aucun, les projets restent sur l’appareil", "Appareil": "Ordinateur conseillé pour dessiner"},
    avec: ['netwiki', "NetWiki explique comment configurer le réseau que vous venez de dessiner."],
    capture: { url: 'https://jk-asfc.github.io/Assistbin/', l: 1040, h: 663 },
  },
];
