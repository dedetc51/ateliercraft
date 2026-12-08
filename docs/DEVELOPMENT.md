# Développement

## Environnement audité le 8 décembre 2026

- Debian 13.8 Linux x86_64, compilateur C disponible.
- Dépôt distant initialement vide, cloné sans modifier le dépôt parent.
- Node.js 20.19.2, npm 9.2.0.
- Rust, Cargo, pkg-config et bibliothèques de développement GTK/WebKit absents initialement.
- Aucun affichage graphique annoncé par DISPLAY ; Xvfb installé pour les essais de démarrage.
- Les prérequis Tauri Linux ont ensuite été installés avec l’autorisation explicite de l’utilisateur.

Rust est installé pour les vérifications dans `.tools/` (ignoré par Git), avec `CARGO_HOME=$PWD/.tools/cargo`, `RUSTUP_HOME=$PWD/.tools/rustup`, et `$CARGO_HOME/bin` dans PATH. `/tmp` est limité à 484 Mio ; ne pas y installer de toolchain. Installation sans droits administrateur.

## Commandes

```sh
npm ci
npm run dev
npm run desktop dev
npm run desktop build -- --no-bundle
cargo test -p atelier-core
cargo clippy -p atelier-core --all-targets -- -D warnings
cargo fmt --all -- --check
npm run typecheck
npm run lint
npm test
npm run build
npm run format:check
```

Les prérequis système Linux sont listés dans la documentation officielle Tauri. Leur installation privilégiée demande une autorisation explicite. Pour Windows, utiliser Visual Studio Build Tools et WebView2 ; pour macOS, les outils de compilation Xcode.

## Dépendances

npm est choisi pour éviter l’installation d’un gestionnaire additionnel. Les versions exactes sont verrouillées dans package-lock.json et Cargo.lock. Vérifier les licences et audits avant distribution. Ne pas exécuter aveuglément une correction d’audit majeure.

Les bibliothèques UI avancées, Tailwind et shadcn/ui sont différés : ce premier socle utilise des composants simples et des tokens CSS centralisés. Three.js est utilisé directement avec OrbitControls ; aucun moteur géométrique supplémentaire n’est requis.
