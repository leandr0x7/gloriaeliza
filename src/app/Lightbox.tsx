"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export type Shot = { src: string; alt: string };

// Foto em tela cheia. <dialog> nativo: Esc fecha, foco fica preso dentro, fundo inerte.
// `children` entra na barra de baixo (a galeria do cliente põe ali o botão de selecionar).
export default function Lightbox({ shots, index, onIndex, onClose, children }: { shots: Shot[]; index: number; onIndex: (i: number) => void; onClose: () => void; children?: ReactNode }) {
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
      aria-label={shot.alt || "Foto ampliada"}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-[#1f2a30] p-0 text-paper backdrop:bg-transparent"
    >
      <div className="grid h-full place-items-center p-4 pb-24 sm:px-20 sm:pt-8" onClick={(e) => e.target === e.currentTarget && onClose()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={shot.src} src={shot.src} alt={shot.alt} draggable={false} className="max-h-[calc(100dvh-8rem)] max-w-full animate-[fadein_.35s_ease-out] object-contain motion-reduce:animate-none" />
      </div>
      <button type="button" onClick={onClose} aria-label="Fechar" autoFocus
        className="absolute top-3 right-3 grid size-12 place-items-center bg-[#1f2a30]/60 transition-colors hover:bg-paper hover:text-slate-ink">
        <X className="size-5" strokeWidth={1.25} />
      </button>
      <div className="absolute inset-x-0 bottom-0 flex min-h-20 items-center justify-between gap-3 px-3 sm:px-6">
        {many ? (
          <button type="button" onClick={() => step(-1)} aria-label="Foto anterior" className="grid size-12 shrink-0 place-items-center transition-colors hover:bg-paper hover:text-slate-ink">
            <ChevronLeft className="size-6" strokeWidth={1.25} />
          </button>
        ) : <span />}
        <div className="flex min-w-0 flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm">
          {many && <span className="text-paper/70 tabular-nums">{index + 1} de {shots.length}</span>}
          {children}
        </div>
        {many ? (
          <button type="button" onClick={() => step(1)} aria-label="Próxima foto" className="grid size-12 shrink-0 place-items-center transition-colors hover:bg-paper hover:text-slate-ink">
            <ChevronRight className="size-6" strokeWidth={1.25} />
          </button>
        ) : <span />}
      </div>
    </dialog>
  );
}
