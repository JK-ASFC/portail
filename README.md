# Portail

Le portail des applis web de JK-ASFC : six portes en 3D, une par appli, à traverser en faisant défiler la page.

**Adresse :** https://jk-asfc.github.io/portail/

| Appli | En ligne | Code |
|---|---|---|
| NetWiki | https://jk-asfc.github.io/netwiki/ | [netwiki](https://github.com/JK-ASFC/netwiki) |
| AniGame | https://jk-asfc.github.io/anigame/ | [anigame](https://github.com/JK-ASFC/anigame) |
| LEONE | https://jk-asfc.github.io/portfolio/ | [portfolio](https://github.com/JK-ASFC/portfolio) |
| Burger Quiz | https://jk-asfc.github.io/burger-quiz/ | [burger-quiz](https://github.com/JK-ASFC/burger-quiz) |
| Loup Garou | https://jk-asfc.github.io/loup-garou/ | [loup-garou](https://github.com/JK-ASFC/loup-garou) |
| Assistbin | https://jk-asfc.github.io/Assistbin/ | [Assistbin](https://github.com/JK-ASFC/Assistbin) |

## Lancer en local

```
npm install
npm run dev
```

## Mettre en ligne

Une seule fois : **Settings → Pages → Source : GitHub Actions**. Ensuite, chaque modification de `main` est construite et publiée par `.github/workflows/pages.yml`.

## Mises à jour automatiques

| Quand | Quoi | Fichier |
|---|---|---|
| À chaque publication et chaque matin | Chiffres, dates et nouveautés relus sur les six sites | `scripts/releve.mjs` |
| À chaque publication et chaque matin | Capture et vidéo muette de 5 s de chaque accueil | `scripts/captures.mjs` |
| Chaque lundi | Liens, images et vidéos du portail en ligne ; GitHub envoie un courriel si l'un manque | `scripts/controle.mjs` |

Si un site ne répond pas, la dernière valeur, image ou vidéo connue du dépôt est gardée. En local : `npm run releve`, `npm run captures` (demande ffmpeg et `npx playwright install chromium`) et `npm run controle`.

Les captures sont prises sans la base de données des sites : rien de ce que des personnes y ont écrit n'est photographié.

## Ajouter une appli

1. Une entrée dans `APPLIS` (`donnees/applis.mjs`) : textes, adresse, besoins, liens avec les autres, capture. Le menu, les panneaux, les fiches et la liste finale en sortent.
2. Dans `scripts/releve.mjs`, la lecture de ses chiffres ; dans `scripts/captures.mjs`, le geste filmé (facultatif). Lancer ensuite les deux scripts.
3. Une entrée dans `MONDES` (`src/mondes.js`), au même rang : couleurs et position.
4. Une silhouette dans `FORMES` (`src/portes.js`), un décor dans `DECORS` (`src/decors.js`) et un motif sonore dans `src/sons.js`.
5. Dans `src/style.css` : la largeur du titre et les couleurs de la version légère (`[data-monde='<id>']`).
6. Adapter le titre « Six portes, six applis » dans `index.html`.

## Verre liquide

`src/verre.js` copie l'image 3D et la redessine courbée dans chaque plaque : la réfraction est la même dans tous les navigateurs. `src/plaques.js` place les plaques sous le menu et les textes, et anime les gouttes. Le verre devient opaque si le système demande moins de transparence.

## Version légère

La même page avec de simples captures et vidéos. Elle s'affiche pendant la préparation de la 3D, sans WebGL 2, quand le système demande de réduire les animations, ou par le bouton « Version légère ». Si l'affichage ralentit, la 3D baisse d'abord sa qualité toute seule, puis propose cette version.

## Façade, sons et présentation

L'accueil suit l'heure du visiteur : jour, soir, nuit. Les sons (`src/sons.js`) sont coupés par défaut. Le mode présentation (`src/defile.js`) passe d'une porte à l'autre avec un QR code et s'arrête au moindre geste.

## Outils

- [Three.js](https://github.com/mrdoob/three.js) (MIT) : portes et décors
- [GSAP](https://github.com/greensock/GSAP) (licence standard gratuite) : trajet de la caméra et défilement
- [Motion Design Skill](https://github.com/LottieFiles/motion-design-skill) (MIT) : repères de rythme et d'accélération
- [Motion](https://github.com/motiondivision/motion) (MIT) : ressorts de la bulle du menu et de la goutte du curseur
- [Anime.js](https://github.com/juliangarnier/anime) (MIT) : lettres des titres
- [Vite](https://github.com/vitejs/vite) (MIT), polices Anybody et Hanken Grotesk (OFL)
