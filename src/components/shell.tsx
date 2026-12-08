"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getMe, logout, type Me } from "@/lib/client/api";
import { LegalNote, Logo } from "@/components/ui";

export const PHASE_LABEL = { lobby: "En sala de espera", playing: "En juego", over: "Terminada" } as const;
export const PHASE_CHIP = { lobby: "blue", playing: "ok", over: "mute" } as const;

export function ago(ms: number, now = Date.now()) {
  const m = Math.max(0, Math.round((now - ms) / 60000));
  if (m < 1) return "ahora mismo";
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  return h < 24 ? `hace ${h} h` : `hace ${Math.round(h / 24)} d`;
}

/** Sesión actual: undefined = cargando, null = sin sesión. */
export function useMe() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [signupsOpen, setSignupsOpen] = useState(true);
  useEffect(() => {
    getMe().then((r) => { setMe(r.account); setSignupsOpen(r.signupsOpen); }).catch(() => setMe(null));
  }, []);
  return { me, signupsOpen };
}

export function Page({ children, width = 880 }: { children: React.ReactNode; width?: number }) {
  return (
    <div className="glow min-h-dvh">
      <div className="mx-auto flex w-full flex-col gap-6 px-5 pb-10" style={{ maxWidth: width }}>{children}</div>
    </div>
  );
}

export function TopBar({ right }: { right?: React.ReactNode }) {
  return (
    <header className="flex h-20 items-center justify-between">
      <Link href="/" aria-label="Inicio"><Logo size={26} /></Link>
      <div className="flex items-center gap-4 text-muted">{right}</div>
    </header>
  );
}

export function Field({ label, error, children }: { label: string; error?: string | null; children: React.ReactNode }) {
  return (
    <div>
      <label className="field-label">{label}</label>
      {children}
      {error && <p role="alert" className="field-error">{error}</p>}
    </div>
  );
}

/** Cabecera de las zonas con sesión: Game Master (/panel) o superadmin (/admin). */
export function AppNav({ me, area }: { me: Me; area: "panel" | "admin" }) {
  const router = useRouter();
  const links = area === "admin"
    ? [["/admin", "Resumen"], ["/admin/usuarios", "Usuarios"], ["/admin/salas", "Salas"], ["/admin/ajustes", "Ajustes"]]
    : [["/panel", "Mis salas"], ["/panel/nueva", "Crear sala"]];
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 py-4">
      <div className="flex flex-wrap items-center gap-6">
        <Link href="/" aria-label="Inicio"><Logo size={24} /></Link>
        <nav aria-label="Principal" className="flex gap-1">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="rounded-lg px-3 py-2 font-semibold text-muted hover:text-[color:var(--ink)]">{label}</Link>
          ))}
          {me.role === "super" && area === "panel" && <Link href="/admin" className="rounded-lg px-3 py-2 font-semibold text-muted hover:text-[color:var(--ink)]">Administración</Link>}
        </nav>
      </div>
      <div className="flex items-center gap-3 text-sm text-muted">
        <span>{me.name} · {me.role === "super" ? "Superadmin" : "Game Master"}</span>
        <button className="btn" style={{ minHeight: 38 }} onClick={async () => { await logout().catch(() => {}); router.push("/"); }}>Cerrar sesión</button>
      </div>
    </header>
  );
}

/** Protege una zona: sin sesión manda a /acceso. */
export function useRequireMe() {
  const router = useRouter();
  const { me } = useMe();
  useEffect(() => {
    if (me !== null) return;
    const back = window.location.pathname + window.location.search;
    router.replace(back === "/panel" ? "/acceso" : `/acceso?volver=${encodeURIComponent(back)}`);
  }, [me, router]);
  return me ?? undefined;
}

export { LegalNote };
