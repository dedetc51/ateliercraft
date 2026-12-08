# ADR 0002 — Dessin direct dans un plan et propriétés ancrées

Statut : adopté pour la première tranche des boîtes à outils alpha.

## Contexte et problème

L’utilisateur demande un fonctionnement de CAO : choisir un outil et dessiner directement la pièce ou le meuble, sans ouvrir de menus ou de fenêtres de conception au milieu de l’espace de travail. La tranche précédente reposait sur des formulaires modaux.

## Options étudiées

1. Ajouter des formulaires de création supplémentaires.
2. Dessiner directement dans la perspective 3D avec projection sur un plan et contrôles de caméra combinés.
3. Ajouter un plan de dessus SVG interactif, relié au moteur Rust et aux données déjà affichées en 3D.

## Décision

Commencer par le plan de dessus et quatre outils réels : sélection, rectangle de pièce, panneau horizontal, emprise de caisson. Utiliser une boîte à outils ancrée et une palette de propriétés latérale. L’interface transforme seulement les coordonnées écran et affiche un aperçu éphémère. Rust applique l’accrochage, calcule les dimensions et valide les positions et contraintes. La commande de dessin réutilise la transaction de session, l’historique et le stockage existants.

## Justification

Le plan évite l’ambiguïté de profondeur pour ce premier dessin, permet un ciblage précis et reste testable sans dépendre de WebGL. Aucun moteur de calcul métier supplémentaire ni dépendance frontend n’est nécessaire. La vue 3D montre le résultat des mêmes données validées.

## Conséquences

La première tranche conserve le modèle d’une seule pièce rectangulaire active et plusieurs meubles. L’ajout de pièces multiples et de contours polygonaux nécessite une évolution dédiée du modèle et du format ; ces fonctions ne sont pas simulées par des boutons sans effet. Redessiner la pièce active change ses dimensions et ne crée pas une nouvelle pièce. L’origine locale est normalisée au coin supérieur gauche. Le format version 2 reste compatible, car les objets dessinés utilisent les panneaux, positions et paramètres déjà définis.
