"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Download } from "lucide-react";
import { brl, num, type AlbumStatus } from "@/lib/format";
import Lightbox from "../../Lightbox";
import { reopenSelection, setSelected, submitSelection } from "./actions";

// GIF 1×1 transparente: é isto que o "Salvar imagem como" apanha.
const PIXEL = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const STUDIO = "Glória Eliza";
const CONTACT = "https://ig.me/m/gloriaelizaphoto";
// Pagamento online das extras (Edge Function + Stripe) só com a chave ligada; sem ela, a fotógrafa combina e marca no painel.
const STRIPE = process.env.NEXT_PUBLIC_CHECKOUT === "stripe";

type Photo = { id: string; number: number; src: string; width: number; height: number; blur: string | null; selected: boolean };

type Props = {
  slug: string;
  clientName: string;
  included: number;
  extraPriceCents: number;
  status: AlbumStatus;
  delivered: boolean;
  justPaid: boolean;
  photos: Photo[];
  downloads: { id: string; url: string }[];
};

export default function Gallery({ slug, clientName, included, extraPriceCents, status, delivered, justPaid, photos, downloads }: Props) {
  const router = useRouter();
  const [selected, setSel] = useState(() => new Set(photos.filter((p) => p.selected).map((p) => p.id)));
  const [pending, setPending] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [onlySelected, setOnlySelected] = useState(false);
  const [zoomed, setZoomed] = useState<number | null>(null);
  const shield = useShield();

  const open = status === "aguardando_selecao";
  const count = selected.size;
  const extras = Math.max(0, count - included);
  const extraTotal = extras * extraPriceCents;
  const downloadUrl = new Map(downloads.map((d) => [d.id, d.url]));
  const visible = !open || onlySelected ? photos.filter((p) => selected.has(p.id)) : photos;
  const chosenNumbers = photos.filter((p) => selected.has(p.id)).map((p) => num(p.number)).join(", ");
  const firstName = clientName.split(" ")[0];

  async function toggle(id: string) {
    if (!open) return;
    const next = !selected.has(id);
    const flip = (on: boolean) =>
      setSel((s) => {
        const n = new Set(s);
        if (on) n.add(id);
        else n.delete(id);
        return n;
      });
    flip(next); // otimista
    setPending((n) => n + 1);
    const res = await setSelected(slug, id, next).catch(() => ({ ok: false }));
    setPending((n) => n - 1);
    if (!res.ok) {
      flip(!next);
      setError("Não foi possível salvar. Verifique sua conexão e tente novamente.");
    }
  }

  async function finalize() {
    const extra = extras ? `\n\n${extras} além do pacote: +${brl(extraTotal)}` : "";
    if (!confirm(`Enviar sua seleção de ${count} fotos?\n\nNº ${chosenNumbers}${extra}`)) return;
    setBusy(true);
    setError("");
    try {
      if (STRIPE && extras) {
        const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/checkout`, {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
          body: JSON.stringify({ slug }),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error);
        window.location.href = body.url;
        return;
      }
      const res = await submitSelection(slug);
      if (!res.ok) throw new Error(res.error);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Não foi possível enviar a seleção. Tente novamente.");
    }
    setBusy(false);
  }

  const intro = delivered
    ? "Suas fotos estão prontas. Toque em Baixar em cada uma para salvar em alta qualidade."
    : status === "aguardando_pagamento"
      ? `Recebi sua seleção. ${extras === 1 ? "Uma foto ficou" : `${extras} fotos ficaram`} além do pacote (${brl(extraTotal)}). Vamos combinar o pagamento para eu começar a editar?`
      : !open
        ? "Recebi sua seleção! Agora vou tratar cada foto com carinho. Você recebe um aviso em até 10 dias úteis, e o download aparece aqui nesta mesma página."
        : `Seu pacote inclui ${included} fotos. Toque numa foto para ver em tela cheia e marque o círculo nas que você quer.`;

  const current = zoomed === null ? null : visible[Math.min(zoomed, visible.length - 1)];

  return (
    <div className={`paper protected min-h-dvh pb-44 text-slate-ink ${shield ? "shielded" : ""}`} onContextMenu={(e) => e.preventDefault()}>
      <header className="mx-auto max-w-[90rem] px-5 pt-8 pb-10 sm:px-10">
        <p className="font-display text-xl">{STUDIO}</p>
        <h1 className="mt-14 font-display text-[clamp(3rem,9vw,7rem)] leading-[0.98]">Olá, {firstName}</h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-deep">{intro}</p>
        {open && (
          <div className="mt-8 flex gap-6 text-sm" role="group" aria-label="Filtrar fotos">
            {[false, true].map((only) => (
              <button
                key={String(only)}
                onClick={() => setOnlySelected(only)}
                aria-pressed={onlySelected === only}
                className="border-b border-transparent pb-1 text-slate-deep/70 aria-pressed:border-slate-ink aria-pressed:text-slate-ink"
              >
                {only ? `Selecionadas (${count})` : `Todas (${photos.length})`}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="mx-auto max-w-[90rem] columns-2 gap-3 px-5 sm:px-10 md:columns-3 md:gap-4 xl:columns-4">
        {visible.map((p, i) => {
          const sel = selected.has(p.id);
          const dl = downloadUrl.get(p.id);
          return (
            <div key={p.id} className="relative mb-3 break-inside-avoid md:mb-4">
              <div className="relative overflow-hidden bg-paper-2" style={{ aspectRatio: `${p.width} / ${p.height}` }}>
                {p.blur && <span aria-hidden className="absolute inset-0 scale-110 bg-cover blur-xl" style={{ backgroundImage: `url(${p.blur})` }} />}
                {/* eslint-disable-next-line @next/next/no-img-element -- URL assinada do Supabase; prévia já otimizada */}
                <img
                  src={p.src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  ref={(el) => {
                    if (el?.complete) el.dataset.loaded = "";
                  }}
                  onLoad={(e) => (e.currentTarget.dataset.loaded = "")}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-700 data-loaded:opacity-100"
                />
                {/* a camada por cima da foto é um pixel transparente: abre a foto em tela cheia */}
                <button type="button" onClick={() => setZoomed(i)} aria-label={`Ver a foto número ${num(p.number)} em tela cheia`} className="absolute inset-0 cursor-zoom-in">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={PIXEL} alt="" draggable={false} className="h-full w-full" />
                </button>
                <span aria-hidden className={`pointer-events-none absolute inset-0 transition-shadow ${sel && open ? "shadow-[inset_0_0_0_3px_var(--color-paper),inset_0_0_0_5px_var(--color-slate-ink)]" : ""}`} />
                <span className="pointer-events-none absolute bottom-2 left-2 bg-slate-ink/70 px-1.5 py-0.5 text-[11px] text-paper tabular-nums">{num(p.number)}</span>
                {open && (
                  <button type="button" onClick={() => toggle(p.id)} aria-pressed={sel} aria-label={`${sel ? "Desmarcar" : "Selecionar"} a foto número ${num(p.number)}`} className="absolute top-0 right-0 grid size-12 place-items-center">
                    <span className={`grid size-7 place-items-center rounded-full border-2 transition-colors ${sel ? "border-paper bg-slate-ink text-paper" : "border-white bg-black/25 text-transparent"}`}>
                      <Check className="size-4" strokeWidth={2.5} />
                    </span>
                  </button>
                )}
              </div>
              {dl && (
                <a href={dl} className="mt-2 flex items-center gap-2 text-sm text-slate-ink underline-offset-4 hover:underline">
                  <Download className="size-4" strokeWidth={1.5} /> Baixar
                </a>
              )}
            </div>
          );
        })}
      </main>

      {open && !visible.length && <p className="px-5 text-slate-deep sm:px-10">Nenhuma foto selecionada ainda.</p>}

      {current && zoomed !== null && (
        <Lightbox
          shots={visible.map((p) => ({ src: p.src, alt: `Foto número ${num(p.number)}` }))}
          index={Math.min(zoomed, visible.length - 1)}
          onIndex={setZoomed}
          onClose={() => setZoomed(null)}
        >
          <span className="tabular-nums">Nº {num(current.number)}</span>
          {open && (
            <button type="button" onClick={() => toggle(current.id)} aria-pressed={selected.has(current.id)}
              className={`flex items-center gap-2 border px-5 py-3 transition-colors ${selected.has(current.id) ? "border-paper bg-paper text-slate-ink" : "border-paper/60 hover:border-paper"}`}>
              <Check className="size-4" strokeWidth={2} /> {selected.has(current.id) ? "Selecionada" : "Selecionar"}
            </button>
          )}
        </Lightbox>
      )}

      {error && (
        <div role="alert" className="fixed inset-x-4 top-4 z-50 mx-auto flex max-w-md items-start justify-between gap-4 bg-slate-ink px-4 py-3 text-sm text-paper">
          {error}
          <button onClick={() => setError("")} className="underline underline-offset-2">Fechar</button>
        </div>
      )}

      {/* ---------------------------------------------------------- barra fixa */}
      {!delivered && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-ink/15 bg-paper/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-10">
            <div aria-live="polite" className="min-w-0">
              <p className="text-lg leading-snug">
                <span className="font-display text-2xl tabular-nums">{Math.min(count, included)}</span> de {included} fotos incluídas
              </p>
              {extras > 0 && <p className="text-sm text-slate-deep">+ {extras} {extras === 1 ? "foto extra" : "fotos extras"} × {brl(extraPriceCents)} = <strong className="font-medium text-slate-ink">{brl(extraTotal)}</strong></p>}
              {count > 0 && <p className="max-w-[70vw] truncate text-xs text-slate-deep/70">Nº {chosenNumbers}</p>}
            </div>

            {open && (
              <button onClick={finalize} disabled={!count || busy || pending > 0} className="btn max-sm:w-full">
                {busy ? "Enviando…" : extras > 0 && STRIPE ? `Enviar e pagar ${brl(extraTotal)}` : "Enviar minha seleção"}
              </button>
            )}

            {status === "aguardando_pagamento" && (
              <div className="flex flex-wrap items-center gap-3 max-sm:w-full">
                {justPaid ? (
                  <button onClick={() => router.refresh()} className="btn-ghost">Confirmando o pagamento… atualizar</button>
                ) : (
                  <>
                    <button onClick={() => reopenSelection(slug)} className="btn-ghost max-sm:flex-1">Alterar seleção</button>
                    {STRIPE
                      ? <button onClick={finalize} disabled={busy} className="btn max-sm:flex-1">{busy ? "Processando…" : `Pagar ${brl(extraTotal)}`}</button>
                      : <a href={CONTACT} target="_blank" rel="noreferrer" className="btn max-sm:flex-1">Combinar pagamento</a>}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Dissuasão, não segurança: o sistema operacional tem sempre a última palavra sobre capturas de tela.
// A proteção real é a marca d'água gravada + resolução reduzida das prévias.
function useShield() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const flash = () => {
      setOn(true);
      clearTimeout(t);
      t = setTimeout(() => setOn(false), 1500);
    };
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if (k === "printscreen") {
        navigator.clipboard?.writeText("").catch(() => {}); // Windows: PrintScreen só dispara keyup
        flash();
      } else if (
        (e.metaKey && e.shiftKey) || // Cmd+Shift+3/4/5 (macOS): desfoca antes do número
        (mod && ["s", "p", "u"].includes(k)) || // salvar, imprimir, ver código
        (mod && e.shiftKey && ["i", "c", "j"].includes(k)) ||
        k === "f12"
      ) {
        e.preventDefault();
        flash();
      }
    };
    const blur = () => setOn(true); // Win+Shift+S / ferramentas de recorte roubam o foco
    const focus = () => setOn(false);
    const stop = (e: Event) => e.preventDefault();
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("blur", blur);
    window.addEventListener("focus", focus);
    document.addEventListener("dragstart", stop);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", blur);
      window.removeEventListener("focus", focus);
      document.removeEventListener("dragstart", stop);
    };
  }, []);
  return on;
}
