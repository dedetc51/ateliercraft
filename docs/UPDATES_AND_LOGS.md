# Alpha — mises à jour et diagnostic

La version `0.1.1-alpha.1` introduit deux outils accessibles depuis le logiciel.

## Rechercher une mise à jour

Dans **Paramètres**, le bouton **Rechercher une mise à jour** interroge manuellement les GitHub Releases publiques du dépôt `dedetc51/ateliercraft`. Les versions alpha, bêta et stables sont comparées selon SemVer ; les brouillons, versions plus anciennes et paquets incompatibles avec le système ou l’architecture sont exclus. Un paquet doit disposer d’une empreinte SHA-256 fournie par GitHub et d’un nom correspondant à sa version. La recherche est bornée à 500 publications et refuse explicitement un catalogue dépassant cette limite.

Le logiciel affiche le numéro, les notes et la taille de la version proposée. **Plus tard** ne télécharge rien. **Télécharger** ouvre une confirmation native puis le choix du fichier de destination. Le réseau est utilisé uniquement côté Rust, en HTTPS, avec délais et redirections limitées aux hôtes GitHub autorisés. Le téléchargement est écrit dans un temporaire adjacent ; seuls un fichier complet et une empreinte conforme sont conservés à destination. La progression est affichée. L’annulation est prise en compte entre les blocs reçus ; une connexion bloquée peut retarder sa prise en compte jusqu’à l’expiration réseau.

Le logiciel n’exécute pas automatiquement le paquet et ne remplace pas ses propres fichiers. Le contrôle HTTPS et SHA-256 vérifie la provenance GitHub et l’intégrité ; il ne remplace pas la signature de code du système d’exploitation. L’alpha Windows reste non signée.

Les installateurs stockés comme artefacts de CI ne constituent pas des GitHub Releases. Tant qu’aucune version n’est publiée, le logiciel indique **Aucune version n’est encore publiée sur GitHub**. La création de releases reste une opération séparée soumise à autorisation ; aucun commit ne déclenche une publication automatique. Le travail de conception continue sans réseau ni compte utilisateur.

## Journaux de diagnostic

La page **Journaux** et le menu natif **Affichage → Journaux de diagnostic** donnent accès aux événements locaux. Ils comportent l’horodatage Unix, le niveau, la version, le système, l’architecture et un code d’action. Les événements couvrent le démarrage, les commandes de projet et de modélisation, les erreurs JavaScript non interceptées, la perte du contexte WebGL, les recherches et téléchargements de mises à jour. Les paniques Rust indiquent le fichier source et la ligne lorsqu’ils sont disponibles.

Les codes sont limités à une liste connue : les noms, chemins et contenus des projets, les URL de téléchargement, tokens et messages JavaScript arbitraires ne sont pas collectés. En conséquence, il ne s’agit pas d’une capture intégrale des piles d’erreurs ; un rapport de bug doit aussi décrire les étapes de reproduction et le message affiché à l’écran.

Deux fichiers d’environ 512 Kio maximum sont conservés dans le dossier de journaux utilisateur fourni par Tauri. La lecture est bornée et la page affiche les 500 dernières lignes. **Actualiser** recharge les événements ; le filtre **Erreurs** facilite le diagnostic ; **Exporter le diagnostic** permet de choisir un fichier texte contenant les mêmes événements. Aucun journal n’est envoyé automatiquement. Une perte de processus forcée ou un arrêt du système peut empêcher l’enregistrement du tout dernier événement.

## Vérification

Des tests de contrat frontend couvrent la recherche manuelle, le report du téléchargement, son annulation et l’export des journaux. Les tests Rust couvrent la sélection SemVer, les plateformes, les hôtes refusés, la persistance et la rotation des journaux. Les téléchargements réels de versions publiées nécessitent une release et un asset compatible ; aucun résultat de ce scénario n’est revendiqué sans essai réel.
