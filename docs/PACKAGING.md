# Compilation et distribution

La CI prépare trois compilations : Linux x86_64, Windows x86_64 et macOS ARM64. Les binaires sans installateur sont conservés comme artefacts ; aucune release n’est créée. Un workflow configuré n’est pas une preuve de compilation réussie ni un test fonctionnel graphique.

La distribution est désactivée (`bundle.active: false`). Avant de produire EXE/MSI, APP/DMG, DEB/AppImage : ajouter les icônes de distribution, vérifier les licences, tester le démarrage et le cycle création/enregistrement/réouverture, puis documenter les builds reproductibles. Ne pas publier de paquet sans autorisation.

La signature Windows exige un certificat et une gestion sûre des clés ; macOS exige un compte développeur, un certificat, la signature et la notarisation Apple. Aucun secret de signature n’est configuré dans ce dépôt. macOS Intel et Linux restent des plateformes secondaires.

La matrice macOS utilise `macos-15`, un runner Apple Silicon selon la [référence GitHub](https://docs.github.com/en/actions/reference/runners/github-hosted-runners). Les icônes PNG/ICO minimales de développement sont présentes ; une identité de distribution complète reste à finaliser.
