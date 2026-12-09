---
name: recalibrer
description: Recalcule calib.json (poids des modèles, facteurs locaux) à partir des mesures IMS. À utiliser pour recaler les modèles, ajouter ou retirer une station, changer la période de calage, ou expliquer pourquoi un poids a changé.
---

# Recaler les modèles

Le calage compare les prévisions passées (J-1, J-3) aux mesures IMS et réécrit `calib.json`. La méthode et la validation de référence sont dans [CONTEXT.md](../../../CONTEXT.md). Lis-les avant de toucher à `scripts/calibrate.mjs`.

## 1. Modifier le script (si besoin)

- **Station ajoutée :**
  - Ajoute son identifiant IMS à `STATIONS` dans `scripts/calibrate.mjs`.
  - Ajoute son nom en français et en hébreu à `STN` dans `index.html`.
  - L'identifiant doit correspondre à une station active avec un canal `Rain` (pas `_1m`).
- **Période :** elle est définie par `START`. Seuls les mois d'octobre à mai comptent.
- **Contrôle :** lance `node tests/calibrate.test.mjs`. Le test doit passer avant tout calage réel.

## 2. Lancer le calage

Choisis le premier chemin qui marche :

1. **GitHub Actions :**
   - Lance le workflow « Recalage mensuel des modèles » à la main (`workflow_dispatch`) depuis l'onglet Actions du dépôt.
   - Il utilise le secret `IMS_TOKEN` et commite `calib.json` seulement si le fichier change.
   - Il dure entre 15 et 30 minutes.
2. **En local, si le shell joint `api.ims.gov.il` et `previous-runs-api.open-meteo.com` :**
   - Lance `IMS_TOKEN=… node scripts/calibrate.mjs > calib.new.json`.
   - Demande le token à l'utilisateur et passe-le seulement par la variable d'environnement.
3. **Shell cloud de Claude, sans accès à ces API :**
   - Ouvre le navigateur intégré sur `https://api.ims.gov.il`.
   - Injecte le code du script sans la partie `// --- main (Node) ---` via `javascript_tool`.
   - Lance `calibrate({token, log})` dans une promesse rangée dans `window.*`, puis relève le résultat par interrogations successives (un appel est coupé au bout de 45 s).
   - Récupère le JSON et écris-le dans `calib.json`.

En cas de HTTP 429 d'Open-Meteo, le script attend 62 s puis réessaie. Garde `pool(…, 1)` et la pause de 4 s : les accélérer fait échouer des stations.

## 3. Contrôler le résultat

Avant de commiter, vérifie trois points :
- Au moins 10 stations ont un `f` non vide. Le script refuse d'écrire en dessous.
- Tous les poids sont entre 0,5 et 3, et le meilleur modèle a 3.
- `git diff calib.json` : si un poids bouge de plus de 1 ou si un facteur dépasse 2,5, cherche la cause avant de garder le résultat. Les causes habituelles sont une station en panne ou un mois manquant.

## 4. Publier

Commite `calib.json` seul, avec un message qui donne la période. Le site lit `calib.json` au chargement. Mets à jour `CAL0` dans `index.html` seulement si le format du fichier a changé.

**C'est terminé quand :**
- les tests passent ;
- `calib.json` est commité et poussé ;
- `https://meteo-pluie.pages.dev/calib.json` affiche la nouvelle date `updated`.
