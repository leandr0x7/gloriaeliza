"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase-browser";
import { brl, dataBR, sessionState, type AlbumStatus } from "@/lib/format";
import { thumbPath } from "@/lib/preview";

type Row = {
  id: string;
  client_name: string;
  included_photos: number;
  extra_price_cents: number;
  status: AlbumStatus;
  delivered_at: string | null;
  downloaded_at: string | null;
  created_at: string;
  archived_at: string | null;
  photos_chosen: number | null;
  amount_paid_cents: number;
  photos: { is_selected: boolean }[];
};

export default function Clientes() {
  const router = useRouter();
  const [albums, setAlbums] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // ponytail: conta seleções no cliente; trocar por uma view com count() se houver milhares de fotos por sessão.
    supabase
      .from("albums")
      .select("id, client_name, included_photos, extra_price_cents, status, delivered_at, downloaded_at, created_at, archived_at, photos_chosen, amount_paid_cents, photos(is_selected)")
      .order("created_at", { ascending: false })
      .then(({ data }) => setAlbums((data as Row[]) ?? []));
  }, []);

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const f = new FormData(e.currentTarget);
    const { data, error } = await supabase
      .from("albums")
      .insert({
        client_name: String(f.get("client_name")).trim(),
        included_photos: Number(f.get("included_photos")),
        extra_price_cents: Math.round(Number(f.get("extra_price")) * 100),
      })
      .select("id")
      .single();
    setBusy(false);
    if (error) return setError("Não foi possível criar a sessão. Confira os dados e tente de novo.");
    router.push(`/admin/${data.id}`);
  }

  // Apaga as fotos da sessão e guarda só o resumo em texto ("Últimos trabalhos"). O link do cliente para de funcionar.
  async function remove(a: Row & { chosen: number }) {
    if (!confirm(`Apagar as fotos de ${a.client_name}? Fica só o resumo em texto no histórico. Não dá para desfazer.`)) return;
    setError("");
    const { data: photos, error: readError } = await supabase.from("photos").select("storage_path, preview_path, edited_path").eq("album_id", a.id);
    if (readError) return setError("Não foi possível excluir. Tente de novo.");
    const originals = (photos ?? []).flatMap((p) => [p.storage_path, ...(p.edited_path ? [p.edited_path, thumbPath(p.edited_path)] : [])]);
    const previews = (photos ?? []).map((p) => p.preview_path);
    const [o, v] = await Promise.all([
      originals.length ? supabase.storage.from("originals").remove(originals) : { error: null },
      previews.length ? supabase.storage.from("previews").remove(previews) : { error: null },
    ]);
    const done = { archived_at: new Date().toISOString(), photos_chosen: a.chosen };
    const { error } = o.error || v.error ? { error: o.error ?? v.error } : await supabase.from("albums").update(done).eq("id", a.id);
    if (error) return setError(`Não foi possível apagar as fotos de ${a.client_name}. Tente de novo.`);
    await supabase.from("photos").delete().eq("album_id", a.id);
    setAlbums((list) => list?.map((x) => (x.id === a.id ? { ...x, ...done, photos: [] } : x)) ?? null);
  }

  const history = (albums ?? []).filter((a) => a.archived_at);
  const rows = (albums ?? [])
    .filter((a) => !a.archived_at)
    .map((a) => {
      const chosen = a.photos.filter((p) => p.is_selected).length;
      return { ...a, chosen, state: sessionState(a, a.photos.length, chosen) };
    })
    .sort((a, b) => Number(b.state.todo) - Number(a.state.todo)); // o que depende de você vem primeiro

  return (
    <div>
      <h1 className="font-display text-[clamp(3rem,7vw,5.5rem)] leading-none">Clientes</h1>

      <form onSubmit={create} className="mt-10 grid items-end gap-x-6 gap-y-5 border-y border-slate-ink/15 py-6 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]">
        <label className="label sm:col-span-2 lg:col-span-1">Nome do cliente<input name="client_name" required maxLength={120} placeholder="Ex.: Marina e Paulo" className="field" /></label>
        <label className="label">Fotos no pacote<input name="included_photos" type="number" min={0} defaultValue={20} required className="field" /></label>
        <label className="label">Valor da foto extra (R$)<input name="extra_price" type="number" min={0} step="0.01" defaultValue="15.00" required className="field" /></label>
        <button disabled={busy} className="btn sm:col-span-2 lg:col-span-1">{busy ? "Criando…" : "Nova sessão"}</button>
        {error && <p role="alert" className="text-sm sm:col-span-2 lg:col-span-4">{error}</p>}
      </form>

      {albums === null ? (
        <p className="mt-10 text-slate-deep">Carregando…</p>
      ) : !rows.length ? (
        <p className="mt-10 max-w-md text-lg text-slate-deep">Nenhuma sessão ainda. Crie a primeira acima: depois é só enviar as fotos e mandar o link para o cliente.</p>
      ) : (
        <ul>
          {rows.map((a) => (
            <li key={a.id} className="flex items-center gap-2 border-b border-slate-ink/15">
              <Link href={`/admin/${a.id}`} className="group flex min-w-0 flex-1 items-center justify-between gap-4 py-6">
                <span className="min-w-0">
                  <span className="block truncate font-display text-3xl transition-transform duration-300 group-hover:translate-x-2 sm:text-4xl">{a.client_name}</span>
                  <span className={`mt-1 flex items-center gap-2 text-sm ${a.state.todo ? "text-slate-ink" : "text-slate-deep/80"}`}>
                    {a.state.todo && <span className="size-2 shrink-0 rounded-full bg-slate-ink" aria-label="Precisa da sua atenção" />}
                    {a.state.text}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-slate-deep" strokeWidth={1.25} />
              </Link>
              <button onClick={() => remove(a)} aria-label={`Apagar as fotos de ${a.client_name}`} title="Apagar fotos (fica o resumo no histórico)" className="grid size-11 shrink-0 place-items-center text-slate-deep hover:text-slate-ink">
                <Trash2 className="size-4" strokeWidth={1.5} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {history.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-3xl">Últimos trabalhos</h2>
          <p className="mt-1 text-sm text-slate-deep">Só o resumo: as fotos já saíram do sistema.</p>
          <ul className="mt-4 text-sm">
            {history.map((a) => {
              const chosen = a.photos_chosen ?? 0;
              const extras = Math.max(0, chosen - a.included_photos);
              return (
                <li key={a.id} className="grid gap-1 border-b border-slate-ink/15 py-4 sm:grid-cols-[2fr_3fr_1fr] sm:items-baseline">
                  <span className="font-display text-2xl">{a.client_name}</span>
                  <span className="text-slate-deep">
                    Pacote de {a.included_photos} fotos · escolheu {chosen}{extras ? ` (${extras} extras a ${brl(a.extra_price_cents)})` : ""} · {a.delivered_at ? `entregue em ${dataBR(new Date(a.delivered_at))}` : "não entregue"}
                  </span>
                  <span className="tabular-nums sm:text-right">{a.amount_paid_cents ? `${brl(a.amount_paid_cents)} em extras` : "Sem extras"}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
