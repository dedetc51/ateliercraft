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
