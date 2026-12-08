# Sécurité

Projet en développement, aucune version stable prise en charge. Ne pas publier de secret ni de contenu de projet privé dans un ticket public. Pour une vulnérabilité, utiliser le signalement privé GitHub si activé ; aucun canal privé dédié n’est encore configuré.

Les commandes métier Rust valident les dimensions et archives. Le frontend ne reçoit pas de permission générique d’accès au système de fichiers, au shell ou au réseau. Les dialogues sont initiés côté Rust et la CSP est restrictive. Aucun script distant ni service cloud n’est utilisé.

Avant distribution : audit des dépendances Rust et JavaScript, revue IPC, tests des archives malveillantes, signature/notarisation et vérification des licences. Les sauvegardes automatiques et la récupération après incident ne sont pas encore implémentées.

Audit CI initial : avertissement de maintenance RUSTSEC-2026-0543 concernant chrono, dépendance transitive de Tauri. À suivre lors des mises à jour du framework ; aucune suppression ni exception d’audit n’est configurée.
