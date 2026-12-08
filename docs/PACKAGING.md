# Compilation et distribution

La CI principale compile Linux x86_64, Windows x86_64 et macOS ARM64, exécute les contrôles de qualité et conserve les exécutables comme artefacts. Aucune release n’est créée. Un workflow configuré n’est pas à lui seul une preuve de compilation réussie ou de fonctionnement graphique : les résultats sont consignés dans `TESTING.md`.

## Installateur Windows expérimental

À la demande de l’utilisateur, un workflow distinct `.github/workflows/installer.yml` prépare un installateur NSIS `.exe` pour Windows 10/11 x86_64. Il s’exécute sur un runner Windows lors des changements de code ou de packaging dans une pull request ; un lancement manuel est également prévu (`workflow_dispatch`, disponible depuis la branche par défaut une fois ce workflow intégré).

La configuration Windows `apps/desktop/src-tauri/tauri.windows.conf.json` est fusionnée automatiquement avec la configuration commune par Tauri sur Windows. Elle active uniquement le packaging NSIS ; la CI principale conserve `--no-bundle` pour ses compilations simples. Commande complète depuis la racine du dépôt, sur Windows avec les prérequis Tauri installés :

```sh
npm ci
npm run desktop build -- --ci --target x86_64-pc-windows-msvc --bundles nsis --config src-tauri/tauri.windows.conf.json -- --locked
```

La commande construit aussi l’interface et l’embarque dans l’exécutable : Node.js, npm, Rust et un serveur local ne sont pas nécessaires sur le PC de l’utilisateur.

Choix du premier installateur :

- Installation pour l’utilisateur courant (`currentUser`), dans `%LOCALAPPDATA%\AtelierCraft`, sans installation générale dans Program Files.
- Assistant et désinstalleur en français, raccourci dans le dossier AtelierCraft du menu Démarrer.
- Runtime Microsoft WebView2 embarqué via `offlineInstaller` : son installation ne nécessite pas de connexion sur le PC cible. Le premier ZIP complet pèse environ 301 Mo ; le poids dépend de la version du runtime téléchargée lors du build.
- Aucune association de fichiers `.ateliercraft` : l’ouverture par double-clic nécessite encore de traiter les arguments de démarrage. Utiliser **Ouvrir** dans le logiciel.
- Icône Windows multirésolution produite avec l’outil officiel `tauri icon` à partir de l’icône existante, sans changement d’identité graphique.

Le workflow installe silencieusement le paquet pour le compte du runner, vérifie la présence de l’exécutable installé et le démarre pendant cinq secondes pour détecter une sortie immédiate. Cela complète la compilation, sans remplacer un essai du cycle de conception sur le PC cible. L’installateur et son empreinte SHA-256 sont conservés dans l’artefact **AtelierCraft-Windows-x64-installer**, pendant 30 jours. Ce workflow ne publie aucune release et ne nécessite aucune permission d’écriture sur le dépôt.

Pour le télécharger, ouvrir le workflow réussi dans GitHub Actions, télécharger cet artefact, extraire le ZIP puis lancer le fichier `AtelierCraft_…_x64-setup.exe`. L’installation et la désinstallation réelles restent à confirmer sur le PC cible avant de considérer ce paquet comme stabilisé.

Cet installateur de développement n’est pas signé. Windows peut indiquer que l’éditeur est inconnu ou afficher un avertissement SmartScreen. Une distribution stable nécessite un certificat de signature, une gestion sûre des clés et les vérifications de licences ; ne pas désactiver les protections de Windows pour contourner un blocage.

Les options NSIS, les langues et l’intégration hors ligne de WebView2 suivent la [documentation officielle Tauri](https://v2.tauri.app/distribute/windows-installer/) et la [référence de configuration](https://v2.tauri.app/reference/config/).

## Autres formats

La configuration commune conserve `bundle.active: false`. Les installateurs MSI, APP/DMG, DEB/AppImage restent à préparer après vérification des icônes de distribution, des licences et du cycle de fonctionnement sur chaque plateforme. Ne pas publier de paquet sans autorisation.

macOS exige la signature et la notarisation Apple pour une distribution stable, avec un compte développeur et un certificat. Aucun secret de signature n’est configuré dans ce dépôt. macOS Intel et Linux restent des plateformes secondaires. La matrice macOS utilise `macos-15`, un runner Apple Silicon selon la [référence GitHub](https://docs.github.com/en/actions/reference/runners/github-hosted-runners).

## Premier paquet vérifié — 8 décembre 2026

Le [workflow installateur](https://github.com/dedetc51/ateliercraft/actions/runs/48043469294) a réussi sur le commit `4e7d2d9`. Installation silencieuse avec code de sortie 0, présence de l’exécutable installé dans le dossier utilisateur et démarrage sans sortie prématurée pendant cinq secondes ont été vérifiés sur le runner Windows. Ce test n’est pas une validation complète du cycle de conception sur le PC cible.

[Télécharger le ZIP Windows x64](https://github.com/dedetc51/ateliercraft/actions/runs/48043469294/artifacts/16160306713) : environ 301 Mo, contenant `AtelierCraft_0.1.0_x64-setup.exe` et son empreinte SHA-256. Extraire le ZIP puis lancer l’EXE. Artefact disponible jusqu’au 7 janvier 2027 ; un compte GitHub peut être nécessaire au téléchargement. Il s’agit d’un installateur expérimental non signé.

## Alpha.2 avec boîtes à outils de dessin

L’installateur `AtelierCraft_0.1.1-alpha.2_x64-setup.exe` est disponible dans [cet artefact ZIP Windows x64](https://github.com/dedetc51/ateliercraft/actions/runs/48059410420/artifacts/16167761334), environ 302 Mo, avec son empreinte SHA-256. Le [workflow de construction et d’installation](https://github.com/dedetc51/ateliercraft/actions/runs/48059410420) a réussi sur la révision `2782c22`. Installation et démarrage de contrôle sont vérifiés en CI ; l’essai complet sur le PC cible reste nécessaire. Le paquet est expérimental et non signé. Il ajoute les boîtes à outils et le dessin en plan décrits dans [DRAWING_TOOLS.md](DRAWING_TOOLS.md). Disponible jusqu’au 7 janvier 2027.
