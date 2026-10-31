import { createClient } from "@supabase/supabase-js";

// Só para o /admin: a sessão da fotógrafa + RLS fazem a segurança.
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);
