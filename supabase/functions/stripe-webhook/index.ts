// Única fonte de verdade para "pago": evento assinado pelo Stripe (nunca o redirect do browser).
import Stripe from "npm:stripe@17";
import { createClient } from "npm:@supabase/supabase-js@2";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!);
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const crypto = Stripe.createSubtleCryptoProvider();

Deno.serve(async (req) => {
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      await req.text(),
      req.headers.get("stripe-signature") ?? "",
      Deno.env.get("STRIPE_WEBHOOK_SECRET")!,
      undefined,
      crypto,
    );
  } catch {
    return new Response("Assinatura inválida", { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const s = event.data.object;
    if (s.payment_status === "paid" && s.metadata?.album_id) {
      // ponytail: marca pago mesmo se a cliente reabriu a seleção entretanto; a admin vê "pago" vs nº selecionado.
      const { error } = await db
        .from("albums")
        .update({ status: "pago", amount_paid_cents: s.amount_total })
        .eq("id", s.metadata.album_id);
      if (error) return new Response(error.message, { status: 500 }); // 500 → Stripe volta a tentar
    }
  }
  return new Response("ok");
});
