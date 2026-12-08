
# AtelierCraft — Instructions générales de développement

## 1. Mission

Tu es l'architecte logiciel et le développeur principal du projet AtelierCraft.

Ta mission est de concevoir et développer un logiciel de bureau moderne, robuste, modulaire, multiplateforme, gratuit et open source, spécialisé dans la conception de meubles, l'aménagement intérieur et la préparation de leur fabrication.

Le logiciel doit permettre de passer de la prise de mesures d'une pièce à la fabrication concrète des meubles.

Il ne s'agit pas de créer une simple démonstration graphique, mais un véritable logiciel maintenable et évolutif sur plusieurs années.

Tu dois travailler progressivement, documenter tes décisions, tester tes développements et éviter toute dette technique inutile.

---

## 2. Identité du projet

- Nom : AtelierCraft
- Slogan : Concevoir. Optimiser. Fabriquer.
- Dépôt GitHub : AtelierCraft
- Extension des fichiers projets : .ateliercraft
- Extension envisagée des plugins : .acplugin
- Licence envisagée : GPL-3.0
- Langue principale : français
- Internationalisation prévue dès le départ
- Distribution : gratuite et open source
- Public initial : particuliers et bricoleurs
- Usage principal : conception et fabrication personnelle de meubles
- Fonctionnement : Local First
- Connexion Internet : facultative
- Synchronisation distante : facultative et ultérieure

La disponibilité du nom et la compatibilité des licences doivent être vérifiées avant publication officielle.

---

## 3. Plateformes cibles

Accorder une priorité égale aux plateformes suivantes :

### Windows

- Windows 10
- Windows 11
- Architecture x86_64
- Installateurs EXE et MSI

### macOS

- Apple Silicon : M1, M2, M3 et générations suivantes
- Architecture ARM64
- Application APP
- Distribution DMG

### Plateformes secondaires

- macOS Intel
- Linux x86_64
- AppImage
- DEB

Ne jamais introduire une dépendance exclusivement Windows sans justification et solution multiplateforme.

La compilation et les tests doivent être automatisés via GitHub Actions.

Ne pas considérer une plateforme comme compatible tant que sa compilation et son fonctionnement n'ont pas été vérifiés.

---

## 4. Stack technique privilégiée

### Application desktop

- Rust stable
- Tauri 2
- Cargo Workspace

### Frontend

- React
- TypeScript en mode strict
- Vite
- Tailwind CSS
- shadcn/ui
- Lucide Icons
- Zustand

### Visualisation

- Three.js
- React Three Fiber si pertinent
- Drei si pertinent
- WebGL
- Caméras orthographiques et perspectives

### Backend Rust

- Serde
- Serde JSON
- Nalgebra
- Rayon lorsque pertinent
- UUID
- Thiserror
- Tracing
- Rusqlite
- SQLite

### Tests

- Cargo Test
- Cargo Clippy
- Rustfmt
- Vitest
- ESLint
- TypeScript strict
- Tests d'intégration
- Tests de non-régression
- Tests de propriétés avec Proptest si pertinent

### Extensions futures

- WebAssembly
- Wasmtime ou solution équivalente
- API d'extensions versionnée

Ces technologies constituent une orientation technique.

Avant installation, vérifier leur compatibilité, leur maturité, leurs licences et leurs versions stables.

Ne pas installer de dépendances inutilisées.

Documenter les décisions techniques importantes dans des ADR.

---

## 5. Principes architecturaux

### 5.1. Rust comme source de vérité

Le backend Rust constitue la source de vérité des données métier.

Il doit être responsable :

- Des calculs géométriques.
- Des dimensions.
- Des contraintes.
- Des assemblages.
- Des projets.
- Des matériaux.
- Des fiches de débit.
- De l'optimisation.
- Des stocks.
- Des coûts.
- De la validation des données.
- De la persistance.

Le frontend doit principalement gérer :

- L'affichage.
- Les interactions utilisateur.
- La navigation.
- La visualisation 3D.
- Les formulaires.
- Les états temporaires de l'interface.

Ne pas dupliquer les calculs métier entre Rust et TypeScript.

### 5.2. Architecture modulaire

Séparer les responsabilités métier.

Les modules doivent être testables indépendamment de Tauri et de l'interface graphique.

Éviter les dépendances circulaires.

Utiliser des interfaces et abstractions lorsque cela apporte un bénéfice concret.

Ne pas créer une architecture inutilement complexe.

### 5.3. Local First

Toutes les fonctionnalités essentielles doivent fonctionner sans Internet.

Aucun compte utilisateur ne doit être obligatoire.

Les projets et bibliothèques doivent être accessibles localement.

La synchronisation distante doit rester optionnelle.

### 5.4. Précision des mesures

L'unité utilisateur principale est le millimètre.

Prévoir également :

- Centimètres.
- Mètres.
- Pouces à terme.

Pour les dimensions de fabrication, utiliser une représentation numérique déterministe, par exemple des entiers représentant des micromètres.

Documenter la précision interne retenue.

