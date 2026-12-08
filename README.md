# AtelierCraft

**Concevoir. Optimiser. Fabriquer.**

Logiciel de bureau local pour concevoir du mobilier et préparer sa fabrication. Français en premier, aucun compte requis. Projet en développement ; ce socle n’est pas encore une V0.1 complète.

## Alpha 0.1.1-alpha.2 — premières boîtes à outils de dessin

Les boîtes à outils ancrées permettent de dessiner directement une pièce rectangulaire, des panneaux et des caissons en deux clics dans un plan. Les paramètres et propriétés se modifient sur les côtés, sans fenêtre de conception superposée. Voir [les outils de dessin et leurs limites](docs/DRAWING_TOOLS.md). L’installateur ci-dessous inclut ces outils. Les contrôles et compilations Windows, Linux et macOS ARM64, ainsi que l’installation et le démarrage de contrôle Windows, ont réussi.

## Alpha précédente — ajouts vérifiés

- Pièce rectangulaire configurable dès la création du projet.
- Boîtes à outils : configurer la pièce, ajouter un panneau libre, ajouter et reconfigurer plusieurs caissons.
- Paramètres de fabrication et placement automatique validés par Rust ; scène 3D de la pièce et des meubles.
- Recherche manuelle des mises à jour GitHub, confirmation et téléchargement vérifié.
- Page de journaux locaux avec filtre et export du diagnostic.

Voir [les mises à jour et journaux](docs/UPDATES_AND_LOGS.md) et les limites dans la feuille de route. Les contrôles et compilations passent sur Windows, Linux et macOS ARM64. L’installation et le démarrage de contrôle Windows ont réussi ; les essais complets sur le PC cible restent nécessaires.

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

Un installateur Windows expérimental NSIS est préparé par un workflow séparé, avec installation utilisateur courant et runtime WebView2 embarqué. Il est non signé et doit être essayé sur le PC cible. Les autres installateurs restent désactivés ; aucune release n’est publiée automatiquement. Voir [PACKAGING.md](docs/PACKAGING.md).

## Installateur Windows d’essai

[Télécharger l’installateur Windows x64 — ZIP, environ 302 Mo](https://github.com/dedetc51/ateliercraft/actions/runs/48059410420/artifacts/16167761334).

Extraire le ZIP puis lancer `AtelierCraft_0.1.1-alpha.2_x64-setup.exe`. Installation et démarrage de contrôle réussis sur le runner Windows ; essai sur le PC cible encore nécessaire. Version expérimentale non signée, runtime WebView2 inclus pour une installation hors ligne. Artefact disponible jusqu’au 7 janvier 2027.

## Documentation

- [Cahier des charges](docs/CAHIER_DES_CHARGES.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Développement](docs/DEVELOPMENT.md)
- [État des vérifications](docs/TESTING.md)
- [Feuille de route](docs/ROADMAP.md)
- [Format des projets](docs/PROJECT_FORMAT.md)
- [Charte graphique](docs/DESIGN_SYSTEM.md)

Les compilations et tests automatisés réussissent sous Linux x86_64, Windows x86_64 et macOS ARM64. Le démarrage et le cycle création/enregistrement/réouverture ont été vérifiés sous Linux, y compris avec l’exécutable de production et le serveur de développement arrêté. Le fonctionnement graphique Windows et macOS reste à vérifier sur ces systèmes. Voir la documentation de tests.

Licence cible : GPL-3.0-only ; sa formalisation et la vérification du nom précèdent la publication officielle. Aucune licence commerciale ou compatibilité de distribution non vérifiée n’est garantie.

![Boîtes à outils de dessin et propriétés ancrées](docs/images/drawing-toolboxes.png)
