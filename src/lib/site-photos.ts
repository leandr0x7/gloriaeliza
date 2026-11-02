import "server-only";
import { createClient } from "@supabase/supabase-js";

export type SitePhoto = { section: string; src: string; tag: string; title: string; description: string; width: number | null; height: number | null };

// Fotos públicas do site. Devolve null se o banco estiver fora do ar (ex.: Supabase pausado).
export async function loadSitePhotos(): Promise<SitePhoto[] | null> {
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const { data, error } = await sb
    .from("site_photos")
    .select("section, storage_path, tag, title, description, width, height")
    .order("sort")
    .order("created_at");
  if (error || !data) return null;
  return data.map(({ storage_path, ...r }) => ({
    ...r,
    // caminho começando com "/" = foto que já vem com o site (public/); o resto está no bucket
    src: storage_path.startsWith("/") ? storage_path : sb.storage.from("site").getPublicUrl(storage_path).data.publicUrl,
  }));
}
