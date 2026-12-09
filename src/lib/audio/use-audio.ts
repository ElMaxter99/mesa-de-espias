"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useCountdown } from "@/lib/client/useRoom";
import type { RoomView } from "@/lib/server/service";
import { getAudioSnapshot, getServerAudioSnapshot, initAudio, play, resumeMusic, setMusicScene, subscribeAudio, type AudioRole } from "./engine";
import { sceneFor, soundsFor, toAudioView, type AudioView } from "./events";

export const useAudioState = () => useSyncExternalStore(subscribeAudio, getAudioSnapshot, getServerAudioSnapshot);

/** Hace sonar la sala comparando cada vista con la anterior. La música solo suena en la tele. */
export function useGameAudio(view: RoomView, skew: number, role: AudioRole): void {
  const g = view.coop ?? view.game;
  const left = useCountdown(g.phase === "playing" && !(view.coop?.suddenDeath) ? g.turnEnd : null, skew);
  const cur = toAudioView(view, left);
  const audio = useAudioState();
  const prev = useRef<AudioView | null>(null);
  useEffect(() => { initAudio(role); }, [role]);
  const key = JSON.stringify(cur);
  useEffect(() => {
    const before = prev.current;
    prev.current = cur;
    for (const s of soundsFor(before, cur)) play(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo cuando cambia la vista reducida
  }, [key]);
  const scene = role === "tv" ? sceneFor(cur) : null;
  useEffect(() => {
    if (!audio.enabled || !audio.armed || !audio.music) return setMusicScene(null);
    setMusicScene(scene);
    resumeMusic();
  }, [scene, audio.enabled, audio.armed, audio.music]);
}
