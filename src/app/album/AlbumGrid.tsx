"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { SitePhoto } from "@/lib/site-photos";
import Lightbox from "../Lightbox";

export default function AlbumGrid({ photos }: { photos: SitePhoto[] }) {
  const [filter, setFilter] = useState("");
  const [zoomed, setZoomed] = useState<number | null>(null);

  // categorias na ordem em que aparecem, cada uma com a contagem
  const tags = [...new Set(photos.map((p) => p.tag).filter(Boolean))];
  const shown = filter ? photos.filter((p) => p.tag === filter) : photos;

  return (
    <div className="paper min-h-dvh text-slate-ink">
      <nav className="mx-auto flex max-w-[90rem] items-center justify-between gap-6 px-5 py-4 text-sm sm:px-10">
        <Link href="/" className="font-display text-2xl leading-none">Glória Eliza</Link>
        <div className="flex items-center gap-6">
          <Link href="/" className="text-slate-deep hover:text-slate-ink">Início</Link>
          <Link href="/#contato" className="border border-current px-4 py-2 transition-opacity hover:opacity-70">Agendar ensaio</Link>
        </div>
      </nav>

      <header className="mx-auto max-w-[90rem] px-5 pt-12 pb-10 sm:px-10 md:pt-20">
        <h1 className="font-display text-[clamp(4.5rem,17vw,15rem)] leading-[0.85] tracking-[-0.03em]">Álbum</h1>
        {tags.length > 1 && (
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3" role="group" aria-label="Filtrar por categoria">
            {["", ...tags].map((t) => (
              <button key={t} onClick={() => setFilter(t)} aria-pressed={filter === t} className="border-b border-transparent pb-1 text-slate-deep/80 transition-colors hover:text-slate-ink aria-pressed:border-slate-ink aria-pressed:text-slate-ink">
                {t || "Todas"} <span className="text-sm tabular-nums opacity-60">{t ? photos.filter((p) => p.tag === t).length : photos.length}</span>
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="mx-auto max-w-[90rem] columns-2 gap-3 px-5 pb-24 sm:px-10 md:columns-3 md:gap-4 xl:columns-4">
        {shown.map((p, i) => (
          <figure key={p.src} className="mb-3 break-inside-avoid md:mb-4">
            <button type="button" onClick={() => setZoomed(i)} aria-label={`Ampliar foto${p.title ? `: ${p.title}` : p.tag ? `: ${p.tag}` : ""}`} className="group block w-full cursor-zoom-in overflow-hidden bg-paper-2">
              <Image
                src={p.src}
                alt={p.title || p.tag}
                width={p.width ?? 1200}
                height={p.height ?? 1500}
                sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
                className="h-auto w-full transition-transform duration-[1.2s] ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
              />
            </button>
            {p.title && <figcaption className="mt-2 font-display text-lg">{p.title}</figcaption>}
          </figure>
        ))}
      </main>

      {!photos.length && (
        <p className="mx-auto max-w-[90rem] px-5 pb-32 text-lg text-slate-deep sm:px-10">Novas fotos em breve. Enquanto isso, veja os trabalhos na <Link href="/" className="underline underline-offset-4">página inicial</Link>.</p>
      )}

      <footer className="bg-slate-ink px-5 py-16 text-paper sm:px-10">
        <div className="mx-auto flex max-w-[90rem] flex-wrap items-end justify-between gap-8">
          <p className="max-w-2xl font-display text-5xl leading-none sm:text-6xl">Quer fotos assim da sua história?</p>
          <Link href="/#contato" className="bg-paper px-8 py-4 text-slate-ink transition-colors hover:bg-white">Agendar ensaio</Link>
        </div>
      </footer>

      {zoomed !== null && (
        <Lightbox shots={shown.map((p) => ({ src: p.src, alt: p.title || p.tag }))} index={zoomed} onIndex={setZoomed} onClose={() => setZoomed(null)} />
      )}
    </div>
  );
}
