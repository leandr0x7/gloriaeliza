// Câmera em camadas SVG para o "mergulho na lente". Só desenho: a animação vive no Portfolio (useGSAP),
// para ser criada depois do ScrollSmoother. Todas as camadas ficam centradas no centro da lente.
// --R = raio do barril em px. Corpo = 5R de largura (no SVG o barril tem raio 200 numa largura de 1000).

const layer = "cam-layer pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 will-change-transform";
const ring = { width: "calc(var(--R) * 2)", height: "calc(var(--R) * 2)" };

export default function CameraDive() {
  return (
    <section className="cam paper relative h-dvh overflow-hidden" style={{ ["--R" as string]: "min(22vh, 30vw)" }} aria-label="Entre no meu olhar">
      <div className="cam-intro absolute inset-x-0 top-[10vh] z-20 text-center">
        <h2 className="font-display text-5xl text-slate-ink sm:text-7xl">Entre no meu olhar</h2>
        <p className="mt-3 text-sm text-slate-deep/70">Continue rolando</p>
      </div>

      <div className="cam-rig absolute inset-0">
        {/* corpo da câmera: fica POR BAIXO dos anéis; a área da lente é escura para não abrir frestas no mergulho */}
        <svg viewBox="0 0 1000 640" className="cam-body pointer-events-none absolute top-1/2 left-1/2 will-change-transform" style={{ width: "calc(var(--R) * 5)", translate: "-50% -56.25%" }} aria-hidden>
          <defs>
            <linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#34454d" /><stop offset="1" stopColor="#1a252b" /></linearGradient>
            <linearGradient id="metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#9aa7ad" /><stop offset="0.5" stopColor="#e4e9eb" /><stop offset="1" stopColor="#7d8b92" /></linearGradient>
            <pattern id="leather" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.3" fill="#000" fillOpacity="0.28" /></pattern>
          </defs>
          {/* sapata, prisma e botões */}
          <rect x="452" y="38" width="96" height="14" rx="3" fill="#56666e" />
          <path d="M372 134 L408 60 Q413 50 425 50 H575 Q587 50 592 60 L628 134 Z" fill="url(#body)" />
          <text x="500" y="112" textAnchor="middle" fontSize="15" letterSpacing="5" fill="#dfe4e6" fillOpacity="0.8" fontFamily="Georgia, serif">GLÓRIA ELIZA</text>
          <rect x="176" y="106" width="118" height="30" rx="8" fill="#26343b" />
          {Array.from({ length: 9 }, (_, i) => <rect key={i} x={186 + i * 12} y="110" width="4" height="22" rx="1" fill="#3e4f57" />)}
          <rect x="760" y="114" width="92" height="22" rx="6" fill="#26343b" />
          <ellipse cx="806" cy="110" rx="34" ry="9" fill="url(#metal)" />
          {/* corpo */}
          <path
            fill="url(#body)"
            d="M96 132 H904 A56 56 0 0 1 960 188 V546 A56 56 0 0 1 904 602 H96 A56 56 0 0 1 40 546 V188 A56 56 0 0 1 96 132 Z"
          />
          <path d="M96 132 H232 V602 H96 A56 56 0 0 1 40 546 V188 A56 56 0 0 1 96 132 Z" fill="url(#leather)" />
          <rect x="40" y="440" width="920" height="162" rx="0" fill="url(#leather)" opacity="0.6" style={{ clipPath: "inset(0 0 0 0 round 0 0 56px 56px)" }} />
          <circle cx="500" cy="360" r="205" fill="#0f161a" />
          <circle cx="500" cy="360" r="212" fill="none" stroke="url(#metal)" strokeWidth="10" />
          <circle cx="262" cy="190" r="9" fill="#e9c27a" fillOpacity="0.85" />
          <rect x="40" y="132" width="920" height="60" rx="0" fill="#fff" fillOpacity="0.05" />
        </svg>

        {/* barril externo, anel de foco e anel com inscrição */}
        <svg viewBox="-100 -100 200 200" className={`cam-ring-a ${layer}`} style={ring} aria-hidden>
          <defs>
            <radialGradient id="barrel" r="0.7"><stop offset="0.6" stopColor="#2e3d44" /><stop offset="1" stopColor="#151e23" /></radialGradient>
          </defs>
          <circle r="99" fill="url(#barrel)" stroke="#6b7f88" strokeWidth="1.2" />
          <circle r="94" fill="none" stroke="#0f161a" strokeWidth="2" />
        </svg>
        <svg viewBox="-100 -100 200 200" className={`cam-ring-b ${layer}`} style={ring} aria-hidden>
          <circle r="90" fill="#1a242a" />
          {Array.from({ length: 90 }, (_, i) => (
            <line key={i} x1="0" y1="-81" x2="0" y2="-89.5" stroke="#3b4c55" strokeWidth="2.4" transform={`rotate(${i * 4})`} />
          ))}
        </svg>
        <svg viewBox="-100 -100 200 200" className={`cam-ring-c ${layer}`} style={ring} aria-hidden>
          <defs><path id="lens-text" d="M0 -71 A71 71 0 1 1 -0.01 -71" /></defs>
          <circle r="79" fill="#10171b" stroke="#3d4e57" strokeWidth="0.8" />
          <text fontSize="6.6" letterSpacing="1.6" fill="#d7dde0" fillOpacity="0.75" fontFamily="Inter, sans-serif">
            <textPath href="#lens-text">GLÓRIA ELIZA · 50mm 1:1.4 · MINHA ESSÊNCIA · MEU OLHAR · MINHA FOTOGRAFIA ·</textPath>
          </text>
        </svg>

        {/* "vidro": é a próxima seção vista pela lente; o recorte circular cresce até cobrir a tela */}
        <div className="cam-glass slate-bg absolute inset-0 grid place-items-center text-center text-paper" style={{ clipPath: "circle(calc(var(--R) * 0.64) at 50% 50%)" }}>
          <div className="cam-glass-text px-6">
            <p className="font-display text-5xl leading-none sm:text-7xl">Por trás das lentes</p>
          </div>
        </div>

        {/* diafragma: disco escuro com abertura hexagonal + arestas das lâminas */}
        <svg viewBox="-100 -100 200 200" className={`cam-blades ${layer}`} style={ring} aria-hidden>
          <path
            fillRule="evenodd"
            fill="#0b1114"
            d={`M-64 0a64 64 0 1 0 128 0a64 64 0 1 0 -128 0Z M${hex(24)}Z`}
          />
          {Array.from({ length: 6 }, (_, i) => (
            <path key={i} d={`M${pt(24, i * 60)} L${pt(64, i * 60 + 75)}`} stroke="#26343b" strokeWidth="1.2" fill="none" />
          ))}
        </svg>

        {/* reflexos do vidro + aro metálico */}
        <svg viewBox="-100 -100 200 200" className={`cam-fx ${layer}`} style={ring} aria-hidden>
          <defs>
            <radialGradient id="glass" r="0.5"><stop offset="0.55" stopColor="#0b1114" stopOpacity="0" /><stop offset="1" stopColor="#0b1114" stopOpacity="0.75" /></radialGradient>
            <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#dfe5e7" /><stop offset="0.5" stopColor="#56666e" /><stop offset="1" stopColor="#c3cdd1" /></linearGradient>
          </defs>
          <circle r="64" fill="url(#glass)" />
          <path d="M-44 -30 A54 54 0 0 1 20 -51" stroke="#fff" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" fill="none" />
          <circle cx="30" cy="34" r="4" fill="#fff" fillOpacity="0.25" />
          <circle r="65.5" fill="none" stroke="url(#rim)" strokeWidth="3" />
        </svg>


      </div>

      {/* "clique" do obturador no fim do mergulho */}
      <div className="cam-flash pointer-events-none absolute inset-0 z-30 bg-white opacity-0" />
    </section>
  );
}

const pt = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
};
const hex = (r: number) => Array.from({ length: 6 }, (_, i) => pt(r, i * 60)).join(" L");
