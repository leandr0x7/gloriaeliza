"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Trash2, Upload } from "lucide-react";
import { supabase } from "@/lib/supabase-browser";
import { makeSiteImage, type WatermarkMode } from "@/lib/preview";
import { PHOTO_CATEGORIES } from "@/lib/format";

type Section = "momentos" | "destaques" | "favoritos" | "filme" | "historia" | "album" | "servicos";
type SitePhoto = { id: string; section: Section; storage_path: string; tag: string; title: string; description: string; watermark: WatermarkMode; sort: number };

// describe = tem frase; category = usa categoria; price = tem preço (guardado em tag); single = seção de uma foto só (troca, não adiciona).
const SECTIONS: { id: Section; name: string; hint: string; describe?: boolean; category?: boolean; price?: boolean; single?: boolean; titleLabel?: string; describeLabel?: string }[] = [
  { id: "momentos", name: "Momentos que capturei", category: true, hint: "As fotos no início do site. No computador aparecem as 9 primeiras; no celular, as 5 primeiras." },
  { id: "destaques", name: "Ensaios em destaque", category: true, hint: "O carrossel. A categoria e o título aparecem embaixo da foto da frente." },
  { id: "favoritos", name: "Por trás das lentes", describe: true, hint: "A galeria que passa de lado depois da câmera, com título e uma frase curta." },
  { id: "filme", name: "Cada clique (rolo de filme)", category: true, hint: "As fotos que passam no filme. O título aparece quando o visitante passa o mouse." },
  { id: "historia", name: "Histórias que merecem ser lembradas", single: true, titleLabel: "Frase sobre a foto", hint: "A foto que se expande até ocupar a tela inteira, com a frase por cima." },
  { id: "album", name: "Álbum", category: true, hint: "A página com todas as fotos. A categoria vira o filtro que o visitante usa." },
  { id: "servicos", name: "Pacotes e preços", describe: true, price: true, titleLabel: "Nome do pacote", describeLabel: "O que inclui", hint: "Nome, preço, texto e imagem de cada pacote em Serviços e valores. As alterações salvam sozinhas. Para criar um pacote, envie uma imagem e preencha o nome: sem nome ele não aparece no site. As setas mudam a ordem." },
];
const MARKS: { id: WatermarkMode; name: string }[] = [
  { id: "discreta", name: "Assinatura no canto" },
  { id: "mosaico", name: "Repetida na foto toda" },
  { id: "none", name: "Sem marca d'água" },
];
const SIGN = process.env.NEXT_PUBLIC_STUDIO_NAME ?? "Glória Eliza";
// Caminho com "/" = foto que veio junto com o site; o resto está no bucket.
const isLocal = (path: string) => path.startsWith("/");
const urlOf = (path: string) => (isLocal(path) ? path : supabase.storage.from("site").getPublicUrl(path).data.publicUrl);

