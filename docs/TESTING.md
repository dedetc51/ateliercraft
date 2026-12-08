# Vérifications — V0.1 en cours

Environnement : Debian 13.8 x86_64, Node.js 20.19.2, npm 9.2.0, Rust stable 1.100.1 installé localement. GTK 3.24.49 et WebKitGTK 2.54.3 installés avec autorisation. Machine à un cœur et environ 711 Mio de RAM ; compilation limitée à un job.

## Contrôles effectués

- Moteur Rust : première série de 7 tests réussie (avant mise à jour corrective ZIP).
- `cargo check -p atelier-core --locked` : réussi lors de la première série.
- `cargo clippy -p atelier-core --all-targets --locked -- -D warnings` : réussi lors de la première série.
- Frontend : 5 tests réussis, avec IPC et vue 3D remplacés par des doubles de test. Ils vérifient le contrat de l’interface, pas une exécution réelle de Tauri.
- Vérification TypeScript, ESLint et compilation Vite : réussies lors de la première série.
- Audit npm après mise à jour des outils : aucune vulnérabilité connue signalée.
- Le contrôle initial du workspace a confirmé l’absence de pkg-config ; les prérequis ont ensuite été installés et la compilation native a été relancée.

Les résultats finaux après les derniers changements seront ajoutés avant clôture de la phase.

## Portée des tests

Rust : saisie décimale exacte, dimensions invalides, mutation transactionnelle, caisson 600 × 720 × 560 avec panneaux de 18, unicité des identifiants, archive sauvegardée/réouverte et remplacée, conservation du fichier après validation rejetée, chemins interdits, fichiers cassés, version inconnue et contenu excessif.

Interface : création via IPC, saisies décimales envoyées sans calcul métier, affichage des erreurs d’ouverture, conservation du projet après annulation d’un dialogue et préférence de thème.

## Limites

Windows et macOS ARM64 ne sont pas validés localement. La CI prévoit des compilations et tests sur ces plateformes ; un démarrage et un cycle de travail réels doivent compléter cette preuve.

Le module Three.js chargé à l’ouverture de l’éditeur produit un avertissement Vite de taille : environ 527 ko minifiés. Le chargement différé évite de l’inclure dans le code initial de l’accueil ; l’optimisation et la mesure de la mémoire GPU restent à réaliser.

Sauvegarde automatique, récupération après incident, projets récents, panneaux rétractables, traduction complète, audit d’accessibilité et installateurs restent à développer. La V0.1 n’est pas déclarée stabilisée.

Les dépendances Rust seront auditées par le job CI `rust-audit`. Aucun résultat de cargo-audit local n’est revendiqué.
