# Galeria de Seleção de Fotos

Next.js 16 + Tailwind 4 + Supabase (Postgres, Auth, Storage, Edge Functions) + Stripe + GSAP.

A fotógrafa cria uma sessão, carrega as fotos e envia o link `/galeria/<slug>` para o cliente. O cliente seleciona as fotos e, se ultrapassar o pacote, paga as extras no Stripe. Depois disso recebe os originais em alta resolução.

## Estrutura

```
src/
  app/
    admin/
      layout.tsx          login (Supabase Auth) + navegação
      page.tsx            lista de sessões + criar sessão (pacote e preço extra)
      [id]/page.tsx       upload em massa, link, pacote, seleção do cliente
      StatusBadge.tsx
    galeria/[slug]/
      page.tsx            servidor: busca o álbum pelo slug e assina URLs (service role)
      Gallery.tsx         galeria do cliente: masonry, blur-up, seleção, upsell, proteção, GSAP
      actions.ts          server actions: marcar/desmarcar foto, reabrir seleção
  lib/
    preview.ts            gera prévia 1600px com marca d'água em mosaico (canvas, no browser)
    supabase-browser.ts   cliente com anon key (só /admin, RLS)
    supabase-server.ts    cliente service role (só servidor)
    format.ts             € e rótulos de status
supabase/
  migrations/…_init.sql   tabelas, enum de status, RLS, buckets e policies do Storage
  functions/checkout      finaliza a seleção / cria Stripe Checkout (preço calculado no servidor)
  functions/stripe-webhook marca "pago" a partir do evento assinado pelo Stripe
.claude/skills/           skills GSAP (react, core, scrolltrigger, performance, timeline)
```

## Modelo de segurança

| Quem | Acesso |
|---|---|
| Fotógrafa (logada) | RLS: só os seus `albums`/`photos` e ficheiros `<album_id>/…` nos buckets |
| Cliente (sem conta) | **Nenhum** acesso direto à BD/Storage. O servidor Next filtra sempre por `url_slug` (96 bits aleatórios) e devolve URLs assinadas por 1h |
| Prévias | 1600px, JPEG 72%, marca d'água gravada nos píxeis, geradas antes do upload |
| Originais | bucket privado; URLs de download só quando o status é `selecionado` ou `pago` |
| Preço | calculado na Edge Function a partir da BD; o browser só envia o slug |
| Pago | só via webhook assinado pelo Stripe, nunca pelo redirect de sucesso |

O bloqueio de clique direito, arrastar e atalhos (PrintScreen, Cmd+Shift+3/4/5, Ctrl+S/P/U) e o desfoque quando a janela perde o foco servem só para **dissuadir**. O sistema operativo ganha sempre. A proteção real é a marca d'água junto com a resolução baixa.

## Setup

1. **Supabase**: crie o projeto e depois:
   ```bash
   npx supabase link --project-ref <ref>
   npx supabase db push
   ```
   Em Authentication → Providers → Email, **desative "Allow new users to sign up"** e crie a conta da fotógrafa em Authentication → Users.

2. **Env do Next**:
   ```bash
   cp .env.example .env.local
   ```
   Preencha a URL, a anon/publishable key, a service role key e o nome do estúdio (usado na marca d'água).

3. **Stripe e Edge Functions**:
   ```bash
   npx supabase secrets set STRIPE_SECRET_KEY=sk_... STRIPE_WEBHOOK_SECRET=whsec_... SITE_URL=https://seu-dominio
   npx supabase functions deploy checkout
   npx supabase functions deploy stripe-webhook
   ```
   No Stripe → Developers → Webhooks, crie o endpoint `https://<ref>.supabase.co/functions/v1/stripe-webhook` com o evento `checkout.session.completed`.

4. **Rodar**:
   ```bash
   npm run dev
   ```
   Abra `/admin`.

## Status do álbum

`aguardando_selecao` → (finalizar dentro do pacote) → `selecionado`
`aguardando_selecao` → (finalizar com extras) → `aguardando_pagamento` → (webhook) → `pago`
Em `aguardando_pagamento`, o cliente pode "Alterar seleção", e o álbum volta para `aguardando_selecao`.

## Painel da dona

- **/admin → Sessões de clientes**: cria a sessão, envia as fotos (cada uma recebe **Nº 001, 002…** automaticamente no banco), copia o link privado ou envia pelo WhatsApp. Quando o cliente envia a seleção, a sessão mostra "✓ Seleção enviada" com a lista dos números e nomes dos arquivos (botões para copiar).
- **/admin/site → Fotos do site**: publica, edita (etiqueta, título, descrição), reordena e remove as fotos das seções "Momentos que capturei" e "Meus momentos favoritos". Na hora de publicar escolhe a marca d'água: **assinatura discreta** (© no canto), **proteção total** (mosaico) ou nenhuma — o próprio sistema grava a marca na imagem antes de subir. Seção vazia = site mostra as fotos de exemplo.

## Animações do site (GSAP)

ScrollSmoother (rolagem suave + parallax por `data-speed`), SplitText nos títulos, seções que sobem por cima das anteriores, e o **mergulho na câmera** (`src/app/CameraDive.tsx`): câmera em camadas SVG; cada peça escala numa velocidade diferente enquanto o diafragma abre e o "vidro" vira a próxima seção.
