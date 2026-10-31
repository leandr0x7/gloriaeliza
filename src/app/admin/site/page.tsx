"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase-browser";
import { makeSiteImage, type WatermarkMode } from "@/lib/preview";

type Section = "momentos" | "favoritos" | "destaques" | "filme";
type SitePhoto = { id: string; section: Section; storage_path: string; tag: string; title: string; description: string; watermark: WatermarkMode; sort: number };

const SECTIONS: { id: Section; name: string; hint: string }[] = [
  { id: "momentos", name: "Momentos que capturei", hint: "Os cartões logo abaixo do topo do site. Ideal: 5 fotos verticais. Etiqueta = categoria (ex.: Pré-wedding)." },
  { id: "favoritos", name: "Meus momentos favoritos", hint: "A galeria horizontal. Ideal: 6 a 10 fotos verticais, com título e uma frase curta." },
  { id: "destaques", name: "Ensaios em destaque", hint: "O carrossel 3D. Ideal: 7 a 12 fotos verticais. Título e etiqueta aparecem embaixo da foto central." },
  { id: "filme", name: "Rolo de filme", hint: "As fotos que passam no rolo de filme animado. Quanto mais, melhor (8 a 20). O título aparece quando o visitante passa o mouse." },
];
const MARKS: { id: WatermarkMode; name: string; hint: string }[] = [
  { id: "discreta", name: "Assinatura discreta", hint: "© no canto, elegante" },
  { id: "mosaico", name: "Proteção total", hint: "texto repetido na foto toda" },
  { id: "none", name: "Sem marca d'água", hint: "foto limpa" },
];
const SIGN = process.env.NEXT_PUBLIC_STUDIO_NAME ?? "Glória Eliza";
const publicUrl = (path: string) => supabase.storage.from("site").getPublicUrl(path).data.publicUrl;

export default function SiteAdmin() {
  const [section, setSection] = useState<Section>("momentos");
  const [items, setItems] = useState<SitePhoto[]>([]);

  const load = useCallback(async () => {
    const { data } = await supabase.from("site_photos").select("*").order("sort").order("created_at");
    setItems((data as SitePhoto[]) ?? []);
  }, []);
  useEffect(() => {
    load(); // eslint-disable-line react-hooks/set-state-in-effect -- setState só roda depois do await
  }, [load]);

  const list = items.filter((i) => i.section === section);
  const info = SECTIONS.find((s) => s.id === section)!;

  async function move(i: number, dir: -1 | 1) {
    const a = list[i], b = list[i + dir];
    if (!b) return;
    // reescreve a ordem da seção inteira: simples e sem colisões
    const order = [...list];
    [order[i], order[i + dir]] = [b, a];
    await Promise.all(order.map((p, idx) => supabase.from("site_photos").update({ sort: idx }).eq("id", p.id)));
    load();
  }

  async function remove(p: SitePhoto) {
    if (!confirm(`Remover "${p.title || "esta foto"}" do site?`)) return;
    await supabase.storage.from("site").remove([p.storage_path]);
    await supabase.from("site_photos").delete().eq("id", p.id);
    load();
  }

  return (
    <div className="flex flex-col gap-10">
      <header>
        <h1 className="font-display text-4xl font-light">Fotos do site</h1>
        <p className="mt-2 text-muted">O que você publicar aqui aparece no portfólio público. Enquanto uma seção estiver vazia, o site mostra as fotos de exemplo.</p>
      </header>

      <div className="flex flex-wrap gap-2" role="tablist">
        {SECTIONS.map((s) => (
          <button key={s.id} role="tab" aria-selected={section === s.id} onClick={() => setSection(s.id)}
            className="rounded-full border border-line px-4 py-2 text-sm aria-selected:border-fg aria-selected:bg-fg aria-selected:text-bg">
            {s.name} ({items.filter((i) => i.section === s.id).length})
          </button>
        ))}
      </div>
      <p className="-mt-6 text-sm text-muted">{info.hint}</p>

      <Uploader section={section} nextSort={list.length} onDone={load} />

      <ul className="grid gap-4 md:grid-cols-2">
        {list.map((p, i) => (
          <PhotoRow key={p.id} p={p} first={i === 0} last={i === list.length - 1} onMove={(d) => move(i, d)} onRemove={() => remove(p)} onSaved={load} />
        ))}
        {list.length === 0 && <li className="text-sm text-muted">Nenhuma foto publicada nesta seção ainda.</li>}
      </ul>
    </div>
  );
}