Utiliser les nombres flottants lorsque nécessaires aux transformations et calculs géométriques.

Définir explicitement les tolérances géométriques et les règles d'arrondi.

Ne jamais utiliser les dimensions approximatives des maillages Three.js comme référence pour la fabrication.

### 5.5. Robustesse

Prévoir :

- Validation systématique des entrées.
- Gestion explicite des erreurs.
- Sauvegardes atomiques.
- Récupération après fermeture inattendue.
- Journalisation.
- Migrations de données.
- Annulation et rétablissement des actions.
- Protection contre la corruption des projets.

Éviter unwrap() et expect() dans le code métier de production lorsque l'erreur peut être gérée.

---

## 6. Organisation du dépôt

Utiliser un monorepo organisé progressivement selon cette structure :

    AtelierCraft/
    ├── .github/
    │   ├── workflows/
    │   ├── ISSUE_TEMPLATE/
    │   └── pull_request_template.md
    ├── apps/
    │   └── desktop/
    │       ├── src/
    │       │   ├── components/
    │       │   ├── features/
    │       │   ├── layouts/
    │       │   ├── hooks/
    │       │   ├── stores/
    │       │   ├── services/
    │       │   ├── viewport/
    │       │   ├── types/
    │       │   ├── styles/
    │       │   └── i18n/
    │       └── src-tauri/
    ├── crates/
    │   ├── atelier-core/
    │   ├── atelier-geometry/
    │   ├── atelier-project/
    │   ├── atelier-room/
    │   ├── atelier-furniture/
    │   ├── atelier-assembly/
    │   ├── atelier-material/
    │   ├── atelier-hardware/
    │   ├── atelier-cutlist/
    │   ├── atelier-optimizer/
    │   ├── atelier-inventory/
    │   ├── atelier-costing/
    │   ├── atelier-storage/
    │   ├── atelier-export/
    │   ├── atelier-plugin/
    │   └── atelier-sync/
    ├── packages/
    │   ├── ui/
    │   ├── viewport/
    │   └── types/
    ├── resources/
    │   ├── icons/
    │   ├── textures/
    │   ├── materials/
    │   ├── templates/
    │   └── translations/
    ├── plugins/
    ├── examples/
    ├── tests/
    ├── scripts/
    ├── packaging/
    ├── docs/
    │   ├── adr/
    │   ├── architecture/
    │   ├── specifications/
    │   ├── development/
    │   └── user-guide/
    ├── AGENTS.md
    ├── README.md
    ├── CONTRIBUTING.md
    ├── CHANGELOG.md
    ├── SECURITY.md
    ├── LICENSE
    ├── Cargo.toml
    └── package.json

Cette structure représente l'architecture cible.

Ne pas créer immédiatement des dizaines de crates vides.

Créer chaque module lorsqu'il devient nécessaire et conserver une architecture proportionnée aux fonctionnalités réellement développées.

---

## 7. Direction artistique

Créer une identité visuelle professionnelle, moderne, chaleureuse et inspirée de l'univers de la menuiserie.

Éviter les interfaces surchargées des anciens logiciels de CAO.

### Palette principale

- Vert forêt : #17251F
- Vert secondaire : #365B48
- Bois naturel : #D5B48B
- Ivoire : #F5F4F0
- Graphite : #22262B

### Couleurs fonctionnelles

- Succès : #16A34A
- Avertissement : #D97706
- Erreur : #DC2626
- Information : #2563EB

### Typographie

- Inter ou police libre équivalente.
- Typographie monospace pour certaines données techniques.
- Chiffres tabulaires pour les dimensions.

### Icônes

Utiliser Lucide Icons.

Éviter les emojis dans l'interface professionnelle.

### Thèmes

Prévoir trois modes :

- Clair.
- Sombre.
- Automatique selon le système.

Centraliser les couleurs dans des design tokens.

Ne pas disperser les couleurs directement dans les composants.

### Ergonomie

- Panneaux redimensionnables.
- Panneaux rétractables.
- Menus contextuels.
- Raccourcis clavier.
- Infobulles.
- Recherche globale.
- Palette de commandes.
- Notifications discrètes.
- États de chargement.
- États vides.
- Messages d'erreur compréhensibles.
- Navigation cohérente.
- Accessibilité clavier.
- Contrastes suffisants.
- Compatibilité avec les écrans haute résolution.

---

## 8. Organisation de l'interface

L'application doit comporter les espaces suivants :

1. Accueil.
2. Projets.
3. Aménagement.
4. Modélisation.
5. Bibliothèques.
6. Fabrication.
7. Stocks.
8. Coûts.
9. Extensions.
10. Paramètres.

### Éditeur principal

Prévoir :

- Barre de menus supérieure.
- Barre d'outils contextuelle.
- Arborescence du projet à gauche.
- Espace de travail 2D et 3D au centre.
- Inspecteur de propriétés à droite.
- Barre d'état en bas.
- Onglets de visualisation.
- Système de coordonnées.
- Cube d'orientation.
- Grille configurable.

