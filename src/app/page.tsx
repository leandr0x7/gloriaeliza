import { connection } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Portfolio, { type Moment, type Favorite } from "./Portfolio";

// Lê as fotos publicadas no /admin/site a cada visita (a dona publica e já aparece).
export default async function Home() {
  await connection();
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const { data } = await sb.from("site_photos").select("section, storage_path, tag, title, description").order("sort").order("created_at");
  const url = (p: string) => sb.storage.from("site").getPublicUrl(p).data.publicUrl;
  const rows = (section: string) => (data ?? []).filter((r) => r.section === section);

  const moments = (section: string): Moment[] | undefined => {
    const list = rows(section).map((r) => ({ src: url(r.storage_path), tag: r.tag, title: r.title }));
    return list.length ? list : undefined; // seção vazia no banco → Portfolio usa as fotos de exemplo
  };
  const favoritos: Favorite[] = rows("favoritos").map((r) => ({ src: url(r.storage_path), title: r.title, text: r.description }));

  return (
    <Portfolio
      momentos={moments("momentos")}
      favoritos={favoritos.length ? favoritos : undefined}
      destaques={moments("destaques")}
      filme={moments("filme")}
    />
  );
}
