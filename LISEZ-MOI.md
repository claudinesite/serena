# serēna

## Ouvrir le site

Double-cliquez sur `index.html`. Aucune installation, et il fonctionne hors ligne.

Pour le voir comme sur un vrai serveur, ouvrez un terminal dans ce dossier :

    npx serve

ou, avec Python :

    python -m http.server 8000

puis allez à l'adresse affichée (http://localhost:8000 avec Python).

## À propos

serēna est un centre de yoga fictif, conçu pour un portfolio : le lieu, la guide, les prix et les témoignages sont inventés. Le formulaire vérifie les champs, mais n'envoie rien.

HTML, CSS et JavaScript, avec GSAP, ScrollTrigger et Lenis. Logo, postures et vagues dessinés en SVG.

## Repères

- Couleurs et espacements : en haut de `css/style.css`.
- Textes des trois postures : `TEXTES` dans `js/main.js`.
- Sources des images : `CREDITS.md`.
