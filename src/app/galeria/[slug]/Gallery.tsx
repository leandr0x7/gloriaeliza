"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { brl, num, type AlbumStatus } from "@/lib/format";
import { reopenSelection, setSelected, submitSelection } from "./actions";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// GIF 1×1 transparente: é isto que o "Guardar imagem como" apanha.
const PIXEL = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const STUDIO = process.env.NEXT_PUBLIC_STUDIO_NAME ?? "Estúdio";

type Photo = { id: string; number: number; src: string; width: number; height: number; blur: string | null; selected: boolean };

type Props = {
  slug: string;
  clientName: string;
  included: number;
  extraPriceCents: number;
  status: AlbumStatus;
  justPaid: boolean;
  photos: Photo[];
  downloads: { id: string; url: string }[];
};

export default function Gallery({ slug, clientName, included, extraPriceCents, status, justPaid, photos, downloads }: Props) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const [selected, setSel] = useState(() => new Set(photos.filter((p) => p.selected).map((p) => p.id)));
  const [pending, setPending] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [onlySelected, setOnlySelected] = useState(false);
  const shield = useShield();

  const delivered = status === "selecionado" || status === "pago";
  const locked = status !== "aguardando_selecao";
  const count = selected.size;
  const extras = Math.max(0, count - included);
  const extraTotal = extras * extraPriceCents;
  const downloadUrl = new Map(downloads.map((d) => [d.id, d.url]));
  const visible = delivered || onlySelected ? photos.filter((p) => selected.has(p.id)) : photos;

  // ---------------------------------------------------------------- animações (skill gsap-react)
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".hero > *", { y: 24, autoAlpha: 0, duration: 1, stagger: 0.12, ease: "power3.out" });
        gsap.from(".bar", { yPercent: 120, duration: 0.8, delay: 0.4, ease: "power3.out" });
        gsap.set(".photo", { autoAlpha: 0, y: 40 });
        ScrollTrigger.batch(".photo", {
          start: "top 95%",
          once: true,
          // Em CSS columns a ordem do DOM é coluna a coluna; ordenar por posição revela linha a linha.
          onEnter: (els) => {
            const pos = (el: Element) => el.getBoundingClientRect();
            const sorted = els.sort((a, b) => pos(a).top - pos(b).top || pos(a).left - pos(b).left);
            gsap.to(sorted, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.06, ease: "power3.out", overwrite: true });
          },
        });
      });
    },
    { scope: root },
  );

  // Filtro muda a altura das colunas → recalcular os triggers.
  useEffect(() => ScrollTrigger.refresh(), [onlySelected]);

  useGSAP(
    () => {
      if (count) gsap.fromTo(counter.current, { scale: 1.35 }, { scale: 1, duration: 0.45, ease: "back.out(3)" });
    },
    { dependencies: [count], scope: root },
  );

  // ---------------------------------------------------------------- seleção
  async function toggle(id: string) {
    if (locked) return;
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
    const nums = photos.filter((p) => selected.has(p.id)).map((p) => num(p.number)).join(", ");
    if (!confirm(`Enviar sua seleção de ${count} fotos?\n\nNº ${nums}\n\nDepois de enviada, a seleção não pode mais ser alterada.`)) return;
    setBusy(true);
    setError("");
    try {
      if (extras === 0) {
        const res = await submitSelection(slug);
        if (!res.ok) throw new Error(res.error);
        return router.refresh();
      }
      const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
        body: JSON.stringify({ slug }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      if (body.url) window.location.href = body.url;
      else router.refresh();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Erro ao enviar a seleção.");
      setBusy(false);
    }
  }

  return (
    <div ref={root} className="protected min-h-dvh pb-40" onContextMenu={(e) => e.preventDefault()}>
      <header className="hero mx-auto max-w-6xl px-4 pt-16 pb-10 sm:px-8 sm:pt-24">
        <p className="text-xs tracking-[0.35em] text-muted uppercase">{STUDIO}</p>
        <h1 className="mt-4 font-display text-4xl font-light sm:text-6xl">Olá, {clientName}</h1>
        <p className="mt-4 max-w-xl text-muted">
          {delivered
            ? "Sua seleção foi enviada. Baixe as fotos em alta resolução abaixo."
            : `Seu pacote inclui ${included} fotos. Toque nas suas favoritas para selecioná-las — cada foto tem um número.`}
        </p>
        {!delivered && (
          <div className="mt-8 flex gap-2 text-sm" role="group" aria-label="Filtro">
            {[false, true].map((only) => (
              <button
                key={String(only)}
                onClick={() => setOnlySelected(only)}
                aria-pressed={onlySelected === only}
                className="rounded-full border border-line px-4 py-1.5 transition aria-pressed:border-fg aria-pressed:bg-fg aria-pressed:text-bg"
              >
                {only ? `Selecionadas (${count})` : `Todas (${photos.length})`}
              </button>
            ))}
          </div>
        )}
      </header>

      <main
        className={`mx-auto max-w-6xl columns-2 gap-3 px-4 transition-[filter] duration-200 sm:px-8 md:columns-3 lg:columns-4 ${shield ? "blur-2xl" : ""}`}
      >
        {visible.map((p) => {
          const sel = selected.has(p.id);
          const dl = downloadUrl.get(p.id);
          return (
            <div key={p.id} className="photo relative mb-3 break-inside-avoid">
              <button
                type="button"
                onClick={() => toggle(p.id)}
                disabled={locked}
                aria-pressed={sel}
                aria-label={`Foto nº ${num(p.number)}${sel ? ", selecionada" : ""}`}
                className="group relative block w-full overflow-hidden bg-surface outline-offset-4 disabled:cursor-default"
                style={{ aspectRatio: `${p.width} / ${p.height}` }}
              >
                {p.blur && (
                  <span aria-hidden className="absolute inset-0 scale-110 bg-cover blur-xl" style={{ backgroundImage: `url(${p.blur})` }} />
                )}
                {/* eslint-disable-next-line @next/next/no-img-element -- URL assinada do Supabase; preview já otimizado */}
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
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 transition-[opacity,transform] duration-700 group-hover:scale-[1.03] data-loaded:opacity-100"
                />
                <span aria-hidden className="pointer-events-none absolute top-3 left-3 z-10 rounded-full bg-black/55 px-2 py-0.5 font-mono text-[11px] text-white/90 backdrop-blur">
                  {num(p.number)}
                </span>
                {/* camada-isca por cima da foto */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PIXEL} alt="" draggable={false} className="absolute inset-0 h-full w-full" />
                <span
                  aria-hidden
                  className={`pointer-events-none absolute inset-0 ring-inset transition ${sel ? "bg-black/20 ring-2 ring-accent" : "ring-0"}`}
                />
                {!delivered && (
                  <span
                    aria-hidden
                    className={`pointer-events-none absolute top-3 right-3 grid size-7 place-items-center rounded-full border transition ${
                      sel ? "scale-100 border-accent bg-accent text-bg" : "border-white/70 bg-black/20 opacity-0 group-hover:opacity-100 max-sm:opacity-100"
                    }`}
                  >
                    {sel && <Check />}
                  </span>
                )}
              </button>
              {dl && (
                <a
                  href={dl}
                  className="absolute right-3 bottom-3 rounded-full bg-bg/80 px-3 py-1.5 text-xs backdrop-blur transition hover:bg-fg hover:text-bg"
                >
                  Baixar
                </a>
              )}
            </div>
          );
        })}
      </main>

      {shield && (
        <div className="pointer-events-none fixed inset-0 z-40 grid place-items-center text-sm tracking-widest text-muted uppercase">
          Conteúdo protegido
        </div>
      )}

      {error && (
        <div role="alert" className="fixed inset-x-4 top-4 z-50 mx-auto max-w-md rounded-md bg-red-950/90 px-4 py-3 text-sm text-red-100">
          {error}
          <button onClick={() => setError("")} className="float-right ml-4 opacity-70" aria-label="Fechar">
            ✕
          </button>
        </div>
      )}

      {/* ---------------------------------------------------------- painel fixo */}
      <div className="bar fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-8">
          <div aria-live="polite">
            {delivered ? (
              <p>
                Seleção enviada · <span className="text-muted">{count} fotos{status === "pago" && " · pagamento recebido"}</span>
              </p>
            ) : (
              <>
                <p className="text-lg">
                  <span ref={counter} className="inline-block font-display text-2xl text-accent tabular-nums">
                    {Math.min(count, included)}
                  </span>{" "}
                  de {included} fotos incluídas selecionadas
                </p>
                {count > 0 && (
                  <p className="max-w-[60vw] truncate text-xs text-muted">
                    Nº {photos.filter((p) => selected.has(p.id)).map((p) => num(p.number)).join(", ")}
                  </p>
                )}
                {extras > 0 && (
                  <p className="text-sm text-muted">
                    + {extras} {extras === 1 ? "foto extra" : "fotos extras"} × {brl(extraPriceCents)} ={" "}
                    <strong className="font-medium text-fg">+{brl(extraTotal)}</strong>
                  </p>
                )}
              </>
            )}
          </div>

          {status === "aguardando_selecao" && (
            <button
              onClick={finalize}
              disabled={!count || busy || pending > 0}
              className="rounded-full bg-fg px-6 py-3 text-sm font-medium text-bg transition hover:bg-accent disabled:opacity-40"
            >
              {busy ? "Processando…" : extras > 0 ? `Enviar e pagar ${brl(extraTotal)}` : "Enviar seleção"}
            </button>
          )}

          {status === "aguardando_pagamento" && (
            <div className="flex flex-wrap items-center gap-3 text-sm">
              {justPaid ? (
                <>
                  <span className="text-muted">Confirmando o pagamento…</span>
                  <button onClick={() => router.refresh()} className="rounded-full border border-line px-5 py-2.5">
                    Atualizar
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => reopenSelection(slug)} className="rounded-full border border-line px-5 py-2.5">
                    Alterar seleção
                  </button>
                  <button onClick={finalize} disabled={busy} className="rounded-full bg-fg px-5 py-2.5 font-medium text-bg disabled:opacity-40">
                    {busy ? "Processando…" : `Pagar ${brl(extraTotal)}`}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Dissuasão, não segurança: o SO tem sempre a última palavra sobre capturas de ecrã.
// A proteção real é a marca de água gravada + resolução reduzida das prévias.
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
        (e.metaKey && e.shiftKey) || // Cmd+Shift+3/4/5 (macOS) — escurece antes do número
        (mod && ["s", "p", "u"].includes(k)) || // guardar, imprimir, ver código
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

const Check = () => (
  <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.2">
    <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
