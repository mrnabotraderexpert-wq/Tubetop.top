import { createClient } from "@supabase/supabase-js";

// Variables à définir dans .env.local (clé « anon / publishable », JAMAIS la service_role) :
// NEXT_PUBLIC_SUPABASE_URL=https://acuidfcrvyqrnwsessvl.supabase.co
// NEXT_PUBLIC_SUPABASE_ANON_KEY=...
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
