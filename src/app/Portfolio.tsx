"use client";

import { useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import CameraDive from "./CameraDive";
import FilmRoll from "./FilmRoll";
import Coverflow from "./Coverflow";
import Lightbox, { type Shot } from "./Lightbox";
import { whatsappGloria as WA_URL } from "@/lib/format";

gsap.registerPlugin(useGSAP, ScrollTrigger, ScrollSmoother, SplitText);

// ================================================================ conteúdo
export type Moment = { src: string; tag: string; title: string };
export type Favorite = { src: string; title: string; text: string };

const INSTAGRAM = "gloriaelizaphoto";
const IG_URL = `https://instagram.com/${INSTAGRAM}`;
const WA_ORCAMENTO = WA_URL("Oi, Glória! Vim pela área do cliente do site e queria falar sobre um orçamento.");
const F = (n: string) => `/fotos/${n}.jpg`; // 1200px
const S = (n: string) => `/fotos/${n}-sm.jpg`; // 600px, para miniaturas
const XL = (n: string) => `/fotos/${n}-xl.jpg`; // 2000px, só para o hero em tela cheia

// Hero: fotos vistas "pelo visor". pos = enquadramento do rosto quando a foto vertical vira tela horizontal.
const HERO = [
  { n: "ensaio-costas-2", pos: "50% 22%", cap: "Ensaio no jardim" },
  { n: "pre-wedding-praia", pos: "50% 45%", cap: "Pré-wedding na praia" },
  { n: "ensaio-noite-1", pos: "50% 18%", cap: "Ensaio ao entardecer" },
  { n: "ensaio-cachos-2", pos: "50% 20%", cap: "Ensaio individual" },
  { n: "retrato-varanda-1", pos: "50% 16%", cap: "Ensaio na varanda" },
  { n: "ensaio-jardim-1", pos: "50% 20%", cap: "Luz da tarde" },
];

// Fotos de exemplo: usadas enquanto a seção estiver vazia no painel /admin/site.
// Momentos: as 5 primeiras aparecem em todo lugar; da 6ª à 9ª só no desktop (no celular a rolagem ficaria longa).
const DEFAULT_MOMENTS: Moment[] = [
  { src: F("pre-wedding-abraco"), tag: "Pré-wedding", title: "O abraço antes do sim" },
  { src: F("ensaio-jardim-1"), tag: "Ensaio individual", title: "Luz da tarde" },
  { src: F("quinze-anos"), tag: "Aniversário", title: "Quinze anos" },
  { src: F("casal-abraco"), tag: "Casal", title: "Cumplicidade" },
  { src: F("ensaio-cachos-1"), tag: "Ensaio individual", title: "Cachos ao vento" },
  { src: F("casamento-civil-1"), tag: "Casamento civil", title: "Agora é oficial" },
  { src: F("familia-mae-filho-2"), tag: "Família", title: "Colo de mãe" },
  { src: F("infantil-aniversario"), tag: "Infantil", title: "Primeiro aninho" },
  { src: F("evento-pregacao"), tag: "Eventos", title: "A palavra" },
];
// "Por trás das lentes" → galeria horizontal de favoritos
const DEFAULT_FAVORITES: Favorite[] = [
  { src: F("ensaio-costas-2"), title: "Elegância", text: "O vestido, o jardim e um olhar por cima do ombro." },
  { src: F("familia-mae-filho-1"), title: "Laço", text: "Um beijo de mãe que atravessa os anos." },
  { src: F("pre-wedding-praia"), title: "Pé na areia", text: "O mar ao fundo e só os dois no mundo." },
  { src: F("quinze-anos-pb"), title: "Quinze", text: "Preto e branco para um momento atemporal." },
  { src: F("ensaio-noite-2"), title: "Golden hour", text: "A última luz do dia no sorriso certo." },
  { src: F("casamento-civil-2"), title: "O buquê", text: "Um olhar para trás antes de dizer sim." },
  { src: F("ensaio-feminino-2"), title: "Natural", text: "Pedra, cabelo solto e confiança." },
  { src: F("evento-louvor"), title: "Louvor", text: "A voz e a fé no mesmo instante." },
  { src: F("marca-barbeiro-2"), title: "Ofício", text: "Retrato profissional para uma marca com personalidade." },
  { src: F("retrato-intimo"), title: "Silêncio", text: "Um retrato próximo, sem pressa." },
];
// Carrossel organizado por nicho: a etiqueta mostra o tipo de trabalho.
const DEFAULT_DESTAQUES: Moment[] = [
  { src: F("retrato-varanda-1"), tag: "Ensaio feminino", title: "Sol de fim de tarde" },
  { src: F("ensaio-feminino-1"), tag: "Ensaio feminino", title: "Olhar" },
  { src: F("pre-wedding-praia"), tag: "Pré-wedding", title: "Pé na areia" },
  { src: F("casamento-civil-1"), tag: "Casamento civil", title: "Agora é oficial" },
  { src: F("casamento-civil-2"), tag: "Casamento civil", title: "O buquê" },
  { src: F("quinze-anos-pb"), tag: "15 anos", title: "Atemporal" },
  { src: F("infantil-aniversario"), tag: "Infantil", title: "Primeiro aninho" },
  { src: F("familia-mae-filho-2"), tag: "Família", title: "Colo de mãe" },
  { src: F("marca-barbeiro-1"), tag: "Marcas", title: "Identidade" },
  { src: F("evento-ministracao"), tag: "Eventos", title: "Ministração" },
  { src: F("ensaio-cachos-2"), tag: "Ensaio individual", title: "Autêntica" },
];
// "Cada clique, uma história" → rolo de filme
const DEFAULT_FILM: Moment[] = [
  { src: S("ensaio-mesa-1"), tag: "Ensaio", title: "Sorriso" },
  { src: S("evento-adoracao"), tag: "Evento", title: "Adoração" },
  { src: S("pre-wedding-praia"), tag: "Pré-wedding", title: "Pé na areia" },
  { src: S("ensaio-feminino-1"), tag: "Ensaio", title: "Olhar" },
  { src: S("infantil-aniversario"), tag: "Infantil", title: "Primeiro aninho" },
  { src: S("casamento-civil-1"), tag: "Casamento civil", title: "Agora é oficial" },
  { src: S("evento-celebracao"), tag: "Evento", title: "Celebração" },
  { src: S("quinze-anos"), tag: "Aniversário", title: "Quinze anos" },
  { src: S("marca-barbeiro-1"), tag: "Marca", title: "Identidade" },
  { src: S("familia-mae-filho-1"), tag: "Família", title: "Laço" },
  { src: S("ensaio-cachos-1"), tag: "Ensaio", title: "Cachos" },
  { src: S("evento-ministracao"), tag: "Evento", title: "Ministração" },
  { src: S("casal-abraco"), tag: "Casal", title: "Juntos" },
  { src: S("ensaio-feminino-2"), tag: "Ensaio", title: "Natural" },
  { src: S("evento-louvor"), tag: "Evento", title: "Louvor" },
  { src: S("ensaio-noite-4"), tag: "Ensaio", title: "Noite" },
];const SERVICOS = [
  { name: "Ensaio individual", price: "R$ 300", img: F("ensaio-jardim-2"), text: "Até 1 hora de ensaio externo, 20 fotos editadas, direção durante todo o ensaio e entrega digital em alta qualidade.", msg: "Oi, Glória! Vi seu site e quero agendar um ensaio individual. Pode me passar as datas disponíveis?" },
  { name: "Ensaio de casal", price: "R$ 400", img: F("casal-abraco"), text: "Até 1h30 de ensaio externo, 30 fotos editadas, direção e registros espontâneos dos dois.", msg: "Oi, Glória! Vi seu site e quero agendar um ensaio de casal. Pode me passar as datas disponíveis?" },
  { name: "Pré-wedding", price: "R$ 550", img: F("pre-wedding-praia"), text: "Até 2 horas de ensaio e 50 fotos editadas para contar a história antes do grande dia.", msg: "Oi, Glória! Vi seu site e quero fazer um pré-wedding. Pode me passar as datas disponíveis?" },
  { name: "Aniversário", price: "R$ 600", img: F("quinze-anos"), text: "Até 2 horas de cobertura com fotos espontâneas e posadas dos principais momentos da festa.", msg: "Oi, Glória! Vi seu site e quero contratar a cobertura de um aniversário. Você tem disponibilidade na minha data?" },
  { name: "Casamento civil", price: "R$ 650", img: F("casamento-civil-1"), text: "Até 2 horas de cobertura da cerimônia, dos noivos e das fotos com familiares e amigos.", msg: "Oi, Glória! Vi seu site e quero contratar a cobertura do meu casamento civil. Você tem disponibilidade na minha data?" },
  { name: "Eventos", price: "a partir de R$ 700", img: F("evento-pregacao"), text: "Cobertura personalizada, com momentos espontâneos e fotos posadas quando necessário.", msg: "Oi, Glória! Vi seu site e quero um orçamento para a cobertura de um evento. Você tem disponibilidade na minha data?" },
];
const VALORES = [
  ["Emoção", "Fotografias que despertam sentimentos."],
  ["Identidade", "Imagens que traduzem pessoas e marcas."],
  ["Conexão", "Fotografias que aproximam e comunicam."],
  ["Memória", "Momentos para guardar e reviver."],
];
const MANIFESTO = "Fotografar é mais do que registrar uma imagem. É perceber detalhes, sentimentos e momentos que merecem ser lembrados — para que, ao olhar de novo, você sinta tudo outra vez.";
const INSTA = ["ensaio-taca", "pre-wedding-abraco", "ensaio-jardim-1", "quinze-anos", "ensaio-cachos-2", "casal-abraco", "ensaio-noite-1", "ensaio-praia-rosa"].map(S);
const NAV = [["Trabalhos", "#trabalhos"], ["Álbum", "/album"], ["Sobre", "#sobre"], ["Serviços", "#servicos"], ["Contato", "#contato"]];
// Grid editorial assimétrico dos "momentos" (desktop): colunas, deslocamento vertical e proporção diferentes.
const MOMENT_LAYOUT = [
  { col: "lg:col-span-5", ratio: "aspect-[4/5]" },
  { col: "lg:col-span-3 lg:col-start-7 lg:mt-40", ratio: "aspect-[3/4]" },
  { col: "lg:col-span-3 lg:col-start-10 lg:-mt-10", ratio: "aspect-[2/3]" },
  { col: "lg:col-span-4 lg:col-start-2 lg:-mt-24", ratio: "aspect-[3/4]" },
  { col: "lg:col-span-5 lg:col-start-7 lg:mt-12", ratio: "aspect-[4/5]" },
  { col: "lg:col-span-3 lg:col-start-1 lg:mt-10", ratio: "aspect-[3/4]" },
  { col: "lg:col-span-4 lg:col-start-5 lg:-mt-24", ratio: "aspect-[4/5]" },
  { col: "lg:col-span-3 lg:col-start-10 lg:mt-16", ratio: "aspect-[2/3]" },
  { col: "lg:col-span-5 lg:col-start-3 lg:-mt-6", ratio: "aspect-[5/4]", pos: "50% 8%" }, // quadro horizontal: retrato vertical sobe para não cortar o rosto
];

// ================================================================ página
export default function Portfolio({
  momentos = DEFAULT_MOMENTS,
  favoritos = DEFAULT_FAVORITES,
  destaques = DEFAULT_DESTAQUES,
  filme = DEFAULT_FILM,
  historia = { src: F("ensaio-noite-1"), title: "Histórias que merecem ser lembradas." },
}: { momentos?: Moment[]; favoritos?: Favorite[]; destaques?: Moment[]; filme?: Moment[]; historia?: { src: string; title: string } }) {
  const root = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<{ shots: Shot[]; index: number } | null>(null);

  // Clique numa foto marcada com data-zoom abre em tela cheia; as setas percorrem as fotos da mesma seção.
  function openZoom(e: ReactMouseEvent) {
    const img = (e.target as Element).closest<HTMLImageElement>("img[data-zoom]");
    if (!img) return;
    const big = (src: string) => src.replace(/-sm\.jpg$/, ".jpg"); // miniatura → versão grande
    const scope = img.closest("section") ?? document;
    const shots: Shot[] = [];
    scope.querySelectorAll<HTMLImageElement>("img[data-zoom]").forEach((el) => {
      const src = big(el.dataset.full ?? el.getAttribute("src") ?? "");
      if (!shots.some((s) => s.src === src)) shots.push({ src, alt: el.alt }); // o rolo de filme repete as fotos
    });
    setZoom({ shots, index: Math.max(0, shots.findIndex((s) => s.src === big(img.dataset.full ?? img.getAttribute("src") ?? ""))) });
  }

  // Skills GSAP: ScrollSmoother criado ANTES dos ScrollTriggers; useGSAP+scope; matchMedia p/ reduced-motion;
  // SplitText com autoSplit/onSplit; quickTo p/ o que segue o mouse; só transform/opacity/clip-path.
  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      // Celular e tablet: rolagem nativa e só efeitos baratos. A mesma condição está no globals.css.
      const lite = matchMedia("(max-width: 767px), (hover: none)").matches;

      mm.add("(prefers-reduced-motion: reduce)", () => gsap.set(".loader", { display: "none" }));

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // ---------------------------------------------- rolagem suave + parallax por atributo (data-speed)
        const smoother = lite ? null : ScrollSmoother.create({ wrapper: "#smooth-wrapper", content: "#smooth-content", smooth: 1, effects: true });
        // fontes mudam a altura dos títulos depois do primeiro cálculo → recalcula os pontos de fixação
        document.fonts.ready.then(() => ScrollTrigger.refresh());
        const onClick = (e: MouseEvent) => {
          const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
          if (!a || !smoother) return; // sem smoother, a âncora nativa resolve
          e.preventDefault();
          smoother.scrollTo(a.getAttribute("href")!, true, "top 64px");
        };
        root.current!.addEventListener("click", onClick);
        ScrollTrigger.create({ start: 40, onToggle: (s) => q(".nav")[0]?.classList.toggle("scrolled", s.isActive) });

        // ---------------------------------------------- abertura: contador → cortina → nome + foto
        const count = { v: 0 };
        const intro = gsap.timeline({ defaults: { ease: "power4.inOut" } });
        intro
          .from(".loader-name", { yPercent: 110, duration: 0.9, ease: "power4.out" })
          .to(count, { v: 100, duration: 1.2, ease: "power2.inOut", onUpdate: () => (q(".loader-count")[0].textContent = String(Math.round(count.v))) }, "<")
          .to(".loader-top", { yPercent: -100, duration: 1.1 })
          .to(".loader-bottom", { yPercent: 100, duration: 1.1 }, "<")
          .to(".loader-text", { autoAlpha: 0, duration: 0.4 }, "<")
          .set(".loader", { display: "none" });
        // o diafragma abre e revela a primeira foto; o visor se monta dos cantos para dentro
        if (!lite) intro.fromTo(".hero-iris", { "--iris": "0vmax" }, { "--iris": "120vmax", duration: 1.6, ease: "power3.inOut" }, "-=0.5");
        intro
          .from(".vf-corner", { scale: 1.8, autoAlpha: 0, duration: 1.1, stagger: 0.06, ease: "power3.out" }, "-=0.9")
          .from(".vf-focus", { scale: 2.2, autoAlpha: 0, duration: 0.8, ease: "back.out(2)" }, "-=0.6")
          .from(".vf-info > *", { y: 10, autoAlpha: 0, duration: 0.7, stagger: 0.08, ease: "power2.out" }, "-=0.5");
        SplitText.create(".hero-title", {
          type: "lines, words",
          mask: "lines",
          autoSplit: true,
          onSplit: (self) => intro.from(self.words, { yPercent: 120, duration: 1.2, stagger: 0.08, ease: "power4.out" }, 2.4),
        });
        intro
          .from(".hero-script", { autoAlpha: 0, x: -24, duration: 1.3, ease: "power3.out" }, 2.9)
          .from(".hero-in", { y: 24, autoAlpha: 0, duration: 1, stagger: 0.1, ease: "power3.out" }, 3.1);

        // slideshow pelo visor: zoom lento + "clique" do obturador (diafragma fecha e reabre) na troca
        const slides = q(".hero-slide");
        const D = 5.5;
        const show = gsap.timeline({ repeat: -1, paused: true });
        slides.forEach((s, i) => {
          const next = slides[(i + 1) % slides.length];
          const n = (i + 1) % slides.length;
          const caption = () => {
            q(".hero-cap")[0].textContent = next.dataset.cap ?? "";
            q(".hero-count")[0].textContent = String(n + 1).padStart(2, "0");
          };
          if (lite) {
            // celular: troca suave, sem máscara animada em tela cheia
            show.to(next, { autoAlpha: 1, duration: 0.8 }, (i + 1) * D - 0.8).to(s, { autoAlpha: 0, duration: 0.8 }, "<").call(caption, undefined, (i + 1) * D - 0.8);
            return;
          }
          show
            .fromTo(s, { scale: 1.14 }, { scale: 1, duration: D, ease: "none" }, i * D)
            .to(".hero-iris", { "--iris": "0vmax", duration: 0.35, ease: "power3.in" }, (i + 1) * D - 0.35)
            .set(s, { autoAlpha: 0 }, (i + 1) * D)
            .set(next, { autoAlpha: 1 }, (i + 1) * D)
            .call(caption, undefined, (i + 1) * D)
            .to(".hero-iris", { "--iris": "120vmax", duration: 0.7, ease: "power3.out" }, (i + 1) * D + 0.05);
        });
        intro.call(() => show.play(), undefined, 2.2);
        // fora da tela, o slideshow pausa
        ScrollTrigger.create({ start: 0, end: () => innerHeight, onLeave: () => show.pause(), onEnterBack: () => intro.progress() === 1 && show.play() });

        // ao rolar: o visor se abre para fora e some, a foto aproxima, o texto sobe
        const heroST = { trigger: ".hero", start: "top top", end: "bottom top", scrub: true };
        if (lite) gsap.to(".hero-dim", { opacity: 0.7, ease: "none", scrollTrigger: { start: 0, end: () => innerHeight, scrub: true } }); // o hero fica parado por CSS (sticky)
        else {
        gsap.to(".vf-corner-tl", { x: -80, y: -80, autoAlpha: 0, ease: "none", scrollTrigger: heroST });
        gsap.to(".vf-corner-tr", { x: 80, y: -80, autoAlpha: 0, ease: "none", scrollTrigger: heroST });
        gsap.to(".vf-corner-bl", { x: -80, y: 80, autoAlpha: 0, ease: "none", scrollTrigger: heroST });
        gsap.to(".vf-corner-br", { x: 80, y: 80, autoAlpha: 0, ease: "none", scrollTrigger: heroST });
        gsap.to([".vf-focus", ".vf-info"], { autoAlpha: 0, ease: "none", scrollTrigger: { ...heroST, end: "40% top" } });
        gsap.to(".hero-slides", { scale: 1.12, yPercent: 10, ease: "none", scrollTrigger: heroST });
        gsap.to(".hero-copy", { yPercent: -40, autoAlpha: 0, ease: "none", scrollTrigger: { ...heroST, start: "15% top", end: "75% top" } });
        // o hero fica parado e a seção "Sobre" sobe por cima dele, como uma folha; o hero escurece por baixo
        ScrollTrigger.create({ trigger: ".hero", start: "top top", end: "bottom top", pin: true, pinSpacing: false });
        gsap.to(".hero-dim", { opacity: 0.7, ease: "none", scrollTrigger: heroST });
        }

        // ---------------------------------------------- títulos: linhas sobem por máscara
        q(".split").forEach((el) =>
          SplitText.create(el, {
            type: "lines",
            mask: "lines",
            autoSplit: true,
            onSplit: (self) => gsap.from(self.lines, { yPercent: 105, duration: 1.2, stagger: 0.1, ease: "power4.out", scrollTrigger: { trigger: el, start: "top 88%" } }),
          }),
        );

        // ---------------------------------------------- sobre: foto desce por trás da moldura tracejada
        gsap.fromTo(".about-photo", { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 1.6, ease: "power4.inOut", scrollTrigger: { trigger: ".about", start: "top 70%" } });

        // ---------------------------------------------- manifesto: palavras acendem conforme o scroll
        gsap.fromTo(".word", { opacity: 0.14 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: ".manifesto", start: "top 75%", end: "bottom 50%", scrub: true } });

        // ---------------------------------------------- momentos: cada foto revela de baixo para cima
        q(".moment-img").forEach((el) =>
          gsap.fromTo(el, { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 1.4, ease: "power4.inOut", scrollTrigger: { trigger: el, start: "top 88%" } }),
        );
        if (!lite) gsap.to(".moments-wrap", { scale: 0.92, autoAlpha: 0.35, ease: "none", scrollTrigger: { trigger: ".cam", start: "top bottom", end: "top top", scrub: true } });

        // ---------------------------------------------- mergulho na câmera (fixado, 3 telas de scroll)
        const R = () => Math.min(innerHeight * 0.22, innerWidth * 0.3);
        gsap.set(".cam-body", { transformOrigin: "50% 56.25%" });
        // celular: fixa por CSS (sticky) e amplia bem menos, porque 9× estoura a memória gráfica; quem cobre a tela é o recorte do vidro
        const zoom = (desktop: number, celular: number) => (lite ? celular : desktop);
        gsap
          .timeline({ defaults: { ease: "none" }, scrollTrigger: lite ? { trigger: ".cam-track", start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: true } : { trigger: ".cam", start: "top top", end: "+=300%", pin: true, scrub: true, invalidateOnRefresh: true } })
          .from(".cam-rig", { scale: 0.7, rotate: -8, yPercent: 8, duration: 0.18, ease: "power2.out" })
          .to(".cam-intro", { autoAlpha: 0, y: -40, duration: 0.12 }, 0.14)
          .to(".cam-ring-b", { rotate: 120, duration: 0.3 }, 0.05)
          .to(".cam-body", { scale: zoom(9, 2.6), duration: 0.55, ease: "power2.in" }, 0.25)
          .to(".cam-body", { autoAlpha: 0, duration: 0.1 }, zoom(0.7, 0.9))
          .to(".cam-ring-a", { scale: zoom(8, 2.6), duration: 0.55, ease: "power2.in" }, 0.3)
          .to(".cam-ring-b", { scale: zoom(6.5, 2.4), rotate: 300, duration: 0.55, ease: "power2.in" }, 0.33)
          .to(".cam-ring-c", { scale: zoom(5, 2.2), rotate: -140, duration: 0.55, ease: "power2.in" }, 0.36)
          .to(".cam-blades", { scale: zoom(7, 2.4), rotate: 90, duration: 0.5, ease: "power2.in" }, 0.4)
          .to(".cam-fx", { scale: zoom(4, 1.8), autoAlpha: 0, duration: 0.4, ease: "power2.in" }, 0.4)
          .fromTo(".cam-glass", { clipPath: () => `circle(${R() * 0.64}px at 50% 50%)` }, { clipPath: () => `circle(${Math.hypot(innerWidth, innerHeight) / 2 + 20}px at 50% 50%)`, duration: 0.45, ease: "power3.in" }, 0.45)
          .to([".cam-ring-a", ".cam-ring-b", ".cam-ring-c", ".cam-blades"], { autoAlpha: 0, duration: 0.08 }, zoom(0.85, 0.7))
          .fromTo(".cam-glass-text", { scale: 0.35, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.25, ease: "power2.out" }, 0.75)
          .to(".cam-flash", { opacity: 0.55, duration: 0.03 }, 0.86)
          .to(".cam-flash", { opacity: 0, duration: 0.08 }, 0.89);

        // ---------------------------------------------- favoritos: horizontal fixado + inclinação pela velocidade (desktop)
        mm.add("(min-width: 768px)", () => {
          const track = q(".fav-track")[0];
          const dist = () => Math.max(1, track.scrollWidth - window.innerWidth); // poucas fotos: a faixa pode caber inteira na tela
          const skew = gsap.quickTo(q(".fav-card"), "skewX", { duration: 0.4, ease: "power3" });
          const slide = gsap.to(track, {
            x: () => -dist(),
            ease: "none",
            scrollTrigger: {
              trigger: ".favs", start: "top top", end: () => "+=" + dist(), pin: true, scrub: true, invalidateOnRefresh: true,
              onUpdate: (self) => skew(gsap.utils.clamp(-8, 8, self.getVelocity() / -250)),
            },
          });
          q(".fav-img").forEach((el) =>
            gsap.fromTo(el, { xPercent: -10, scale: 1.15 }, { xPercent: 10, scale: 1, ease: "none", scrollTrigger: { trigger: el.parentElement, containerAnimation: slide, start: "left right", end: "right left", scrub: true } }),
          );
          gsap.to(".fav-progress", { scaleX: 1, ease: "none", scrollTrigger: { trigger: ".favs", start: "top top", end: () => "+=" + dist(), scrub: true } });
        });
        // a seção seguinte sobe por cima da escura, que recua
        if (!lite) gsap.to(".fav-wrap", { scale: 0.92, transformOrigin: "50% 100%", ease: "none", scrollTrigger: { trigger: "#destaques", start: "top bottom", end: "top 20%", scrub: true } });
        if (!lite) gsap.to(".fav-shade", { opacity: 0.6, ease: "none", scrollTrigger: { trigger: "#destaques", start: "top bottom", end: "top 20%", scrub: true } });

        // ---------------------------------------------- rolo de filme
        gsap.from(".film-canister", { xPercent: -130, rotate: -25, duration: 1.4, ease: "power3.out", scrollTrigger: { trigger: ".film-main", start: "top 80%" } });
        gsap.fromTo(".film-unroll", { clipPath: "inset(-90px 100% -90px 0)" }, { clipPath: "inset(-90px 0% -90px 0)", duration: 2.2, delay: 0.5, ease: "power2.inOut", scrollTrigger: { trigger: ".film-main", start: "top 80%" } });
        const film = gsap.fromTo(".film-track", { xPercent: -50 }, { xPercent: 0, duration: filme.length * 3.5, ease: "none", repeat: -1 });
        // cartucho 3D: o eixo gira com o filme; o corpo balança devagar mostrando que é um objeto de verdade
        const spindle = gsap.to(".can-spindle", { rotateY: -360, duration: 2.4, ease: "none", repeat: -1, paused: lite });
        const loops = lite
          ? [film]
          : [film, spindle, gsap.fromTo(".film-track-bg", { xPercent: 0 }, { xPercent: -50, duration: filme.length * 6, ease: "none", repeat: -1 }), gsap.fromTo(".can-spin", { rotateY: -16 }, { rotateY: 10, duration: 5, ease: "sine.inOut", repeat: -1, yoyo: true })];
        ScrollTrigger.create({ trigger: ".film-sec", start: "top bottom", end: "bottom top", onToggle: (s) => loops.forEach((t) => (s.isActive ? t.play() : t.pause())) });
        const filmEl = q(".film-main")[0];
        const slow = () => [film, spindle].forEach((t) => gsap.to(t, { timeScale: 0.08, duration: 0.9, ease: "power3.out", overwrite: true }));
        const go = () => [film, spindle].forEach((t) => gsap.to(t, { timeScale: 1, duration: 1.2, ease: "power2.inOut", overwrite: true }));
        filmEl.addEventListener("pointerenter", slow);
        filmEl.addEventListener("pointerleave", go);
        // inclinação do cartucho segue o mouse dentro da seção
        const tiltX = gsap.quickTo(".can-tilt", "rotateX", { duration: 0.8, ease: "power3" });
        const tiltY = gsap.quickTo(".can-tilt", "rotateY", { duration: 0.8, ease: "power3" });
        gsap.set(".can-tilt", { rotateX: -14, rotateY: 0 });
        const filmSec = q(".film-sec")[0] as HTMLElement;
        const tilt = (e: PointerEvent) => {
          const r = filmSec.getBoundingClientRect();
          tiltY(((e.clientX - r.left) / r.width - 0.5) * 22);
          tiltX(-14 - ((e.clientY - r.top) / r.height - 0.5) * 14);
        };
        filmSec.addEventListener("pointermove", tilt);

        // ---------------------------------------------- citação: moldura pequena se expande até tela cheia (fixada)
        gsap.timeline({ scrollTrigger: lite ? { trigger: ".expand-track", start: "top top", end: "bottom bottom", scrub: true } : { trigger: ".expand", start: "top top", end: "+=140%", pin: true, scrub: true } })
          .fromTo(".expand-frame", { clipPath: "inset(20% 34% 20% 34%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none" })
          .fromTo(".expand-frame img", { scale: 1.4 }, { scale: 1, ease: "none" }, "<")
          .from(".expand-title", { autoAlpha: 0, yPercent: 30, ease: "none" }, "<0.3");

        // ---------------------------------------------- contato abre em círculo sobre o escuro
        if (!lite) gsap.fromTo("#contato", { clipPath: "circle(0% at 50% 100%)" }, { clipPath: "circle(150% at 50% 100%)", ease: "none", scrollTrigger: { trigger: "#contato", start: "top bottom", end: "top 15%", scrub: true } });

        // ---------------------------------------------- só com mouse: prévia de foto que segue o cursor nos serviços
        mm.add("(pointer: fine)", () => {
          const preview = q(".svc-preview")[0];
          gsap.set(preview, { xPercent: -50, yPercent: -50 });
          const px = gsap.quickTo(preview, "x", { duration: 0.7, ease: "power3" });
          const py = gsap.quickTo(preview, "y", { duration: 0.7, ease: "power3" });
          let shown = "";
          const move = (e: PointerEvent) => {
            px(e.clientX);
            py(e.clientY);
            const img = (e.target as Element).closest<HTMLElement>("[data-preview]")?.dataset.preview ?? "";
            if (img === shown) return;
            shown = img;
            if (img) preview.querySelector("img")!.src = img;
            gsap.to(preview, { autoAlpha: img ? 1 : 0, scale: img ? 1 : 0.8, rotate: img ? -3 : 0, duration: 0.5, ease: "power3.out", overwrite: "auto" });
          };
          window.addEventListener("pointermove", move);
          return () => window.removeEventListener("pointermove", move);
        });

        return () => {
          root.current?.removeEventListener("click", onClick);
          filmEl.removeEventListener("pointerenter", slow);
          filmEl.removeEventListener("pointerleave", go);
          filmSec.removeEventListener("pointermove", tilt);
        };
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="text-slate-ink" onClick={openZoom}>
      {zoom && <Lightbox shots={zoom.shots} index={zoom.index} onIndex={(index) => setZoom({ ...zoom, index })} onClose={() => setZoom(null)} />}
      {/* ======================================================= fixos (fora do smooth-content) */}
      <div className="loader fixed inset-0 z-[100] motion-reduce:hidden" aria-hidden>
        <div className="loader-top slate-bg absolute inset-x-0 top-0 h-1/2" />
        <div className="loader-bottom slate-bg absolute inset-x-0 bottom-0 h-1/2" />
        <div className="loader-text relative grid h-full place-items-center text-paper">
          <div className="text-center">
            <p className="overflow-hidden font-display text-5xl sm:text-7xl"><span className="loader-name inline-block">Glória Eliza</span></p>
            <p className="mt-3 text-xs tabular-nums"><span className="loader-count">0</span>%</p>
          </div>
        </div>
      </div>


      {/* prévia de foto que segue o mouse na lista de serviços */}
      <div className="svc-preview pointer-events-none fixed top-0 left-0 z-[80] w-56 opacity-0 max-lg:hidden" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={SERVICOS[0].img} alt="" className="aspect-[3/4] w-full object-cover shadow-[0_30px_60px_-20px_rgb(20_30_35/0.6)]" />
      </div>

      {/* nav: clara sobre a foto do hero; ao rolar ganha fundo de papel e texto escuro */}
      <nav className="nav fixed inset-x-0 top-0 z-50 text-paper transition-colors duration-500 [&.scrolled]:bg-paper/90 [&.scrolled]:text-slate-ink [&.scrolled]:backdrop-blur-md">
        <div className="mx-auto flex max-w-[90rem] items-center justify-between gap-6 px-5 py-4 sm:px-10">
          <a href="#topo" className="font-display text-2xl leading-none">Glória Eliza</a>
          <div className="flex gap-8 text-sm max-lg:hidden">
            {NAV.map(([l, h]) => (
              <a key={h} href={h} className="relative after:absolute after:inset-x-0 after:-bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform hover:after:scale-x-100">{l}</a>
            ))}
          </div>
          <div className="flex items-center gap-6 text-sm">
            <a href={WA_ORCAMENTO} target="_blank" rel="noreferrer" className="opacity-75 hover:opacity-100 max-sm:hidden">Área do cliente</a>
            <a href="#contato" className="border border-current px-4 py-2 transition-opacity hover:opacity-70">Agendar ensaio</a>
          </div>
        </div>
      </nav>

      {/* ======================================================= conteúdo com rolagem suave */}
      <div id="smooth-wrapper">
        <div id="smooth-content" className="paper overflow-x-clip">
          {/* hero + sobre juntos: no celular o hero fica sticky só até o fim desta caixa */}
          <div>
          {/* --------------------------------------------- hero: o mundo visto pelo visor da câmera dela */}
          <header id="topo" className="hero relative h-dvh min-h-[640px] overflow-hidden bg-slate-ink text-paper">
            <div className="hero-slides absolute inset-0">
              {HERO.map((h, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={h.n}
                  src={XL(h.n)}
                  srcSet={`${F(h.n)} 1200w, ${XL(h.n)} 2000w`}
                  sizes="100vw"
                  alt={i === 0 ? "Ensaio fotográfico por Glória Eliza" : ""}
                  data-cap={h.cap}
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : "low"}
                  className="hero-slide absolute inset-0 h-full w-full object-cover"
                  style={{ objectPosition: h.pos, opacity: i === 0 ? 1 : 0, visibility: i === 0 ? "visible" : "hidden" }}
                />
              ))}
            </div>
            {/* leitura do texto: escurece à esquerda e embaixo */}
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(29_37_41/0.82)_0%,rgb(29_37_41/0.4)_45%,transparent_72%),linear-gradient(0deg,rgb(29_37_41/0.75)_0%,transparent_45%)]" />
            {/* diafragma: abre na entrada e "clica" a cada troca de foto */}
            <div
              className="hero-iris pointer-events-none absolute inset-0 bg-slate-ink motion-reduce:hidden"
              style={{
                ["--iris" as string]: "120vmax",
                maskImage: "radial-gradient(circle var(--iris) at 50% 32%, transparent 98%, #000 100%)",
                WebkitMaskImage: "radial-gradient(circle var(--iris) at 50% 32%, transparent 98%, #000 100%)",
              }}
            />

            {/* visor: cantos de enquadramento, ponto de foco e linha de exposição */}
            <div className="pointer-events-none absolute inset-x-[clamp(16px,4vw,56px)] top-[88px] bottom-[clamp(16px,3vw,40px)]" aria-hidden>
              <span className="vf-corner vf-corner-tl absolute top-0 left-0 size-10 border-t border-l border-paper/80" />
              <span className="vf-corner vf-corner-tr absolute top-0 right-0 size-10 border-t border-r border-paper/80" />
              <span className="vf-corner vf-corner-bl absolute bottom-0 left-0 size-10 border-b border-l border-paper/80" />
              <span className="vf-corner vf-corner-br absolute right-0 bottom-0 size-10 border-r border-b border-paper/80" />
              <span className="vf-focus absolute top-[28%] left-1/2 size-12 -translate-x-1/2 -translate-y-1/2 border border-paper/70 max-md:hidden">
                <span className="absolute top-1/2 left-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-paper/80" />
              </span>
              <div className="vf-info absolute inset-x-6 bottom-4 flex items-center justify-between gap-4 font-mono text-[11px] text-paper/80 sm:inset-x-14">
                <span className="max-sm:hidden">ISO 400&emsp;f/1.8&emsp;1/250s</span>
                <span className="hero-cap">{HERO[0].cap}</span>
                <span><span className="hero-count">01</span> / {String(HERO.length).padStart(2, "0")}</span>
              </div>
            </div>

            <div className="hero-copy absolute inset-x-0 bottom-[clamp(72px,12vh,128px)] px-[clamp(32px,7vw,110px)]">
              <h1 className="hero-title font-display text-[clamp(3.4rem,8.4vw,8.5rem)] leading-[1.02]">Eternizo emoções.</h1>
              <p className="hero-script -mt-1 font-script text-[clamp(2.6rem,5.6vw,5.6rem)] leading-tight text-paper/90">Você vive.</p>
              <p className="hero-in mt-5 max-w-md text-lg leading-snug text-paper/80">
                Sou a Glória Eliza, fotógrafa de ensaios, casamentos e eventos. Transformo instantes em imagens com emoção, verdade e significado.
              </p>
              <div className="hero-in mt-8 flex flex-wrap items-center gap-6 text-sm">
                <a href="#contato" className="bg-paper px-6 py-3.5 text-slate-ink transition-colors hover:bg-white">Agendar ensaio</a>
                <a href="#trabalhos" className="border-b border-paper/60 pb-1 hover:border-paper">Ver trabalhos</a>
              </div>
            </div>
            <div className="hero-dim pointer-events-none absolute inset-0 bg-slate-ink opacity-0" />
          </header>

          {/* --------------------------------------------- sobre (ref.: foto com moldura tracejada deslocada) */}
          <section id="sobre" className="about paper relative z-10 rounded-t-[2.5rem] shadow-[0_-40px_80px_-30px_rgb(20_30_35/0.55)]">
            <div className="mx-auto grid max-w-[90rem] items-center gap-16 px-5 py-28 sm:px-10 md:grid-cols-[5fr_6fr] md:py-40">
            <div className="relative mx-auto w-full max-w-[380px]">
              <div data-speed="1.06" className="absolute -top-5 -left-5 h-full w-full border border-dashed border-slate" aria-hidden />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/gloria/gloria.jpg" alt="Glória Eliza fotografando um evento" data-zoom className="about-photo relative aspect-[4/5] w-full cursor-zoom-in object-cover" />
            </div>
            <div className="max-w-xl">
              <h2 className="split font-display text-5xl leading-[1.02] text-slate-ink sm:text-6xl">Oi, sou a Glória. A fotografia é o meu jeito de olhar.</h2>
              <p className="mt-8 text-lg leading-relaxed text-slate-deep">
                Sou fotógrafa apaixonada por histórias, pessoas e momentos únicos. Meu propósito é transformar instantes especiais em imagens que carreguem emoção, verdade e significado.
              </p>
              <p className="mt-4 leading-relaxed text-slate-deep/80">
                Em cada ensaio eu cuido do planejamento, dirijo com calma e fico atenta ao que acontece entre uma pose e outra, porque é ali que aparecem as fotos de que você mais vai gostar.
              </p>
              <a href="#servicos" className="mt-10 inline-block border-b border-slate-ink pb-1 text-slate-ink">Conhecer os serviços</a>
            </div>
            </div>

          {/* --------------------------------------------- manifesto + o que uma foto transmite */}
          <div className="manifesto mx-auto max-w-[90rem] px-5 pb-28 sm:px-10">
            <p className="max-w-5xl font-display text-[clamp(2rem,4.6vw,4.2rem)] leading-[1.12] text-slate-ink">
              {MANIFESTO.split(" ").map((w, i) => <span key={i} className="word">{w} </span>)}
            </p>
            <dl className="mt-20 grid grid-cols-2 border-t border-slate-ink/20 lg:grid-cols-4">
              {VALORES.map(([word, text]) => (
                <div key={word} className="border-b border-slate-ink/20 py-8 pr-6 lg:border-b-0 lg:border-l lg:pl-6 lg:first:border-l-0 lg:first:pl-0">
                  <dt className="font-display text-3xl text-slate-ink italic">{word}</dt>
                  <dd className="mt-3 max-w-[22ch] text-sm text-slate-deep">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
          </section>

          </div>

          {/* --------------------------------------------- momentos: grid editorial assimétrico */}
          <section id="trabalhos" className="moments-wrap mx-auto max-w-[90rem] px-5 pb-32 sm:px-10">
            <h2 className="split max-w-3xl font-display text-5xl leading-[1.02] text-slate-ink sm:text-7xl">Momentos que capturei</h2>
            <div className="mt-16 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-12">
              {momentos.slice(0, MOMENT_LAYOUT.length).map((m, i) => (
                <figure key={m.src + i} data-speed={[1, 1.12, 0.94, 1.06, 0.98, 1.08, 0.96, 1.1, 1][i]} className={`${MOMENT_LAYOUT[i].col} ${i >= 5 ? "max-lg:hidden" : ""}`}>
                  <div className="moment-img frame-print">
                    <div className={`${MOMENT_LAYOUT[i].ratio} overflow-hidden`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.src} alt={m.title} loading="lazy" data-zoom style={{ objectPosition: MOMENT_LAYOUT[i].pos }} className="h-full w-full cursor-zoom-in object-cover transition-transform duration-[1.4s] ease-out hover:scale-105" />
                    </div>
                  </div>
                  <figcaption className="mt-4 flex items-baseline justify-between gap-4">
                    <span className="font-display text-xl text-slate-ink">{m.title}</span>
                    <span className="text-sm text-slate-deep/70">{m.tag}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
            <Link href="/album" className="mt-14 inline-block border-b border-slate-ink pb-1 text-lg text-slate-ink lg:mt-20">Ver o álbum completo</Link>
          </section>

          {/* --------------------------------------------- mergulho na câmera → favoritos */}
          <div className="cam-track"><CameraDive /></div>

          <section className="relative">
            <div className="fav-wrap slate-bg relative text-paper">
              <div className="favs overflow-hidden md:h-dvh">
                <div className="fav-track flex gap-8 overflow-x-auto px-5 py-16 will-change-transform max-md:snap-x max-md:snap-mandatory sm:px-10 md:h-full md:items-center md:overflow-visible md:py-0">
                  <div className="flex w-[78vw] shrink-0 flex-col justify-center md:w-[28vw]">
                    <h2 className="font-display text-5xl leading-[1.02] sm:text-6xl">Meus momentos favoritos</h2>
                    <p className="mt-6 max-w-xs text-paper/75">Cada ensaio é planejado, dirigido com calma e cheio de registros espontâneos.</p>
                  </div>
                  {favoritos.map((f, i) => (
                    <figure key={f.src + i} className="fav-card w-[78vw] shrink-0 snap-start md:w-[24vw]">
                      <div className="frame-print">
                        <div className="relative aspect-[4/5] overflow-hidden md:aspect-auto md:h-[58vh]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={f.src} alt={f.title} loading="lazy" data-zoom className="fav-img cursor-zoom-in absolute inset-0 h-full w-[120%] max-w-none -translate-x-[10%] object-cover" />
                        </div>
                      </div>
                      <figcaption className="mt-5">
                        <p className="font-display text-2xl">{f.title}</p>
                        {f.text && <p className="mt-1 text-sm text-paper/70">{f.text}</p>}
                      </figcaption>
                    </figure>
                  ))}
                </div>
                <div className="mx-10 -mt-10 h-px bg-paper/25 max-md:hidden"><div className="fav-progress h-full origin-left scale-x-0 bg-paper" /></div>
              </div>
              <div className="fav-shade pointer-events-none absolute inset-0 bg-slate-ink opacity-0" />
            </div>
          </section>

          {/* --------------------------------------------- destaques: carrossel 3D (ref. "Something that we have") */}
          <section id="destaques" className="paper relative z-10 -mt-16 overflow-hidden py-28 shadow-[0_-30px_60px_-30px_rgb(30_45_52/0.5)] md:py-36">
            <div className="mx-auto mb-14 flex max-w-[90rem] flex-wrap items-end justify-between gap-6 px-5 sm:px-10">
              <h2 className="split max-w-2xl font-display text-5xl leading-[1.02] text-slate-ink sm:text-7xl">Ensaios em destaque</h2>
              <p className="max-w-xs text-slate-deep">Arraste, use as setas ou clique numa foto para trazê-la para a frente. Clique na foto da frente para ampliar.</p>
            </div>
            <Coverflow photos={destaques} />
          </section>

          {/* --------------------------------------------- rolo de filme */}
          <FilmRoll photos={filme} />

          {/* --------------------------------------------- citação que se expande */}
          <div className="expand-track">
          <section className="expand relative h-dvh overflow-hidden">
            <div className="expand-frame absolute inset-0 bg-slate-ink">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={historia.src} alt="" loading="lazy" className="h-full w-full object-cover opacity-70" />
            </div>
            <div className="relative grid h-full place-items-center px-5 text-center text-paper">
              <h2 className="expand-title max-w-5xl font-display text-[clamp(2.6rem,7vw,6.5rem)] leading-[1]">{historia.title}</h2>
            </div>
          </section>
          </div>

          {/* --------------------------------------------- serviços: lista tipográfica com prévia de foto */}
          <section id="servicos" className="mx-auto max-w-[90rem] px-5 py-28 sm:px-10 md:py-40">
            <div className="grid gap-10 lg:grid-cols-[4fr_8fr]">
              <div>
                <h2 className="split font-display text-5xl leading-[1.02] text-slate-ink sm:text-6xl">Serviços e valores</h2>
                <p className="mt-6 max-w-sm text-slate-deep">
                  Todos incluem planejamento, direção durante o ensaio, fotos tratadas uma a uma e entrega em alta qualidade em até 10 dias úteis, numa galeria privada só sua.
                </p>
              </div>
              <ul className="border-b border-slate-ink/20">
                {SERVICOS.map((s) => (
                  <li key={s.name} data-preview={s.img} className="group grid grid-cols-[1fr_auto] gap-x-8 gap-y-2 border-t border-slate-ink/20 py-7">
                    <h3 className="font-display text-3xl text-slate-ink transition-transform duration-500 group-hover:translate-x-3 sm:text-4xl">{s.name}</h3>
                    <p className="self-end text-right font-display text-2xl text-slate-ink sm:text-3xl">{s.price}</p>
                    <p className="col-span-2 max-w-xl text-sm text-slate-deep/80">{s.text}</p>
                    <a href={WA_URL(s.msg)} target="_blank" rel="noreferrer" className="col-span-2 mt-2 justify-self-start border-b border-slate-ink/40 pb-0.5 text-sm text-slate-ink transition-colors hover:border-slate-ink">Reservar minha data</a>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-8 text-sm text-slate-deep/70 lg:ml-[33.33%]">Os valores podem variar conforme duração, local e necessidades de cada trabalho. Consulte a disponibilidade da sua data.</p>
          </section>

          {/* --------------------------------------------- contato (abre em círculo sobre o escuro) */}
          <div className="slate-bg">
            <section id="contato" className="paper relative overflow-hidden px-5 py-32 sm:px-10 md:py-44">
              <div className="mx-auto max-w-[90rem]">
                <h2 className="split max-w-5xl font-display text-[clamp(3rem,8vw,8rem)] leading-[0.95] text-slate-ink">Vamos eternizar a sua história?</h2>
                <div className="mt-14 flex flex-wrap items-end justify-between gap-8">
                  <p className="max-w-md text-lg text-slate-deep">Me chame no WhatsApp ou no Instagram para consultar datas, tirar dúvidas e montar o ensaio do seu jeito.</p>
                  <div className="flex flex-wrap items-center gap-6">
                    <a href={WA_URL("Oi, Glória! Vi seu site e queria saber mais sobre os seus serviços.")} target="_blank" rel="noreferrer" className="bg-slate-ink px-8 py-5 text-paper transition-colors hover:bg-slate-deep">WhatsApp (85) 98935-8835</a>
                    <a href={IG_URL} className="border-b border-slate-ink pb-1 text-slate-ink">Instagram</a>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* --------------------------------------------- instagram + rodapé */}
          <footer className="bg-slate-ink text-paper">
            <div className="grid grid-cols-4 sm:grid-cols-8">
              {INSTA.map((src, i) => (
                <a key={i} href={IG_URL} className="group relative aspect-square overflow-hidden" aria-label="Abrir Instagram">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 transition duration-700 group-hover:scale-110 group-hover:opacity-100" />
                </a>
              ))}
            </div>
            <div className="mx-auto flex max-w-[90rem] flex-wrap items-end justify-between gap-10 px-5 py-14 sm:px-10">
              <div>
                <p className="font-display text-4xl">Glória Eliza</p>
                <p className="mt-2 text-sm text-paper/60">Minha essência, meu olhar, minha fotografia.</p>
              </div>
              <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-paper/75">
                {NAV.map(([l, h]) => <a key={h} href={h} className="hover:text-paper">{l}</a>)}
                <a href={WA_URL("Oi, Glória! Vi seu site e queria saber mais sobre os seus serviços.")} target="_blank" rel="noreferrer" className="hover:text-paper">WhatsApp</a>
                <a href={IG_URL} className="hover:text-paper">@{INSTAGRAM}</a>
                <a href={WA_ORCAMENTO} target="_blank" rel="noreferrer" className="hover:text-paper">Área do cliente</a>
              </div>
            </div>
            <p className="mx-auto max-w-[90rem] border-t border-paper/15 px-5 py-5 text-xs text-paper/50 sm:px-10">© {new Date().getFullYear()} Glória Eliza Fotografia</p>
          </footer>
        </div>
      </div>
    </div>
  );
}
