# Vérifications — premier socle desktop

Le code du commit `22f91537d286426d1718d6d1b54f82f3967adf37` a passé le [workflow multiplateforme](https://github.com/dedetc51/ateliercraft/actions/runs/48039746560). Les mises à jour ultérieures de documentation et de packaging ne constituent pas une validation graphique supplémentaire de Windows ou macOS.

## Contrôles exécutés

| Contrôle                                                         | Résultat et environnement                                                                        |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `cargo fmt --all -- --check`                                     | Réussi en CI Linux, Windows et macOS ARM64 ; également exécuté localement                        |
| `cargo check --workspace --locked`                               | Réussi en CI sur les trois plateformes                                                           |
| `cargo clippy --workspace --all-targets --locked -- -D warnings` | Réussi en CI sur les trois plateformes                                                           |
| `cargo test --workspace --locked`                                | 7 tests métier réussis localement après mise à jour ZIP ; réussi en CI sur les trois plateformes |
| `npm run typecheck` et `npm run lint`                            | Réussis localement et en CI                                                                      |
| `npm test`                                                       | 5 tests réussis localement et en CI                                                              |
| `npm run build`                                                  | Réussi localement et en CI                                                                       |
| `npm run format:check`                                           | Réussi en CI                                                                                     |
| `npm audit --audit-level=moderate`                               | Aucune vulnérabilité connue signalée en CI                                                       |
| `cargo audit`                                                    | Réussi en CI avec un avertissement de maintenance transitive décrit ci-dessous                   |
| Build desktop de production sans bundle                          | Réussi en CI Linux x86_64, Windows x86_64 et macOS ARM64 ; binaires conservés en artefacts       |

Le frontend compile avec un avertissement de taille concernant le module Three.js différé, d’environ 527 ko minifiés. Cet avertissement n’est pas désactivé. L’optimisation et la mesure de la mémoire GPU restent à réaliser.

## Essais réels sous Linux

Environnement : Debian 13.8 x86_64, Node.js 20.19.2, npm 9.2.0, Rust stable 1.100.1 installé localement. GTK 3.24.49 et WebKitGTK 2.54.3 installés avec autorisation. Machine à un cœur et environ 711 Mio de RAM ; première compilation locale limitée à un job, sans informations de debug (`CARGO_PROFILE_DEV_DEBUG=0 cargo build --workspace --locked -j 1`).

Une fenêtre du logiciel a été lancée sur Xvfb avec rendu Mesa logiciel. Vérifications réalisées :

1. Démarrage avec les menus natifs Fichier/Édition/Affichage et l’atelier de conception.
2. Création d’un projet avec le raccourci natif Ctrl+N et affichage d’un panneau, de la grille, des axes et de l’inspecteur.
3. Modification de la longueur à **600,125 mm**, validation Rust et sauvegarde par le dialogue natif.
4. Lecture indépendante de l’archive : longueur **600 125 µm**, largeur **560 000 µm**, épaisseur **18 000 µm**, nom de projet conservé.
5. Arrêt du processus après sauvegarde, redémarrage, ouverture du fichier et vérification des dimensions dans l’inspecteur.
6. Téléchargement de l’exécutable de production issu du workflow, vérification de son empreinte SHA-256, arrêt du serveur de développement et contrôle que le port 1420 est fermé.
7. Démarrage de cet exécutable autonome et réouverture du même projet ; rotation de la caméra vérifiée dans la scène.
8. Modification non enregistrée, demande native de fermeture, affichage de la confirmation et annulation de la fermeture ; retour aux dimensions sauvegardées par Annuler.

Le test ne repose pas sur une page ouverte dans un navigateur externe. La capture ci-dessous provient de la fenêtre du binaire de production, serveur de développement arrêté.

![Logiciel autonome sous Linux](images/ateliercraft-linux.png)

L’affichage virtuel ne possède pas de service de bus d’accessibilité AT-SPI ; GTK signale cet avertissement au lancement. L’audit d’accessibilité et l’essai sur un bureau Linux complet restent à effectuer.

## Portée des tests automatisés

Rust : saisie décimale exacte, dimensions invalides, mutation transactionnelle, caisson 600 × 720 × 560 avec panneaux de 18, unicité des identifiants, archive sauvegardée/réouverte et remplacée, conservation du fichier après validation rejetée, chemins interdits, fichiers cassés, version inconnue et contenu excessif.

Interface : création via IPC, saisies décimales envoyées sans calcul métier, affichage des erreurs d’ouverture, conservation du projet après annulation d’un dialogue et préférence de thème. Ces tests remplacent IPC et vue 3D par des doubles ; ils vérifient le contrat de l’interface et complètent les essais réels ci-dessus.

## Sécurité et limites

L’audit Rust CI ne signale aucune vulnérabilité connue bloquante. Il signale la maintenance interrompue de `chrono 0.4.45`, dépendance transitive de l’écosystème Tauri ([RUSTSEC-2026-0543](https://rustsec.org/advisories/RUSTSEC-2026-0543)), sans mise à jour corrective disponible. Cet avertissement n’est pas masqué. Aucun résultat de cargo-audit local n’est revendiqué.

Les compilations Windows et macOS ARM64 sont vérifiées. L’installateur NSIS Windows a aussi été installé silencieusement et le processus du logiciel maintenu pendant cinq secondes sur le runner ; ce contrôle ne vérifie pas visuellement les interactions. Le cycle complet des dialogues, de la conception et de la persistance reste à essayer sur ces systèmes et sur le PC cible. Une compilation Linux ne vaut pas validation de ces comportements.

Sauvegarde automatique, récupération après incident, projets récents, panneaux rétractables, traduction complète, audit d’accessibilité et stabilisation des installateurs restent à développer. La V0.1 n’est pas déclarée terminée.

## Alpha 0.1.1-alpha.1 — vérification du 8 décembre 2026

Révision `0f327b8b69b7d36ba52241b337e17803baef638f` : [contrôles multiplateformes réussis](https://github.com/dedetc51/ateliercraft/actions/runs/48050812379), avec 14 tests Rust, 9 tests d’interface, contrôles de types, lint, Clippy, formatage, compilations et audits. Le [workflow Windows](https://github.com/dedetc51/ateliercraft/actions/runs/48050812374) a construit l’installateur alpha, puis réussi l’installation utilisateur courant et le démarrage de contrôle de cinq secondes.

[Installateur alpha Windows x64](https://github.com/dedetc51/ateliercraft/actions/runs/48050812374/artifacts/16162413961) : ZIP de 302 483 320 octets, EXE et empreinte SHA-256 ; version expérimentale non signée, disponible jusqu’au 7 janvier 2027.

Essai du binaire de production Linux téléchargé de cette CI, empreinte vérifiée : formulaire de pièce rectangulaire au nouveau projet, création de la pièce et de deux caissons via la barre d’outils, accès à la recherche de mises à jour et réponse réelle « Aucune version n’est encore publiée sur GitHub ». La page Journaux affiche le démarrage, les créations et le résultat de cette recherche. La lecture des anciens fichiers et leur sauvegarde préalable, la persistance de plusieurs meubles et le refus de téléchargements corrompus sont couverts par les tests Rust. Le téléchargement réel d’une mise à jour publiée n’a pas été essayé, car aucune release n’existe encore ; les artefacts de CI ne sont pas des releases.

## Boîtes à outils alpha.2 — dessin direct

La première révision `7af35b4` a passé les [contrôles multiplateformes](https://github.com/dedetc51/ateliercraft/actions/runs/48058313626) : Rust/Clippy/tests, TypeScript/lint/tests/build, formatage et audits. 17 tests Rust et 14 tests d’interface passent pour cette révision. Un test de régression supplémentaire vérifie la fermeture des propriétés lorsqu’Annuler retire le meuble sélectionné.

Compilation locale avec interface embarquée exécutée avec `CARGO_PROFILE_DEV_DEBUG=0 npm run desktop build -- --debug --no-bundle -- --locked`. Dans la fenêtre Linux sur Xvfb : création d’un projet vide, rectangle de pièce en deux clics (3 970 × 3 400 mm après accrochage), passage à l’outil caisson, rectangle de meuble en deux clics, sélection et affichage des paramètres à droite (600 × 720 × 550 mm, panneaux de 18 mm, deux étagères). Aucune fenêtre de conception ne recouvre le plan. Les tests automatisés couvrent aussi les coins inversés, l’accrochage, les rectangles invalides, les chevauchements refusés, les annulations de trait et la sauvegarde/réouverture.

![Dessin direct dans la fenêtre du logiciel](images/drawing-toolboxes.png)

Périmètre : une pièce rectangulaire active et plusieurs caissons/panneaux. Les pièces multiples, contours polygonaux, ouvertures et outils de déplacement restent à développer. Voir [DRAWING_TOOLS.md](DRAWING_TOOLS.md).

Révision finale des boîtes à outils `2782c22fc43a8c4d984a7da85ed5c217d0307163` : [tous les contrôles et compilations réussis](https://github.com/dedetc51/ateliercraft/actions/runs/48059410432), avec **17 tests Rust et 15 tests d’interface**. Le [workflow installateur](https://github.com/dedetc51/ateliercraft/actions/runs/48059410420) a également réussi la création du paquet, l’installation pour l’utilisateur courant et le démarrage de contrôle de cinq secondes sur Windows. [Télécharger l’alpha.2 Windows x64](https://github.com/dedetc51/ateliercraft/actions/runs/48059410420/artifacts/16167761334) : ZIP de 302 488 963 octets, disponible jusqu’au 7 janvier 2027, avec EXE non signé et empreinte SHA-256. Les interactions graphiques complètes sur Windows restent à essayer sur le PC cible.
