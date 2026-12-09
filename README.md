# meteo-pluie

Page unique qui compare la pluie prévue par 8 modèles météo et 5 ensembles, pour Kfar Eldad par défaut et pour une trentaine de villes d'Israël (ou n'importe quel lieu via la recherche ou la géolocalisation). FR et hébreu.

## Fonctionnement

- `index.html` : toute l'interface. Les prévisions sont chargées en direct depuis [Open-Meteo](https://open-meteo.com/) (CC BY 4.0).
- `calib.json` : poids des modèles et facteurs de correction locaux, calculés en comparant les prévisions passées (J-1 et J-3) à la pluie mesurée par 32 stations du Service météorologique israélien (IMS). Une copie est embarquée dans `index.html` au cas où le fichier manque.
- `scripts/calibrate.mjs` : recalcule `calib.json` (Node 18+) : `IMS_TOKEN=xxxx node scripts/calibrate.mjs > calib.json`.
- `.github/workflows/calibrate.yml` : relance le calage le 1er de chaque mois et commite `calib.json`. Secret GitHub requis : `IMS_TOKEN`.
- `functions/api/obs.js` : fonction Cloudflare Pages qui renvoie la pluie mesurée aujourd'hui, hier et sur 7 jours par la station IMS la plus proche. Variable chiffrée Cloudflare requise : `IMS_TOKEN`. Sur GitHub Pages, cette carte est simplement masquée.

## Pour les agents et les contributeurs

- `AGENTS.md` (lu aussi via `CLAUDE.md`) : règles du projet et pièges connus.
- `CONTEXT.md` : vocabulaire et méthode de calage.
- `PRODUCT.md`, `DESIGN.md` : produit et système visuel.
- `.claude/skills/` : `recalibrer` et `verifier`.
- `tests/` : `node tests/calibrate.test.mjs`, `node tests/obs.test.mjs`, `python3 tests/screens.py`.

## Déploiement

- GitHub Pages : branche `main`, racine.
- Cloudflare Pages : projet relié au dépôt, sans commande de build, répertoire de sortie `/`. Ajouter `IMS_TOKEN` dans Settings, Variables and Secrets (type Secret).

Les données IMS servent au calage et à l'affichage des mesures ; l'IMS n'est pas responsable de ce site.
