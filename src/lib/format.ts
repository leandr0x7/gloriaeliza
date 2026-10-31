const brlFmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const brl = (cents: number) => brlFmt.format(cents / 100);

// Nº 007: mesmo formato para a dona e para o cliente.
export const num = (n: number) => String(n).padStart(3, "0");

export const STATUS_LABEL = {
  aguardando_selecao: "Aguardando seleção",
  aguardando_pagamento: "Aguardando pagamento",
  selecionado: "Seleção enviada",
  pago: "Pago",
} as const;
export type AlbumStatus = keyof typeof STATUS_LABEL;
