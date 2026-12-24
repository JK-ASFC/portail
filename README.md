# Portail

Le portail des applis web de JK-ASFC : six portes en 3D, une par appli, à traverser en faisant défiler la page.

**Adresse prévue :** https://jk-asfc.github.io/portail/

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

## Ajouter une appli

1. Une capture dans `public/apercus/<id>.webp`, aux proportions de l'ouverture de la porte.
2. Une entrée dans `MONDES` (`src/mondes.js`) : couleurs et position.
3. Une silhouette dans `FORMES` (`src/portes.js`) et un décor dans `DECORS` (`src/decors.js`).
4. Dans `index.html` : le lien du menu, la `<section class="app">` et la ligne de la liste finale, dans le même ordre que `MONDES`. Adapter aussi le titre « Six portes, six applis ».
5. Dans `src/style.css` : la largeur du titre et les couleurs de la version sans 3D (`[data-monde='<id>']`).

## Verre liquide

`src/verre.js` copie l'image 3D et la redessine courbée dans chaque plaque : la réfraction est la même dans tous les navigateurs. `src/plaques.js` place les plaques sous le menu et les textes, et anime les gouttes. Le verre devient opaque si le système demande moins de transparence.

## Sans 3D

Si le navigateur n'a pas WebGL 2, ou si le système demande de réduire les animations, la page affiche les mêmes contenus avec de simples captures.

## Outils

- [Three.js](https://github.com/mrdoob/three.js) (MIT) : portes et décors
- [GSAP](https://github.com/greensock/GSAP) (licence standard gratuite) : trajet de la caméra et défilement
- [Motion Design Skill](https://github.com/LottieFiles/motion-design-skill) (MIT) : repères de rythme et d'accélération
- [Motion](https://github.com/motiondivision/motion) (MIT) : ressorts de la bulle du menu et de la goutte du curseur
- [Anime.js](https://github.com/juliangarnier/anime) (MIT) : lettres des titres
- [Vite](https://github.com/vitejs/vite) (MIT), polices Anybody et Hanken Grotesk (OFL)
