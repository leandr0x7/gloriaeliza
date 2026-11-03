import Image from "next/image";
import type { Moment } from "./Portfolio";
import Canister3D from "./Canister3D";

// Rolo de filme 35mm: cartucho + tira plástica com furos e números de quadro.
// Só desenho; o movimento (loop, desaceleração no hover, entrada) é feito no useGSAP do Portfolio.
// --fh = altura de um quadro. A faixa é duplicada para o loop infinito (xPercent 0 ↔ -50).

export default function FilmRoll({ photos }: { photos: Moment[] }) {
  // poucas fotos → repete até a tira ficar mais larga que a tela, senão o loop mostra um buraco
  let base = photos;
  while (base.length < 10) base = [...base, ...photos];

  return (
    <section
      id="filme"
      className="film-sec relative overflow-hidden bg-slate-ink py-24 text-paper md:py-32"
      style={{ ["--fh" as string]: "clamp(190px, 34vh, 320px)" }}
    >
      <div className="relative z-20 mx-auto flex max-w-[90rem] flex-wrap items-end justify-between gap-6 px-5 sm:px-10">
        <h2 className="split max-w-2xl font-display text-5xl leading-[1.02] sm:text-7xl">Cada clique, uma história revelada</h2>
        <p className="max-w-xs text-paper/60">Passe o mouse sobre o filme: ele desacelera para você ver cada foto de perto.</p>
      </div>

      {/* tira de fundo: menor, desfocada, no sentido contrário → profundidade */}
      <div className="film-bg pointer-events-none absolute inset-x-0 bottom-10 rotate-3 opacity-35 blur-[1.5px]" aria-hidden>
        <Strip photos={base} small className="film-track-bg" />
      </div>

      {/* tira principal saindo do cartucho */}
      <div className="film-main relative mt-14 -rotate-2 overflow-x-clip py-10">
        <Canister3D />
        <div className="film-unroll">
          <Strip photos={base} className="film-track" />
        </div>
        {/* reflexo do plástico: fica parado enquanto o filme passa por baixo */}
        <div className="pointer-events-none absolute inset-x-0 top-10 bottom-10 bg-[linear-gradient(100deg,transparent_25%,rgb(255_255_255/0.10)_42%,rgb(255_255_255/0.03)_52%,transparent_68%)]" />
      </div>
    </section>
  );
}

function Strip({ photos, small = false, className }: { photos: Moment[]; small?: boolean; className: string }) {
  const frames = [...photos, ...photos];
  return (
    <div className={`${className} film-plastic flex w-max flex-col will-change-transform`} style={small ? { ["--fh" as string]: "calc(clamp(190px, 34vh, 320px) * 0.55)" } : undefined}>
      <div className="film-holes h-7" />
      <div className="film-row flex">
        {frames.map((p, i) => (
          <figure
            key={i}
            className={`film-frame group relative shrink-0 px-2 ${small ? "" : "transition-[scale,translate] duration-500 ease-out hover:z-10 hover:-translate-y-4 hover:scale-[1.2]"}`}
          >
            <span className="absolute -top-[22px] left-3 font-mono text-[9px] tracking-widest text-[#e0a458]/80">
              {(i % photos.length) + 1}
              <span className="ml-2">▸ {(i % photos.length) + 1}A</span>
            </span>
            <div className="relative aspect-[4/5] overflow-hidden rounded-[3px] bg-black shadow-[0_0_0_1px_rgb(0_0_0/0.6)] group-hover:shadow-[0_20px_50px_-10px_rgb(0_0_0/0.8),0_0_0_2px_rgb(244_239_231/0.85)]" style={{ height: "var(--fh)" }}>
              <Image src={p.src} alt={small ? "" : p.title} width={320} height={400} sizes="(max-width: 767px) 180px, 260px" draggable={false} data-zoom={small ? undefined : ""} data-full={p.src} className="film-img h-full w-full cursor-zoom-in object-cover" />
              {!small && (p.tag || p.title) && (
                <figcaption className="absolute inset-x-0 bottom-0 translate-y-full bg-gradient-to-t from-black/85 to-transparent px-3 pt-8 pb-3 transition-transform duration-500 group-hover:translate-y-0">
                  {p.tag && <p className="text-[11px] text-paper/70">{p.tag}</p>}
                  <p className="font-display text-lg leading-tight">{p.title}</p>
                </figcaption>
              )}
            </div>
          </figure>
        ))}
      </div>
      <div className="film-holes h-7" />
    </div>
  );
}

