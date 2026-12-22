import { db } from "@/lib/supabase-server";
import { RETENCAO_DIAS } from "@/lib/format";

// Apaga os arquivos de sessões entregues há mais de 30 dias ou baixadas há mais de 7.
// A sessão vira histórico em texto (archived_at + photos_chosen); só as fotos saem.
export async function limpeza() {
  const dias = (n: number) => new Date(Date.now() - n * 864e5).toISOString();
  const { data: albums, error } = await db.from("albums").select("id, photos(storage_path, edited_path, preview_path, is_selected)").is("archived_at", null).not("delivered_at", "is", null).or(`delivered_at.lt.${dias(RETENCAO_DIAS)},downloaded_at.lt.${dias(7)}`);
  if (error) throw error;
  for (const a of albums ?? []) {
    const originals = a.photos.flatMap((p) => [p.storage_path, p.edited_path, p.edited_path && `${p.edited_path}.thumb.jpg`]).filter(Boolean) as string[];
    const previews = a.photos.map((p) => p.preview_path).filter(Boolean) as string[];
    for (const [bucket, paths] of [["originals", originals], ["previews", previews]] as const)
      for (let i = 0; i < paths.length; i += 100) { const r = await db.storage.from(bucket).remove(paths.slice(i, i + 100)); if (r.error) throw r.error; }
    const { error: e } = await db.from("albums").update({ archived_at: new Date().toISOString(), photos_chosen: a.photos.filter((p) => p.is_selected).length }).eq("id", a.id);
    if (e) throw e;
    await db.from("photos").delete().eq("album_id", a.id);
  }
  return { arquivadas: albums?.length ?? 0 };
}
