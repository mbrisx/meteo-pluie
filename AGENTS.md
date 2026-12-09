# meteo-pluie : instructions pour agents

Site d'une seule page, sans build : `index.html` contient tout (HTML, CSS, JS). Il compare la pluie prévue par 8 modèles et 5 ensembles Open-Meteo, avec des poids et des corrections locales calés sur les mesures du Service météorologique israélien (IMS). Interface en français et en hébreu.

- En ligne : https://meteo-pluie.pages.dev (Cloudflare Pages, avec `/api/obs`) et https://mbrisx.github.io/meteo-pluie/ (GitHub Pages, sans `/api/obs`).
- Déploiement : un push sur `main` met à jour les deux. Une variable ou un secret ajouté sur Cloudflare ne s'applique qu'au déploiement suivant.

## Avant de toucher au code

- Calcul de la prévision, `calStation`, `compute` ou `scripts/calibrate.mjs` : lire [CONTEXT.md](CONTEXT.md) (vocabulaire et méthode de calage).
- Interface, textes ou icônes : lire [PRODUCT.md](PRODUCT.md) et [DESIGN.md](DESIGN.md). Le skill `impeccable` les charge.
- Recalage des modèles : skill `recalibrer`.
- Vérification après une modification d'`index.html` : skill `verifier`.

## Secret IMS

Le token IMS se trouve uniquement dans le secret chiffré Cloudflare `IMS_TOKEN` et dans le secret GitHub Actions `IMS_TOKEN`. La page appelle `/api/obs` (`functions/api/obs.js`), qui ajoute le token côté serveur. Tout appel à `api.ims.gov.il` passe par une fonction ou par un script exécuté hors du dépôt public. Le token n'apparaît jamais dans un fichier du dépôt ni dans un commit.

## Règles de l'interface

- **Bilingue :** chaque texte visible vient du dictionnaire `L`, avec une entrée dans `L.fr` et une dans `L.he`. Un texte ajouté en français reçoit sa traduction hébraïque dans le même changement.
- **RTL :** l'hébreu passe en `dir="rtl"`.
  - Utiliser les propriétés CSS logiques (`margin-inline-start`, `inset-inline`, `text-align:start`).
  - Mettre les nombres et les températures dans `<bdi dir="ltr">`.
  - Pour un multiplicateur en hébreu, écrire « פי 2 » et non « ×2 ».
- **Mobile d'abord :**
  - L'écran de référence fait 390 px de large.
  - Les cibles tactiles font au moins 44 px.
  - Seule la bande `.strip` des pluviomètres défile horizontalement.
- **Lieux :** ils sont dans `REG`, sous la forme `[slug, fr, he, lat, lon]` et groupés par région.
  - Le slug sert de paramètre d'URL (`?lieu=`) et de clé `localStorage` : on ne le renomme pas.
  - `OLDID` garde la compatibilité avec les anciens identifiants numériques.
- **Stations :** `STN` donne les noms français et hébreux des stations IMS. Une station ajoutée à `STATIONS` dans `scripts/calibrate.mjs` reçoit aussi son nom dans `STN`.
- **Calage :**
  - `calib.json` est chargé au démarrage.
  - `CAL0` en est une copie embarquée, utilisée si le fichier manque ou s'il est plus ancien.
  - Mettre à jour `CAL0` seulement quand le format de `calib.json` change.
- **Textes :** en français, ton calme et factuel, sans tiret cadratin.

## Réseau et API

- **Open-Meteo :** limite de 600 appels par minute, et une requête multi-modèles ou longue compte pour plusieurs. Les 5 ensembles partent en parallèle à chaque chargement.
- **IMS Envista :**
  - L'en-tête est `Authorization: ApiToken <token>`.
  - Les horodatages sont en UTC+2 et marquent la fin de chaque pas de 10 min : retirer 10 min avant d'attribuer un jour.
  - Le paramètre `to` est exclusif.
- **Shell cloud de Claude :** il ne joint ni Open-Meteo ni l'IMS. Pour un appel réel, exécuter le code dans le navigateur intégré (`javascript_tool`) depuis une page de `api.open-meteo.com` ou `api.ims.gov.il`. Stocker les résultats dans `window.*` et les relever par interrogations successives, car un appel est coupé au bout de 45 s.

## Tests

```sh
node tests/calibrate.test.mjs   # calage sur données factices
node tests/obs.test.mjs         # fonction /api/obs sur données factices
python3 tests/screens.py        # captures FR/HE, mobile/bureau, clair/sombre dans tests/out/
```
