"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase-browser";
import Novidades from "./Novidades";

// Portão de entrada: sem sessão mostra o login; conta sem permissão não entra.
// A segurança real está no banco (RLS + is_admin): este portão é só a interface.
export default function AdminLayout({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const path = usePathname();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    supabase.from("site_admins").select("user_id").eq("user_id", userId).maybeSingle().then(({ data }) => setAllowed(!!data));
  }, [userId]);

  const robots = <meta name="robots" content="noindex" />;
  if (session === undefined) return <div className="paper min-h-dvh">{robots}</div>;
  if (!session) return <>{robots}<Login /></>;
  if (allowed === null) return <div className="paper min-h-dvh" />;
  if (!allowed) {
    return (
      <div className="paper grid min-h-dvh place-items-center px-5 text-center text-slate-ink">
        <div>
          <p className="font-display text-4xl">Esta conta não tem acesso</p>
          <p className="mt-3 text-slate-deep">Entre com a conta de administrador do site.</p>
          <button onClick={() => supabase.auth.signOut()} className="btn mt-8">Sair</button>
        </div>
      </div>
    );
  }

  const tabs = [
    { href: "/admin", label: "Clientes", on: path === "/admin" || (path.startsWith("/admin/") && !path.startsWith("/admin/site")) },
    { href: "/admin/site", label: "Fotos e serviços", on: path.startsWith("/admin/site") },
  ];

  return (
    <div className="paper min-h-dvh pb-24 text-slate-ink sm:pb-0">
      {robots}
      <header className="mx-auto flex max-w-[90rem] items-center justify-between gap-6 px-5 py-5 sm:px-10">
        <Link href="/admin" className="font-display text-2xl leading-none">Glória Eliza</Link>
        <nav className="flex items-center gap-8 text-sm max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-40 max-sm:justify-around max-sm:gap-0 max-sm:border-t max-sm:border-slate-ink/15 max-sm:bg-paper max-sm:py-1">
          {tabs.map((t) => (
            <Link key={t.href} href={t.href} aria-current={t.on ? "page" : undefined} className={`border-b py-3 sm:py-1 ${t.on ? "border-slate-ink" : "border-transparent text-slate-deep hover:text-slate-ink"}`}>
              {t.label}
            </Link>
          ))}
          <Link href="/" target="_blank" className="py-3 text-slate-deep hover:text-slate-ink sm:py-1">Ver site</Link>
        </nav>
        <div className="flex items-center gap-3">
          <Novidades />
          <button onClick={() => supabase.auth.signOut()} className="text-sm text-slate-deep hover:text-slate-ink">Sair</button>
        </div>
      </header>
      <main className="mx-auto max-w-[90rem] px-5 pt-6 pb-20 sm:px-10">{children}</main>
    </div>
  );
}

function Login() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const { error } = await supabase.auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) });
    if (error) setError("E-mail ou senha incorretos.");
    setBusy(false);
  }

  return (
    <div className="paper grid min-h-dvh text-slate-ink lg:grid-cols-2">
      <form onSubmit={submit} className="flex flex-col justify-center gap-6 px-6 py-16 sm:px-16 xl:px-28">
        <div>
          <p className="font-display text-2xl">Glória Eliza</p>
          <h1 className="mt-10 font-display text-6xl leading-none">Entrar no painel</h1>
        </div>
        <label className="label">E-mail<input name="email" type="email" required autoComplete="email" className="field" /></label>
        <label className="label">Senha<input name="password" type="password" required autoComplete="current-password" className="field" /></label>
        {error && <p role="alert" className="text-sm text-slate-ink">{error}</p>}
        <button disabled={busy} className="btn mt-2 self-start px-10">{busy ? "Entrando…" : "Entrar"}</button>
      </form>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/fotos/ensaio-perfil.jpg" alt="" className="h-dvh w-full object-cover max-lg:hidden" />
    </div>
  );
}
