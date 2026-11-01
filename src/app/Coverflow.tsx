"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Moment } from "./Portfolio";

// Carrossel 3D: a foto ativa no centro, as vizinhas empilhadas em perspectiva dos dois lados.
// Cada cartão é posicionado pela distância (d) até a ativa; o GSAP anima a troca.
export default function Coverflow({ photos }: { photos: Moment[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(Math.floor(photos.length / 2));
  const drag = useRef<number | null>(null);
  const prevD = useRef<number[]>([]);
  const len = photos.length;
  const wrap = (i: number) => ((i % len) + len) % len; // loop: depois da última vem a primeira
  const go = (i: number) => setActive(wrap(i));
  const step = (d: number) => setActive((a) => wrap(a + d)); // funcional: cliques rápidos não se perdem

  useGSAP(
    () => {
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const W = root.current!.querySelector<HTMLElement>(".cf-card")!.offsetWidth;
      gsap.utils.toArray<HTMLElement>(".cf-card", root.current).forEach((el, i) => {
        // distância circular até a ativa: a pilha continua dos dois lados, sem fim
        let d = wrap(i - active);
        if (d > len / 2) d -= len;
        const side = Math.sign(d);
        const n = Math.abs(d);
        // cartão que troca de lado (da ponta direita para a esquerda) teleporta escondido em vez de cruzar a tela
        const was = prevD.current[i];
        if (was !== undefined && Math.sign(was) * side < 0 && Math.abs(was - d) > 2) gsap.set(el, { autoAlpha: 0, x: side * (W * 0.62 + (n - 1) * W * 0.17) });
        prevD.current[i] = d;
        gsap.to(el, {
          xPercent: -50,
          x: n === 0 ? 0 : side * (W * 0.62 + (n - 1) * W * 0.17),
          z: -n * 120,
          rotateY: -side * 52,
          scale: n === 0 ? 1 : 0.86,
          autoAlpha: n > 4 ? 0 : 1,
          zIndex: 100 - n,
          filter: `brightness(${n === 0 ? 1 : Math.max(0.45, 0.85 - n * 0.1)})`,
          duration: reduce ? 0 : 0.9,
          ease: "power3.out",
          overwrite: true,
        });
      });
      gsap.fromTo(".cf-caption", { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: reduce ? 0 : 0.6, delay: 0.15, ease: "power2.out" });
    },
    { dependencies: [active], scope: root },
  );

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  };
  const onDown = (e: PointerEvent) => (drag.current = e.clientX);
  const onUp = (e: PointerEvent) => {
    if (drag.current === null) return;
    const dx = e.clientX - drag.current;
    drag.current = null;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
  };
  const current = photos[active];

  return (
    <div ref={root} className="select-none">
      <div
        tabIndex={0}
        role="group"
        aria-roledescription="carrossel"
        aria-label="Ensaios em destaque. Use as setas do teclado para navegar."
        onKeyDown={onKey}
        className="relative mx-auto h-[min(70vh,620px)] touch-pan-y outline-offset-8 [perspective:1400px] focus-visible:outline-1 focus-visible:outline-slate-ink"
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={() => (drag.current = null)}
       
      >
        {photos.map((p, i) => (
          <button
            key={p.src + i}
            type="button"
            tabIndex={-1}
            onClick={() => go(i)}
            aria-hidden={i !== active}
            className="cf-card absolute top-0 left-1/2 aspect-[2/3] h-full bg-paper p-[6px] shadow-[0_40px_80px_-40px_rgb(20_30_35/0.7)] [transform-style:preserve-3d]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt={p.title} loading="lazy" draggable={false} data-zoom={i === active ? "" : undefined} className={`h-full w-full object-cover ${i === active ? "cursor-zoom-in" : ""}`} />
          </button>
        ))}
      </div>

      <div className="mx-auto mt-10 flex max-w-3xl items-end justify-between gap-6 px-4">
        <button type="button" onClick={() => step(-1)} aria-label="Foto anterior"
          className="grid size-12 shrink-0 place-items-center border border-slate-ink/30 text-slate-ink transition-colors hover:bg-slate-ink hover:text-paper disabled:opacity-25">
          <ChevronLeft className="size-5" strokeWidth={1.25} />
        </button>
        <div className="cf-caption min-w-0 text-center" aria-live="polite">
          <p className="font-display text-3xl text-slate-ink sm:text-4xl">{current.title}</p>
          <p className="mt-1 text-sm text-slate-deep/70">
            {current.tag && <>{current.tag}, </>}
            {active + 1} de {photos.length}
          </p>
        </div>
        <button type="button" onClick={() => step(1)} aria-label="Próxima foto"
          className="grid size-12 shrink-0 place-items-center border border-slate-ink/30 text-slate-ink transition-colors hover:bg-slate-ink hover:text-paper disabled:opacity-25">
          <ChevronRight className="size-5" strokeWidth={1.25} />
        </button>
      </div>
    </div>
  );
}
