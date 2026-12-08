# Boîtes à outils de dessin — première tranche alpha

Le dessin s’effectue dans le plan de travail, avec une boîte à outils ancrée à gauche et les propriétés à droite. Les outils de dessin n’ouvrent pas de fenêtre modale. Le projet commence par un espace vide ; la boîte de création demande seulement son nom.

## Outils fonctionnels

- **Sélection (V)** : sélectionner un panneau ou un meuble dans le plan ; ses dimensions et paramètres apparaissent dans la palette de propriétés. Le clic sur le contour de la pièce ouvre ses dimensions à droite. Les champs permettent de corriger les mesures précisément sans recouvrir le dessin.
- **Dessiner la pièce (R)** : premier coin puis coin opposé ; le rectangle définit la longueur et la largeur de la pièce active. Le coin supérieur gauche devient l’origine locale. La hauteur sous plafond est saisie dans la boîte à outils.
- **Dessiner un panneau (P)** : tracer le rectangle au sol à sa position réelle ; l’épaisseur est saisie à gauche. Cette tranche crée des panneaux horizontaux.
- **Dessiner un meuble (C)** : tracer l’emprise rectangulaire d’un caisson ; hauteur, épaisseur et nombre d’étagères restent dans la boîte à outils. Rust génère ses panneaux et conserve la position dessinée. Plusieurs caissons peuvent être dessinés dans la pièce ; leurs chevauchements sont refusés.

L’aperçu du trait est temporaire. Rust reçoit les coordonnées issues du plan, calcule les dimensions, applique l’accrochage facultatif de 10 mm et valide le résultat. Désactiver l’accrochage conserve la précision interne au micromètre. Les coordonnées sont limitées à l’espace positif entre 0 et 100 000 mm. Les hauteurs et épaisseurs sont envoyées comme chaînes décimales pour être analysées par Rust.

**Échap** ou **Annuler le tracé** abandonne le premier coin. Un changement d’outil abandonne le trait en cours. Un dessin refusé conserve le premier coin afin de corriger le second. Le refus ne modifie pas le projet. Un dessin validé est intégré à l’historique Annuler/Rétablir et à la sauvegarde `.ateliercraft`.

Les boutons de zoom et de cadrage commandent le plan. **Vue 3D** affiche les mêmes panneaux validés avec la caméra orbitale existante. Les outils de dessin reviennent automatiquement au plan de dessus. Les raccourcis ne s’activent pas pendant la saisie dans un champ.

## Limites explicites

Cette première tranche traite une pièce rectangulaire active par projet. Redessiner la pièce modifie ses dimensions et conserve son contenu seulement s’il reste valide ; cela ne crée pas une deuxième pièce. Plusieurs pièces dans le même projet, les contours polygonaux, les murs segment par segment, portes et fenêtres restent à développer. Le moteur de caissons conserve ses limites documentées : pas encore de portes, fonds ni tiroirs. Déplacer un meuble par glisser-déposer, le pivoter et dessiner des panneaux verticaux restent à implémenter.

Le plan et la vue 3D convertissent les données pour l’affichage uniquement. Les dimensions de fabrication ne sont jamais déduites d’un maillage.

## Vérification

Tests Rust : coins inversés, dimensions exactes du caisson, placement dessiné, accrochage déterministe, rectangles nuls, coordonnées négatives, débordements, chevauchements, refus atomique d’une réduction de pièce et sauvegarde/réouverture. Tests d’interface : deux clics envoyés au moteur, annulation du trait, correction après rejet, sélection sans dessin, édition des paramètres sans modale et conservation des décimales saisies.
