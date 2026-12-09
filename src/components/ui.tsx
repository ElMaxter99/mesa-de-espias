import { Retrato, retratoDe } from "@/components/personajes";
import type { Key, Team } from "@/lib/rules/types";
import type { PublicCard } from "@/lib/server/service";

export const TEAM_NAME: Record<Team, string> = { r: "Rojo", b: "Azul" };
export const TEAM_VAR: Record<Team, string> = { r: "var(--red)", b: "var(--blue)" };

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="display inline-flex items-center gap-2" style={{ fontSize: size, lineHeight: 1 }}>
      <svg width={size * 1.1} height={size * 1.1} viewBox="0 0 48 48" aria-hidden="true">
        <rect x="4" y="4" width="26" height="26" rx="4" fill="none" stroke="#9aa1ad" strokeWidth="2.5" />
        <path d="M17 4v26M4 17h26" stroke="#2a303a" strokeWidth="2" />
        <rect x="6" y="6" width="9" height="9" rx="2" fill="#e5484d" />
        <rect x="19" y="19" width="9" height="9" rx="2" fill="#3a7bf0" />
        <circle cx="30" cy="30" r="10" fill="#101318" stroke="#f1ead8" strokeWidth="3.5" />
        <path d="M37.5 37.5L45 45" stroke="#f1ead8" strokeWidth="5" strokeLinecap="round" />
      </svg>
      Mesa de espías
    </span>
  );
}

export function LegalNote() {
  return (
    <p className="mx-auto max-w-xl px-4 py-6 text-center text-xs text-muted">
      Mesa de espías es un acompañante no oficial hecho por aficionados. No tiene relación con Czech Games Edition ni con ningún juego comercial; no usa sus palabras, cartas ni ilustraciones.
    </p>
  );
}

export function Board({
  cards,
  cols,
  big,
  onPick,
  disabled,
  showKey,
}: {
  cards: PublicCard[];
  cols: number;
  big?: boolean;
  onPick?: (i: number) => void;
  disabled?: boolean;
  /** Jefe: muestra el color de las cartas aún ocultas como un borde. */
  showKey?: boolean;
}) {
  return (
    <div
      role="grid"
      aria-label="Tablero"
      style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: big ? 12 : 6, width: "100%", ...(big ? { flex: 1, minHeight: 0, gridAutoRows: "minmax(0, 1fr)" } : {}) }}
    >
      {cards.map((c) => {
        const k: Key | undefined = c.revealed ? c.key : undefined;
        const hint = !c.revealed && showKey ? c.key : undefined;
        const common = {
          className: `${c.kind === "p" ? "tile tile-p" : "tile"}${k ? " tile-ficha" : ""}`,
          "data-k": k,
          "data-hint": hint,
          "data-big": big && k ? "1" : undefined,
          "data-done": showKey && c.revealed ? "1" : undefined,
          style: { ...(big ? {} : { aspectRatio: "4 / 3" }), fontSize: big ? "clamp(14px, 2.2vw, 30px)" : "clamp(11px, 3.2vw, 15px)" },
        };
        const label = c.text;
        const sym = k ? ({ r: "●", b: "▲", n: "◼", k: "✕" } as const)[k] : undefined;
        const inner =
          c.kind === "p" && c.img && !c.revealed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/cartas/${c.img}.webp`} alt={label} loading="lazy" draggable={false} className="tile-img" />
          ) : (
            <>
              {k && retratoDe(k, c.i) && <Retrato src={retratoDe(k, c.i)!} />}
              <span>{label}</span>
              {sym && <span className="sym" aria-hidden="true">{sym}</span>}
            </>
          );
        return onPick ? (
          <button
            key={c.i}
            {...common}
            disabled={disabled || c.revealed}
            onClick={() => onPick(c.i)}
            aria-label={`${label}${c.revealed ? " (revelada)" : ""}`}
            style={{ ...common.style, cursor: disabled || c.revealed ? "default" : "pointer" }}
          >
            {inner}
          </button>
        ) : (
          <div key={c.i} role="gridcell" {...common}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}

export function Skeleton({ h = 120, className = "" }: { h?: number; className?: string }) {
  return <div className={`skeleton ${className}`} style={{ height: h }} aria-hidden="true" />;
}

export function ErrorBox({ message, retrying, action }: { message: string; retrying?: boolean; action?: React.ReactNode }) {
  return (
    <div role="alert" className="card-panel mx-auto my-10 max-w-md text-center">
      <p className="display text-2xl">Algo no va bien</p>
      <p className="mt-2 text-muted">{message}</p>
      {retrying && <p className="pulse mt-3 text-sm text-muted">Reintentando…</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const colsOf = (size: string) => (size === "4x4" ? 4 : 5);
