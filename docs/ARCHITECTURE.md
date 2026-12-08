# Architecture

## Tranche V0.1

`crates/atelier-core` porte le modèle projet/panneau, la validation déterministe des dimensions et les archives. Il est testable sans Tauri ni environnement graphique.

`apps/desktop/src-tauri` est l’adaptateur desktop : session dans un Mutex, commandes IPC, dialogues natifs et historique. Les archives sont ouvertes et sauvegardées dans un worker afin de ne pas bloquer le thread graphique. Le verrou sérialise les mutations, y compris pendant une sauvegarde. Aucun chemin arbitraire n’est fourni par le frontend.

Le logiciel démarre dans l’atelier de conception, avec des menus système natifs et les raccourcis Nouveau/Ouvrir/Enregistrer. Aucun serveur ni navigateur externe n’est requis pour un exécutable de production.

`apps/desktop/src` contient l’interface React, le catalogue français initial, les préférences Zustand et la vue Three.js. Les copies de projet reçues d’IPC servent à l’affichage. La scène utilise des millimètres flottants pour le rendu uniquement ; ses maillages ne sont jamais relus comme données métier.

## Modèle

Projet : UUID, nom, dates Unix en secondes et panneaux. Panneau : UUID, désignation et trois dimensions en micromètres entiers. Domaine accepté : 1 à 100 000 000 µm par dimension, soit 0,001 à 100 000 mm. L’IPC transporte des entiers inférieurs à la limite exacte JavaScript et les saisies comme chaînes décimales. Rust accepte virgule ou point, trois décimales maximum, sans arrondi implicite.

La relation du caisson de référence est couverte par un test Rust, sans exposer prématurément un éditeur de mobilier paramétrique.

## Évolutions différées

SQLite, matériaux, optimisation, synchronisation et plugins ne sont pas encore nécessaires. Ne pas créer leurs crates ni dépendances avant leur implémentation. Extraire les modules de `atelier-core` lorsque les responsabilités et leur volume le justifient.

L’historique est en mémoire et limité à 100 mutations ; il n’est pas écrit dans l’archive. La sauvegarde automatique, la récupération après incident et les projets récents sont encore à développer. La sauvegarde atomique protège le dernier fichier validé, elle ne remplace pas ces fonctions.

## Extension alpha : atelier et assistance

`atelier-core::workshop` ajoute une pièce rectangulaire par projet et des caissons paramétriques. Les pièces de fabrication, leur orientation et leur position sont générées et validées par Rust. Les caissons sont placés automatiquement dans la pièce avec un dégagement de 100 mm ; les modifications qui sortent de la pièce ou provoquent un chevauchement de caissons sont refusées sans mutation partielle. L’historique existant couvre les modifications de pièce et de meubles.

L’adaptateur desktop contient deux modules distincts : `updates` pour la consultation manuelle des GitHub Releases et le téléchargement après confirmation, `diagnostics` pour des événements locaux à taille bornée. Aucun accès réseau générique n’est ajouté aux permissions de l’interface. Voir [UPDATES_AND_LOGS.md](UPDATES_AND_LOGS.md).

## Dessin direct

`atelier-core::drawing` transforme un tracé rectangulaire en pièce, panneau ou caisson et valide sa géométrie, son accrochage et sa position avant toute mutation. Le frontend porte seulement le premier coin, l’aperçu et les conversions de coordonnées du plan. La commande `draw_rectangle` utilise la transaction de session et l’historique existants. `DrawingTools.tsx` affiche le plan et ses boîtes à outils ; `WorkshopForm` devient une palette de propriétés ancrée. Le format projet 2 reste inchangé pour cette tranche.
