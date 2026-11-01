"use client";

import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export type Shot = { src: string; alt: string };

// Foto em tela cheia. <dialog> nativo: Esc fecha, foco fica preso dentro, fundo inerte.
export default function Lightbox({ shots, index, onIndex, onClose }: { shots: Shot[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const shot = shots[index];
  const many = shots.length > 1;

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden"; // a página atrás não rola enquanto a foto está aberta
    return () => {
      html.style.overflow = prev;
      if (dialog.open) dialog.close();
    };
  }, []);

  const step = (d: number) => onIndex((index + d + shots.length) % shots.length);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => (e.preventDefault(), onClose())}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" && many) step(-1);
        if (e.key === "ArrowRight" && many) step(1);
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label={shot.alt || "Foto ampliada"}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-slate-ink/95 p-0 text-paper backdrop:bg-transparent"
    >
      <div className="grid h-full place-items-center p-4 sm:p-12" onClick={(e) => e.target === e.currentTarget && onClose()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={shot.src} src={shot.src} alt={shot.alt} className="max-h-[calc(100dvh-7rem)] max-w-[calc(100vw-8rem)] animate-[fadein_.35s_ease-out] object-contain motion-reduce:animate-none max-sm:max-w-[calc(100vw-2rem)] shadow-[0_40px_120px_-30px_rgb(0_0_0/0.8)]" />
      </div>
      <button type="button" onClick={onClose} aria-label="Fechar" autoFocus
        className="absolute top-4 right-4 grid size-12 place-items-center border border-paper/40 transition-colors hover:bg-paper hover:text-slate-ink">
        <X className="size-5" strokeWidth={1.25} />
      </button>
      {many && (
        <>
          <button type="button" onClick={() => step(-1)} aria-label="Foto anterior"
            className="absolute top-1/2 left-4 grid size-12 -translate-y-1/2 place-items-center border border-paper/40 transition-colors hover:bg-paper hover:text-slate-ink">
            <ChevronLeft className="size-5" strokeWidth={1.25} />
          </button>
          <button type="button" onClick={() => step(1)} aria-label="Próxima foto"
            className="absolute top-1/2 right-4 grid size-12 -translate-y-1/2 place-items-center border border-paper/40 transition-colors hover:bg-paper hover:text-slate-ink">
            <ChevronRight className="size-5" strokeWidth={1.25} />
          </button>
          <p className="absolute bottom-5 left-1/2 -translate-x-1/2 text-sm text-paper/70 tabular-nums">
            {index + 1} de {shots.length}
          </p>
        </>
      )}
    </dialog>
  );
}
