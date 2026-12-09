import { describe, expect, it } from "vitest";
import { sceneFor, soundsFor, type AudioView } from "@/lib/audio/events";

const base: AudioView = { phase: "playing", players: 4, turn: "r", clueWord: null, revealed: 0, revealedByKey: { own: 0, neutral: 0, enemy: 0, assassin: 0 }, secondsLeft: null, won: null };
const v = (p: Partial<AudioView>): AudioView => ({ ...base, ...p });
const by = (p: Partial<NonNullable<AudioView["revealedByKey"]>>) => ({ own: 0, neutral: 0, enemy: 0, assassin: 0, ...p });

describe("sonido: qué suena al cambiar la sala", () => {
  it("no suena nada en la primera vista", () => expect(soundsFor(null, base)).toEqual([]));
  it("sin cambios no suena nada", () => expect(soundsFor(base, base)).toEqual([]));
  it("entrar y salir", () => {
    expect(soundsFor(v({ phase: "lobby", players: 2 }), v({ phase: "lobby", players: 3 }))).toEqual(["join"]);
    expect(soundsFor(v({ phase: "lobby", players: 3 }), v({ phase: "lobby", players: 2 }))).toEqual(["leave"]);
  });
  it("empieza la partida", () => expect(soundsFor(v({ phase: "lobby" }), base)).toEqual(["start"]));
  it("llega una pista", () => expect(soundsFor(base, v({ clueWord: "mar" }))).toEqual(["clue"]));
  it("carta propia, neutral, rival y asesino", () => {
    expect(soundsFor(base, v({ revealed: 1, revealedByKey: by({ own: 1 }) }))).toEqual(["good"]);
    expect(soundsFor(base, v({ revealed: 1, revealedByKey: by({ neutral: 1 }) }))).toEqual(["neutral"]);
    expect(soundsFor(base, v({ revealed: 1, revealedByKey: by({ enemy: 1 }) }))).toEqual(["enemy"]);
    expect(soundsFor(base, v({ revealed: 1, revealedByKey: by({ assassin: 1 }) }))).toEqual(["assassin"]);
  });
  it("cambio de turno sin carta: aviso de turno", () => expect(soundsFor(base, v({ turn: "b" }))).toEqual(["turn"]));
  it("cuenta atrás: tic y tic urgente solo en los últimos 10 s", () => {
    expect(soundsFor(v({ secondsLeft: 12 }), v({ secondsLeft: 11 }))).toEqual([]);
    expect(soundsFor(v({ secondsLeft: 11 }), v({ secondsLeft: 10 }))).toEqual(["tick"]);
    expect(soundsFor(v({ secondsLeft: 4 }), v({ secondsLeft: 3 }))).toEqual(["tickUrgent"]);
    expect(soundsFor(v({ secondsLeft: 1 }), v({ secondsLeft: 0 }))).toEqual([]);
  });
  it("fin de partida: victoria, derrota (cooperativo) o asesino", () => {
    expect(soundsFor(base, v({ phase: "over", won: true }))).toEqual(["win"]);
    expect(soundsFor(base, v({ phase: "over", won: false }))).toEqual(["lose"]);
    expect(soundsFor(base, v({ phase: "over", revealed: 1, revealedByKey: by({ assassin: 1 }), won: true }))).toEqual(["assassin"]);
  });
  it("música por fase", () => {
    expect(sceneFor(v({ phase: "lobby" }))).toBe("lobby");
    expect(sceneFor(base)).toBe("play");
    expect(sceneFor(v({ secondsLeft: 8 }))).toBe("tense");
    expect(sceneFor(v({ secondsLeft: 0 }))).toBe("play");
    expect(sceneFor(v({ phase: "over" }))).toBe("over");
  });
});
