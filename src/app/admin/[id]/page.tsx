"use client";

import { use, useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2, Upload } from "lucide-react";
import { supabase } from "@/lib/supabase-browser";
import { makePreview, makeThumb, thumbPath } from "@/lib/preview";
import { brl, dataBR, downloadName, expiraEm, num, RETENCAO_DIAS, sessionState, type AlbumStatus } from "@/lib/format";
import OriginalsGrid, { type Original } from "../../OriginalsGrid";

type Album = {
  id: string;
  client_name: string;
  url_slug: string;
  included_photos: number;
  extra_price_cents: number;
  status: AlbumStatus;
  delivered_at: string | null;
  downloaded_at: string | null;
  amount_paid_cents: number | null;
  originals_token: string | null;
};
type Photo = { id: string; number: number; file_name: string; storage_path: string; edited_path: string | null; preview_path: string; is_selected: boolean; url?: string; editedUrl?: string };

const WATERMARK = process.env.NEXT_PUBLIC_STUDIO_NAME ?? "Glória Eliza";
const PARALLEL = 3;
// O ZIP das escolhidas nomeia "007 - IMG_0001.jpg": o editor pode devolver assim ou só "IMG_0001.jpg".
const baseName = (f: string) => f.replace(/\.[^.]+$/, "").replace(/^\d+\s*-\s*/, "").toLowerCase();
const leadingNumber = (f: string) => Number(f.match(/^(\d+)\s*-/)?.[1]);

