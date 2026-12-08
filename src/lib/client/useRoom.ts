"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, getRoom, type RoomView } from "./api";

export type RoomState =
  | { status: "loading" }
  | { status: "error"; error: ApiError; retrying: boolean }
  | { status: "ready"; view: RoomView; skew: number };

/** Mantiene la vista de la sala al día: sondeo cada 1,5 s (y 5 s si la pestaña está oculta). Si hay Supabase Realtime, un aviso de versión adelanta la lectura. */
export function useRoom(code: string, token: string | null) {
  const [state, setState] = useState<RoomState>({ status: "loading" });
  const busy = useRef(false);
  /** Última versión de la sala que se ha visto (para ignorar avisos de Realtime ya recibidos). */
  const seen = useRef(0);
  /** Con el canal de Realtime conectado el sondeo pasa a ser solo un respaldo lento. */
  const live = useRef(false);

  const refresh = useCallback(async () => {
    if (!token || busy.current) return;
    busy.current = true;
    try {
      const view = await getRoom(code, token);
      seen.current = view.version;
      setState({ status: "ready", view, skew: view.now - Date.now() });
    } catch (e) {
      const error = e instanceof ApiError ? e : new ApiError("interno", "Algo ha fallado.", 500);
      // errores de red: se conserva lo último que se vio y se reintenta
      setState((s) => (error.status === 0 && s.status === "ready" ? s : { status: "error", error, retrying: error.status === 0 }));
    } finally {
      busy.current = false;
    }
  }, [code, token]);

  useEffect(() => {
    if (!token) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const loop = async () => {
      await refresh();
      if (!stop) timer = setTimeout(loop, live.current ? (document.hidden ? 15000 : 6000) : document.hidden ? 5000 : 1500);
    };
    loop();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [refresh, token]);

  // Realtime opcional (Broadcast): solo adelanta el refresco; sin él todo funciona por sondeo.
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anon || !token) return;
    let cleanup = () => {};
    let cancelled = false;
    import("@supabase/supabase-js").then(({ createClient }) => {
      if (cancelled) return;
      const sb = createClient(url, anon, { auth: { persistSession: false } });
      const ch = sb
        .channel(`room:${code}`)
        .on("broadcast", { event: "version" }, (m) => {
          const v = Number((m.payload as { version?: number } | undefined)?.version);
          if (!Number.isFinite(v) || v > seen.current) void refresh(); // el aviso solo lleva la versión; el estado se pide con permisos
        })
        .subscribe((status) => {
          live.current = status === "SUBSCRIBED";
          if (live.current) void refresh(); // por si algo cambió mientras se conectaba
        });
      cleanup = () => {
        live.current = false;
        void sb.removeChannel(ch);
      };
    });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [code, token, refresh]);

  // Al vencer el reloj del turno, se pide la sala justo entonces (el servidor pasa el turno al leer), aunque el sondeo vaya lento.
  const turnEnd = state.status === "ready" ? (state.view.coop ?? state.view.game).turnEnd : null;
  const skew = state.status === "ready" ? state.skew : 0;
  useEffect(() => {
    if (turnEnd === null || !token) return;
    const wait = Math.max(0, turnEnd - (Date.now() + skew)) + 400;
    const id = setTimeout(() => void refresh(), wait);
    return () => clearTimeout(id);
  }, [turnEnd, skew, token, refresh]);

  return { state, refresh };
}

/** Segundos restantes del turno con el reloj absoluto del servidor. */
export function useCountdown(turnEnd: number | null, skew: number): number | null {
  const [, tick] = useState(0);
  useEffect(() => {
    if (turnEnd === null) return;
    const id = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(id);
  }, [turnEnd]);
  return turnEnd === null ? null : Math.max(0, Math.ceil((turnEnd - (Date.now() + skew)) / 1000));
}
