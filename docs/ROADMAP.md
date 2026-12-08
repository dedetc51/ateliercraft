# Feuille de route

V0.1 en cours : socle desktop, navigation, thèmes, panneau 3D, édition validée par Rust, archives et tests.

Avant stabilisation : vérifier la compilation et les interactions desktop, ajouter projets récents, récupération et sauvegarde automatique, consolider les tests IPC et UI, compléter l’accessibilité et l’internationalisation, mesurer les performances. Vérifier Windows x86_64 et macOS ARM64, puis préparer les installateurs et la signature.

Ensuite seulement : V0.2 pièces ; V0.3 panneaux ; V0.4 mobilier paramétrique ; V0.5 fabrication ; V0.6 stocks/optimisation/coûts ; V0.7 extensions et usinages ; V0.8 synchronisation facultative ; V0.9 stabilisation ; V1.0 distribution stable.

La disponibilité du nom AtelierCraft et la licence définitive doivent être vérifiées avant publication officielle.

Priorité utilisateur : terminer le socle métier et les fichiers projets avant de retravailler l’apparence. L’ergonomie cible s’inspire d’un atelier de CAO à la SketchUp : scène centrale, barre d’outils avec boutons, arborescence et propriétés. Les commandes de modélisation s’ajouteront progressivement avec leurs implémentations réelles. Un installateur Windows expérimental est demandé pour essai sur PC fixe.

## Bêta — recherche de mises à jour

Demande utilisateur : ajouter un bouton **Rechercher une mise à jour**, accessible dans le logiciel. Statut : prévu pour la bêta, non implémenté dans le socle actuel.

Parcours attendu :

1. L’utilisateur lance la vérification manuellement ; le logiciel consulte les versions publiées sur GitHub Releases dans `dedetc51/ateliercraft`.
2. Il compare la version installée aux versions compatibles avec le canal bêta et avec le système et l’architecture du PC.
3. Si une version plus récente existe, il affiche son numéro, les nouveautés et la taille du téléchargement, puis propose **Télécharger** ou **Plus tard**.
4. Le téléchargement commence uniquement après accord de l’utilisateur, avec progression, annulation et vérification de l’intégrité et de l’authenticité du paquet.
5. L’ouverture de l’installateur reste une action explicite ; les projets non enregistrés doivent être protégés avant toute fermeture du logiciel.

Prévoir les états « Version à jour », « Aucune version publiée », absence de réseau, erreur GitHub et téléchargement interrompu. Le travail de conception reste disponible hors ligne et aucun compte obligatoire ne doit être ajouté.

La publication des versions et des installateurs sur GitHub Releases sera mise en place séparément, avec autorisation. La logique de vérification et de téléchargement sera portée par Rust ; aucune permission réseau générique ne sera donnée à l’interface. Tester notamment les versions bêta/stables, les architectures, le refus du téléchargement, les réponses invalides et les fichiers incomplets.

## Alpha 0.1.1 — périmètre avancé à la demande utilisateur

La recherche de mises à jour et les journaux sont avancés à l’alpha, avec le fonctionnement décrit dans [UPDATES_AND_LOGS.md](UPDATES_AND_LOGS.md). La section bêta ci-dessus décrit la demande initiale ; elle n’impose plus d’attendre la bêta.

L’atelier gagne une configuration de pièce rectangulaire dès la création, des boutons de configuration et d’ajout de panneaux/caissons, plusieurs caissons paramétrables dans le même projet et une vue d’ensemble 3D. L’apparence reste provisoire. Les murs polygonaux, ouvertures, outils de dessin libre, déplacements à la souris, rotation des meubles et assemblages avancés restent à développer. Les blocages V0.1 déjà documentés (récents, récupération, sauvegarde automatique) restent ouverts.

## Alpha 0.1.1-alpha.2 — boîtes à outils de dessin

Première tranche de dessin direct dans un plan : sélection, rectangle de pièce, panneau horizontal, emprise de caisson, aperçu et accrochage, propriétés ancrées, annulation et vue 3D. Les fenêtres modales de conception sont remplacées par une boîte à outils et une palette latérale. Voir [DRAWING_TOOLS.md](DRAWING_TOOLS.md) pour le fonctionnement et le périmètre : une pièce active dans cette tranche ; les pièces multiples et contours libres restent à ajouter.
