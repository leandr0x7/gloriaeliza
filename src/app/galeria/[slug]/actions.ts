"use server";

import { revalidatePath } from "next/cache";
import { db, SLUG_RE } from "@/lib/supabase-server";

// Cada ação recebe o slug e re-verifica tudo na BD: o browser não é de confiança.
async function openAlbum(slug: string) {
  if (typeof slug !== "string" || !SLUG_RE.test(slug)) return null;
  const { data } = await db.from("albums").select("id, status").eq("url_slug", slug).maybeSingle();
  return data;
}

export async function setSelected(slug: string, photoId: string, selected: boolean) {
  const album = await openAlbum(slug);
  if (!album || album.status !== "aguardando_selecao" || typeof selected !== "boolean") return { ok: false };
  const { error } = await db
    .from("photos")
    .update({ is_selected: selected })
    .eq("id", photoId)
    .eq("album_id", album.id); // impede mexer em fotos de outro álbum
  return { ok: !error };
}

// Cliente desistiu do checkout e quer alterar a seleção.
export async function reopenSelection(slug: string) {
  const album = await openAlbum(slug);
  if (album?.status !== "aguardando_pagamento") return;
  await db.from("albums").update({ status: "aguardando_selecao" }).eq("id", album.id);
  revalidatePath(`/galeria/${slug}`);
}

// Envio da seleção dentro do pacote (sem pagamento). Com fotos extras o envio passa pela Edge Function de checkout.
export async function submitSelection(slug: string) {
  const album = await openAlbum(slug);
  if (!album || album.status !== "aguardando_selecao") return { ok: false, error: "Esta seleção já foi enviada." };
  const { data: full } = await db.from("albums").select("included_photos").eq("id", album.id).single();
  const { count } = await db.from("photos").select("id", { count: "exact", head: true }).eq("album_id", album.id).eq("is_selected", true);
  if (!count) return { ok: false, error: "Selecione pelo menos uma foto." };
  if (count > (full?.included_photos ?? 0)) return { ok: false, error: "Há fotos extras: finalize pelo pagamento." };
  await db.from("albums").update({ status: "selecionado" }).eq("id", album.id);
  revalidatePath(`/galeria/${slug}`);
  return { ok: true, error: "" };
}
