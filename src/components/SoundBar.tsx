"use client";
import { arm, setPrefs } from "@/lib/audio/engine";
import { useAudioState, useGameAudio } from "@/lib/audio/use-audio";
import type { RoomView } from "@/lib/server/service";

/** Sin interfaz: hace sonar la sala en esta pantalla. */
export function GameAudio({ view, skew, role }: { view: RoomView; skew: number; role: "tv" | "mando" }) {
  useGameAudio(view, skew, role);
  return null;
}

const Icon = ({ d }: { d: string[] }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d.map((x) => <path key={x} d={x} />)}</svg>
);
const SPEAKER = ["M11 5 6 9H3v6h3l5 4z", "M15.5 8.5a5 5 0 0 1 0 7", "M18.5 5.5a9 9 0 0 1 0 13"];
const MUTED = ["M11 5 6 9H3v6h3l5 4z", "m22 9-6 6", "m16 9 6 6"];
const NOTE = ["M9 18V5l12-2v13", "M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M18 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"];

/** Sonido de ESTE dispositivo (V-34 tele, V-35 móvil). `compact` = solo el botón de altavoz (cabecera del móvil). */
export function SoundBar({ tv = false, compact = false }: { tv?: boolean; compact?: boolean }) {
  const a = useAudioState();
  const waiting = a.enabled && !a.armed;
  if (compact)
    return (
      <button type="button" className="btn" data-testid="sound-switch" style={{ minHeight: 44, minWidth: 44, padding: 0, justifyContent: "center", borderRadius: 22 }} aria-pressed={a.enabled}
        aria-label={a.enabled ? "Sonido activado. Silenciar" : "Sonido en silencio. Activar"} onClick={() => setPrefs({ enabled: !a.enabled })}>
        <Icon d={a.enabled ? SPEAKER : MUTED} />
      </button>
    );
  return (
    <div className="flex flex-wrap items-center gap-3 self-end rounded-2xl border border-line p-3" style={{ background: "var(--panel, #181c23)" }} data-testid="sound-bar" role="group" aria-label="Sonido de esta pantalla">
      {waiting && (
        <button type="button" className="btn btn-primary" data-testid="sound-activate" onClick={() => void arm()}>Activar sonido</button>
      )}
      <button type="button" className="btn" data-testid="sound-switch" aria-pressed={a.enabled} style={{ minHeight: 44 }} onClick={() => setPrefs({ enabled: !a.enabled })}>
        <Icon d={a.enabled ? SPEAKER : MUTED} /> {a.enabled ? "Sonido" : "Silencio"}
      </button>
      {tv && a.enabled && (
        <button type="button" className="btn" data-testid="music-switch" aria-pressed={a.music} style={{ minHeight: 44 }} onClick={() => setPrefs({ music: !a.music })}>
          <Icon d={NOTE} /> Música: {a.music ? "sí" : "no"}
        </button>
      )}
      {a.enabled && (
        <label className="flex items-center gap-2 text-sm text-muted">
          Volumen
          <input type="range" min={0} max={100} value={Math.round(a.volume * 100)} onChange={(e) => setPrefs({ volume: Number(e.target.value) / 100 })} style={{ width: 120, minHeight: 44 }} />
        </label>
      )}
    </div>
  );
}
