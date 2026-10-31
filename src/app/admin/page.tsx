"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase-browser";
import { brl, type AlbumStatus } from "@/lib/format";
import StatusBadge from "./StatusBadge";

type Row = {
  id: string;
  client_name: string;
  included_photos: number;
  extra_price_cents: number;
  status: AlbumStatus;
  created_at: string;
  photos: { is_selected: boolean }[];
};

export default function AdminHome() {
  const router = useRouter();
  const [albums, setAlbums] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // ponytail: conta seleções no cliente; trocar por uma view com count() se houver milhares de fotos por álbum.
    supabase
      .from("albums")
      .select("id, client_name, included_photos, extra_price_cents, status, created_at, photos(is_selected)")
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
    if (error) return alert(error.message);
    router.push(`/admin/${data.id}`);
  }

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_320px]">
      <section>
        <h1 className="mb-6 font-display text-4xl font-light">Sessões</h1>
        {albums === null ? (
          <p className="text-muted">Carregando…</p>
        ) : albums.length === 0 ? (
          <p className="text-muted">Ainda não há sessões. Crie a primeira ao lado.</p>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {albums.map((a) => (
              <li key={a.id}>
                <Link href={`/admin/${a.id}`} className="flex items-center justify-between gap-4 py-4 transition hover:bg-surface sm:px-3">
                  <div>
                    <p className="text-lg">{a.client_name}</p>
                    <p className="text-sm text-muted">
                      {a.photos.filter((p) => p.is_selected).length} de {a.included_photos} selecionadas · {a.photos.length} fotos ·{" "}
                      extra {brl(a.extra_price_cents)}
                    </p>
                  </div>
                  <StatusBadge status={a.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form onSubmit={create} className="flex h-fit flex-col gap-3 rounded-lg border border-line p-5">
        <h2 className="mb-2 font-display text-2xl">Nova sessão</h2>
        <label className="label">
          Nome do cliente
          <input name="client_name" required maxLength={120} className="field" />
        </label>
        <label className="label">
          Fotos incluídas no pacote
          <input name="included_photos" type="number" min={0} defaultValue={20} required className="field" />
        </label>
        <label className="label">
          Preço por foto extra (R$)
          <input name="extra_price" type="number" min={0} step="0.01" defaultValue="15.00" required className="field" />
        </label>
        <button disabled={busy} className="btn mt-2">
          {busy ? "Criando…" : "Criar e enviar fotos"}
        </button>
      </form>
    </div>
  );
}
