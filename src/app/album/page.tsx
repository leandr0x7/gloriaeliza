import type { Metadata } from "next";
import { connection } from "next/server";
import { loadSitePhotos } from "@/lib/site-photos";
import AlbumGrid from "./AlbumGrid";

export const metadata: Metadata = {
  title: "Álbum | Glória Eliza Fotografia",
  description: "Ensaios, casamentos, aniversários, eventos e marcas fotografados por Glória Eliza.",
};

export default async function AlbumPage() {
  await connection(); // a dona publica no painel e já aparece aqui
  const data = await loadSitePhotos();
  return <AlbumGrid photos={(data ?? []).filter((p) => p.section === "album")} />;
}
