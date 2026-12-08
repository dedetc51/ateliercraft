# AtelierCraft — règles de développement

Lire README.md, docs/ARCHITECTURE.md, docs/DEVELOPMENT.md et la documentation métier concernée avant toute modification importante. Respecter l’architecture existante et le périmètre de la phase courante.

- Rust est la source de vérité métier. Aucun calcul de fabrication dupliqué en TypeScript ; les conversions d’affichage sont autorisées.
- TypeScript strict ; aucun `any` sans justification documentée.
- Code en anglais, interface initiale en français ; préparer l’internationalisation.
- Ne pas ignorer les erreurs, désactiver les tests, masquer les avertissements ou inventer des résultats de vérification.
- Ne pas prétendre qu’une fonctionnalité ou une plateforme fonctionne sans vérification réelle.
- Ajouter des tests adaptés à chaque fonctionnalité métier et aux corrections de bugs.
- Aucun retrait de fonctionnalité sans justification, aucune refactorisation hors périmètre, aucune dépendance inutilisée.
- Préserver Windows x86_64 et macOS ARM64 ; ne pas assimiler un test Linux à leur validation.
- Respecter les tokens et la charte graphique ; garder les configurations propres et les noms explicites.
- Documenter les décisions importantes dans un ADR et synchroniser documentation et code.
- Ne pas commiter de secrets ni modifier l’historique Git sans autorisation.
- Ne pas pousser automatiquement sur une branche protégée ; aucune publication ni release sans autorisation.
- Ne pas installer de paquets système avec des privilèges élevés sans autorisation.

Contrôles : `cargo fmt --all -- --check`, `cargo check --workspace`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run format:check`. Si les bibliothèques Tauri manquent, exécuter les contrôles du moteur avec `-p atelier-core` et documenter le blocage desktop.

La V0.2 ne commence pas avant stabilisation de la V0.1 ou documentation explicite des blocages. Ne pas créer de modules vides pour anticiper la feuille de route.
