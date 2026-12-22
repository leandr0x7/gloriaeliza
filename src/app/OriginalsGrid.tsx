"use client";

import { useState } from "react";
import { zip } from "fflate";
import { Download } from "lucide-react";
import { num } from "@/lib/format";
import Lightbox from "./Lightbox";

export type Original = { id: string; number: number; name: string; view: string; download: string; thumb?: string };

// Fotos escolhidas pelo cliente, sem marca d'água. Usada no painel e no link privado /originais/[token].
// Grade usa a miniatura (thumb); o arquivo em alta só carrega ao ampliar ou baixar.
// onDownload: avisa o servidor que o cliente baixou (inicia o prazo de 7 dias para apagar).
export default function OriginalsGrid({ photos, zipName, onDownload }: { photos: Original[]; zipName: string; onDownload?: () => Promise<void> }) {
  const [zoomed, setZoomed] = useState<number | null>(null);
  const [zipping, setZipping] = useState<number | null>(null);
  const [error, setError] = useState("");

  // Monta o .zip no navegador. Sem recompressão (nível 0): JPEG não encolhe e assim fica rápido.
  async function downloadAll() {
    setError("");
    try {
      const files: Record<string, [Uint8Array, { level: 0 }]> = {};
      for (const [i, p] of photos.entries()) {
        setZipping(i + 1);
        const res = await fetch(p.view);
        if (!res.ok) throw new Error();
        files[`${num(p.number)} - ${p.name}`] = [new Uint8Array(await res.arrayBuffer()), { level: 0 }];
      }
      const data = await new Promise<Uint8Array>((ok, fail) => zip(files, (e, out) => (e ? fail(e) : ok(out))));
      const url = URL.createObjectURL(new Blob([data as BlobPart], { type: "application/zip" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${zipName}.zip`;
      a.click();
      onDownload?.();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      setError("Não foi possível baixar todas. Recarregue a página e tente de novo, ou baixe uma a uma.");
    }
    setZipping(null);
  }

  return (
    <div>
      <button onClick={downloadAll} disabled={zipping !== null} className="btn flex items-center gap-2">
        <Download className="size-4" strokeWidth={1.5} />
        {zipping !== null ? `Preparando ${zipping} de ${photos.length}…` : `Baixar todas (${photos.length})`}
      </button>
      {error && <p role="alert" className="mt-3 text-sm">{error}</p>}

      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {photos.map((p, i) => (
          <li key={p.id}>
            <button type="button" onClick={() => setZoomed(i)} aria-label={`Ampliar a foto número ${num(p.number)}`} className="block aspect-[4/5] w-full cursor-zoom-in overflow-hidden bg-paper-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.thumb || p.view} alt={p.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
            </button>
            <div className="mt-1.5 flex items-baseline justify-between gap-2 text-sm">
              <span className="min-w-0 truncate" title={p.name}><span className="tabular-nums">{num(p.number)}</span> <span className="text-slate-deep/70">{p.name}</span></span>
              <a href={p.download} onClick={() => onDownload?.()} className="shrink-0 underline underline-offset-4">Baixar</a>
            </div>
          </li>
        ))}
      </ul>

      {zoomed !== null && (
        <Lightbox shots={photos.map((p) => ({ src: p.view, alt: `Foto número ${num(p.number)}` }))} index={zoomed} onIndex={setZoomed} onClose={() => setZoomed(null)}>
          <span className="tabular-nums">Nº {num(photos[zoomed].number)}</span>
          <a href={photos[zoomed].download} onClick={() => onDownload?.()} className="border border-paper/60 px-5 py-3 hover:border-paper">Baixar</a>
        </Lightbox>
      )}
    </div>
  );
}
