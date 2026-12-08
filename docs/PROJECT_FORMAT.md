# Format .ateliercraft — version 1

Archive ZIP Deflate contenant exactement deux fichiers UTF-8 : `manifest.json` et `project.json`. Aucun fichier n’est extrait sur le disque lors de l’ouverture. Les dossiers et ressources supplémentaires sont différés jusqu’à une nouvelle version documentée.

Manifeste : `format_version` (1), `app_version`, `project_id`, `created_at`, `modified_at`. Le projet porte `id`, `name`, `created_at`, `modified_at`, `panels`. Chaque panneau porte `id`, `name`, `length_um`, `width_um`, `thickness_um`.

Dates Unix en secondes, dimensions entières en micromètres. Noms limités à 120 caractères sans caractères de contrôle ; 1 à 1 000 panneaux, identifiants de panneaux uniques. Champs inconnus refusés. Les versions futures sont refusées sans modification du fichier ; aucune migration n’est encore nécessaire.

Limites : 4 Mio pour le fichier et pour le contenu décompressé annoncé cumulé, lecture bornée par entrée, exactement deux noms autorisés, aucun doublon ni lien symbolique. Les traversées de chemins sont donc refusées. Identifiant et dates doivent correspondre entre le manifeste et les données.

Sauvegarde : validation complète, archive temporaire dans le dossier cible, synchronisation du fichier, remplacement atomique, synchronisation du dossier sous Unix. Les systèmes de fichiers et événements de coupure restent à tester sur Windows et macOS. Un échec de synchronisation du dossier peut être signalé après un remplacement déjà effectué.

## Version 2 — pièce et mobilier de l’alpha

Le format d’écriture est désormais la version 2. Le projet peut contenir zéro panneau pendant la configuration de sa pièce. Il ajoute `room` (dimensions intérieures) et `furniture` (caissons avec dimensions, épaisseur, étagères et position). Les panneaux ajoutent `position_um`, `orientation` et `furniture_id`. Les dimensions de fabrication restent indépendantes de l’orientation dans la scène. Les meubles, leurs panneaux et leurs positions sont contrôlés ensemble à l’import.

Les archives version 1 restent lisibles : absence de pièce et de meubles, position zéro et orientation horizontale par défaut. Avant le premier remplacement d’une archive version 1 valide par une sauvegarde version 2, l’original est conservé dans le même dossier avec le suffixe `.v1-<UUID>.bak`. Une erreur de création de cette copie interrompt la sauvegarde avant le remplacement. L’ancien logiciel ne prend pas en charge les nouveaux fichiers version 2 ; conserver la sauvegarde pour revenir au format précédent.
