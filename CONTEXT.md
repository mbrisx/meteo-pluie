# Vocabulaire et méthode

Référence pour toute modification du calcul de la prévision (`index.html` : `getDet`, `getEns`, `calStation`, `compute`, `advice`) ou du calage (`scripts/calibrate.mjs`). Le code est la source de vérité. Ce fichier donne les définitions et les raisons.

## Sources de données

- **Open-Meteo (CC BY 4.0)** fournit quatre API :
  - **Forecast** : cumul journalier par modèle, plus une requête horaire sur 2 jours pour l'habillement.
  - **Ensemble** : précipitations horaires de chaque membre.
  - **Previous Runs** : prévisions passées à J-1 et J-3, utilisées par le calage.
  - **Geocoding** : la recherche de lieu.
- **IMS Envista** fournit la pluie mesurée toutes les 10 min par les stations du Service météorologique israélien. Elle sert au calage et à la carte « Mesuré à… ». Le site cite l'IMS sans dire qu'il en est la source officielle.

## Termes

- **Modèle** : une prévision déterministe parmi les 8 de `MODELS`, chacune avec sa clé Open-Meteo :
  - `ecmwf_aifs025_single`
  - `ecmwf_ifs025`
  - `icon_seamless`
  - `ukmo_seamless`
  - `gfs_seamless`
  - `meteofrance_seamless`
  - `gem_seamless`
  - `jma_seamless`
- **Ensemble** : un jeu de variantes d'un même modèle (`ENS`). Chaque ensemble est rattaché à un modèle déterministe par `d`, et reprend le poids et le facteur local de ce modèle.
- **Poids** : l'importance d'un modèle dans la prévision combinée, entre 0,5 et 3, inscrite dans `calib.json`. Si le fichier manque, le site utilise `DEFW`.
- **Facteur local** : le multiplicateur appliqué à un modèle en un lieu (pluie mesurée / pluie prévue). Il est calculé par station, puis interpolé par `calStation`.
- **Prévision combinée** : pour chaque jour, la médiane pondérée (par le poids) des cumuls des modèles corrigés.
- **Totaux** (`span`) : le total sur N jours et le cumul de l'épisode sont l'addition des prévisions combinées des jours concernés, pour que les chiffres affichés s'additionnent. Jusqu'au 21 décembre 2026, le total était la médiane des cumuls des seuls modèles couvrant toute la période : il pouvait baisser en passant de 7 à 10 jours, parce que ICON, UKMO et Météo-France sortaient du calcul.
- **Fourchette probable** : les quantiles pondérés 25 % et 75 % des modèles corrigés, c'est-à-dire la moitié centrale des modèles selon leur poids (`wq`). Elle est affichée dans le verdict (« plutôt entre X et Y mm »), le total et le trait des pluviomètres. Un modèle isolé ne l'étire pas, alors que le minimum et le maximum le faisaient : le 9 décembre 2026, JMA prévoyait seul 69 mm contre 2,6 à 22 mm pour les autres. Le minimum et le maximum restent dans l'infobulle des pluviomètres et dans le tableau par modèle.
- **Fourchette d'un total** : les quantiles pondérés 25 % et 75 % des cumuls de chaque modèle. Un jour qu'un modèle ne couvre pas prend la prévision combinée de ce jour. La fourchette est élargie si besoin pour contenir le total.
- **Échéance lointaine** : si l'épisode commence dans 4 jours ou plus, le verdict précise que les quantités peuvent encore beaucoup changer. La phrase ne donne pas de nombre de jours, pour ne pas le confondre avec l'horizon (7, 10 ou 14 jours).
- **24 prochaines heures** (`renderNear`) : températures, ciel et pluie heure par heure du modèle par défaut d'Open-Meteo (`best_match`). La pluie horaire de chaque jour est multipliée par (prévision combinée du jour / pluie horaire du jour), avec un facteur borné à [0,25 ; 4], pour que les heures concordent avec la colonne du jour et profitent du calage local. Une heure est pluvieuse à partir de 0,2 mm ou 50 % de chance. La nuit (`is_day` = 0), le soleil devient une lune.
- **Probabilité (seuil S)** : pour chaque ensemble, la part des membres qui donnent au moins S mm dans la journée, puis la moyenne de ces parts pondérée par le poids. Les seuils sont dans `TH` : 1, 5, 10 et 20 mm.
- **Jour de pluie (épisode)** : un jour où la probabilité d'au moins 1 mm atteint 50 %. Sans ensemble disponible, c'est un jour où la prévision combinée atteint au moins 1 mm.
- **Épisode** : une suite de jours de pluie consécutifs. Le verdict décrit l'épisode le plus arrosé.
- **Ciel du jour** (`sky`) : l'icône de chaque colonne. Pluie si la prévision combinée atteint 1 mm ou si la chance d'au moins 1 mm atteint 50 % : « pluie » dès 5 mm, « petite pluie » en dessous. Sinon, la médiane pondérée de `cloud_cover_mean` des modèles décide : moins de 30 % ensoleillé, moins de 70 % éclaircies, au-delà nuageux.
- **Accord** : la part du poids des modèles couvrant tout l'épisode dont le cumul reste à une tolérance près du cumul combiné. La tolérance vaut le plus grand de deux nombres : 50 % de la médiane, ou 2 mm.
  - 70 % ou plus : bon.
  - 40 % ou plus : moyen.
  - En dessous : faible.
