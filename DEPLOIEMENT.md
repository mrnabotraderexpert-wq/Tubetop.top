# TubeTop Voice : mise en ligne
1. Supabase « Ia musique », SQL Editor : exécuter supabase/migrations/20261229_voix_artistes.sql
2. Déployer : supabase functions deploy voix && supabase functions deploy music
3. Pousser studio.tsx, voix.tsx et setup.mjs sur GitHub.
Aucune nouvelle variable d'environnement (TREBLO_API_KEY déjà en place).

Admin (Table Editor) : suspendre = voice_artists.suspendu_admin ; retrait payé à la main = voice_withdrawals.statut « paye » ou « refuse ».
