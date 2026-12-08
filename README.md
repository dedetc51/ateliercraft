# AtelierCraft

**Concevoir. Optimiser. Fabriquer.**

Logiciel de bureau local pour concevoir du mobilier et préparer sa fabrication. Français en premier, aucun compte requis. Projet en développement ; ce socle n’est pas encore une V0.1 validée.

## Première tranche implémentée

- Atelier de conception affiché au démarrage, menus natifs Fichier/Édition/Affichage, création de projet et paramètres.
- Interface React/TypeScript intégrée à la fenêtre du logiciel Tauri ; aucun navigateur nécessaire en utilisation normale.
- Vue Three.js : panneau, grille, axes, caméra orbitale et sélection.
- Dimensions modifiables validées par Rust, précision au micromètre.
- Ouverture, enregistrement et « Enregistrer sous » via des dialogues natifs.
- Archive `.ateliercraft` versionnée, validation et remplacement atomique du fichier.
- Historique de 100 modifications de dimensions ; annulation/rétablissement.
- Thèmes clair, sombre et système ; préférence locale.
- Protection à la fermeture contre l’abandon involontaire des modifications.

Le mode navigateur est un aperçu clairement identifié. Il ne simule pas le moteur Rust et ne permet pas de créer ou sauvegarder des projets.

## Démarrer

Installer Node.js et Rust stable ainsi que les [prérequis Tauri de votre plateforme](https://v2.tauri.app/start/prerequisites/).

```sh
npm ci
npm run desktop dev
```

Aperçu de l’interface : `npm run dev`. Compiler le frontend : `npm run build`. Compiler l’exécutable desktop : `npm run desktop build -- --no-bundle`.

Le packaging est désactivé tant que les icônes de distribution, la signature et les vérifications multiplateformes ne sont pas prêtes. Aucun installateur ni release n’est publié automatiquement.

## Documentation

- [Cahier des charges](docs/CAHIER_DES_CHARGES.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Développement](docs/DEVELOPMENT.md)
- [État des vérifications](docs/TESTING.md)
- [Feuille de route](docs/ROADMAP.md)
- [Format des projets](docs/PROJECT_FORMAT.md)
- [Charte graphique](docs/DESIGN_SYSTEM.md)

Windows et macOS restent à vérifier sur leurs systèmes respectifs. Le statut précis de l’environnement local figure dans la documentation de tests.

Licence cible : GPL-3.0-only ; sa formalisation et la vérification du nom précèdent la publication officielle. Aucune licence commerciale ou compatibilité de distribution non vérifiée n’est garantie.