- **Station** : une station IMS avec un canal `Rain`. Les stations `_1m` sont ignorées.
- **Jour mesuré** : un jour en UTC+2 avec au moins 130 relevés valides sur 144. Un jour où la station mesure au moins 1 mm est un **jour humide**.
- **Échéance (J-1, J-3)** : la prévision faite 1 ou 3 jours avant le jour visé.

## Méthode de calage (`scripts/calibrate.mjs`)

1. **Période :** du `START` (2024-10-01) à hier, en saison des pluies seulement (octobre à mai).
2. **Données :** pour chacune des 32 stations de `STATIONS`, les mesures IMS et les prévisions passées des 8 modèles sur son point, à J-1 et J-3.
3. **Score :** l'ETS (Equitable Threat Score) sur les jours de 5 mm ou plus. On garde seulement les jours où les 8 modèles existent, et on fait la moyenne des scores à J-1 et à J-3.
4. **Poids :** `clamp(round(6 · (score / meilleur)²) / 2, 0.5, 3)`. Le meilleur modèle reçoit 3.
5. **Facteurs :** pour chaque station et chaque modèle, la somme mesurée divisée par la somme prévue sur J-1 et J-3, bornée à [0,4 ; 3]. Les facteurs ne sont calculés que si la station a mesuré au moins 100 mm et au moins 15 jours humides. Sinon `f` reste vide : c'est le cas d'Eilat et de Mitzpé Midrag.
6. **Sur le site :** `calStation` fait la moyenne des facteurs des stations à 20 km ou moins, pondérée par 1/d² (d en km, au moins 1). Au-delà de 20 km, aucune correction n'est appliquée.

Pourquoi ces choix :
- **Seuil de 5 mm :** il sépare la vraie pluie de la bruine.
- **Bornes [0,4 ; 3] :** une station avec peu d'épisodes ne doit pas produire un facteur extrême.
- **Rayon de 20 km :** les écarts entre modèles changent vite entre les collines, la côte et le désert.

## Validation de référence (calage de décembre 2026)

Le test est fait en validation croisée : chaque station est corrigée avec ses seules voisines, sans ses propres mesures. Les valeurs sont nationales, sans correction puis avec correction.

| Mesure | Sans correction | Avec correction |
|---|---|---|
| Biais (prévu / mesuré) | 0,69 | 0,89 |
| Erreur absolue moyenne | 1,07 | 1,05 |
| Jours de 5 mm ou plus détectés (POD) | 0,67 | 0,75 |
| ETS | 0,52 | 0,54 |

La correction aggrave le résultat là où les voisines ont un climat différent : Metzoké Dragot (biais 1,26 à 1,73), Rosh Hanikra, Elon.

Dans les collines de Judée, le test hors échantillon à Maalé Adoumim donne un biais de 0,63 à 0,94 et une détection des jours de 5 mm ou plus de 0,71 à 1,00.

Un nouveau calage doit faire au moins aussi bien sur ces mesures.

## Habillement (`advice`)

- **Créneaux** (`SLOTS`) : matin de 7 h à 9 h, midi de 12 h à 14 h, soir de 18 h à 20 h.
- **Niveau** : il dépend de la température ressentie moyenne du créneau.

  | Ressenti | Niveau | Icônes |
  |---|---|---|
  | ≥ 27 | 0 | t-shirt, short |
  | ≥ 22 | 1 | t-shirt |
  | ≥ 18 | 2 | cardigan |
  | ≥ 14 | 3 | pull |
  | ≥ 10 | 4 | veste |
  | ≥ 5 | 5 | doudoune |
  | < 5 | 6 | doudoune, bonnet, écharpe, gants |

  Les enfants prennent un niveau de plus.
- **Ajouts :**
  - **Parapluie :** si la probabilité de pluie atteint 50 % ou si le cumul atteint 0,5 mm. Pour les enfants, on ajoute des bottes.
  - **Vent :** si les rafales atteignent 45 km/h et que le niveau est 4 ou moins.
  - **Soleil, à midi seulement :** si l'UV atteint 6, que la couverture nuageuse est sous 50 % et que la probabilité de pluie est sous 40 %. On ajoute casquette et lunettes, ou casquette et crème solaire pour les enfants.
