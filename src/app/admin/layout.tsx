"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase-browser";

// Portão de autenticação: sem sessão, mostra o login. A segurança real é o RLS no Postgres.
export default function AdminLayout({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return null;
  if (!session) return <Login />;

  return (
    <div className="min-h-dvh">
      <nav className="border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-8">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="font-display text-xl">Painel</Link>
            <Link href="/admin" className="text-sm text-muted hover:text-fg">Sessões de clientes</Link>
            <Link href="/admin/site" className="text-sm text-muted hover:text-fg">Fotos do site</Link>
            <Link href="/" target="_blank" className="text-sm text-muted hover:text-fg max-sm:hidden">Ver site ↗</Link>
          </div>
          <button onClick={() => supabase.auth.signOut()} className="text-sm text-muted hover:text-fg">
            Sair
          </button>
        </div>
      </nav>
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8">{children}</main>
    </div>
  );
}

function Login() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const f = new FormData(e.currentTarget);
    const { error } = await supabase.auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) });
    if (error) setError("E-mail ou senha incorretos.");
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-32 flex max-w-sm flex-col gap-4 px-4">
      <h1 className="mb-4 font-display text-4xl font-light">Entrar</h1>
      <input name="email" type="email" required autoComplete="email" placeholder="E-mail" className="field" />
      <input name="password" type="password" required autoComplete="current-password" placeholder="Senha" className="field" />
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <button disabled={busy} className="btn">
        {busy ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
