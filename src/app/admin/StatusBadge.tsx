import { STATUS_LABEL, type AlbumStatus } from "@/lib/format";

export default function StatusBadge({ status }: { status: AlbumStatus }) {
  const tone = {
    aguardando_selecao: "border-line text-muted",
    aguardando_pagamento: "border-amber-500/40 text-amber-300",
    selecionado: "border-sky-500/40 text-sky-300",
    pago: "border-emerald-500/40 text-emerald-300",
  }[status];
  return <span className={`shrink-0 rounded-full border px-3 py-1 text-xs ${tone}`}>{STATUS_LABEL[status]}</span>;
}
