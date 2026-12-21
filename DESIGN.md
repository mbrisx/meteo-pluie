---
name: Pluie : modèles météo
description: Le carnet du pluviomètre, au téléphone d'abord
colors:
  bg: "light-dark(#fff, #0c151e)"
  ink: "light-dark(#12202d, #e3eaf2)"
  mute: "light-dark(#566372, #93a1b1)"
  line: "light-dark(#e2e7ed, #223140)"
  panel: "light-dark(#eef3f8, #132130)"
  panel2: "light-dark(#f6f9fc, #101c28)"
  rain: "light-dark(#1b62c6, #3f8ae8)"
  deep: "light-dark(#0a2d66, #a9cdff)"
  dry: "light-dark(#9a5f0e, #e2a84d)"
  icon-cloth: "color-mix(in srgb, var(--rain) 16%, transparent)"
  icon-rain: "color-mix(in srgb, var(--rain) 34%, transparent)"
  icon-warm: "color-mix(in srgb, #d4572a 22%, transparent)"
  icon-sun: "light-dark(color-mix(in srgb, #e8a317 34%, transparent), color-mix(in srgb, #e8a317 62%, transparent))"
  icon-cloud: "color-mix(in srgb, var(--mute) 24%, transparent)"
  error: "#c0392b"
typography:
  display:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "clamp(30px, 7.4vw, 50px)"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.01em"
  verdict:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "clamp(20px, 5vw, 28px)"
    fontWeight: 500
    lineHeight: 1.3
  kpi:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "clamp(20px, 5.4vw, 30px)"
    fontWeight: 600
    lineHeight: 1.15
  h2:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  small:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.35
rounded:
  xs: "4px"
  sm: "6px"
  md: "12px"
  lg: "14px"
  xl: "16px"
  pill: "22px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  band: "max(4.5vw, 16px)"
components:
  button:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "44px"
  button-primary:
    backgroundColor: "{colors.rain}"
    textColor: "#fff"
    rounded: "{rounded.md}"
    height: "44px"
  segmented:
    backgroundColor: "{colors.panel2}"
    rounded: "{rounded.md}"
    padding: "3px"
  segmented-selected:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink}"
    height: "38px"
  chip:
    backgroundColor: "{colors.panel2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "44px"
  chip-current:
    backgroundColor: "{colors.rain}"
    textColor: "#fff"
  kpi-card:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.lg}"
    padding: "12px 14px"
  popover:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "16px 18px"
  gauge-tube:
    backgroundColor: "{colors.panel}"
    width: "38px"
    height: "150px"
  icon:
    size: "44px"
---

# Design System: Pluie : modèles météo

## Overview

**Idée directrice :** le carnet du pluviomètre accroché dans la remise. La voix est celle d'un bureau de prévisionniste : calme, factuelle, lisible par tous. L'image centrale est une colonne-pluviomètre par jour, remplie selon la prévision combinée.

**Mode :** Operate. On vient chercher une réponse, on la lit en quelques secondes, au téléphone. La marque se loge dans les détails (les pluviomètres, les icônes de vêtements, le bleu de pluie), pas dans la décoration.

**Ordre de la page :**
1. le lieu en titre ;
2. maintenant : icône, température, ressenti, une phrase sur la pluie des prochaines heures, puis les 24 prochaines heures ;
3. l'horizon (« Prévision sur 7 / 10 / 14 jours ») ;
4. le verdict ;
5. les chiffres clés et la mesure IMS ;
6. les pluviomètres, qui défilent au doigt ;
7. « Comment s'habiller », en onglets ;
8. le détail par modèle, replié.

La température vient avant la pluie, à chaque niveau : dans le bloc « maintenant », dans chaque heure et dans chaque jour.

## Colors

Chaque couleur est définie en `light-dark()`, et le thème suit le système. `:root[data-theme]` permet de forcer le mode clair ou le mode sombre.

### Primary
- **rain** : le bleu de pluie. C'est la seule couleur d'action : liens, boutons principaux, focus, pluviomètres, chip sélectionnée.
- **deep** : le bleu nuit. Il sert aux fourchettes min-max dans les tubes et aux fortes intensités.

### Secondary
- **dry** : l'ocre, pour les températures, le vent et le temps sec. On ne l'utilise jamais pour une action.

