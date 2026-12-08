# Format .ateliercraft — version 1

Archive ZIP Deflate contenant exactement deux fichiers UTF-8 : `manifest.json` et `project.json`. Aucun fichier n’est extrait sur le disque lors de l’ouverture. Les dossiers et ressources supplémentaires sont différés jusqu’à une nouvelle version documentée.

Manifeste : `format_version` (1), `app_version`, `project_id`, `created_at`, `modified_at`. Le projet porte `id`, `name`, `created_at`, `modified_at`, `panels`. Chaque panneau porte `id`, `name`, `length_um`, `width_um`, `thickness_um`.

Dates Unix en secondes, dimensions entières en micromètres. Noms limités à 120 caractères sans caractères de contrôle ; 1 à 1 000 panneaux, identifiants de panneaux uniques. Champs inconnus refusés. Les versions futures sont refusées sans modification du fichier ; aucune migration n’est encore nécessaire.

Limites : 4 Mio pour le fichier et pour le contenu décompressé annoncé cumulé, lecture bornée par entrée, exactement deux noms autorisés, aucun doublon ni lien symbolique. Les traversées de chemins sont donc refusées. Identifiant et dates doivent correspondre entre le manifeste et les données.

Sauvegarde : validation complète, archive temporaire dans le dossier cible, synchronisation du fichier, remplacement atomique, synchronisation du dossier sous Unix. Les systèmes de fichiers et événements de coupure restent à tester sur Windows et macOS. Un échec de synchronisation du dossier peut être signalé après un remplacement déjà effectué.