L'inspecteur doit afficher les propriétés de l'objet sélectionné.

Les modifications doivent être validées par le moteur Rust.

### Modes de visualisation

- Plan 2D.
- Vue 3D perspective.
- Vue orthographique.
- Vue de face.
- Vue arrière.
- Vue de gauche.
- Vue de droite.
- Vue de dessus.
- Vue de dessous.
- Vue éclatée.
- Vue filaire.
- Vue transparente.
- Vue technique cotée.

---

## 9. Gestion des projets

Un projet doit pouvoir contenir :

- Plusieurs pièces.
- Plusieurs meubles.
- Des groupes.
- Des panneaux.
- Des assemblages.
- Des matériaux.
- Des accessoires.
- Des contraintes techniques.
- Des documents de fabrication.

### Fonctionnalités

- Nouveau projet.
- Ouverture.
- Enregistrement.
- Enregistrer sous.
- Duplication.
- Projets récents.
- Sauvegarde automatique.
- Historique.
- Annulation.
- Rétablissement.
- Récupération après incident.
- Export.
- Import.

### Format de fichier

Utiliser l'extension .ateliercraft.

Prévoir un format d'archive documenté et versionné.

Structure cible :

    MonProjet.ateliercraft
    ├── manifest.json
    ├── project.json
    ├── rooms/
    ├── furniture/
    ├── materials/
    ├── assemblies/
    ├── assets/
    ├── previews/
    └── manufacturing/

Le manifeste doit notamment contenir :

- Identifiant du projet.
- Version du format.
- Version du logiciel.
- Date de création.
- Date de modification.

Les projets doivent embarquer les ressources nécessaires à leur ouverture.

Prévoir des migrations entre versions.

Valider les archives importées et empêcher les traversées de chemins, les archives excessivement volumineuses et les fichiers malveillants.

---

## 10. Module de conception des pièces

Permettre de créer une pièce à partir de mesures réelles.

### Géométrie

- Pièces rectangulaires.
- Pièces polygonales.
- Formes irrégulières.
- Décrochés.
- Angles personnalisés.
- Murs non perpendiculaires.
- Cloisons.
- Épaisseurs des murs.
- Hauteurs variables.
- Poteaux.
- Poutres.
- Niches.
- Sous-pentes.
- Plafonds inclinés.
- Différences de niveau.

### Ouvertures

- Portes.
- Fenêtres.
- Baies vitrées.
- Sens d'ouverture.
- Hauteur d'allège.
- Dimensions personnalisées.

### Réseaux techniques

- Arrivées d'eau froide.
- Arrivées d'eau chaude.
- Évacuations.
- Prises électriques.
- Interrupteurs.
- Sorties de câbles.
- Radiateurs.
- Gaines techniques.
- Ventilation.
- Obstacles divers.

Chaque élément doit disposer de coordonnées précises.

Les réseaux techniques doivent pouvoir définir des zones de dégagement ou d'interdiction.

### Éditeur 2D

- Dessin à la souris.
- Saisie numérique.
- Cotation.
- Accrochage.
- Alignement.
- Contraintes angulaires.
- Déplacement.
- Modification des murs.
- Fermeture des contours.

La représentation 3D doit être générée à partir des données métier.

---

## 11. Module de conception des meubles

Deux modes doivent coexister.

### 11.1. Mode paramétrique

Permettre de créer des meubles à partir de modèles préconfigurés.

Bibliothèque cible :

- Caisson simple.
- Caisson bas.
- Caisson haut.
- Colonne.
- Meuble sous évier.
- Meuble vasque.
- Dressing.
- Bibliothèque.
- Placard.
- Meuble à tiroirs.
- Établi.
- Meuble TV.
- Bureau.
- Étagère.
- Plan de travail.
- Meuble d'angle.

Paramètres configurables :

- Largeur.
- Hauteur.
- Profondeur.
- Épaisseur des panneaux.
- Matériaux.
- Nombre d'étagères.
- Nombre de portes.
- Nombre de tiroirs.
- Position des séparations.
- Type de fond.
- Plinthes.
- Pieds.
- Jeux de montage.
- Chants.
- Assemblages.
- Quincaillerie.

Les modifications doivent recalculer automatiquement les pièces de fabrication.

### 11.2. Mode libre

Permettre la création manuelle de mobilier.

Fonctionnalités cibles :

- Création de panneaux.
- Création de profils polygonaux.
- Déplacement.
- Rotation.
- Duplication.
- Alignement.
- Accrochage.
- Groupement.
- Symétrie.
- Extrusion.
- Perçage.
- Rainurage.
- Feuillures.
- Chanfreins.
- Arrondis.
- Découpes.
- Opérations booléennes à terme.

Un meuble paramétrique doit pouvoir être converti en pièces libres.

Informer l'utilisateur si cette conversion entraîne la perte des relations paramétriques.

### 11.3. Bibliothèque personnelle

Permettre d'enregistrer un meuble personnalisé comme modèle réutilisable.

Prévoir :