### Neutral
- **bg**, **ink**, **mute**, **line**, **panel**, **panel2** : le fond, le texte, le texte secondaire, les filets et les deux niveaux de surface.

### Named Rules
- **Teinte proportionnelle :** les cases des tableaux sont teintées en `rain`, avec une opacité égale à la valeur (fonction `tint`). Au-delà de 50 %, le texte passe en blanc.
- **Familles d'icônes :** chaque famille a son remplissage translucide.
  - vêtements : `--icf`, bleu à 16 % ;
  - pluie : `--icr`, bleu à 34 % ;
  - accessoires chauds : `--icw`, terracotta ;
  - soleil : `--ics`, jaune, plus soutenu en mode sombre ;
  - nuages : `--icc`, gris.

  Le trait reste toujours `currentColor`.

## Typography

Une seule police, **Rubik** : elle couvre le latin et l'hébreu, avec les graisses 400, 500, 600 et 700. Les chiffres utilisent toujours `font-variant-numeric: tabular-nums`.

### Hierarchy
- **display** : le titre « Météo à [lieu] » (« מזג האוויר ב[lieu] »). Le lieu est un bouton bleu qui ouvre le sélecteur.
- **verdict** : une phrase de 46 caractères au plus par ligne, avec `text-wrap: pretty`.
- **kpi** : les chiffres clés.
- **h2** : les titres de section.
- **body** : le texte courant.
- **small** : les notes, les légendes et les libellés des tubes.

## Layout

- **Mobile d'abord :** l'écran de référence fait 390 px. Les sections sont des `.band`, avec une marge latérale de `max(4.5vw, 16px)` et une largeur maximale de 1180 px.
- **Points de rupture :**
  - 640 px : le sélecteur devient une fenêtre centrée ;
  - 760 px : les chiffres clés passent de 2 à 4 colonnes, et « s'habiller » affiche les deux jours côte à côte ;
  - 900 px : les pluviomètres ne défilent plus et remplissent la largeur.
- **Défilement horizontal :** seule la bande `.strip` défile, avec un fondu de bord dans le sens de lecture et `scroll-padding-inline` pour respecter la marge.
- **Bords de l'écran :** les zones sûres (`env(safe-area-inset-*)`) sont respectées en haut, en bas et sur les côtés.

## Elevation & Depth

La page reste plate : les surfaces se distinguent par `panel` et `panel2`, pas par des ombres. Les ombres sont réservées aux couches au-dessus de la page :
- la bulle : `0 14px 44px rgba(5,20,45,.28)` ;
- le sélecteur : `0 -10px 40px rgba(5,20,45,.25)` ;
- le segment sélectionné : `0 1px 3px rgba(10,30,60,.16)`.

Le fond derrière une couche est `rgba(5,20,45,.22)` pour une bulle et `.38` pour le sélecteur.

## Shapes

- **Rayons arrondis :** de 12 px pour les boutons à 16 px pour les bulles et les cartes de jour. Les chips et le haut du sélecteur prennent 22 px. Les tubes de pluviomètre sont en forme de pilule (19 px).
- **Icônes d'interface :** grille de 24, trait de 2 px, extrémités arrondies.
- **Icônes de vêtements :** grille de 48, trait de 2 px, `stroke-linejoin` et `stroke-linecap` arrondis, une forme pleine translucide par pièce, des détails à 70 % d'opacité.

## Components

### Buttons
- **Taille :** 44 px de haut au minimum, et 44 × 44 px pour les boutons-icônes (`.iconbtn`).
- **Au toucher :** `:active` descend d'1 px.
- **Focus :** `outline` de 3 px en `rain`, décalé de 2 px.
- **Bouton principal :** fond `rain` et texte blanc, par exemple « Utiliser ma position ».

### Chips
Ce sont les villes du sélecteur, groupées par région. La chip courante porte `aria-current=true` et un fond `rain`.

### Cards / Containers
- **`.kpi` :** fond `panel`, rayon de 14 px. De haut en bas : un libellé qui dit toujours sur quelle période porte le chiffre (« Total sur 10 jours », « Jour le plus pluvieux »), la valeur, puis une précision.
- **`.obs` :** la carte « Mesuré à… », avec seulement un filet `line`. Elle est masquée quand `/api/obs` ne répond pas.
- **`.day` :** fond `panel`, rayon de 16 px. Chaque créneau est séparé par un filet, et un créneau passé est affiché à 45 % d'opacité.