export default function FotosDoSite() {
  const [section, setSection] = useState<Section>("momentos");
  const [items, setItems] = useState<SitePhoto[]>([]);
  const [notice, setNotice] = useState("");
  const [mark, setMark] = useState<WatermarkMode>("discreta");

  const load = useCallback(async () => {
    const { data } = await supabase.from("site_photos").select("*").order("sort").order("created_at");
    setItems((data as SitePhoto[]) ?? []);
  }, []);
  useEffect(() => {
    load(); // eslint-disable-line react-hooks/set-state-in-effect -- setState só roda depois do await
  }, [load]);

  const list = items.filter((i) => i.section === section);
  const info = SECTIONS.find((s) => s.id === section)!;
  // ponytail: categoria nova vive nas próprias fotos; sem nenhuma foto usando, some da lista. Tabela própria se ela quiser mantê-las vazias.
  const categories = [...new Set([...PHOTO_CATEGORIES, ...items.map((i) => i.tag).filter(Boolean)])];

  async function move(i: number, dir: -1 | 1) {
    if (!list[i + dir]) return;
    const order = [...list];
    [order[i], order[i + dir]] = [order[i + dir], order[i]];
    setItems((all) => [...all.filter((x) => x.section !== section), ...order]); // resposta imediata
    await Promise.all(order.map((p, idx) => supabase.from("site_photos").update({ sort: idx }).eq("id", p.id)));
  }

  async function remove(p: SitePhoto) {
    // Essas seções têm animações que dependem de ter fotos; só o álbum pode ficar vazio.
    if (section !== "album" && list.length === 1) return setNotice(info.single ? "Esta seção usa uma foto só: em vez de remover, use Trocar foto." : "Esta é a última foto da seção. Adicione outra antes de remover esta.");
    if (!confirm("Remover esta foto do site?")) return;
    setNotice("");
    await deleteFile(p);
    await supabase.from("site_photos").delete().eq("id", p.id);
    load();
  }

  // O mesmo arquivo pode estar em outra seção: só apaga do bucket se esta for a última referência.
  async function deleteFile(p: SitePhoto) {
    if (isLocal(p.storage_path) || items.some((x) => x.storage_path === p.storage_path && x.id !== p.id)) return;
    await supabase.storage.from("site").remove([p.storage_path]);
  }

  // Troca só a imagem: título, categoria e posição continuam.
  async function replace(p: SitePhoto, file: File) {
    setNotice("");
    try {
      const { data: auth } = await supabase.auth.getUser();
      const { blob, width, height } = await makeSiteImage(file, mark, SIGN);
      const path = `${auth.user!.id}/${crypto.randomUUID()}.jpg`;
      const up = await supabase.storage.from("site").upload(path, blob, { contentType: "image/jpeg" });
      if (up.error) throw up.error;
      const { error } = await supabase.from("site_photos").update({ storage_path: path, watermark: mark, width, height }).eq("id", p.id);
      if (error) throw error;
      await deleteFile(p);
      await load();
    } catch {
      setNotice("Não foi possível trocar a foto. Use JPEG ou PNG de até 50 MB (HEIC e RAW não abrem no navegador).");
    }
  }

  return (
    <div>
      <h1 className="font-display text-[clamp(3rem,7vw,5.5rem)] leading-none">Fotos do site</h1>

      <div className="mt-8 flex gap-6 overflow-x-auto border-b border-slate-ink/15 text-sm [scrollbar-width:none]" role="tablist">
        {SECTIONS.map((s) => (
          <button key={s.id} role="tab" aria-selected={section === s.id} onClick={() => (setSection(s.id), setNotice(""))}
            className="-mb-px border-b shrink-0 border-transparent pb-3 text-slate-deep/80 aria-selected:border-slate-ink aria-selected:text-slate-ink">
            {s.name} <span className="tabular-nums opacity-60">{items.filter((i) => i.section === s.id).length}</span>
          </button>
        ))}
      </div>
      <p className="mt-4 max-w-2xl text-slate-deep">{info.hint}</p>

      <fieldset className="mt-6">
        <legend className="label mb-2">Marca d&apos;água nas próximas fotos que você enviar ou trocar</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {MARKS.map((m) => (
            <label key={m.id} className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="mark" checked={mark === m.id} onChange={() => setMark(m.id)} className="accent-slate-ink" />
              {m.name}
            </label>
          ))}
        </div>
      </fieldset>

      {!(info.single && list.length > 0) && <Uploader key={section} section={section} nextSort={Math.max(-1, ...list.map((p) => p.sort)) + 1} mark={mark} category={!!info.category} categories={categories} onDone={load} />}

      {notice && <p role="status" className="mt-6">{notice}</p>}

      <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-5">
        {list.map((p, i) => (
          <PhotoCard key={p.id} p={p} info={info} categories={categories} onTagged={load} first={i === 0} last={i === list.length - 1} onMove={(d) => move(i, d)} onRemove={() => remove(p)} onReplace={(file) => replace(p, file)} />
        ))}
      </ul>
      {!list.length && <p className="mt-10 text-lg text-slate-deep">Nenhuma foto aqui ainda. Envie as primeiras acima.</p>}
    </div>
  );
}

const NEW_CATEGORY = "__nova";

