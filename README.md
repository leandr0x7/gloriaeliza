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

## Fluxo de uma sessão

1. Cliente abre o link e escolhe. Dentro do pacote: `selecionado`. Com fotos extras: `aguardando_pagamento`.
2. A fotógrafa combina o pagamento e marca como pago no painel (`pago`). O pagamento online só entra com `NEXT_PUBLIC_CHECKOUT=stripe` e as Edge Functions publicadas.
3. Ela edita, anexa as versões tratadas no painel (`edited_path`) e libera o download (`delivered_at`), que exige todas anexadas. O link e o ZIP do cliente usam só essas fotos; os originais continuam guardados.

## Painel (/admin)

- **Permissão:** só entra quem está na tabela `site_admins`; as regras do banco (RLS + `is_admin()`) valem mesmo fora da interface. Para dar acesso a outra pessoa, crie a conta em Supabase → Authentication e rode: `insert into site_admins (user_id) select id from auth.users where email = 'email@da.pessoa';`
- **Clientes:** sessões em ordem do que depende de você; cada sessão mostra sempre o próximo passo.
- **Fotos escolhidas:** depois que o cliente envia, a sessão mostra as escolhidas sem marca d'água, com "Baixar todas" (.zip gerado no navegador) e um link privado `/originais/[token]` que pode ser desativado.
- **Fotos do site:** Momentos, Ensaios em destaque, Por trás das lentes, Rolo de filme, Histórias que merecem ser lembradas e Álbum. Lista tudo o que está no ar; envia várias fotos de uma vez ou troca a imagem de uma foto mantendo título e posição; categoria em lista fixa (`PHOTO_CATEGORIES` em `src/lib/format.ts`). Seções da página inicial precisam de pelo menos 1 foto.

## Álbum (/album)

Página pública com todas as fotos da seção Álbum e filtro pela categoria de cada foto.

## Animações do site (GSAP)

ScrollSmoother (rolagem suave + parallax por `data-speed`), SplitText nos títulos, seções que sobem por cima das anteriores, e o **mergulho na câmera** (`src/app/CameraDive.tsx`): câmera em camadas SVG; cada peça escala numa velocidade diferente enquanto o diafragma abre e o "vidro" vira a próxima seção.
