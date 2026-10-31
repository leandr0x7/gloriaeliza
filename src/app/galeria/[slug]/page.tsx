import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db, SLUG_RE } from "@/lib/supabase-server";
import Gallery from "./Gallery";

export const metadata: Metadata = { title: "Sua galeria", robots: { index: false, follow: false } };

const URL_TTL = 60 * 60; // 1h; os links assinados expiram, não servem para compartilhar

export default async function Page({ params, searchParams }: PageProps<"/galeria/[slug]">) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) notFound();

  const { data: album } = await db
    .from("albums")
    .select("id, client_name, included_photos, extra_price_cents, status, photos(id, number, preview_path, storage_path, width, height, blur_data, is_selected)")
    .eq("url_slug", slug)
    .order("number", { referencedTable: "photos" })
    .maybeSingle();
  if (!album) notFound();

  const photos = album.photos;
  const { data: previews } = await db.storage.from("previews").createSignedUrls(photos.map((p) => p.preview_path), URL_TTL);

  // Originais em alta só depois de a seleção estar fechada (dentro do pacote) ou paga.
  const delivered = album.status === "selecionado" || album.status === "pago";
  const chosen = photos.filter((p) => p.is_selected);
  const { data: originals } = delivered && chosen.length
    ? await db.storage.from("originals").createSignedUrls(chosen.map((p) => p.storage_path), URL_TTL, { download: true })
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
      downloads={(originals ?? []).map((o, i) => ({ id: chosen[i].id, url: o.signedUrl ?? "" }))}
    />
  );
}