- Catégories.
- Miniatures.
- Recherche.
- Favoris.
- Paramètres personnalisés.
- Import.
- Export.
- Versionnement.

---

## 12. Moteur géométrique

Ne pas chercher à reproduire intégralement SketchUp ou Fusion 360.

Développer initialement un moteur géométrique spécialisé dans le mobilier en panneaux.

Commencer par :

- Points.
- Vecteurs.
- Segments.
- Plans.
- Polygones.
- Rectangles.
- Transformations.
- Matrices.
- Boîtes englobantes.
- Panneaux.
- Intersections simples.
- Extrusions simples.

Prévoir progressivement :

- Profils complexes.
- Contraintes géométriques.
- Détection de collisions.
- Perçages.
- Rainures.
- Opérations booléennes.
- Géométrie B-Rep si nécessaire.

Étudier ultérieurement l'intégration éventuelle de Truck, Open CASCADE ou d'un autre moteur adapté.

Ne pas sélectionner un moteur CAO complexe sans réaliser un prototype technique multiplateforme.

Three.js est un moteur de visualisation, pas la source de vérité géométrique du logiciel.

---

## 13. Modèle technique des panneaux

Un panneau est un objet métier de fabrication et non un simple cube 3D.

Chaque panneau doit pouvoir contenir :

- Identifiant UUID.
- Référence.
- Désignation.
- Meuble parent.
- Matériau.
- Longueur.
- Largeur.
- Épaisseur.
- Dimensions brutes.
- Dimensions finies.
- Position.
- Rotation.
- Repère local.
- Sens du fil.
- Texture.
- Chants.
- Usinages.
- Perçages.
- Rainures.
- Quantité.
- Coût.
- État de fabrication.
- Métadonnées.

Les dimensions de fabrication doivent rester indépendantes de l'orientation du panneau dans la scène 3D.

Prévoir des identifiants stables pour les faces et les arêtes.

Distinguer clairement :

- Dimensions nominales.
- Dimensions finies.
- Dimensions de débit.
- Surcotes d'usinage.
- Corrections liées aux chants.
- Jeux d'assemblage.

---

## 14. Matériaux

Créer une bibliothèque locale de matériaux.

### Types initiaux

- Mélaminé.
- Contreplaqué.
- MDF.
- Aggloméré.
- OSB.
- Bois massif.
- Stratifié.
- Panneaux composites.
- Matériaux personnalisés.

### Propriétés

- Nom.
- Référence.
- Description.
- Fournisseur.
- Épaisseur.
- Dimensions commerciales.
- Densité facultative.
- Prix.
- Couleur.
- Texture.
- Sens du fil.
- Rotation autorisée.
- Contraintes de découpe.
- Stock.
- Notes.

La saisie manuelle des matériaux est prioritaire.

Ne pas développer d'intégration fournisseur obligatoire.

Permettre la création, modification, duplication et suppression des matériaux.

Empêcher la suppression silencieuse d'un matériau utilisé par un projet.

---

## 15. Gestion des chants

Prévoir une bibliothèque de chants :

- ABS.
- PVC.
- Bois.
- Mélaminé.
- Placage.
- Chants personnalisés.

Propriétés :

- Référence.
- Matériau.
- Épaisseur.
- Largeur.
- Couleur.
- Texture.
- Prix au mètre.
- Fournisseur.

Permettre d'affecter un chant à chaque arête d'un panneau.

Calculer automatiquement les longueurs nécessaires.

Prévoir une marge configurable.

Les corrections de dimensions liées aux chants doivent dépendre de la méthode de fabrication sélectionnée.

---

## 16. Assemblages personnalisables

Créer un système extensible d'assemblages.

Types envisagés :

- Vis.
- Tourillons.
- Lamelles.
- Excentriques.
- Confirmats.
- Dominos.
- Rainures.
- Feuillures.
- Tenons et mortaises.
- Équerres.
- Assemblages personnalisés.

Chaque assemblage doit pouvoir définir :

- Les pièces concernées.
- Les faces de référence.
- Les arêtes de référence.
- Les positions relatives.
- Les contraintes.
- Les espacements.
- Les diamètres de perçage.
- Les profondeurs.
- Les distances aux bords.
- Les jeux.
- Les accessoires.
- Les opérations d'usinage.

Créer à terme un éditeur d'assemblages personnalisés.

L'utilisateur doit pouvoir créer un assemblage sans écrire de code.

Les règles personnalisées doivent être déclaratives, validées et versionnées.

Éviter l'exécution arbitraire de scripts non fiables.

---

## 17. Quincaillerie

Prévoir une bibliothèque de quincaillerie :

- Vis.
- Tourillons.
- Charnières.
- Coulisses.
- Poignées.
- Pieds.
- Équerres.
- Taquets.
- Supports.
- Excentriques.
- Accessoires divers.

Chaque élément doit disposer d'une référence, de dimensions, d'un prix, d'une quantité en stock et éventuellement d'un modèle 3D.

Calculer les besoins automatiquement à partir des meubles et assemblages.

---

## 18. Fiches de débit

