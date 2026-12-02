# TUBETOP
Next.js 14 + Supabase.

1. Dépôt GitHub : tout ce dossier (sauf node_modules, .next, .env.local).
2. Vercel : importer le dépôt, ajouter les 2 variables de `.env.example` (clé anon/publishable uniquement, jamais service_role).
3. Pages : `/` accueil · `/creator/[handle]` · `/video/[id]` · `/dashboard/links` (créateur) · `/admin/contenu` (admin).
4. Fonction edge à déployer côté Supabase : `global-content-import`.