export default function SessaoPage({ params }: PageProps<"/admin/[id]">) {
  const { id } = use(params);
  const router = useRouter();
  const [album, setAlbum] = useState<Album | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number; failed: number } | null>(null);
  const [copied, setCopied] = useState("");
  const [note, setNote] = useState("");
  const [onlyChosen, setOnlyChosen] = useState(false);
  const [originals, setOriginals] = useState<Original[]>([]);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("albums")
      .select("id, client_name, url_slug, included_photos, extra_price_cents, status, delivered_at, downloaded_at, amount_paid_cents, originals_token, photos(id, number, file_name, storage_path, edited_path, preview_path, is_selected)")
      .eq("id", id)
      .order("number", { referencedTable: "photos" })
      .single();
    if (!data) return;
    const { photos, ...a } = data;
    const { data: urls } = photos.length
      ? await supabase.storage.from("previews").createSignedUrls(photos.map((p) => p.preview_path), 3600)
      : { data: [] };
    // Miniatura da editada; as anexadas antes dela existir caem no arquivo inteiro.
    const editedPaths = photos.flatMap((p) => p.edited_path ?? []);
    const [{ data: thumbs }, { data: fulls }] = editedPaths.length
      ? await Promise.all([supabase.storage.from("originals").createSignedUrls(editedPaths.map(thumbPath), 3600), supabase.storage.from("originals").createSignedUrls(editedPaths, 3600)])
      : [{ data: [] }, { data: [] }];
    const editedUrl = new Map(editedPaths.map((path, i) => [path, (!thumbs?.[i]?.error && thumbs?.[i]?.signedUrl) || fulls?.[i]?.signedUrl || ""]));
    setAlbum(a as Album);
    setPhotos(photos.map((p, i) => ({ ...p, url: urls?.[i]?.signedUrl ?? undefined, editedUrl: editedUrl.get(p.edited_path ?? "") ?? undefined })));

    // Depois que o cliente envia a seleção: as escolhidas sem marca d'água.
    const chosen = a.status === "aguardando_selecao" ? [] : photos.filter((p) => p.is_selected);
    if (!chosen.length) return setOriginals([]);
    const paths = chosen.map((p) => p.storage_path);
    const [view, dl] = await Promise.all([
      supabase.storage.from("originals").createSignedUrls(paths, 3600 * 3),
      Promise.all(chosen.map((p) => supabase.storage.from("originals").createSignedUrl(p.storage_path, 3600 * 3, { download: downloadName(p.number, p.file_name, p.storage_path) }))),
    ]);
    // miniatura = prévia com marca d'água (só ela vê aqui); o original em alta só ao ampliar ou baixar
    const preview = new Map(photos.map((p, i) => [p.id, urls?.[i]?.signedUrl ?? ""]));
    setOriginals(chosen.map((p, i) => ({ id: p.id, number: p.number, name: p.file_name, view: view.data?.[i]?.signedUrl ?? "", download: dl[i].data?.signedUrl ?? "", thumb: preview.get(p.id) })));
  }, [id]);

  useEffect(() => {
    load(); // eslint-disable-line react-hooks/set-state-in-effect -- setState só roda depois do await
  }, [load]);

  async function upload(files: FileList) {
    // Ordem do nome = ordem da câmera (IMG_0001, IMG_0002…)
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

    // ponytail: 3 envios em paralelo; a numeração segue a ordem de chegada, não 100% a do nome.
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

  // Foto editada: é o único arquivo que o cliente recebe. O original continua guardado.
  async function attachEdited(photo: Photo, file: File) {
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${id}/${photo.id}-editada-${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from("originals").upload(path, file, { contentType: file.type });
    if (up.error) return false;
    await makeThumb(file).then((t) => supabase.storage.from("originals").upload(thumbPath(path), t, { contentType: "image/jpeg" })).catch(() => {}); // sem miniatura, a grade usa o arquivo inteiro
    const { error } = await supabase.from("photos").update({ edited_path: path }).eq("id", photo.id);
    if (error) {
      await supabase.storage.from("originals").remove([path, thumbPath(path)]);
      return false;
    }
    if (photo.edited_path && photo.edited_path !== photo.storage_path) await supabase.storage.from("originals").remove([photo.edited_path, thumbPath(photo.edited_path)]);
    return true;
  }

  async function uploadEdited(files: File[]) {
    const selected = photos.filter((p) => p.is_selected);
    const byName = new Map(selected.map((p) => [baseName(p.file_name), p]));
    const failed: string[] = [];
    let done = 0;
    for (const file of files) {
      setNote(`Enviando ${done + failed.length + 1} de ${files.length}…`);
      const photo = byName.get(baseName(file.name)) ?? selected.find((p) => p.number === leadingNumber(file.name));
      if (photo && (await attachEdited(photo, file))) done++;
      else failed.push(file.name);
    }
    setNote(`${done} ${done === 1 ? "foto anexada" : "fotos anexadas"}.${failed.length ? ` Não anexadas: ${failed.join(", ")}. Use o botão Anexar na foto certa.` : ""}`);
    await load();
  }

  async function uploadOne(photo: Photo, file: File) {
    setNote(`Enviando a foto Nº ${num(photo.number)}…`);
    setNote((await attachEdited(photo, file)) ? `Foto Nº ${num(photo.number)} anexada.` : `Não foi possível enviar a foto Nº ${num(photo.number)}. Tente novamente.`);
    await load();
  }

  const update = async (values: Partial<Album>) => {
    const { error } = await supabase.from("albums").update(values).eq("id", id);
    if (error) setNote("Não foi possível salvar. Tente novamente.");
    else load();
  };

  async function savePackage(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await update({ included_photos: Number(f.get("included_photos")), extra_price_cents: Math.round(Number(f.get("extra_price")) * 100) });
    setNote("Pacote salvo.");
  }

  async function removePhoto(p: Photo) {
    if (!confirm(`Excluir a foto Nº ${num(p.number)} (${p.file_name})?`)) return;
    await supabase.storage.from("originals").remove([p.storage_path, ...(p.edited_path ? [p.edited_path, thumbPath(p.edited_path)] : [])]);
    await supabase.storage.from("previews").remove([p.preview_path]);
    await supabase.from("photos").delete().eq("id", p.id);
    load();
  }

  async function removeAlbum() {
    if (!album || !confirm(`Excluir a sessão de ${album.client_name} e todas as fotos? Não dá para desfazer.`)) return;
    await supabase.storage.from("originals").remove(photos.flatMap((p) => [p.storage_path, ...(p.edited_path ? [p.edited_path, thumbPath(p.edited_path)] : [])]));
    await supabase.storage.from("previews").remove(photos.map((p) => p.preview_path));
    await supabase.from("albums").delete().eq("id", id);
    router.push("/admin");
  }

  function copy(text: string, what: string) {
    navigator.clipboard.writeText(text);
    setCopied(what);
    setTimeout(() => setCopied(""), 2000);
  }

  if (!album) return <p className="text-slate-deep">Carregando…</p>;

  const link = `${location.origin}/galeria/${album.url_slug}`;
  const originalsLink = `${location.origin}/originais/${album.originals_token}`;
  const chosen = photos.filter((p) => p.is_selected);
  const extras = Math.max(0, chosen.length - album.included_photos);
  const owed = extras * album.extra_price_cents;
  const state = sessionState(album, photos.length, chosen.length);
  const open = album.status === "aguardando_selecao";
  const editing = (album.status === "selecionado" || album.status === "pago") && !album.delivered_at;
  const whatsapp = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
  const inviteText = `Oi, ${album.client_name}! Suas fotos estão prontas para você escolher 📸\nSeu pacote inclui ${album.included_photos} fotos. É só abrir esta galeria privada:\n${link}`;
  const shown = onlyChosen ? chosen : photos;
  const missing = chosen.filter((p) => !p.edited_path).length;

  return (
    <div>
      <Link href="/admin" className="text-sm text-slate-deep hover:text-slate-ink">Clientes</Link>
      <h1 className="mt-2 font-display text-[clamp(2.8rem,7vw,5.5rem)] leading-none">{album.client_name}</h1>
      <p className="mt-3 text-slate-deep">
        {photos.length} fotos, {album.included_photos} no pacote, extra a {brl(album.extra_price_cents)}
        {album.amount_paid_cents != null && `, ${brl(album.amount_paid_cents)} pagos`}
      </p>

      {/* próximo passo: sempre uma coisa só para fazer */}
      <section className="slate-bg mt-8 px-6 py-8 text-paper sm:px-10">
        <h2 className="font-display text-3xl sm:text-4xl">
          {!photos.length ? "Comece enviando as fotos" : open ? "Mande o link para o cliente" : state.text}
        </h2>

        {photos.length > 0 && open && (
          <>
            <p className="mt-2 text-paper/80">{chosen.length ? `Até agora: ${chosen.length} de ${album.included_photos} escolhidas.` : "Só quem tem o link vê as fotos, com marca d'água e em tamanho reduzido."}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={whatsapp(inviteText)} target="_blank" rel="noreferrer" className="bg-paper px-5 py-3 text-sm text-slate-ink hover:bg-white">Enviar pelo WhatsApp</a>
              <button onClick={() => copy(link, "link")} className="btn-ghost">{copied === "link" ? "Link copiado" : "Copiar link"}</button>
              <a href={link} target="_blank" rel="noreferrer" className="btn-ghost">Ver como o cliente</a>
            </div>
          </>
        )}

        {!open && (
          <>
            {album.status === "aguardando_pagamento" && <p className="mt-2 text-paper/80">{extras} além do pacote. Quando receber, marque aqui para seguir para a edição.</p>}
            {editing && <p className="mt-2 max-w-2xl text-paper/80">{missing ? `Anexe as fotos editadas abaixo. Faltam ${missing} de ${chosen.length}.` : "Todas as fotos editadas foram anexadas. Ao liberar, o cliente baixa essas fotos pelo mesmo link."}</p>}
            {album.delivered_at && <p className="mt-2 text-paper/80">Liberadas em {new Date(album.delivered_at).toLocaleDateString("pt-BR")}. O cliente baixa pelo mesmo link.</p>}
            {album.delivered_at && <p className="mt-2 font-medium text-paper">⚠ As fotos desta sessão saem do sistema em {dataBR(expiraEm(album.delivered_at, album.downloaded_at))} ({album.downloaded_at ? `cliente baixou em ${dataBR(new Date(album.downloaded_at))}, apaga 7 dias depois` : `${RETENCAO_DIAS} dias após a entrega, ou 7 dias após o cliente baixar`}). Guarde uma cópia.</p>}

            <ol className="mt-5 flex flex-wrap gap-x-3 gap-y-1 text-sm tabular-nums">
              {chosen.map((p) => <li key={p.id} title={p.file_name}>{num(p.number)}</li>)}
            </ol>

            <div className="mt-5 flex flex-wrap gap-3">
              {album.status === "aguardando_pagamento" && (
                <>
                  <button onClick={() => update({ status: "pago", amount_paid_cents: owed })} className="bg-paper px-5 py-3 text-sm text-slate-ink hover:bg-white">Marcar {brl(owed)} como pago</button>
                  <a href={whatsapp(`Oi, ${album.client_name}! Recebi sua seleção de ${chosen.length} fotos. ${extras} ficaram além do pacote, total de ${brl(owed)}. Podemos combinar o pagamento?`)} target="_blank" rel="noreferrer" className="btn-ghost">Combinar pelo WhatsApp</a>
                </>
              )}
              {editing && (
                <>
                  <button disabled={missing > 0} onClick={() => confirm(`Liberar o download das ${chosen.length} fotos editadas para ${album.client_name}?`) && update({ delivered_at: new Date().toISOString() })} className="bg-paper px-5 py-3 text-sm text-slate-ink hover:bg-white disabled:cursor-not-allowed disabled:opacity-50">Liberar download</button>
                </>
              )}
              {album.delivered_at && (
                <>
                  <a href={whatsapp(`Oi, ${album.client_name}! Suas fotos estão prontas para baixar 📸\n${link}\n\nO link fica disponível até ${dataBR(expiraEm(album.delivered_at, album.downloaded_at))}. Baixe e guarde suas fotos antes disso!`)} target="_blank" rel="noreferrer" className="bg-paper px-5 py-3 text-sm text-slate-ink hover:bg-white">Avisar pelo WhatsApp</a>
                  <button onClick={() => update({ delivered_at: null })} className="btn-ghost">Cancelar liberação</button>
                </>
              )}
              <button onClick={() => copy(chosen.map((p) => num(p.number)).join(", "), "nums")} className="btn-ghost">{copied === "nums" ? "Copiado" : "Copiar números"}</button>
              <button onClick={() => copy(chosen.map((p) => p.file_name).join(", "), "nomes")} className="btn-ghost">{copied === "nomes" ? "Copiado" : "Copiar nomes dos arquivos"}</button>
            </div>
          </>
        )}
        {note && <p role="status" className="mt-4 text-sm">{note}</p>}
      </section>

      {/* entrega: só o que for anexado aqui chega ao cliente */}
      {(editing || album.delivered_at) && (
        <section className="mt-12 border-b border-slate-ink/15 pb-12">
          <h2 className="font-display text-4xl">Fotos editadas para o cliente</h2>
          <p className="mt-2 mb-5 max-w-2xl text-slate-deep">{chosen.length - missing} de {chosen.length} anexadas. O link e o ZIP do cliente usam somente estas fotos. Envie com o mesmo nome do original para encontrar a foto sozinho, ou use Anexar em cada uma.</p>
          <label
            className="flex cursor-pointer items-center justify-center gap-3 border border-dashed border-slate-ink/40 px-6 py-8 text-center transition-colors hover:border-slate-ink"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files.length) uploadEdited([...e.dataTransfer.files]);
            }}
          >
            <Upload className="size-5 shrink-0" strokeWidth={1.25} />
            <span>Arraste as fotos editadas aqui ou clique para escolher</span>
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => e.target.files?.length && uploadEdited([...e.target.files]).finally(() => (e.target.value = ""))} />
          </label>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {chosen.map((p) => (
              <li key={p.id}>
                <div className="aspect-[4/5] overflow-hidden bg-paper-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {(p.editedUrl ?? p.url) && <img src={p.editedUrl ?? p.url} alt={p.file_name} loading="lazy" decoding="async" className={`h-full w-full object-cover ${p.editedUrl ? "" : "opacity-40"}`} />}
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate" title={p.file_name}><span className="tabular-nums">{num(p.number)}</span> <span className="text-slate-deep/70">{p.edited_path ? "Editada" : "Falta"}</span></span>
                  <label className="shrink-0 cursor-pointer underline underline-offset-4">
                    {p.edited_path ? "Trocar" : "Anexar"}
                    <input type="file" accept="image/*" aria-label={`Anexar a foto editada Nº ${num(p.number)}`} className="sr-only" onChange={(e) => e.target.files?.[0] && uploadOne(p, e.target.files[0]).finally(() => (e.target.value = ""))} />
                  </label>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* escolhidas, sem marca d'água, com link privado */}
      {originals.length > 0 && (
        <section className="mt-12 border-b border-slate-ink/15 pb-12">
          <h2 className="font-display text-4xl">Originais das escolhidas, para editar</h2>
          <p className="mt-2 mb-5 max-w-2xl text-slate-deep">Arquivos sem edição, que o cliente não recebe. Para mandar a um editor ou guardar no Drive, baixe todas ou gere um link privado.</p>
          <div className="mb-5 flex flex-wrap items-center gap-3 text-sm">
            {album.originals_token ? (
              <>
                <button onClick={() => copy(originalsLink, "orig")} className="btn-ghost">{copied === "orig" ? "Link copiado" : "Copiar link das fotos"}</button>
                <a href={whatsapp(`Fotos escolhidas por ${album.client_name}, sem marca d'água:\n${originalsLink}`)} target="_blank" rel="noreferrer" className="btn-ghost">Enviar pelo WhatsApp</a>
                <a href={originalsLink} target="_blank" rel="noreferrer" className="btn-ghost">Abrir</a>
                <button onClick={() => confirm("Desativar este link? Quem já o recebeu perde o acesso.") && update({ originals_token: null })} className="underline underline-offset-4">Desativar link</button>
              </>
            ) : (
              <button onClick={() => update({ originals_token: [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("") })} className="btn-ghost">Gerar link das fotos</button>
            )}
          </div>
          <OriginalsGrid photos={originals} zipName={`${album.client_name} - fotos escolhidas`} />
        </section>
      )}

      {/* fotos da sessão */}
      <section className="mt-12">
        {open && (
          <label
            className="flex cursor-pointer items-center justify-center gap-3 border border-dashed border-slate-ink/40 px-6 py-10 text-center transition-colors hover:border-slate-ink"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files.length) upload(e.dataTransfer.files);
            }}
          >
            <Upload className="size-5 shrink-0" strokeWidth={1.25} />
            <span>Arraste as fotos aqui ou clique para escolher. A marca d&apos;água entra sozinha nas prévias.</span>
            <input type="file" accept="image/*" multiple className="sr-only" disabled={!!progress && progress.done < progress.total} onChange={(e) => e.target.files?.length && upload(e.target.files).finally(() => (e.target.value = ""))} />
          </label>
        )}
        {progress && (
          <div className="mt-3" aria-live="polite">
            <div className="h-px bg-slate-ink/20"><div className="h-px bg-slate-ink transition-all" style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%` }} /></div>
            <p className="mt-2 text-sm text-slate-deep">
              {progress.done} de {progress.total} enviadas{progress.failed > 0 && `, ${progress.failed} com erro. Use JPEG ou PNG de até 50 MB (HEIC e RAW não abrem no navegador)`}
            </p>
          </div>
        )}

        {photos.length > 0 && (
          <div className="mt-8 flex gap-6 text-sm">
            {[false, true].map((only) => (
              <button key={String(only)} onClick={() => setOnlyChosen(only)} aria-pressed={onlyChosen === only} className="border-b border-transparent pb-1 text-slate-deep/70 aria-pressed:border-slate-ink aria-pressed:text-slate-ink">
                {only ? `Escolhidas (${chosen.length})` : `Todas (${photos.length})`}
              </button>
            ))}
          </div>
        )}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
          {shown.map((p) => (
            <figure key={p.id} className={`group relative aspect-square overflow-hidden bg-paper-2 ${p.is_selected ? "outline-2 outline-offset-2 outline-slate-ink" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.url && <img src={p.url} alt={p.file_name} loading="lazy" className="h-full w-full object-cover" />}
              <span className="absolute bottom-1 left-1 bg-slate-ink/75 px-1.5 text-[11px] text-paper tabular-nums">{num(p.number)}</span>
              {open && (
                <button onClick={() => removePhoto(p)} aria-label={`Excluir foto ${num(p.number)}`} className="absolute top-0 right-0 grid size-9 place-items-center bg-slate-ink/70 text-paper sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100">
                  <Trash2 className="size-4" strokeWidth={1.5} />
                </button>
              )}
            </figure>
          ))}
        </div>
      </section>

      <details className="mt-14 border-t border-slate-ink/15 pt-5">
        <summary className="cursor-pointer text-sm text-slate-deep">Ajustes da sessão</summary>
        <form onSubmit={savePackage} className="mt-5 grid max-w-xl items-end gap-5 sm:grid-cols-[1fr_1fr_auto]">
          <label className="label">Fotos no pacote<input name="included_photos" type="number" min={0} defaultValue={album.included_photos} disabled={!open} className="field" /></label>
          <label className="label">Foto extra (R$)<input name="extra_price" type="number" min={0} step="0.01" defaultValue={(album.extra_price_cents / 100).toFixed(2)} disabled={!open} className="field" /></label>
          <button disabled={!open} className="btn-ghost">Salvar</button>
        </form>
        <div className="mt-6 flex flex-wrap gap-6 text-sm">
          {!open && !album.delivered_at && (
            <button onClick={() => confirm("Reabrir para o cliente mudar a seleção?") && update({ status: "aguardando_selecao", amount_paid_cents: null })} className="underline underline-offset-4">Reabrir a seleção do cliente</button>
          )}
          <button onClick={removeAlbum} className="underline underline-offset-4">Excluir sessão</button>
        </div>
      </details>
    </div>
  );
}
