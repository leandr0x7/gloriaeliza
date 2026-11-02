import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/supabase-server";
import { downloadName } from "@/lib/format";
import OriginalsGrid from "../../OriginalsGrid";

export const metadata: Metadata = { title: "Fotos escolhidas", robots: { index: false, follow: false } };

const TOKEN_RE = /^[0-9a-f]{48}$/;
const URL_TTL = 60 * 60 * 3; // 3h: tempo de baixar tudo com calma; recarregar a página gera novos links

// Link privado que a fotógrafa gera no painel (para ela ou para um editor) e pode desativar a qualquer momento.
export default async function Page({ params }: PageProps<"/originais/[token]">) {
  const { token } = await params;
  if (!TOKEN_RE.test(token)) notFound();

  const { data: album } = await db
    .from("albums")
    .select("client_name, photos(id, number, file_name, storage_path, is_selected)")
    .eq("originals_token", token)
    .eq("photos.is_selected", true)
    .order("number", { referencedTable: "photos" })
    .maybeSingle();
  if (!album) notFound();

  const paths = album.photos.map((p) => p.storage_path);
  const { data: view } = paths.length ? await db.storage.from("originals").createSignedUrls(paths, URL_TTL) : { data: [] };
  const download = await Promise.all(album.photos.map((p) => db.storage.from("originals").createSignedUrl(p.storage_path, URL_TTL, { download: downloadName(p.number, p.file_name, p.storage_path) })));

  return (
    <div className="paper min-h-dvh px-5 py-8 text-slate-ink sm:px-10">
      <div className="mx-auto max-w-[90rem]">
        <p className="font-display text-xl">Glória Eliza</p>
        <h1 className="mt-10 mb-8 font-display text-[clamp(2.8rem,7vw,5.5rem)] leading-none">{album.client_name}</h1>
        <OriginalsGrid
          zipName={`${album.client_name} - fotos escolhidas`}
          photos={album.photos.map((p, i) => ({ id: p.id, number: p.number, name: p.file_name, view: view?.[i]?.signedUrl ?? "", download: download[i].data?.signedUrl ?? "" }))}
        />
      </div>
    </div>
  );
}
