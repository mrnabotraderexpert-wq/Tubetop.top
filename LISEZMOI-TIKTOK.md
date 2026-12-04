# TUBETOP — déploiement TikTok (Login Kit + Display API)

## 1. Supabase (confirmer d'abord le bon projet)
1. SQL Editor : exécuter `supabase/migrations/tiktok_stats.sql`.
2. Déployer les fonctions `tiktok-auth` (v3, nettoie les secrets et écrit un diagnostic masqué dans les logs) et `tiktok-sync` (dossier supabase/functions).
3. Secrets : TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, SITE_ORIGINS=https://VOTRE-DOMAINE
   - Tant que l'app TikTok n'est pas approuvée, utiliser la clé et le secret du **Sandbox** (client key souvent en `sbaw…`), pas ceux de la production. Après approbation, remettre ceux de la production.
   - Erreur TikTok « client_key » = mauvaise clé (production au lieu de sandbox, secret collé dans la clé, ou espace en trop).

## 2. Site (GitHub Pages)
Téléverser tous les fichiers à plat (setup.mjs les range), puis build. `.env` : NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY.
Vérifier que /confidentialite/, /conditions/ et /auth/tiktok/ répondent après déploiement.

## 3. Portail TikTok (developers.tiktok.com)
- Produits : Login Kit + Display API. Scopes : user.info.basic et video.list uniquement.
- Redirect URI : https://VOTRE-DOMAINE/auth/tiktok/
- URL du site, Politique de confidentialité (/confidentialite/), Conditions (/conditions/).
- Texte de soumission : « Les créateurs se connectent avec TikTok et autorisent la lecture de leurs vidéos et de leurs statistiques (vues, j'aime, partages) pour afficher leurs vidéos dans le lecteur officiel TikTok et classer le challenge hebdomadaire. Login Kit : connexion. Display API (video.list) : liste des vidéos, statistiques et lecture. »
- Avant validation : ajouter votre compte comme compte de test (Target user du Sandbox).
- Contact légal : techmalibko@gmail.com (pages /confidentialite/, /conditions/ et signalement de vidéo).

## 4. Vidéo de démonstration (domaine visible = URL déclarée)
1. Page /dashboard/contenus/ déconnecté, clic « Continuer avec TikTok ».
2. Écran d'autorisation TikTok montrant user.info.basic et video.list, accepter.
3. Retour sur le site : section « Mes vidéos TikTok » avec vues, j'aime, partages.
4. Clic sur une miniature : lecture dans le lecteur officiel.
5. Ouvrir /confidentialite/ puis cliquer « Retirer mon compte TikTok » et confirmer (à filmer en dernier : il faudra se reconnecter ensuite).

## 5. Défis lancés par les créateurs + sponsoring (base « Ia musique »)
- Exécuter ensuite `supabase/migrations/defis_createurs_sponsoring.sql` (après `tiktok_stats.sql`).
- Pages ajoutées : /lancer-un-defi/ (créateurs), /sponsoriser/ (tout le monde), /admin/demandes/ (validation par l'admin).
- Défi lancé par un créateur : frais de participation répartis 50 % cagnotte / 20 % lanceur / 30 % plateforme. Défis créés par l'admin : 70 % / 30 % comme avant.
- Réglages à vérifier dans admin_settings : `challenge.launch_fee` (5000 par défaut, à ajuster) et `crown.sponsor_min_amount` (déjà 5000).

## 6. Mali uniquement
Toutes les notions de pays ont été retirées de l'interface (accueil, profils, couronnes, sponsors, administration, imports). Les profils créateurs sont enregistrés en interne avec le code « ML » pour que les règles de la base de données (couronnes, challenges) continuent de fonctionner. Les imports YouTube/TikTok de l'administration ciblent le Mali uniquement ; l'import massif multi-pays est supprimé.
