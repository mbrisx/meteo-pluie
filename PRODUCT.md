# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

HTML, CSS et JavaScript dans un seul fichier statique (`index.html`), sans framework ni build. Une seule fonction serveur : `functions/api/obs.js`, une Cloudflare Pages Function. Le recalage est un script Node lancé chaque mois par GitHub Actions.

## Users

- **Utilisateur principal :** Mena, qui habite Kfar Eldad dans le Goush Etzion, ainsi que sa famille et ses proches dans la région. Il consulte le site au téléphone pour savoir s'il va beaucoup pleuvoir dans les prochains jours et comment habiller les enfants.
- **Autres utilisateurs :** des francophones et des hébréophones dans tout Israël, qui cherchent la même réponse pour leur ville.

## Product Purpose

Le site répond à une seule question : « Va-t-il beaucoup pleuvoir chez moi ces prochains jours, et à quel point les modèles sont-ils d'accord ? »

- **Prévision :** il combine 8 modèles et 5 ensembles. Chaque modèle est pondéré par sa fiabilité mesurée en Israël et corrigé localement par les stations IMS voisines.
- **Affichage :** il donne un verdict en une phrase, puis les chiffres, puis le détail.
- **Habillement :** il propose des conseils pour s'habiller le matin, à midi et le soir, pour adultes et enfants.

## Positioning

La plupart des applications météo montrent un seul modèle. Ici, les modèles sont confrontés entre eux et calés sur la pluie réellement mesurée par l'IMS près du lieu. Le site affiche aussi la mesure du jour, à côté de la prévision.

## Operating Context

- **Saison :** l'hiver pluvieux, d'octobre à mai.
- **Moments de consultation :** un coup d'œil le matin ou la veille, avant de choisir les vêtements ou de prévoir une sortie.
- **Conditions :** au téléphone, souvent d'une main, parfois en extérieur.
- **Retours :** un ami de Mena a fait ses retours par message vocal en hébreu. Il demandait :
  - une interface plus simple, avec des bulles d'explication ;
  - des modèles locaux à plus haute résolution ;
  - une pondération des modèles selon leur fiabilité locale ;
  - des conseils pour s'habiller, aussi pour les enfants.

## Capabilities and Constraints

- **Prévisions :** elles viennent en direct d'Open-Meteo, avec une limite de 600 appels par minute.
- **Lieux :**
  - 29 villes prédéfinies, réparties en 5 régions ;
  - une recherche par nom ;
  - la géolocalisation ;
  - un paramètre d'URL `?lieu=<slug>`.
- **Langues :** français et hébreu (RTL), via `?lang=fr|he`.
- **Mesures du jour :** elles viennent de `/api/obs` et n'existent que sur Cloudflare Pages. Sur GitHub Pages, la carte est masquée.
- **Fonctionnement :** pas de compte, pas de suivi, pas de base de données. Les préférences sont gardées dans `localStorage`.
- **Calage :** il est recalculé le 1er de chaque mois.

## Brand Commitments

- Titre : « Pluie : modèles météo ».
- Voix : calme et factuelle, comme au bureau du prévisionniste. Lisible par tous, sans jargon, et chaque terme technique a sa bulle d'explication.
- Parité entre le français et l'hébreu : aucune fonction n'existe dans une seule langue.
- Mention de l'IMS et d'Open-Meteo en pied de page.

## Evidence on Hand

- La validation du calage dans [CONTEXT.md](CONTEXT.md) : biais national de 0,69 à 0,89, détection des jours de 5 mm ou plus de 0,67 à 0,75.
- `calib.json` : les poids et les facteurs pour 32 stations.
- Il n'y a ni témoignage ni chiffre d'usage. On n'en invente pas.

## Product Principles

1. **D'abord la réponse :** le verdict en une phrase vient avant tout chiffre.
2. **Honnêteté sur l'incertitude :** la fourchette, l'accord et les probabilités restent visibles. On ne cache jamais un désaccord entre modèles.
3. **La mesure locale fait foi :** les poids et les corrections viennent des stations IMS, pas d'une préférence.
4. **Téléphone d'abord :** tout se lit et s'utilise à 390 px, au pouce.
5. **Deux langues égales :** chaque texte et chaque fonction existent en français et en hébreu.

## Accessibility & Inclusion

- Les cibles tactiles font au moins 44 px.
- Le focus est visible.
- Le contraste est suffisant en mode clair comme en mode sombre.
- L'hébreu s'affiche en RTL complet, avec les nombres isolés en LTR.
- Le site respecte `prefers-reduced-motion`.