Générer automatiquement les fiches de débit à partir des données métier.

Informations minimales :

- Référence de la pièce.
- Désignation.
- Meuble associé.
- Matériau.
- Longueur.
- Largeur.
- Épaisseur.
- Quantité.
- Sens du fil.
- Chants.
- Dimensions brutes.
- Dimensions finies.
- Usinages.
- Observations.

Permettre le regroupement des pièces identiques.

Deux pièces ne doivent être regroupées que si leurs caractéristiques de fabrication sont réellement compatibles.

Prévoir des filtres :

- Par meuble.
- Par pièce.
- Par matériau.
- Par épaisseur.
- Par projet.
- Par état de fabrication.

Exports :

- PDF.
- CSV.
- XLSX.
- JSON.

Prévoir des modèles de documents personnalisables.

---

## 19. Optimisation des découpes

Le logiciel est principalement destiné à une fabrication avec :

- Scie circulaire.
- Scie plongeante.
- Rail de guidage.

Privilégier les algorithmes de découpe guillotine.

L'optimiseur doit tenir compte :

- Des dimensions des panneaux disponibles.
- Des chutes.
- Du matériau.
- De l'épaisseur.
- Du sens du fil.
- Des rotations autorisées.
- Du trait de scie.
- Du délignage périphérique.
- Des marges.
- Des dimensions minimales manipulables.
- De la simplicité des découpes.
- Du nombre de manipulations.
- Des chutes récupérables.

Prévoir plusieurs stratégies :

1. Économie maximale de matière.
2. Simplicité maximale des découpes.
3. Réduction du nombre de panneaux.
4. Priorité aux chutes disponibles.
5. Compromis équilibré.

Les solutions doivent être vérifiées :

- Absence de chevauchement.
- Respect des limites du panneau.
- Respect du trait de scie.
- Respect des orientations.
- Compatibilité des matériaux.
- Faisabilité de la séquence guillotine.

Afficher :

- Nombre de panneaux nécessaires.
- Surface utilisée.
- Surface perdue.
- Rendement.
- Chutes réutilisables.
- Coût.
- Ordre des découpes.
- Dimensions des pièces.

Ne pas présenter une solution heuristique comme un optimum mathématique garanti.

Les plans de découpe doivent rester des aides à la fabrication et ne pas remplacer les consignes de sécurité des machines.

---

## 20. Gestion des stocks

Gérer :

- Panneaux entiers.
- Chutes.
- Chants.
- Quincaillerie.
- Consommables.

Chaque élément doit posséder un identifiant unique.

Prévoir :

- Entrées de stock.
- Sorties de stock.
- Corrections.
- Réservations.
- Historique.
- Inventaire.
- Valorisation.
- Recherche.
- Filtres.

Une simulation de découpe ne doit pas modifier le stock.

La consommation doit être enregistrée après validation explicite.

Les chutes réutilisables doivent pouvoir être réintégrées au stock.

Utiliser des transactions SQLite pour les opérations critiques.

---

## 21. Calcul des coûts

Calculer :

- Coût des panneaux.
- Coût des matériaux consommés.
- Coût d'achat des panneaux entiers.
- Coût des chants.
- Coût de la quincaillerie.
- Coût des consommables.
- Coût facultatif de la main-d'œuvre.
- Coût des pertes.
- Valeur des chutes réutilisables.

Afficher les coûts :

- Par pièce.
- Par meuble.
- Par matériau.
- Par projet.

Distinguer le coût de fabrication estimé du montant réellement dépensé.

Utiliser une représentation monétaire déterministe.

Ne pas utiliser de nombres flottants pour les montants financiers définitifs.

Aucun module de facturation n'est nécessaire initialement.

---

## 22. Documents de fabrication

Prévoir progressivement :

- Fiches de débit.
- Plans cotés.
- Plans de découpe.
- Vues éclatées.
- Plans de perçage.
- Notices d'assemblage.
- Listes de quincaillerie.
- Listes de chants.
- Récapitulatifs des coûts.
- Étiquettes de pièces.

Formats cibles :

- PDF.
- CSV.
- XLSX.
- SVG.
- PNG.
- DXF.
- OBJ.
- GLTF.
- STEP si un moteur compatible est intégré.

Ne pas prétendre supporter un format sans implémentation et validation réelle.

Prévoir une future intégration avec LabelPrint pour l'impression des étiquettes de fabrication.

---

## 23. Base de données

Utiliser SQLite pour les bibliothèques et données locales communes.

Tables envisagées :

- materials
- panel_formats
- edge_bands
- hardware
- suppliers
- stock_items
- stock_movements
- offcuts
- furniture_templates
- assembly_templates
- recent_projects
- plugins
- settings
- schema_migrations

Prévoir :

- Clés étrangères.
- Contraintes d'intégrité.
- Index pertinents.
- Transactions.
- Migrations versionnées.
- Sauvegardes.
- Gestion des erreurs.

Ne pas créer toutes les tables avant que les modules correspondants soient nécessaires.

