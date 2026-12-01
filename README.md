# meteo-pluie

Page unique qui compare la pluie prévue par plusieurs modèles météo, pour Kfar Eldad par défaut ou n'importe quel lieu.

- 8 modèles déterministes : ECMWF IFS, ECMWF AIFS, GFS, ICON, Météo-France, UKMO, GEM, JMA
- 4 ensembles pour les probabilités : ECMWF ENS, GFS ENS, ICON EPS, GEM ENS
- Verdict calculé, pluviomètre par jour, tableau par modèle, probabilités par seuil (1, 5, 10, 20 mm)
- Lieu et horizon (7, 10 ou 14 jours) mémorisés dans le navigateur

Les données sont chargées en direct depuis l'API [Open-Meteo](https://open-meteo.com/) (CC BY 4.0). Aucun serveur ni clé d'API : tout tient dans `index.html`, servi par GitHub Pages.