function Uploader({ section, nextSort, onDone }: { section: Section; nextSort: number; onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [mark, setMark] = useState<WatermarkMode>("discreta");
  const [processed, setProcessed] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Reprocessa a prévia sempre que a foto ou o tipo de marca muda: a dona vê exatamente o que vai para o site.
  useEffect(() => {
    if (!file) return;
    let url = "";
    let alive = true;
    makeSiteImage(file, mark, SIGN).then((blob) => {
      if (!alive) return;
      url = URL.createObjectURL(blob);
      setProcessed({ blob, url });
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file, mark]);

  async function publish(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!processed) return;
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy(true);
    const { data: auth } = await supabase.auth.getUser();
    const path = `${auth.user!.id}/${crypto.randomUUID()}.jpg`;
    const up = await supabase.storage.from("site").upload(path, processed.blob, { contentType: "image/jpeg" });
    const { error } = up.error
      ? up
      : await supabase.from("site_photos").insert({
          section,
          storage_path: path,
          tag: String(f.get("tag")).trim(),
          title: String(f.get("title")).trim(),
          description: String(f.get("description")).trim(),
          watermark: mark,
          sort: nextSort,
        });
    setBusy(false);
    if (error) return alert(error.message);
    form.reset();
    setFile(null);
    setProcessed(null);
    onDone();
  }

  return (
    <form onSubmit={publish} className="grid gap-6 rounded-lg border border-line p-5 md:grid-cols-[260px_1fr]">
      <label className="relative grid aspect-[4/5] cursor-pointer place-items-center overflow-hidden rounded-md border border-dashed border-line text-center text-sm text-muted transition hover:border-fg">
        {processed && file ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={processed.url} alt="Prévia de como a foto vai aparecer" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <span className="px-4">Clique para escolher uma foto<br /><span className="text-xs">JPG ou PNG, de preferência vertical</span></span>
        )}
        <input type="file" accept="image/*" className="sr-only" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>

      <div className="flex flex-col gap-3">
        <fieldset>
          <legend className="label mb-2">Marca d&apos;água</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {MARKS.map((m) => (
              <label key={m.id} className="flex cursor-pointer flex-col rounded-md border border-line p-3 text-sm has-checked:border-accent has-checked:bg-accent/10">
                <input type="radio" name="mark" value={m.id} checked={mark === m.id} onChange={() => setMark(m.id)} className="sr-only" />
                {m.name}
                <span className="text-xs text-muted">{m.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="label">Etiqueta (categoria)<input name="tag" maxLength={40} placeholder="Ex.: Pré-wedding" className="field" /></label>
          <label className="label">Título<input name="title" maxLength={80} required placeholder="Ex.: Pé na areia" className="field" /></label>
        </div>
        <label className="label">Descrição (aparece na galeria de favoritos)<textarea name="description" maxLength={240} rows={2} placeholder="Uma frase curta sobre o momento" className="field" /></label>
        <button disabled={!processed || busy} className="btn self-start">{busy ? "Publicando…" : "Publicar no site"}</button>
      </div>
    </form>
  );
}

function PhotoRow({ p, first, last, onMove, onRemove, onSaved }: { p: SitePhoto; first: boolean; last: boolean; onMove: (d: -1 | 1) => void; onRemove: () => void; onSaved: () => void }) {
  const [saved, setSaved] = useState(false);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase
      .from("site_photos")
      .update({ tag: String(f.get("tag")).trim(), title: String(f.get("title")).trim(), description: String(f.get("description")).trim() })
      .eq("id", p.id);
    if (error) return alert(error.message);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
    onSaved();
  }

  return (
    <li className="flex gap-4 rounded-lg border border-line p-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={publicUrl(p.storage_path)} alt={p.title} className="aspect-[4/5] w-28 shrink-0 rounded object-cover" />
      <form onSubmit={save} className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="grid grid-cols-2 gap-2">
          <input name="tag" defaultValue={p.tag} maxLength={40} placeholder="Etiqueta" aria-label="Etiqueta" className="field mt-0 text-sm" />
          <input name="title" defaultValue={p.title} maxLength={80} placeholder="Título" aria-label="Título" className="field mt-0 text-sm" />
        </div>
        <textarea name="description" defaultValue={p.description} maxLength={240} rows={2} placeholder="Descrição" aria-label="Descrição" className="field mt-0 text-sm" />
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button className="btn-ghost px-4 py-1.5">{saved ? "Salvo ✓" : "Salvar"}</button>
          <button type="button" onClick={() => onMove(-1)} disabled={first} aria-label="Mover para cima" className="btn-ghost px-3 py-1.5">↑</button>
          <button type="button" onClick={() => onMove(1)} disabled={last} aria-label="Mover para baixo" className="btn-ghost px-3 py-1.5">↓</button>
          <button type="button" onClick={onRemove} className="ml-auto text-red-400 hover:underline">Remover</button>
          <span className="w-full text-xs text-muted">Marca d&apos;água: {MARKS.find((m) => m.id === p.watermark)?.name}</span>
        </div>
      </form>
    </li>
  );
}
