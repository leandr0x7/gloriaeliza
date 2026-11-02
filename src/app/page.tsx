import { connection } from "next/server";
import { loadSitePhotos } from "@/lib/site-photos";
import Portfolio, { type Moment, type Favorite } from "./Portfolio";

// Lê as fotos publicadas no /admin/site a cada visita (a dona publica e já aparece).
export default async function Home() {
  await connection();
  const data = (await loadSitePhotos()) ?? [];
  const rows = (section: string) => data.filter((r) => r.section === section);

  // Banco fora do ar ou seção vazia → Portfolio usa as fotos padrão, e o site nunca fica sem imagem.
  const moments = (section: string): Moment[] | undefined => {
    const list = rows(section).map((r) => ({ src: r.src, tag: r.tag, title: r.title }));
    return list.length ? list : undefined;
  };
  const favoritos: Favorite[] = rows("favoritos").map((r) => ({ src: r.src, title: r.title, text: r.description }));

  const historia = rows("historia")[0];

  return (
    <Portfolio
      momentos={moments("momentos")}
      favoritos={favoritos.length ? favoritos : undefined}
      destaques={moments("destaques")}
      filme={moments("filme")}
      historia={historia ? { src: historia.src, title: historia.title || "Histórias que merecem ser lembradas." } : undefined}
    />
  );
}