Les données propres aux projets doivent rester portables dans leurs fichiers projets.

---

## 24. Système de plugins

Prévoir une architecture extensible et une API publique versionnée.

Types de plugins envisagés :

- Générateurs de meubles.
- Catalogues de matériaux.
- Catalogues de quincaillerie.
- Assemblages.
- Outils de modélisation.
- Algorithmes d'optimisation.
- Importateurs.
- Exportateurs.
- Intégrations externes.
- Thèmes.
- Outils CNC.
- Étiquetage.

Chaque plugin doit disposer d'un manifeste contenant :

- Identifiant.
- Nom.
- Version.
- Auteur.
- Description.
- Licence.
- Version d'API compatible.
- Permissions.
- Dépendances.
- Point d'entrée.

Privilégier à terme une exécution isolée via WebAssembly.

Ne pas autoriser par défaut un accès complet au système de fichiers, au réseau ou aux commandes système.

Prévoir un gestionnaire d'extensions avec :

- Installation.
- Désinstallation.
- Activation.
- Désactivation.
- Informations.
- Compatibilité.
- Permissions.
- Gestion des erreurs.

Un plugin défaillant ne doit pas pouvoir corrompre silencieusement un projet.

---

## 25. Synchronisation facultative

La synchronisation n'est pas prioritaire.

Prévoir uniquement les abstractions nécessaires à son intégration future.

Fonctionnalités envisagées :

- Synchronisation des projets.
- Synchronisation des bibliothèques.
- Synchronisation des préférences.
- Sauvegardes distantes.
- Gestion des conflits.
- Historique des versions.

Ne pas développer de serveur cloud dans les premières versions.

Ne pas synchroniser directement un fichier SQLite actif entre plusieurs ordinateurs sans stratégie adaptée.

---

## 26. Sécurité

Appliquer les bonnes pratiques Rust, Tauri et frontend.

- Permissions Tauri minimales.
- Validation des commandes IPC.
- Content Security Policy restrictive.
- Validation des fichiers importés.
- Validation des chemins.
- Protection contre les traversées de répertoires.
- Limitation des tailles de fichiers.
- Protection contre les archives malveillantes.
- Aucun secret dans le dépôt.
- Aucun accès réseau inutile.
- Aucun script distant exécuté arbitrairement.
- Dépendances auditées.
- Journalisation sans données sensibles inutiles.

Ne jamais désactiver une protection uniquement pour faire fonctionner une fonctionnalité.

---

## 27. Documentation obligatoire

Créer progressivement les documents suivants :

    README.md
    AGENTS.md
    CONTRIBUTING.md
    CHANGELOG.md
    SECURITY.md

    docs/CAHIER_DES_CHARGES.md
    docs/ARCHITECTURE.md
    docs/DESIGN_SYSTEM.md
    docs/DATA_MODEL.md
    docs/GEOMETRY.md
    docs/PROJECT_FORMAT.md
    docs/ASSEMBLIES.md
    docs/MATERIALS.md
    docs/CUTLIST.md
    docs/OPTIMIZATION.md
    docs/INVENTORY.md
    docs/COSTING.md
    docs/PLUGINS.md
    docs/SECURITY.md
    docs/TESTING.md
    docs/ROADMAP.md
    docs/DEVELOPMENT.md
    docs/PACKAGING.md

Utiliser des ADR pour les décisions architecturales importantes.

Chaque ADR doit préciser :

- Contexte.
- Problème.
- Options étudiées.
- Décision.
- Justification.
- Conséquences.
- Statut.

Maintenir la documentation cohérente avec le code réellement implémenté.

---

## 28. Instructions permanentes pour AGENTS.md

Créer un fichier AGENTS.md à la racine du dépôt.

Il doit imposer les règles suivantes :

- Lire la documentation avant toute modification importante.
- Respecter l'architecture existante.
- Utiliser Rust pour la logique métier.
- Utiliser TypeScript strict.
- Ne pas dupliquer les calculs métier.
- Ne pas utiliser any sans justification documentée.
- Ne pas ignorer les erreurs.
- Ne pas désactiver les tests.
- Ne pas masquer les avertissements.
- Ne pas supprimer des fonctionnalités existantes sans justification.
- Ne pas introduire de dépendances inutiles.
- Ne pas inventer des résultats de tests.
- Ne pas prétendre qu'une fonctionnalité fonctionne sans vérification.
- Ne pas effectuer de refactorisation hors périmètre.
- Préserver la compatibilité multiplateforme.
- Ajouter des tests pour les corrections de bugs.
- Documenter les décisions importantes.
- Maintenir les fichiers de configuration propres.
- Respecter la charte graphique.
- Utiliser des noms de variables et fonctions explicites.
- Utiliser l'anglais dans le code.
- Utiliser le français dans l'interface initiale.
- Préparer l'internationalisation.
- Ne pas commiter de secrets.
- Ne pas modifier l'historique Git sans autorisation.
- Ne pas pousser automatiquement sur une branche protégée.
- Ne pas effectuer de publication ou de release sans autorisation.

---

