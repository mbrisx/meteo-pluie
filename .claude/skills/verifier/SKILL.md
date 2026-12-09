---
name: verifier
description: Vérifie le site après une modification d'index.html, de functions/ ou de calib.json. Captures FR et HE, mobile et bureau, clair et sombre sur données factices, puis contrôle du site en ligne et de /api/obs.
---

# Vérifier le site

## 1. Tests automatiques

```sh
node tests/calibrate.test.mjs
node tests/obs.test.mjs
python3 tests/screens.py   # CHROME=/usr/bin/google-chrome si Chromium de Playwright est absent
```

`screens.py` sert le dépôt en local et remplace toutes les API par des données factices. Il écrit dans `tests/out/` et échoue s'il trouve :
- une erreur JS ;
- un débordement horizontal ;
- un verdict vide ;
- une page en hébreu sans `dir=rtl` ;
- un sélecteur qui reste ouvert après le choix d'une ville.

Si Playwright manque : `pip install playwright --break-system-packages`.

## 2. Regarder chaque capture

Ouvre chaque PNG de `tests/out/` avec l'outil Read. Commence par `mobile-he-dark.png`, le cas le plus fragile. Pour chaque capture, vérifie :
- **Hébreu :** tout le texte est traduit (aucun mot français), les nombres et les °C sont dans le bon ordre, et les flèches et les chevrons pointent dans le sens de lecture.
- **Cibles tactiles et dépassements :** les boutons font au moins 44 px, et aucun texte ne déborde de sa carte ni n'est coupé.
- **Pluviomètres :** ils défilent sans être coupés au bord de départ.
- **Icônes de vêtements :** elles sont lisibles et suivent le niveau du texte en dessous.

Corrige tout ce qu'une série de captures montre, puis relance une seule fois.

## 3. Après le push

Le déploiement Cloudflare prend environ 1 minute.

1. Dans le navigateur intégré, ouvre `https://meteo-pluie.pages.dev/?lang=fr` puis `?lang=he`.
2. Ouvre `https://meteo-pluie.pages.dev/api/obs?lat=31.654&lon=35.251`. La réponse attendue contient `station` et `today` en JSON. Les autres réponses :
   - **503 « token IMS absent » :** le secret Cloudflare `IMS_TOKEN` manque, ou aucun déploiement n'a eu lieu depuis son ajout.
   - **502 :** l'IMS refuse la requête. Lis le champ `error`.

**C'est terminé quand :**
- les trois tests passent ;
- chaque capture a été regardée ;
- le site en ligne charge sans erreur dans les deux langues.
