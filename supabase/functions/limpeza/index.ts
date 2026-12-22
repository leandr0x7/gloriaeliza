// Roda 1x por dia (pg_cron): apaga os arquivos de sessões entregues há mais de 30 dias
// ou baixadas pelo cliente há mais de 7 dias.
// A sessão (nome, status) fica no histórico; só as fotos saem.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const DIAS = 30;

Deno.serve(async () => {
  const dias = (n: number) => new Date(Date.now() - n * 864e5).toISOString();
  const { data: albums, error } = await db.from("albums").select("id, photos(storage_path, edited_path, preview_path)").not("delivered_at", "is", null).or(`delivered_at.lt.${dias(DIAS)},downloaded_at.lt.${dias(7)}`);
  if (error) return new Response(error.message, { status: 500 });

  let apagadas = 0;
  for (const a of albums ?? []) {
    if (!a.photos.length) continue;
    const originals = a.photos.flatMap((p) => [p.storage_path, p.edited_path, p.edited_path && `${p.edited_path}.thumb.jpg`]).filter(Boolean) as string[];
    const previews = a.photos.map((p) => p.preview_path).filter(Boolean) as string[];
    for (let i = 0; i < originals.length; i += 100) { const r = await db.storage.from("originals").remove(originals.slice(i, i + 100)); if (r.error) return new Response(r.error.message, { status: 500 }); }
    for (let i = 0; i < previews.length; i += 100) { const r = await db.storage.from("previews").remove(previews.slice(i, i + 100)); if (r.error) return new Response(r.error.message, { status: 500 }); }
    await db.from("photos").delete().eq("album_id", a.id);
    apagadas += a.photos.length;
  }
  return Response.json({ sessoes: albums?.length ?? 0, fotos_apagadas: apagadas });
});
