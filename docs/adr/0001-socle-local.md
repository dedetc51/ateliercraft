# ADR 0001 — Socle local Rust/Tauri et interface React

Statut : adopté pour le prototype V0.1, compilation et tests validés en CI Linux/Windows/macOS ARM64 ; fonctionnement graphique validé sous Linux seulement.

## Contexte et problème

Concevoir un logiciel de mobilier utilisable sans réseau, avec des dimensions exactes et une interface 3D moderne, sans multiplier prématurément les modules.

## Options

Tauri/Rust avec React, Electron avec moteur métier additionnel, ou interface native Rust. Pour le stockage : JSON brut, SQLite monolithique ou archive ZIP portable. Pour les mesures : flottants ou entiers.

## Décision

Cargo Workspace avec un moteur métier indépendant, adaptateur Tauri 2 et interface React/TypeScript strict. Three.js direct pour une seule scène. Entiers en micromètres, saisies décimales traitées exclusivement par Rust. Archive ZIP versionnée avec remplacement atomique. npm workspaces et fichiers de verrouillage. CSS à tokens pour le premier socle ; Tailwind/shadcn différés jusqu’à un bénéfice concret.

## Justification

Respecter l’orientation du cahier des charges, tester le moteur sans environnement graphique, éviter la duplication métier et des dépendances inutilisées. L’archive prépare la portabilité des ressources futures ; SQLite servira ultérieurement aux bibliothèques communes.

## Conséquences

Les prérequis natifs doivent être installés pour compiler Tauri. Le mode navigateur est un aperçu sans moteur métier. Les migrations, ressources embarquées, bibliothèques SQLite et plugins attendent leur périmètre fonctionnel. La compatibilité Windows/macOS ne pourra être déclarée qu’après vérification sur ces plateformes.
