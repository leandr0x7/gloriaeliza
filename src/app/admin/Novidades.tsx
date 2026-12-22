"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";

// Avisos de mudanças no painel. Para um aviso novo, adicione no topo da lista com um id novo.
const NOVIDADES = [
  {
    id: "2026-12-21-prazo-fotos",
    data: "21/12/2026",
    titulo: "As fotos entregues agora têm prazo",
    itens: [
      "Por que mudou: o espaço do site encheu com as fotos em alta qualidade e o sistema chegou a ficar fora do ar.",
      "Depois de entregar, as fotos ficam no sistema por 30 dias. Se o cliente baixar antes, elas saem 7 dias depois do download.",
      "O cliente vê a data-limite na página dele, e a mensagem de WhatsApp de entrega já avisa o prazo.",
      "Quando as fotos saem, o cliente não some: ele vai para \"Últimos trabalhos\", na página de Clientes, com o pacote, quantas fotos escolheu, os extras e o valor.",
      "O ícone de lixeira agora apaga só as fotos e guarda esse resumo.",
      "Dica: guarde sempre uma cópia das fotos no seu computador ou no Drive.",
    ],
  },
];

export default function Novidades() {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(true);
  useEffect(() => setSeen(localStorage.getItem("novidade-vista") === NOVIDADES[0].id), []);

  function toggle() {
    setOpen(!open);
    localStorage.setItem("novidade-vista", NOVIDADES[0].id);
    setSeen(true);
  }

  return (
    <div className="relative">
      <button onClick={toggle} aria-expanded={open} aria-label={seen ? "Novidades" : "Novidades (há um aviso novo)"} className="relative grid size-10 place-items-center text-slate-deep hover:text-slate-ink">
        <Bell className="size-5" strokeWidth={1.5} />
        {!seen && <span className="absolute top-2 right-2 size-2 rounded-full bg-red-600" />}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 max-h-[70vh] w-[min(24rem,calc(100vw-2.5rem))] overflow-y-auto border border-slate-ink/15 bg-paper p-5 shadow-xl">
          {NOVIDADES.map((n) => (
            <article key={n.id}>
              <p className="text-xs text-slate-deep">{n.data}</p>
              <h2 className="mt-1 font-display text-2xl leading-tight">{n.titulo}</h2>
              <ul className="mt-3 list-disc space-y-2 pl-4 text-sm leading-relaxed">
                {n.itens.map((i) => <li key={i}>{i}</li>)}
              </ul>
            </article>
          ))}
          <button onClick={() => setOpen(false)} className="btn-ghost mt-5 text-sm">Fechar</button>
        </div>
      )}
    </div>
  );
}
