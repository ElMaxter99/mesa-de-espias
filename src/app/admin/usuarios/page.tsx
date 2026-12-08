"use client";
import { useCallback, useEffect, useState } from "react";
import { adminGet, adminPost, type Me } from "@/lib/client/api";
import { ErrorBox, Skeleton } from "@/components/ui";

type U = Me & { rooms: number };

export default function Usuarios() {
  const [data, setData] = useState<{ users: U[]; invites: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [invite, setInvite] = useState("");
  const [del, setDel] = useState<U | null>(null);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => adminGet<{ users: U[]; invites: string[] }>("users").then(setData).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  async function run(body: unknown) {
    setBusy(true);
    setError(null);
    try { await adminPost("users", body); await load(); } catch (e) { setError(e instanceof Error ? e.message : "Error"); }
    setBusy(false);
  }

  return (
    <>
      <div><h1 className="display text-5xl">Usuarios</h1><p className="mt-2 text-muted">Game Masters registrados e invitaciones.</p></div>
      {error && <ErrorBox message={error} />}
      <form className="card-panel flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); run({ type: "invite", email: invite }).then(() => setInvite("")); }}>
        <div className="min-w-60 flex-1"><label className="field-label" htmlFor="inv">Invitar por correo</label><input id="inv" className="input" type="email" required value={invite} onChange={(e) => setInvite(e.target.value)} placeholder="nuevo@correo.com" /></div>
        <button className="btn btn-3d" disabled={busy}>Invitar</button>
      </form>
      {!data && !error && <Skeleton h={220} />}
      {data && (
        <div className="card-panel p-0">
          {data.users.map((u) => (
            <div key={u.id} className="table-row">
              <span className="display flex h-10 w-10 items-center justify-center rounded-full text-xl" style={{ background: "var(--line)" }}>{u.name[0]?.toUpperCase()}</span>
              <div className="flex-1"><b>{u.name}</b><p className="text-sm text-muted">{u.email} · {u.rooms} salas</p></div>
              {u.role === "super" ? <span className="chip">Superadmin</span> : (
                <>
                  <span className={`chip ${u.status === "active" ? "ok" : "red"}`}>{u.status === "active" ? "Activo" : "Bloqueado"}</span>
                  <button className="btn" disabled={busy} onClick={() => run({ type: u.status === "active" ? "block" : "unblock", id: u.id })}>{u.status === "active" ? "Bloquear" : "Desbloquear"}</button>
                  <button className="btn" disabled={busy} onClick={() => { setDel(u); setTyped(""); }}>Borrar</button>
                </>
              )}
            </div>
          ))}
          {data.invites.map((e) => (
            <div key={e} className="table-row">
              <span className="display flex h-10 w-10 items-center justify-center rounded-full text-xl" style={{ background: "var(--line)" }}>—</span>
              <div className="flex-1"><b>{e}</b><p className="text-sm text-muted">Pendiente de registro</p></div>
              <span className="chip blue">Invitado</span>
              <button className="btn" disabled={busy} onClick={() => run({ type: "uninvite", email: e })}>Quitar</button>
            </div>
          ))}
        </div>
      )}
      <p className="text-sm text-muted">Bloquear impide crear salas nuevas y entrar; no borra sus datos. Borrar un usuario borra también sus salas y pide confirmar escribiendo su correo.</p>
      {del && (
        <div role="dialog" aria-modal="true" aria-label="Confirmar borrado" className="card-panel pop flex flex-col gap-3" style={{ borderColor: "var(--red)" }}>
          <p className="display text-3xl">Borrar a {del.name}</p>
          <p className="text-muted">Se borrarán su cuenta y sus {del.rooms} salas. Escribe <b>{del.email}</b> para confirmar.</p>
          <input className="input" autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Correo para confirmar" />
          <div className="flex gap-3">
            <button className="btn btn-red" disabled={busy || typed.trim().toLowerCase() !== del.email} onClick={() => run({ type: "delete", id: del.id, confirmEmail: typed }).then(() => setDel(null))}>Borrar definitivamente</button>
            <button className="btn" onClick={() => setDel(null)}>Cancelar</button>
          </div>
        </div>
      )}
    </>
  );
}
