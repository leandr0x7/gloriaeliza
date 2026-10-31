// Finaliza a seleção do cliente.
//  - Dentro do pacote  → status "selecionado", devolve { url: null }.
//  - Acima do pacote   → cria Stripe Checkout com as fotos extra, status "aguardando_pagamento", devolve { url }.
// O preço é SEMPRE calculado aqui a partir da BD; o browser só envia o slug.
import Stripe from "npm:stripe@17";
import { createClient } from "npm:@supabase/supabase-js@2";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!);
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const SITE_URL = Deno.env.get("SITE_URL")!; // ex.: https://fotos.exemplo.pt

const cors = {
  "Access-Control-Allow-Origin": SITE_URL,
  "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Método não suportado" }, 405);

  const { slug } = await req.json().catch(() => ({}));
  if (typeof slug !== "string" || !/^[0-9a-f]{24}$/.test(slug)) return json({ error: "Link inválido" }, 400);

  const { data: album } = await db
    .from("albums")
    .select("id, client_name, included_photos, extra_price_cents, status")
    .eq("url_slug", slug)
    .maybeSingle();
  if (!album) return json({ error: "Galeria não encontrada" }, 404);
  if (album.status === "selecionado" || album.status === "pago") return json({ error: "Seleção já finalizada" }, 409);

  const { count, error } = await db
    .from("photos")
    .select("id", { count: "exact", head: true })
    .eq("album_id", album.id)
    .eq("is_selected", true);
  if (error) return json({ error: error.message }, 500);
  if (!count) return json({ error: "Selecione pelo menos uma foto" }, 400);

  const extras = Math.max(0, count - album.included_photos);
  if (extras === 0 || album.extra_price_cents === 0) {
    await db.from("albums").update({ status: "selecionado" }).eq("id", album.id);
    return json({ url: null });
  }

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [{
      quantity: extras,
      price_data: {
        currency: "brl",
        unit_amount: album.extra_price_cents,
        product_data: { name: `Foto extra — ${album.client_name}` },
      },
    }],
    metadata: { album_id: album.id, extras: String(extras) },
    success_url: `${SITE_URL}/galeria/${slug}?pago=1`,
    cancel_url: `${SITE_URL}/galeria/${slug}`,
  });

  await db.from("albums").update({ status: "aguardando_pagamento" }).eq("id", album.id);
  return json({ url: session.url });
});