// Lista de categorias de trabalho. Se a foto tiver uma categoria fora da lista, ela continua aparecendo.
function CategorySelect({ value, categories, onChange, className = "" }: { value: string; categories: string[]; onChange: (v: string) => void; className?: string }) {
  const options = value && !categories.includes(value) ? [value, ...categories] : categories;
  function pick(v: string) {
    if (v !== NEW_CATEGORY) return onChange(v);
    const name = prompt("Nome da nova categoria")?.trim().slice(0, 40);
    if (name) onChange(categories.find((c) => c.toLowerCase() === name.toLowerCase()) ?? name);
  }
  return (
    <select value={value} onChange={(e) => pick(e.target.value)} aria-label="Categoria" className={`field cursor-pointer ${className}`}>
      <option value="">Escolher categoria</option>
      {options.map((c) => <option key={c} value={c}>{c}</option>)}
      <option value={NEW_CATEGORY}>+ Nova categoria…</option>
    </select>
  );
}

function Uploader({ section, nextSort, mark, category, categories, onDone }: { section: Section; nextSort: number; mark: WatermarkMode; category: boolean; categories: string[]; onDone: () => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [tag, setTag] = useState("");
  const [preview, setPreview] = useState("");
  const [progress, setProgress] = useState<{ done: number; failed: number } | null>(null);

  const pick = (list: FileList | File[]) => (setProgress(null), setFiles)([...list].filter((f) => f.type.startsWith("image/")));

  // Mostra a primeira foto com a marca escolhida: é exatamente o que vai para o site.
  const first = files[0];
  useEffect(() => {
    if (!first) return;
    let url = "";
    let alive = true;
    makeSiteImage(first, mark, SIGN).then(({ blob }) => {
      if (!alive) return;
      url = URL.createObjectURL(blob);
      setPreview(url);
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [first, mark]);

  async function publish() {
    const { data: auth } = await supabase.auth.getUser();
    const p = { done: 0, failed: 0 };
    setProgress({ ...p });
    for (const [i, file] of files.entries()) {
      try {
        const { blob, width, height } = await makeSiteImage(file, mark, SIGN);
        const path = `${auth.user!.id}/${crypto.randomUUID()}.jpg`;
        const up = await supabase.storage.from("site").upload(path, blob, { contentType: "image/jpeg" });
        if (up.error) throw up.error;
        const { error } = await supabase.from("site_photos").insert({ section, storage_path: path, tag, watermark: mark, sort: nextSort + i, width, height });
        if (error) throw error;
      } catch {
        p.failed++;
      }
      p.done++;
      setProgress({ ...p });
    }
    setFiles([]);
    setPreview("");
    setTag("");
    onDone();
  }

  const running = progress && progress.done < files.length;

  if (!files.length) {
    return (
      <>
        <label
          className="mt-6 flex cursor-pointer items-center justify-center gap-3 border border-dashed border-slate-ink/40 px-6 py-10 text-center transition-colors hover:border-slate-ink"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            pick(e.dataTransfer.files);
          }}
        >
          <Upload className="size-5 shrink-0" strokeWidth={1.25} />
          <span>Arraste as fotos aqui ou clique para escolher. Pode ser várias de uma vez.</span>
          <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => e.target.files && pick(e.target.files)} />
        </label>
        {progress && progress.failed > 0 && <p role="alert" className="mt-3 text-sm">{progress.failed} {progress.failed === 1 ? "foto não foi enviada" : "fotos não foram enviadas"}. Use JPEG ou PNG de até 50 MB (HEIC e RAW não abrem no navegador).</p>}
      </>
    );
  }

  return (
    <div className="mt-6 grid gap-8 border border-slate-ink/25 p-5 sm:grid-cols-[200px_1fr] sm:p-6">
      <div className="relative aspect-[4/5] bg-paper-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {preview && <img src={preview} alt="Prévia de como a foto vai ficar" className="h-full w-full object-cover" />}
        {files.length > 1 && <span className="absolute bottom-2 left-2 bg-slate-ink/75 px-2 py-0.5 text-xs text-paper">+ {files.length - 1} {files.length === 2 ? "foto" : "fotos"}</span>}
      </div>
      <div className="flex flex-col gap-6">
        {category && (
          <div className="label max-w-xs">
            Categoria {files.length > 1 && "(vale para todas)"}
            <CategorySelect value={tag} categories={categories} onChange={setTag} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={publish} disabled={!!running} className="btn">
            {running ? `Publicando ${progress.done + 1} de ${files.length}…` : `Publicar ${files.length === 1 ? "foto" : `${files.length} fotos`}`}
          </button>
          <button onClick={() => (setFiles([]), setPreview(""))} disabled={!!running} className="btn-ghost">Cancelar</button>
        </div>
      </div>
    </div>
  );
}

// Campos salvam sozinhos ao sair deles: sem botão de salvar.
function PhotoCard({ p, info, categories, onTagged, first, last, onMove, onRemove, onReplace }: { p: SitePhoto; info: (typeof SECTIONS)[number]; categories: string[]; onTagged: () => void; first: boolean; last: boolean; onMove: (d: -1 | 1) => void; onRemove: () => void; onReplace: (file: File) => Promise<void> }) {
  const [saved, setSaved] = useState(false);
  const [tag, setTag] = useState(p.tag);
  const [replacing, setReplacing] = useState(false);

  async function saveTag(value: string) {
    setTag(value);
    const { error } = await supabase.from("site_photos").update({ tag: value }).eq("id", p.id);
    if (error) return setTag(p.tag);
    onTagged();
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  async function save(field: "title" | "description" | "tag", el: HTMLInputElement | HTMLTextAreaElement) {
    const value = el.value.trim();
    if (value === el.defaultValue) return;
    const { error } = await supabase.from("site_photos").update({ [field]: value }).eq("id", p.id);
    if (error) return;
    el.defaultValue = value;
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  return (
    <li>
      <div className="group relative aspect-[4/5] overflow-hidden bg-paper-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={urlOf(p.storage_path)} alt={p.title} loading="lazy" className="h-full w-full object-cover" />
        <div className="absolute inset-x-0 top-0 flex justify-between bg-gradient-to-b from-slate-ink/50 to-transparent text-paper">
          <span className="flex">
            <button onClick={() => onMove(-1)} disabled={first} aria-label="Mover para antes" className="grid size-10 place-items-center disabled:opacity-30"><ChevronLeft className="size-5" strokeWidth={1.5} /></button>
            <button onClick={() => onMove(1)} disabled={last} aria-label="Mover para depois" className="grid size-10 place-items-center disabled:opacity-30"><ChevronRight className="size-5" strokeWidth={1.5} /></button>
          </span>
          <button onClick={onRemove} aria-label="Remover foto" className="grid size-10 place-items-center"><Trash2 className="size-4" strokeWidth={1.5} /></button>
        </div>
      </div>
      <label className="mt-2 inline-block cursor-pointer text-sm underline underline-offset-4">
        {replacing ? "Trocando…" : "Trocar foto"}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={replacing}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setReplacing(true);
            await onReplace(file);
            setReplacing(false);
            e.target.value = "";
          }}
        />
      </label>
      <input defaultValue={p.title} onBlur={(e) => save("title", e.target)} maxLength={80} placeholder={info.titleLabel ?? "Título"} aria-label={info.titleLabel ?? "Título"} className="field mt-1 font-display text-lg" />
      {info.price && <input defaultValue={p.tag} onBlur={(e) => save("tag", e.target)} maxLength={40} placeholder="Preço, ex.: R$ 300" aria-label="Preço" className="field mt-1" />}
      {info.category && <CategorySelect value={tag} categories={categories} onChange={saveTag} className="text-sm" />}
      {info.describe && <textarea defaultValue={p.description} onBlur={(e) => save("description", e.target)} maxLength={240} rows={info.price ? 5 : 2} placeholder={info.describeLabel ?? "Frase curta"} aria-label={info.describeLabel ?? "Frase"} className="field resize-none text-sm" />}
      <p className="h-5 pt-1 text-xs text-slate-deep" role="status">{saved && "Salvo"}</p>
    </li>
  );
}
