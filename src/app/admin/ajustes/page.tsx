"use client";
import { useEffect, useState } from "react";
import { adminGet, adminSettings, type Settings } from "@/lib/client/api";
import { ErrorBox, Skeleton } from "@/components/ui";

function Row({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="table-row">
      <div className="flex-1"><b>{title}</b><p className="text-sm text-muted">{text}</p></div>
      {children}
    </div>
  );
}

export default function Ajustes() {
  const [s, setS] = useState<Settings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => { adminGet<Settings>("settings").then(setS).catch((e) => setError(e.message)); }, []);

  async function save(next: Settings) {
    const prev = s;
    setS(next);
    setError(null);
    try { setS(await adminSettings(next)); setSaved(true); setTimeout(() => setSaved(false), 2000); }
    catch (e) { setS(prev); setError(e instanceof Error ? e.message : "No se pudo guardar."); }
  }
  const num = (k: "maxRoomsPerGm" | "maxPlayers" | "roomTtlHours", min: number, max: number) => (
    <input className="input" style={{ width: 96 }} type="number" min={min} max={max} aria-label={k} defaultValue={s![k]}
      onBlur={(e) => { const v = Number(e.target.value); if (Number.isInteger(v) && v >= min && v <= max && v !== s![k]) save({ ...s!, [k]: v }); else e.target.value = String(s![k]); }} />
  );

  return (
    <>
      <div><h1 className="display text-5xl">Ajustes</h1><p className="mt-2 text-muted">Se aplican al momento, sin tocar el servidor. {saved && <span role="status" className="chip ok">Guardado</span>}</p></div>
      {error && <ErrorBox message={error} />}
      {!s && !error && <Skeleton h={320} />}
      {s && (
        <div className="card-panel p-0">
          <Row title="Registro abierto" text="Si está apagado, solo pueden crear cuenta los invitados.">
            <button className="toggle" role="switch" aria-checked={s.signupsOpen} aria-label="Registro abierto" onClick={() => save({ ...s, signupsOpen: !s.signupsOpen })} />
          </Row>
          <Row title="Salas activas por Game Master" text="Protege la base de datos de abusos.">{num("maxRoomsPerGm", 1, 50)}</Row>
          <Row title="Jugadores máximos por sala" text="Más allá de 24 no es práctico en la tele.">{num("maxPlayers", 4, 60)}</Row>
          <Row title="Caducidad sin actividad (horas)" text="Las salas inactivas se borran solas.">{num("roomTtlHours", 1, 168)}</Row>
          <Row title="Crear salas" text="Interruptor de emergencia: nadie crea salas nuevas.">
            <button className="toggle" role="switch" aria-checked={s.creationEnabled} aria-label="Crear salas" onClick={() => save({ ...s, creationEnabled: !s.creationEnabled })} />
          </Row>
        </div>
      )}
    </>
  );
}
