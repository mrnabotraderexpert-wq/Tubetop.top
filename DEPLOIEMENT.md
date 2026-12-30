# TubeTop Voice : mise en ligne
1. Supabase « Ia musique », SQL Editor : exécuter supabase/migrations/20261229_voix_artistes.sql
2. Déployer : supabase functions deploy voix && supabase functions deploy music
3. Pousser studio.tsx, voix.tsx et setup.mjs sur GitHub.
Aucune nouvelle variable d'environnement (TREBLO_API_KEY déjà en place).

Admin (Table Editor) : suspendre = voice_artists.suspendu_admin ; retrait payé à la main = voice_withdrawals.statut « paye » ou « refuse ».

## TubeTop 2027 — mise à jour visuelle et photo de profil

1. Avant déploiement, conserver une copie de la version actuellement en production.
2. Appliquer la migration `supabase/migrations/20261230000000_avatars.sql` dans le projet Supabase (SQL Editor ou migrations habituelles).
3. Déployer ensuite le code de l'application.
4. Se connecter avec un compte utilisateur, ouvrir Paramètres > Mon profil, puis importer une image JPG, PNG, WEBP ou GIF (5 Mo maximum).

La photo est stockée dans le bucket Supabase `avatars`, dans un dossier correspondant à l'identifiant de l'utilisateur. Son URL est enregistrée dans les métadonnées du profil (`avatar_url`). La migration autorise chaque utilisateur connecté à modifier uniquement son propre dossier et rend les images d'avatar lisibles pour l'affichage public.

Important : la compilation complète n'a pas pu être exécutée dans l'environnement de préparation, car l'installation des dépendances npm a expiré. Vérifier `npm run build` dans l'environnement de déploiement avant toute mise en production.
