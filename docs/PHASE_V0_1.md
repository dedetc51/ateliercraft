# Compte rendu — premier socle AtelierCraft

## Résumé

Premier logiciel de bureau fonctionnel sous Linux : atelier de conception au démarrage, menus natifs, création de projet, panneau 3D sélectionnable, caméra orbitale, dimensions validées par Rust, sauvegarde et réouverture de projets `.ateliercraft`, historique des dimensions, thèmes et paramètres. Le périmètre reste le socle V0.1 ; aucune fonction d’aménagement ou de fabrication avancée n’est annoncée.

## Fichiers

Monorepo à la racine (`Cargo.toml`, `package.json` et verrouillages), moteur dans `crates/atelier-core`, logiciel dans `apps/desktop`, workflows dans `.github/workflows`. Documentation de référence dans `docs`, dont le cahier des charges original, l’architecture, le format projet, le design system, la feuille de route, le développement, les tests et l’ADR 0001. `AGENTS.md`, README, CONTRIBUTING, CHANGELOG et SECURITY définissent les règles du projet.

## Architecture

Rust porte les dimensions exactes en micromètres, les validations et la persistance. React/TypeScript strict affiche les données ; Three.js effectue uniquement le rendu. Le logiciel de production embarque son interface et fonctionne sans serveur local ni navigateur externe. L’archive ZIP est versionnée, bornée et validée ; l’enregistrement remplace atomiquement le fichier après synchronisation d’un temporaire adjacent. Les modules et bibliothèques futures restent différés jusqu’à leur utilité réelle.

## Vérifications

7 tests Rust et 5 tests d’interface passent. Formatage, contrôle de types, lint, Clippy, tests, builds et audits ont été exécutés. Le détail des commandes, environnements, avertissements et essais graphiques figure dans [TESTING.md](TESTING.md). Un projet créé dans le logiciel, modifié à 600,125 mm puis sauvegardé a été rouvert après redémarrage ; les données du fichier contiennent exactement 600 125 µm.

## Compatibilité

Compilations et contrôles automatisés vérifiés sous Linux x86_64, Windows x86_64 et macOS ARM64. Démarrage et fonctions principales vérifiés sous Linux Debian 13 avec affichage virtuel, y compris le binaire de production avec le serveur de développement arrêté. Fonctionnement graphique Windows et macOS à vérifier sur leurs systèmes.

## Limitations

V0.1 encore incomplète : projets récents, sauvegarde automatique, récupération après incident, finition de l’accessibilité et internationalisation complète. Le logiciel est spécialisé initialement dans les panneaux de mobilier. L’apparence sera retravaillée plus tard ; la structure cible conserve un espace de CAO avec scène, boutons d’outils, arborescence et propriétés. La signature et les essais des installateurs sont distincts des vérifications de compilation.

## Sécurité

Pas de permissions frontend génériques pour le shell, le réseau ou le système de fichiers. Dialogues initiés par Rust, CSP restrictive en production, entrées validées et archives sans extraction arbitraire. Confirmation native avant abandon de modifications. Les audits ne sont pas désactivés ; un avertissement de maintenance transitive concernant chrono est documenté. Aucun secret ni fichier de projet personnel n’est inclus.

## Suite

L’installateur Windows expérimental demandé pour le PC fixe a été construit, installé et démarré en CI. Il est disponible avec son empreinte SHA-256 via [PACKAGING.md](PACKAGING.md). Il reste à l’essayer sur le PC cible. Continuer ensuite les fonctions manquantes du socle V0.1 avant d’étendre le moteur et les outils de conception. Ne pas considérer les futures fonctions de dessin, déplacement ou fabrication comme disponibles tant qu’elles ne sont pas implémentées et testées.