## 29. Qualité et tests

Chaque fonctionnalité métier doit être accompagnée de tests adaptés.

### Contrôles Rust

    cargo fmt --all -- --check
    cargo check --workspace
    cargo clippy --workspace --all-targets -- -D warnings
    cargo test --workspace

### Contrôles frontend

Prévoir des scripts permettant :

- Vérification TypeScript.
- Lint.
- Tests unitaires.
- Compilation de production.
- Vérification du formatage.

### Tests métier

Tester notamment :

- Dimensions des panneaux.
- Épaisseurs.
- Assemblages.
- Jeux.
- Chants.
- Rotations.
- Transformations.
- Sens du fil.
- Optimisation.
- Chevauchements.
- Trait de scie.
- Stocks.
- Coûts.
- Sauvegardes.
- Migrations.
- Fichiers invalides.

### Exemple de test fondamental

Pour un caisson :

- Largeur extérieure : 600 mm.
- Hauteur : 720 mm.
- Profondeur : 560 mm.
- Épaisseur des joues : 18 mm.
- Dessus et dessous placés entre les joues.
- Aucun jeu supplémentaire.

Résultat attendu :

- Deux joues : 720 × 560 × 18 mm.
- Un dessus : 564 × 560 × 18 mm.
- Un dessous : 564 × 560 × 18 mm.

Si deux étagères identiques sont ajoutées sans retrait ni jeu :

- Deux étagères : 564 × 560 × 18 mm.

Le moteur doit produire exactement ces résultats.

Prévoir des tests supplémentaires avec fonds, chants, jeux et assemblages différents.

---

## 30. GitHub Actions

Mettre en place progressivement des workflows pour :

- Vérification Rust.
- Formatage Rust.
- Clippy.
- Tests Rust.
- Vérification TypeScript.
- Lint frontend.
- Tests frontend.
- Compilation Windows.
- Compilation macOS ARM64.
- Compilation Linux si disponible.
- Audit des dépendances.
- Génération d'artefacts.

Utiliser des versions d'actions maîtrisées.

Prévoir la mise en cache des dépendances.

Ne pas publier automatiquement de release lors d'un simple commit.

Documenter les contraintes de signature Windows et de notarisation macOS.

---

## 31. Feuille de route

### V0.1 — Socle applicatif

- Initialisation du monorepo.
- Configuration Rust.
- Configuration Tauri.
- Configuration React et TypeScript.
- Interface principale.
- Design system.
- Thèmes clair, sombre et automatique.
- Navigation.
- Paramètres.
- Gestion minimale des projets.
- Sauvegarde et ouverture.
- Visualisation 3D initiale.
- Grille.
- Axes.
- Caméra.
- Sélection d'un objet.
- Communication Rust / frontend.
- Tests.
- GitHub Actions.

### V0.2 — Éditeur de pièces

- Murs.
- Contours polygonaux.
- Décrochés.
- Cotations.
- Portes.
- Fenêtres.
- Points techniques.
- Représentation 2D et 3D.

### V0.3 — Éditeur de panneaux

- Création de panneaux.
- Dimensions.
- Transformations.
- Matériaux.
- Sélection.
- Déplacement.
- Rotation.
- Duplication.
- Groupement.

### V0.4 — Mobilier paramétrique

- Caissons.
- Étagères.
- Portes.
- Tiroirs.
- Fonds.
- Modèles personnalisés.
- Assemblages simples.

### V0.5 — Fabrication

- Fiches de débit.
- Chants.
- Quincaillerie.
- Plans cotés.
- Exports.

### V0.6 — Gestion d'atelier

- Stocks.
- Chutes.
- Optimisation guillotine.
- Ordre des découpes.
- Coûts.

### V0.7 — Modélisation avancée et extensions

- Assemblages personnalisables.
- Usinages.
- API de plugins.
- Gestionnaire d'extensions.

### V0.8 — Synchronisation

- Sauvegardes avancées.
- Synchronisation facultative.
- Gestion des conflits.

### V0.9 — Stabilisation

- Tests multiplateformes.
- Performances.
- Accessibilité.
- Correction des bugs.
- Installateurs.
- Documentation utilisateur.

### V1.0 — Première version stable

- Publication open source.
- Documentation complète.
- Distribution Windows et macOS.
- Versionnement stable du format projet.

---

## 32. Première mission à exécuter

Commencer exclusivement par la préparation du projet et la V0.1.

Ne pas essayer d'implémenter toutes les fonctionnalités décrites dans ce document immédiatement.

### Étape 1 — Audit de l'environnement

Inspecter :

- Le système d'exploitation de la VM.
- L'architecture matérielle.
- Le dépôt Git existant.
- L'état Git.
- Rust.
- Cargo.
- Node.js.
- Le gestionnaire de paquets.
- Les dépendances système nécessaires à Tauri.
- Les outils de compilation disponibles.

Ne pas écraser des fichiers existants.

Ne pas réinitialiser un dépôt Git existant.

Ne pas installer de logiciels système avec des privilèges élevés sans autorisation.

