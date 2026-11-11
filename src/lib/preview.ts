// Processamento de imagem no browser da fotógrafa, antes do upload (canvas nativo, sem servidor).
//  - makePreview: o que o CLIENTE vê na galeria privada — 1600px, JPEG 72%, marca d'água em mosaico gravada nos pixels.
//  - makeSiteImage: foto do PORTFÓLIO público — 2000px, JPEG 85%, marca d'água opcional (discreta ou mosaico).

export type WatermarkMode = "none" | "discreta" | "mosaico";

const toBlob = (c: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("toBlob falhou"))), "image/jpeg", quality));

async function draw(file: File, max: number) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff"; // PNG transparente: JPEG não tem alfa e ficaria preto
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return { bmp, c, ctx, w: c.width, h: c.height };
}

// Texto repetido na diagonal por toda a foto: impossível recortar fora.
function mosaic(ctx: CanvasRenderingContext2D, w: number, h: number, text: string) {
  const size = Math.round(Math.max(w, h) / 22);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-Math.PI / 6);
  ctx.font = `600 ${size}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(1, size / 24);
  ctx.fillStyle = "rgba(255,255,255,0.38)";
  ctx.strokeStyle = "rgba(0,0,0,0.22)";
  const step = ctx.measureText(text).width + size * 2;
  const diag = Math.hypot(w, h);
  for (let y = -diag / 2, row = 0; y < diag / 2; y += size * 3, row++) {
    for (let x = -diag / 2 + (row % 2) * (step / 2); x < diag / 2; x += step) {
      ctx.strokeText(text, x, y);
      ctx.fillText(text, x, y);
    }
  }
  ctx.restore();
}

// Assinatura elegante no canto inferior direito, como em portfólios profissionais.
function signature(ctx: CanvasRenderingContext2D, w: number, h: number, text: string) {
  const size = Math.max(14, Math.round(Math.min(w, h) / 28));
  const pad = size * 1.2;
  ctx.save();
  ctx.font = `italic 500 ${size}px Georgia, serif`;
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = size / 3;
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.fillText(`© ${text}`, w - pad, h - pad);
  ctx.restore();
}

export async function makePreview(file: File, text: string) {
  const { bmp, c, ctx, w, h } = await draw(file, 1600);
  mosaic(ctx, w, h, text);
  const preview = await toBlob(c, 0.72);

  // Placeholder de 16px para o efeito blur-up (fica na BD como data URL, ~600 bytes).
  const t = document.createElement("canvas");
  t.width = 16;
  t.height = Math.max(1, Math.round((16 * h) / w));
  t.getContext("2d")!.drawImage(bmp, 0, 0, t.width, t.height);
  const blurData = t.toDataURL("image/jpeg", 0.5);

  bmp.close();
  return { preview, blurData, width: w, height: h };
}

// Miniatura limpa (sem marca d'água) da foto editada: a grade carrega isto, não o arquivo em alta.
export const thumbPath = (path: string) => `${path}.thumb.jpg`;
export async function makeThumb(file: File) {
  const { bmp, c } = await draw(file, 800);
  bmp.close();
  return toBlob(c, 0.8);
}

export async function makeSiteImage(file: File, mode: WatermarkMode, text: string) {
  const { bmp, c, ctx, w, h } = await draw(file, 2000);
  if (mode === "mosaico") mosaic(ctx, w, h, text);
  if (mode === "discreta") signature(ctx, w, h, text);
  bmp.close();
  return { blob: await toBlob(c, 0.85), width: w, height: h };
}
