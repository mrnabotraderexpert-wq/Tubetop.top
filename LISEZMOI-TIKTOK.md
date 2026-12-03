# TUBETOP — déploiement TikTok (Login Kit + Display API)

## 1. Supabase (confirmer d'abord le bon projet)
1. SQL Editor : exécuter `supabase/migrations/tiktok_stats.sql`.
2. Déployer les fonctions `tiktok-auth` (v2) et `tiktok-sync` (dossier supabase/functions).
3. Secrets : TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, SITE_ORIGINS=https://VOTRE-DOMAINE

## 2. Site (GitHub Pages)
Téléverser tous les fichiers à plat (setup.mjs les range), puis build. `.env` : NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY.
Vérifier que /confidentialite/, /conditions/ et /auth/tiktok/ répondent après déploiement.

## 3. Portail TikTok (developers.tiktok.com)
- Produits : Login Kit + Display API. Scopes : user.info.basic et video.list uniquement.
- Redirect URI : https://VOTRE-DOMAINE/auth/tiktok/
- URL du site, Politique de confidentialité (/confidentialite/), Conditions (/conditions/).
- Texte de soumission : « Les créateurs se connectent avec TikTok et autorisent la lecture de leurs vidéos et de leurs statistiques (vues, j'aime, partages) pour afficher leurs vidéos dans le lecteur officiel TikTok et classer le challenge hebdomadaire. Login Kit : connexion. Display API (video.list) : liste des vidéos, statistiques et lecture. »
- Avant validation : ajouter votre compte comme compte de test.

## 4. Vidéo de démonstration (domaine visible = URL déclarée)
1. Page /dashboard/contenus/ déconnecté, clic « Continuer avec TikTok ».
2. Écran d'autorisation TikTok montrant user.info.basic et video.list, accepter.
3. Retour sur le site : section « Mes vidéos TikTok » avec vues, j'aime, partages.
4. Clic sur une miniature : lecture dans le lecteur officiel.
5. Ouvrir /confidentialite/ puis cliquer « Retirer l'accès TikTok ».

## 5. Défis lancés par les créateurs + sponsoring (base « Ia musique »)
- Exécuter ensuite `supabase/migrations/defis_createurs_sponsoring.sql` (après `tiktok_stats.sql`).
- Pages ajoutées : /lancer-un-defi/ (créateurs), /sponsoriser/ (tout le monde), /admin/demandes/ (validation par l'admin).
- Défi lancé par un créateur : frais de participation répartis 50 % cagnotte / 20 % lanceur / 30 % plateforme. Défis créés par l'admin : 70 % / 30 % comme avant.
- Réglages à vérifier dans admin_settings : `challenge.launch_fee` (5000 par défaut, à ajuster) et `crown.sponsor_min_amount` (déjà 5000).