### Inputs / Fields
Le champ de recherche fait 46 px de haut, avec un fond `panel2`, un rayon de 12 px et une police de 16 px pour éviter le zoom sur iOS.

### Navigation
- **Contrôles segmentés `.seg` :** l'horizon (7, 10 ou 14 jours), le seuil, et « Aujourd'hui / Demain » sur mobile. Ils utilisent `aria-pressed`.
- **Sélecteur de lieu :** un `<dialog>` qui monte du bas.
- **Bulles d'explication :** l'API `popover`, ouverte par un bouton « i » rond de 22 px dont la zone de toucher est agrandie à 44 px par `::after`.

### Pluviomètre (signature)
- **Le tube :** une colonne par jour (`.g`) avec un tube de 38 × 150 px. Le remplissage `.fill` a une hauteur proportionnelle à la prévision combinée, et la barre `.rng` en `deep` montre la fourchette probable (moitié centrale pondérée des modèles). L'échelle suit le haut de cette fourchette, pas le modèle le plus arrosé.
- **Titre :** « Jour par jour », pour séparer les valeurs quotidiennes des totaux affichés plus haut.
- **Autour du tube :** en tête, le jour, la date (jj/mm), l'icône du ciel et les températures (max en gras, min en `mute`) ; puis le cumul en mm ; au-dessous, la probabilité en `rain`.
- **Aujourd'hui :** la colonne du jour (`.now`) a un fond `panel2`.

### Maintenant et 24 prochaines heures
- **Bloc « maintenant » (`.nowrow`) :** icône de 60 px, température en grand (44 à 60 px, 600), puis l'état du ciel, le ressenti et le max / min du jour.
- **Phrase (`.nowtxt`) :** pluie en cours et jusqu'à quand, heure de la prochaine pluie, ou « pas de pluie » sur 24 h.
- **Bande horaire (`.hours`) :** 24 colonnes de 52 px qui défilent comme les pluviomètres. Chaque heure : l'heure (« 14 h », « 14:00 » en hébreu, le jour à minuit), l'icône de 28 px, la température, la pluie en mm en `rain` si elle atteint 0,1, la chance en `mute` si elle atteint 20 %. L'heure courante a un fond `panel2`.

### Icônes du ciel
- **Sprite :** sept symboles `w-*` : sun, partly, cloud, drizzle, rain, et pour la nuit moon et night (lune derrière un nuage). Même grille de 48 et même trait de 2 px que les vêtements. Dans `w-partly`, le soleil est découpé par un masque (`#w-mask`) pour passer derrière le nuage sans transparence.
- **Affichage :** 32 px en tête de chaque colonne de pluviomètre, sous le jour (« mer. ») et la date (« 16/12 »), avec un libellé accessible (« Éclaircies », « Petite pluie »...).

### Icônes de vêtements
- **Sprite :** un sprite SVG de symboles `i-*` : tshirt, shorts, cardigan, sweater, jacket, coat, beanie, scarf, gloves, umbrella, boots, wind, cap, glasses, sunscreen.
- **Affichage :** elles font 44 px et suivent la couleur `ink`.
- **Nouvelle icône :** elle suit la grille de 48, le trait de 2 px et la famille de remplissage de son usage.

## Do's and Don'ts

### Do:
- Mettre le verdict en une phrase avant les chiffres.
- Laisser visibles la fourchette et l'accord quand les modèles divergent.
- Mettre chaque texte en français et en hébreu, avec les nombres dans `<bdi dir="ltr">`.
- Réserver le bleu `rain` à l'action et à la pluie, et l'ocre `dry` au sec, à la chaleur et au vent.
- Vérifier chaque changement à 390 px en hébreu sombre, le cas le plus fragile.

### Don't:
- Utiliser une autre police que Rubik ou une couleur hors des tokens.
- Ajouter des ombres ou des dégradés décoratifs sur la page.
- Créer un défilement horizontal en dehors de `.strip`.
- Utiliser des propriétés CSS physiques (`left`, `margin-right`) là où le sens de lecture compte.