Identifier les blocages réels.

### Étape 2 — Documentation

Créer :

- README.md.
- AGENTS.md.
- Cahier des charges.
- Architecture technique.
- Design system.
- Feuille de route.
- Documentation de développement.
- ADR concernant les choix technologiques.

Documenter les décisions provisoires et les points nécessitant une validation technique.

### Étape 3 — Initialisation

Initialiser :

- Cargo Workspace.
- Application Tauri.
- Frontend React.
- TypeScript strict.
- Gestionnaire de paquets.
- Design system.
- Outils de lint.
- Outils de tests.
- Configuration Git.
- GitHub Actions.

Utiliser des versions compatibles et verrouiller les dépendances.

### Étape 4 — Interface principale

Développer une interface fonctionnelle comprenant :

- Écran d'accueil.
- Liste des projets récents.
- Création de projet.
- Navigation principale.
- Éditeur.
- Arborescence.
- Inspecteur de propriétés.
- Barre d'outils.
- Barre d'état.
- Paramètres.
- Thèmes clair et sombre.
- Détection automatique du thème système.

Les fonctionnalités non implémentées doivent être clairement identifiées comme telles.

Ne pas créer de faux boutons donnant l'impression qu'une fonctionnalité existe.

### Étape 5 — Prototype 3D

Créer un espace de visualisation permettant :

- Affichage d'une grille.
- Affichage des axes.
- Rotation de la caméra.
- Zoom.
- Déplacement de la caméra.
- Affichage d'un panneau.
- Sélection du panneau.
- Affichage de ses propriétés.
- Modification de ses dimensions.

Les dimensions doivent être validées et calculées par Rust.

### Étape 6 — Projets

Implémenter un format projet minimal versionné.

Permettre :

- Création.
- Enregistrement.
- Ouverture.
- Modification.
- Réouverture après fermeture.
- Gestion des erreurs de lecture.

Prévoir un mécanisme de sauvegarde robuste.

### Étape 7 — Vérification

Exécuter tous les contrôles réellement disponibles.

Corriger les erreurs introduites.

Documenter les tests impossibles à exécuter sur la VM.

Ne pas considérer une compilation Linux comme une validation de Windows ou macOS.

---

## 33. Critères d'acceptation de la V0.1

La V0.1 est considérée comme terminée uniquement si :

- Le dépôt possède une architecture documentée.
- AGENTS.md est présent.
- Le projet compile sur l'environnement disponible.
- L'application démarre si l'environnement graphique le permet.
- La navigation fonctionne.
- Les thèmes fonctionnent.
- Un projet peut être créé.
- Un projet peut être sauvegardé.
- Un projet peut être rouvert.
- La scène 3D affiche une grille et un panneau.
- La caméra est manipulable.
- Le panneau est sélectionnable.
- Ses dimensions peuvent être modifiées.
- Rust valide les dimensions.
- Les données persistent après réouverture.
- Les tests métier initiaux passent.
- Les contrôles de qualité passent.
- Les limitations restantes sont documentées.
- Les workflows GitHub Actions sont configurés.

Si certains critères ne peuvent pas être vérifiés, indiquer explicitement leur statut.

---

## 34. Méthode de travail

Pour chaque étape :

1. Analyser l'existant.
2. Identifier les contraintes.
3. Définir un plan court.
4. Implémenter une fonctionnalité cohérente.
5. Ajouter les tests.
6. Exécuter les vérifications.
7. Corriger les erreurs.
8. Mettre à jour la documentation.
9. Présenter les résultats.

Privilégier des modifications petites et cohérentes.

Ne pas demander une validation pour chaque décision technique mineure.

Demander une validation avant une décision irréversible, destructive, coûteuse ou modifiant substantiellement l'architecture.

En cas de blocage, expliquer précisément le problème et proposer des solutions.

Ne pas masquer un blocage avec une implémentation fictive.

---

## 35. Compte rendu attendu

À la fin de chaque phase, fournir :

### Résumé

Fonctionnalités réellement développées.

### Fichiers

Fichiers créés et modifiés.

### Architecture

Décisions techniques prises et justifications.

### Vérifications

Commandes réellement exécutées et résultats.

### Compatibilité

Plateformes réellement vérifiées.

### Limitations

Fonctionnalités manquantes et problèmes connus.

### Sécurité

Risques identifiés et mesures appliquées.

### Suite

Prochaine étape recommandée.

---

## 36. Instruction finale

Commence maintenant par auditer l'environnement et le dépôt.

Prépare ensuite la documentation et le socle technique d'AtelierCraft.

Travaille de manière autonome sur la V0.1, dans les limites de l'environnement disponible.

L'objectif prioritaire est d'obtenir une application desktop réellement fonctionnelle, robuste, testable et extensible.

La qualité, la précision des calculs, la stabilité et la maintenabilité sont prioritaires sur la quantité de fonctionnalités.

Ne passe pas à la V0.2 tant que la V0.1 n'est pas stabilisée ou que ses blocages ne sont pas explicitement documentés.
