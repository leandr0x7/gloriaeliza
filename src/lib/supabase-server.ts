import "server-only";
import { createClient } from "@supabase/supabase-js";

// Service role: ignora RLS. Só usar no servidor e SEMPRE filtrando pelo url_slug.
export const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } },
);

export const SLUG_RE = /^[0-9a-f]{24}$/;
