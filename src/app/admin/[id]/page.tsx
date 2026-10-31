"use client";

import { use, useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase-browser";
import { makePreview } from "@/lib/preview";
import { brl, num, type AlbumStatus } from "@/lib/format";
import StatusBadge from "../StatusBadge";

type Album = {
  id: string;
  client_name: string;
  url_slug: string;
  included_photos: number;
  extra_price_cents: number;
  status: AlbumStatus;
  amount_paid_cents: number | null;
};
type Photo = { id: string; number: number; file_name: string; storage_path: string; preview_path: string; is_selected: boolean; url?: string };

const WATERMARK = process.env.NEXT_PUBLIC_STUDIO_NAME ?? "PREVIEW";
const PARALLEL = 3;

export default function AlbumPage({ params }: PageProps<"/admin/[id]">) {
  const { id } = use(params);
  const router = useRouter();
  const [album, setAlbum] = useState<Album | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number; failed: number } | null>(null);
  const [copied, setCopied] = useState("");
  const [onlyChosen, setOnlyChosen] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("albums")
      .select("id, client_name, url_slug, included_photos, extra_price_cents, status, amount_paid_cents, photos(id, number, file_name, storage_path, preview_path, is_selected)")
      .eq("id", id)
      .order("number", { referencedTable: "photos" })
      .single();
    if (!data) return;
    const { photos, ...a } = data;
    const { data: urls } = photos.length
      ? await supabase.storage.from("previews").createSignedUrls(photos.map((p) => p.preview_path), 3600)
      : { data: [] };
    setAlbum(a as Album);
    setPhotos(photos.map((p, i) => ({ ...p, url: urls?.[i]?.signedUrl ?? undefined })));
  }, [id]);

  useEffect(() => {
    load(); // eslint-disable-line react-hooks/set-state-in-effect -- setState só roda depois do await
  }, [load]);

  async function upload(files: FileList) {
    // Ordem alfabética = ordem da câmera (IMG_0001, IMG_0002…) → numeração previsível.
    const queue = [...files].filter((f) => f.type.startsWith("image/")).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    const p = { done: 0, total: queue.length, failed: 0 };
    setProgress({ ...p });

    async function one(file: File) {
      const photoId = crypto.randomUUID();
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const storage_path = `${id}/${photoId}.${ext}`;
      const preview_path = `${id}/${photoId}.jpg`;
      const { preview, blurData, width, height } = await makePreview(file, WATERMARK);
      const [o, v] = await Promise.all([
        supabase.storage.from("originals").upload(storage_path, file, { contentType: file.type }),
        supabase.storage.from("previews").upload(preview_path, preview, { contentType: "image/jpeg" }),
      ]);
      if (o.error || v.error) throw o.error ?? v.error;
      // O número (Nº 001, 002…) é atribuído pelo banco, em ordem de chegada.
      const { error } = await supabase
        .from("photos")
        .insert({ id: photoId, album_id: id, storage_path, preview_path, file_name: file.name, width, height, blur_data: blurData });
      if (error) throw error;
    }

    // ponytail: pool de 3 uploads em paralelo; com paralelo a numeração segue a ordem de chegada, não 100% a alfabética.
    await Promise.all(
      Array.from({ length: PARALLEL }, async () => {
        for (let f = queue.shift(); f; f = queue.shift()) {
          await one(f).catch(() => p.failed++);
          p.done++;
          setProgress({ ...p });
        }
      }),
    );
    await load();
  }

  async function savePackage(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase
      .from("albums")
      .update({ included_photos: Number(f.get("included_photos")), extra_price_cents: Math.round(Number(f.get("extra_price")) * 100) })
      .eq("id", id);
    if (error) alert(error.message);
    else load();
  }

  async function removePhoto(p: Photo) {
    if (!confirm(`Excluir a foto Nº ${num(p.number)} (${p.file_name})?`)) return;
    await supabase.storage.from("originals").remove([p.storage_path]);
    await supabase.storage.from("previews").remove([p.preview_path]);
    await supabase.from("photos").delete().eq("id", p.id);
    load();
  }

  async function removeAlbum() {
    if (!album || !confirm(`Excluir a sessão de ${album.client_name} e todas as fotos? Não dá para desfazer.`)) return;
    await supabase.storage.from("originals").remove(photos.map((p) => p.storage_path));
    await supabase.storage.from("previews").remove(photos.map((p) => p.preview_path));
    await supabase.from("albums").delete().eq("id", id);
    router.push("/admin");
  }

  function copy(text: string, what: string) {
    navigator.clipboard.writeText(text);
    setCopied(what);
    setTimeout(() => setCopied(""), 2000);
  }

  if (!album) return <p className="text-muted">Carregando…</p>;

  const link = `${location.origin}/galeria/${album.url_slug}`;
  const chosen = photos.filter((p) => p.is_selected);
  const extras = Math.max(0, chosen.length - album.included_photos);
  const sent = album.status === "selecionado" || album.status === "pago";
  const message = `Olá, ${album.client_name}! Suas fotos estão prontas 📸\nEscolha suas ${album.included_photos} favoritas nesta galeria privada:\n${link}`;
  const shown = onlyChosen ? chosen : photos;

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-light">{album.client_name}</h1>
          <p className="mt-2 text-muted">
            {photos.length} fotos · {chosen.length} selecionadas · {album.included_photos} incluídas
            {extras > 0 && ` · ${extras} extras (${brl(extras * album.extra_price_cents)})`}
            {album.amount_paid_cents != null && ` · pago ${brl(album.amount_paid_cents)}`}
          </p>
        </div>
        <StatusBadge status={album.status} />
      </header>

      {/* Seleção do cliente em destaque: é isto que a dona procura ao voltar */}
      {chosen.length > 0 && (
        <section className={`rounded-lg border p-5 ${sent ? "border-accent/60 bg-accent/5" : "border-line"}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm tracking-widest uppercase">
              {sent ? "✓ Seleção enviada pelo cliente" : "Seleção em andamento (ainda não enviada)"} · {chosen.length} fotos
            </h2>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => copy(chosen.map((p) => num(p.number)).join(", "), "nums")} className="btn">
                {copied === "nums" ? "Copiado ✓" : "Copiar números"}
              </button>
              <button onClick={() => copy(chosen.map((p) => p.file_name).join(", "), "nomes")} className="btn-ghost">
                {copied === "nomes" ? "Copiado ✓" : "Copiar nomes dos arquivos"}
              </button>
            </div>
          </div>
          <ol className="mt-4 flex flex-wrap gap-2">
            {chosen.map((p) => (
              <li key={p.id} className="rounded-full border border-line px-3 py-1 font-mono text-sm" title={p.file_name}>
                Nº {num(p.number)} <span className="text-muted">· {p.file_name}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-lg border border-line p-5">
          <h2 className="text-sm tracking-widest text-muted uppercase">Link privado do cliente</h2>
          <code className="truncate rounded bg-surface px-3 py-2 text-sm">{link}</code>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => copy(link, "link")} className="btn">
              {copied === "link" ? "Copiado ✓" : "Copiar link"}
            </button>
            <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className="btn-ghost">
              Enviar pelo WhatsApp
            </a>
            <a href={link} target="_blank" rel="noreferrer" className="btn-ghost">Ver como cliente ↗</a>
          </div>
          <p className="text-xs text-muted">Só quem tem o link acessa. As fotos aparecem com marca d&apos;água e em baixa resolução até a seleção ser enviada.</p>
        </div>

        <form onSubmit={savePackage} className="flex flex-col gap-3 rounded-lg border border-line p-5">
          <h2 className="text-sm tracking-widest text-muted uppercase">Pacote</h2>
          <div className="grid grid-cols-2 gap-3">
            <label className="label">
              Fotos incluídas
              <input name="included_photos" type="number" min={0} defaultValue={album.included_photos} className="field" />
            </label>
            <label className="label">
              Foto extra (R$)
              <input name="extra_price" type="number" min={0} step="0.01" defaultValue={(album.extra_price_cents / 100).toFixed(2)} className="field" />
            </label>
          </div>
          <button disabled={album.status !== "aguardando_selecao"} className="btn-ghost self-start">
            Salvar pacote
          </button>
        </form>
      </section>

      <section>
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-line px-6 py-10 text-center transition hover:border-fg">
          <span className="font-display text-2xl">Enviar fotos</span>
          <span className="text-sm text-muted">
            Selecione várias de uma vez. Cada foto recebe um número (Nº 001, 002…) e uma prévia com marca d&apos;água “{WATERMARK}”.
          </span>
          <input
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            disabled={!!progress && progress.done < progress.total}
            onChange={(e) => e.target.files?.length && upload(e.target.files).finally(() => (e.target.value = ""))}
          />
        </label>
        {progress && (
          <div className="mt-3" aria-live="polite">
            <div className="h-1 overflow-hidden rounded bg-surface">
              <div className="h-full bg-accent transition-all" style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%` }} />
            </div>
            <p className="mt-2 text-sm text-muted">
              {progress.done} / {progress.total} enviadas
              {progress.failed > 0 && <span className="text-red-400"> · {progress.failed} falharam</span>}
            </p>
          </div>
        )}
      </section>

      <section>
        <div className="mb-4 flex gap-2 text-sm">
          {[false, true].map((only) => (
            <button key={String(only)} onClick={() => setOnlyChosen(only)} aria-pressed={onlyChosen === only}
              className="rounded-full border border-line px-4 py-1.5 aria-pressed:border-fg aria-pressed:bg-fg aria-pressed:text-bg">
              {only ? `Selecionadas (${chosen.length})` : `Todas (${photos.length})`}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
          {shown.map((p) => (
            <figure key={p.id} className={`group relative aspect-square overflow-hidden bg-surface ${p.is_selected ? "ring-2 ring-accent" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.url && <img src={p.url} alt={p.file_name} loading="lazy" className="h-full w-full object-cover" />}
              <span className="absolute top-1.5 left-1.5 rounded bg-black/70 px-1.5 font-mono text-[11px]">{num(p.number)}</span>
              {p.is_selected && <span className="absolute top-1.5 right-1.5 rounded-full bg-accent px-1.5 text-[11px] text-bg">✓</span>}
              <figcaption className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-1.5 py-0.5 text-[10px]">{p.file_name}</figcaption>
              {album.status === "aguardando_selecao" && (
                <button onClick={() => removePhoto(p)} aria-label={`Excluir foto ${num(p.number)}`}
                  className="absolute right-1 bottom-5 hidden rounded bg-red-900/90 px-1.5 text-xs group-hover:block">
                  Excluir
                </button>
              )}
            </figure>
          ))}
        </div>
      </section>

      <button onClick={removeAlbum} className="self-start text-sm text-red-400 hover:underline">
        Excluir sessão
      </button>
    </div>
  );
}
