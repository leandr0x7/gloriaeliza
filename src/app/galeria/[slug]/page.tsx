import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db, SLUG_RE } from "@/lib/supabase-server";
import { dataBR, downloadName, expiraEm, fileWithExt, RETENCAO_DIAS, whatsappGloria } from "@/lib/format";
import { thumbPath } from "@/lib/preview";
import OriginalsGrid from "../../OriginalsGrid";
import Gallery from "./Gallery";

export const metadata: Metadata = { title: "Sua galeria", robots: { index: false, follow: false } };

const URL_TTL = 60 * 60; // 1h; os links assinados expiram, não servem para compartilhar

export default async function Page({ params, searchParams }: PageProps<"/galeria/[slug]">) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) notFound();

  const { data: album } = await db
    .from("albums")
    .select("id, client_name, included_photos, extra_price_cents, status, delivered_at, downloaded_at, photos(id, number, file_name, preview_path, edited_path, width, height, blur_data, is_selected)")
    .eq("url_slug", slug)
    .order("number", { referencedTable: "photos" })
    .maybeSingle();
  if (!album) notFound();

  const photos = album.photos;

  // Entregue: o cliente recebe só as fotos editadas anexadas no painel. Antes disso, nem a URL chega ao navegador.
  if (album.delivered_at) {
    const edited = photos.flatMap((p) => (p.is_selected && p.edited_path ? [{ ...p, path: p.edited_path }] : []));
    const [{ data: view }, { data: thumbs }] = edited.length
      ? await Promise.all([db.storage.from("originals").createSignedUrls(edited.map((p) => p.path), URL_TTL), db.storage.from("originals").createSignedUrls(edited.map((p) => thumbPath(p.path)), URL_TTL)])
      : [{ data: [] }, { data: [] }];
    const download = await Promise.all(edited.map((p) => db.storage.from("originals").createSignedUrl(p.path, URL_TTL, { download: downloadName(p.number, p.file_name, p.path) })));
    return (
      <div className="paper min-h-dvh px-5 py-8 text-slate-ink sm:px-10">
        <div className="mx-auto max-w-[90rem]">
          <p className="font-display text-xl">Glória Eliza</p>
          <h1 className="mt-14 font-display text-[clamp(3rem,9vw,7rem)] leading-[0.98]">Olá, {album.client_name.split(" ")[0]}</h1>
          <p className="mt-5 mb-5 max-w-xl text-lg leading-relaxed text-slate-deep">Suas fotos estão prontas. Baixe todas de uma vez em ZIP ou escolha uma a uma, em alta qualidade.</p>
          {edited.length ? (
            <p className="mb-8 max-w-xl border-l-2 border-slate-ink pl-4"><strong>Disponível até {dataBR(expiraEm(album.delivered_at, album.downloaded_at))}.</strong> As fotos ficam {RETENCAO_DIAS} dias no sistema. Baixe e guarde uma cópia antes dessa data.</p>
          ) : (
            <p className="mb-8 max-w-xl text-slate-deep">O prazo de download terminou e as fotos saíram do sistema. <a className="underline" href={whatsappGloria(`Oi, Glória! Sou ${album.client_name} e o prazo para baixar minhas fotos terminou. Pode me ajudar?`)} target="_blank" rel="noreferrer">Fale com a Glória no WhatsApp</a>.</p>
          )}
          <OriginalsGrid
            zipName={`${album.client_name} - Glória Eliza`}
            onDownload={async () => { "use server"; await db.from("albums").update({ downloaded_at: new Date().toISOString() }).eq("url_slug", slug).is("downloaded_at", null); }}
            photos={edited.map((p, i) => ({ id: p.id, number: p.number, name: fileWithExt(p.file_name, p.path), view: view?.[i]?.signedUrl ?? "", thumb: (!thumbs?.[i]?.error && thumbs?.[i]?.signedUrl) || undefined, download: download[i].data?.signedUrl ?? "" }))}
          />
        </div>
      </div>
    );
  }
  const { data: previews } = photos.length
    ? await db.storage.from("previews").createSignedUrls(photos.map((p) => p.preview_path), URL_TTL)
    : { data: [] };

  return (
    <Gallery
      slug={slug}
      clientName={album.client_name}
      included={album.included_photos}
      extraPriceCents={album.extra_price_cents}
      status={album.status}
      justPaid={(await searchParams).pago === "1"}
      photos={photos.map((p, i) => ({
        id: p.id,
        number: p.number,
        src: previews?.[i]?.signedUrl ?? "",
        width: p.width,
        height: p.height,
        blur: p.blur_data,
        selected: p.is_selected,
      }))}
    />
  );
}
