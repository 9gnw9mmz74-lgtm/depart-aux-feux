# Départ aux feux

Jeu de réflexes : cinq feux rouges s'allument un par un, puis s'éteignent. Il faut réagir au plus vite, sans faux départ.

Application web sans dépendance ni étape de construction. Pour l'essayer : `npx http-server .`, puis ouvrir l'adresse affichée.

- `index.html` : le jeu (page, style et code)
- `sw.js` : fonctionnement hors ligne. Augmenter `VERSION` à chaque mise à jour.
- `manifest.webmanifest`, `icons/` : installation sur l'écran d'accueil
- `fonts/` : police Saira Semi Condensed, licence SIL OFL (voir `fonts/LICENSE.txt`)
