# Design system

Palette fondatrice : forêt #17251F, vert #365B48, bois #D5B48B, ivoire #F5F4F0, graphite #22262B. Les variables de `apps/desktop/src/styles.css` centralisent les couleurs de surface, texte, sélection et scène. Le thème sombre surcharge les tokens. Les couleurs de l’illustration CSS et des lumières sont décoratives et ne représentent aucun matériau métier.

Typographie système librement disponible, chiffres tabulaires dans les dimensions. Une police Inter embarquée pourra être ajoutée après vérification de son fichier de licence. Icônes Lucide ; pas d’emoji dans l’interface.

Navigation persistante, panneaux distincts, actions principales vertes, états désactivés explicites, retours d’erreurs lisibles. La liste de panneaux offre une alternative clavier à la sélection 3D. Le panneau d’arborescence est redimensionnable ; l’inspecteur rétractable et les raccourcis étendus restent à développer. Préférence clair/sombre/système persistée localement.

L’illustration de l’accueil est décorative. Elle ne constitue ni une fonctionnalité paramétrique, ni un plan de fabrication.

Le catalogue français initial est `src/i18n.ts` ; son extraction complète, les traductions et l’audit d’accessibilité sont à terminer avant stabilisation.
