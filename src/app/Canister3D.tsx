import type { ReactNode } from "react";

// Cartucho de filme 35mm em CSS 3D de verdade: um cilindro de N faces com o rótulo como textura contínua.
// A luz é uma camada FIXA na frente (não gira), então quando o corpo gira o rótulo passa sob o brilho como num objeto real.
// Tudo é medido em --cw (diâmetro do corpo). Proporções do cartucho real: corpo ≈ 1,5× mais alto que largo.
// Classes animadas pelo Portfolio: .can-tilt (mouse), .can-spin (balanço), .can-spindle (eixo gira com o filme).

const N = 32; // faces do corpo
const ARC = Math.PI / N; // largura de uma face em unidades de --cw (2·r·tan(π/N) ≈ π/N·cw)

const cw = (k: number) => `calc(var(--cw) * ${k})`;
const at = (y: number, rest: string) => `translate(-50%, -50%) translateY(${cw(y)}) ${rest}`;

// Rótulo planificado (1000 × 478 = circunferência × altura). x=500 fica de frente para quem olha.
const LABEL = (() => {
  const dx = Array.from({ length: 12 }, (_, r) =>
    [0, 1].map((c) => `<rect x="${70 + c * 34}" y="${60 + r * 30}" width="34" height="30" fill="${(r + c) % 2 ? "#1b2328" : "#c9d1d4"}"/>`).join(""),
  ).join("");
  const bars = Array.from({ length: 34 }, (_, i) => `<rect x="${880 + i * 3}" y="70" width="${[1, 2, 1, 3][i % 4]}" height="150" fill="#1b2328"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 478" preserveAspectRatio="none">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b8592"/><stop offset="1" stop-color="#4b616c"/></linearGradient></defs>
    <rect width="1000" height="478" fill="url(#g)"/>
    <rect width="1000" height="16" fill="#aeb8bc"/><rect y="462" width="1000" height="16" fill="#aeb8bc"/>
    <rect y="16" width="1000" height="3" fill="#2c3a41"/><rect y="459" width="1000" height="3" fill="#2c3a41"/>
    <rect x="20" y="40" width="168" height="398" fill="#f1ede6"/>${dx}
    <text x="154" y="300" transform="rotate(-90 154 300)" font-family="Arial, sans-serif" font-size="15" letter-spacing="3" fill="#1b2328">DX 400 · 36</text>
    <text x="280" y="240" transform="rotate(-90 280 240)" text-anchor="middle" font-family="Georgia, serif" font-size="22" letter-spacing="8" fill="#f1ede6" fill-opacity=".75">FOTOGRAFIA</text>
    <rect x="330" y="70" width="2" height="340" fill="#f1ede6" fill-opacity=".35"/><rect x="668" y="70" width="2" height="340" fill="#f1ede6" fill-opacity=".35"/>
    <circle cx="500" cy="130" r="54" fill="none" stroke="#f1ede6" stroke-width="3"/>
    <circle cx="500" cy="130" r="45" fill="none" stroke="#f1ede6" stroke-width="1" stroke-dasharray="2 5"/>
    <text x="500" y="149" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="52" fill="#f1ede6">GE</text>
    <text x="500" y="300" text-anchor="middle" font-family="Georgia, serif" font-size="118" fill="#f1ede6">400</text>
    <text x="500" y="346" text-anchor="middle" font-family="Georgia, serif" font-size="24" letter-spacing="7" fill="#f1ede6">GLÓRIA ELIZA</text>
    <text x="500" y="388" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" letter-spacing="5" fill="#f1ede6" fill-opacity=".7">FILME COLORIDO 35mm</text>
    <rect x="700" y="40" width="16" height="398" fill="#c9a27c"/>
    <text x="770" y="240" transform="rotate(-90 770 240)" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" letter-spacing="6" fill="#f1ede6">36 EXP · ISO 400</text>
    <rect x="860" y="50" width="130" height="190" fill="#f1ede6"/>${bars}
    <text x="925" y="300" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" fill="#f1ede6" fill-opacity=".6">GE·400·36</text>
  </svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
})();

const METAL_RIM = "linear-gradient(180deg, #f3f6f7 0%, #c3ccd0 35%, #8d989d 70%, #5f6b70 100%)";
const METAL_DISC = "radial-gradient(circle at 38% 32%, #f7f9fa 0%, #c8d0d3 38%, #8c979c 70%, #66727a 100%)";

// Anel de faces (corpo, aros, eixo): cada face gira STEP graus e é empurrada para fora pelo raio.
function Ring({ n, r, h, y, bg, size, offset = 0 }: { n: number; r: number; h: number; y: number; bg: string; size?: string; offset?: number }) {
  const arc = (2 * r * Math.tan(Math.PI / n)).toFixed(4);
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <div
          key={i}
          className="absolute top-1/2 left-1/2 [backface-visibility:hidden]"
          style={{
            width: `calc(var(--cw) * ${arc} + 1px)`,
            height: cw(h),
            transform: at(y, `rotateY(${i * (360 / n)}deg) translateZ(${cw(r)})`),
            backgroundImage: bg,
            backgroundSize: size,
            // cada face mostra o pedaço certo da textura; offset põe o centro do rótulo na face 0 (de frente)
            backgroundPositionX: size ? `calc(var(--cw) * ${-ARC} * ${(i + offset) % n})` : undefined,
          }}
        />
      ))}
    </>
  );
}

// Luz de estúdio vinda da esquerda: brilho especular em ~-32°, sombra crescendo até as bordas (mais forte à direita).
function shade(deg: number) {
  const spec = Math.max(0, 1 - Math.abs(deg + 32) / 16) * 0.34;
  if (spec > 0.02) return `rgb(255 255 255 / ${spec.toFixed(3)})`;
  const dark = Math.min(1, Math.max(0, (Math.abs(deg) - 18) / 72)) ** 1.4 * (deg > 0 ? 0.68 : 0.5);
  return `rgb(0 0 0 / ${dark.toFixed(3)})`;
}

function LightRing({ r, h, y }: { r: number; h: number; y: number }) {
  const arc = (2 * r * Math.tan(Math.PI / N)).toFixed(4);
  return (
    <>
      {Array.from({ length: N }, (_, i) => {
        const deg = i * (360 / N);
        const view = deg > 180 ? deg - 360 : deg; // -180..180, 0 = de frente
        if (Math.abs(view) > 100) return null; // faces de trás nunca aparecem
        return (
          <div
            key={i}
            className="pointer-events-none absolute top-1/2 left-1/2 [backface-visibility:hidden]"
            style={{ width: `calc(var(--cw) * ${arc} + 1px)`, height: cw(h), transform: at(y, `rotateY(${deg}deg) translateZ(${cw(r)})`), background: `linear-gradient(90deg, ${shade(view - 180 / N)}, ${shade(view + 180 / N)})` }}
          />
        );
      })}
    </>
  );
}

function Disc({ d, y, bg, children }: { d: number; y: number; bg: string; children?: ReactNode }) {
  return (
    <div className="absolute top-1/2 left-1/2 rounded-full" style={{ width: cw(d), height: cw(d), transform: at(y, "rotateX(90deg)"), background: bg }}>
      {children}
    </div>
  );
}

export default function Canister3D() {
  const bodyH = 1.5;
  const capH = 0.09;
  const bodyY = 0.08; // corpo um pouco abaixo do centro, para caber o eixo em cima
  const topRimY = bodyY - bodyH / 2 - capH / 2;
  const topDiscY = topRimY - capH / 2;
  const spindleH = 0.15;
  const spindleY = topDiscY - spindleH / 2;

  return (
    <div
      className="film-canister pointer-events-none absolute top-1/2 left-[3vw] z-10 -translate-y-1/2 max-sm:-left-8"
      style={{ ["--cw" as string]: "calc((var(--fh) + 56px) * 0.6)", ["--can-label" as string]: LABEL, width: cw(1.2), height: cw(1.95), perspective: "1600px" }}
      aria-hidden
    >
      {/* sombra projetada no filme */}
      <div className="absolute -right-6 bottom-[4%] h-[12%] w-[90%] rounded-[50%] bg-black/55 blur-xl" />
      <div className="can-tilt absolute inset-0 [transform-style:preserve-3d]" style={{ transform: "rotateX(-14deg)" }}>
        <div className="can-spin absolute inset-0 [transform-style:preserve-3d]" style={{ transform: "rotateY(-8deg)" }}>
          {/* corpo com rótulo */}
          <Ring n={N} r={0.5} h={bodyH} y={bodyY} bg="var(--can-label)" size={`calc(var(--cw) * ${Math.PI}) 100%`} offset={N / 2} />
          {/* aros metálicos de cima e de baixo, um pouco mais largos que o corpo */}
          <Ring n={N} r={0.53} h={capH} y={topRimY} bg={METAL_RIM} />
          <Ring n={N} r={0.53} h={capH} y={bodyY + bodyH / 2 + capH / 2} bg={METAL_RIM} />
          {/* degrau entre o corpo e o aro de baixo: sem ele aparecia o fundo pela fresta */}
          <Disc d={1.06} y={bodyY + bodyH / 2} bg="radial-gradient(circle, #6f7b81 60%, #aeb8bc 100%)" />
          {/* tampa de cima com relevo concêntrico */}
          <Disc d={1.06} y={topDiscY} bg={METAL_DISC}>
            <div className="absolute inset-[12%] rounded-full border border-black/15 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.4)]" />
          </Disc>
          {/* boca de feltro (lado direito), de onde o filme sai */}
          <div
            className="absolute top-1/2 left-1/2"
            style={{
              width: cw(0.16),
              height: cw(bodyH * 0.86),
              transform: at(bodyY, `rotateY(90deg) translateZ(${cw(0.52)})`),
              background: "repeating-linear-gradient(0deg, #141414 0 3px, #262626 3px 5px)",
              boxShadow: "inset 0 0 0 2px #0a0a0a",
            }}
          />
          {/* eixo: gira junto com o filme */}
          <div className="can-spindle absolute inset-0 [transform-style:preserve-3d]">
            <Ring n={12} r={0.16} h={spindleH} y={spindleY} bg="linear-gradient(180deg, #e9eef0, #7b878d)" />
            <Disc d={0.32} y={spindleY - spindleH / 2} bg={METAL_DISC}>
              <div className="absolute top-1/2 left-[18%] h-[22%] w-[64%] -translate-y-1/2 rounded-sm bg-[#1d2529]" />
            </Disc>
          </div>
        </div>
        {/* luz fixa: um anel com a MESMA geometria do cilindro, fora do .can-spin (não gira).
            Cada face recebe a sombra/brilho do ângulo em que está → a luz casa com a silhueta, sem bordas sobrando. */}
        <LightRing r={0.506} h={bodyH} y={bodyY} />
        <LightRing r={0.536} h={capH} y={topRimY} />
        <LightRing r={0.536} h={capH} y={bodyY + bodyH / 2 + capH / 2} />
      </div>
    </div>
  );
}
