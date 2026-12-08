"use client";
import { useEffect, useState } from "react";
import { adminGet, type Settings } from "@/lib/client/api";
import { ErrorBox, Skeleton } from "@/components/ui";

interface Overview { users: number; blocked: number; rooms: number; playing: number; settings: Settings }

function Stat({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div className="card-panel">
      <p className="text-sm text-muted">{label}</p>
      <p className="display text-5xl">{value}</p>
      <p className="text-sm text-muted">{note}</p>
    </div>
  );
}

export default function Resumen() {
  const [o, setO] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { adminGet<Overview>("overview").then(setO).catch((e) => setError(e.message)); }, []);
  return (
    <>
      <div>
        <h1 className="display text-5xl">Resumen</h1>
        <p className="mt-2 text-muted">Todo el universo de partidas de un vistazo. <span className="chip">Solo tú ves este panel</span></p>
      </div>
      {error && <ErrorBox message={error} />}
      {!o && !error && <div className="grid gap-4 sm:grid-cols-3" aria-busy="true"><Skeleton h={130} /><Skeleton h={130} /><Skeleton h={130} /></div>}
      {o && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Game Masters" value={o.users} note={`${o.blocked} bloqueados`} />
            <Stat label="Salas activas" value={o.rooms} note={`${o.playing} en juego ahora`} />
            <Stat label="Límite por GM" value={o.settings.maxRoomsPerGm} note={o.settings.signupsOpen ? "registro abierto" : "registro solo con invitación"} />
          </div>
          <div className="card-panel">
            <p className="text-lg font-bold">Espacio en Supabase (plan gratuito)</p>
            <p className="mt-2 text-muted">No disponible: la app no puede medir el uso de base de datos, tráfico ni conexiones Realtime. Consúltalo en el panel de Supabase.</p>
          </div>
          {!o.settings.creationEnabled && <div role="alert" className="card-panel" style={{ borderColor: "var(--red)" }}>La creación de salas está desactivada (interruptor de emergencia).</div>}
        </>
      )}
    </>
  );
}
