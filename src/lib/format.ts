const brlFmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const brl = (cents: number) => brlFmt.format(cents / 100);

// Nº 007: mesmo formato para a dona e para o cliente.
export const num = (n: number) => String(n).padStart(3, "0");

// Nome do arquivo baixado: número + nome original, com a extensão do arquivo guardado (a editada pode ter outra).
export const fileWithExt = (fileName: string, path: string) => `${fileName.replace(/\.[^.]+$/, "")}.${path.split(".").pop()}`;
export const downloadName = (n: number, fileName: string, path: string) => `${num(n)} - ${fileWithExt(fileName, path)}`;

// WhatsApp da Glória com a mensagem já escrita.
export const whatsappGloria = (text: string) => `https://wa.me/5585989358835?text=${encodeURIComponent(text)}`;

// Categorias de trabalho da Glória: a lista que aparece ao classificar uma foto e vira o filtro do álbum.
export const PHOTO_CATEGORIES = ["Ensaios", "Ensaio feminino", "Casais", "Pré-wedding", "Casamentos", "Casamento civil", "15 anos", "Aniversários", "Infantil", "Família", "Eventos", "Marcas", "Produtos"];

export type AlbumStatus = "aguardando_selecao" | "aguardando_pagamento" | "selecionado" | "pago";

// Em que pé está a sessão, em palavras simples. `todo` = depende da fotógrafa agora.
export function sessionState(a: { status: AlbumStatus; delivered_at: string | null; downloaded_at?: string | null; included_photos: number; extra_price_cents: number }, total: number, chosen: number) {
  const extras = Math.max(0, chosen - a.included_photos);
  if (a.delivered_at) return { text: expiraEm(a.delivered_at, a.downloaded_at) < new Date() ? "Entregue · prazo de 30 dias vencido" : `Fotos entregues (${chosen}) · saem em ${dataBR(expiraEm(a.delivered_at, a.downloaded_at))}`, todo: false };
  if (a.status === "aguardando_pagamento") return { text: `Escolheu ${chosen}. Falta combinar ${brl(extras * a.extra_price_cents)}`, todo: true };
  if (a.status === "selecionado" || a.status === "pago") return { text: `Escolheu ${chosen}. Hora de editar e entregar`, todo: true };
  if (!total) return { text: "Sem fotos ainda", todo: true };
  return { text: chosen ? `Escolhendo: ${chosen} de ${a.included_photos}` : "Aguardando o cliente escolher", todo: false };
}

// Fotos entregues ficam 30 dias no sistema; depois a função `limpeza` apaga os arquivos.
export const RETENCAO_DIAS = 30;
// Apaga 30 dias após a entrega, ou 7 dias após o cliente baixar (o que vier primeiro).
export const expiraEm = (delivered: string, downloaded?: string | null) =>
  new Date(Math.min(new Date(delivered).getTime() + RETENCAO_DIAS * 864e5, downloaded ? new Date(downloaded).getTime() + 7 * 864e5 : Infinity));
export const dataBR = (d: Date) => d.toLocaleDateString("pt-BR");
