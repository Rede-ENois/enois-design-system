import { describe, expect, it } from "vitest";

import type { EcoPad } from "../../types/domain/games/eco-pad.js";
import type { EcoState } from "../../types/domain/games/eco-state.js";

import {
  ECO_MAX_LEVEL,
  ECO_MAX_SCORE,
  ECO_START_LENGTH,
  ECO_START_LIVES,
  accuracyOfEco,
  createEcoRng,
  ecoShowInterval,
  idleEco,
  pressEco,
  resultOfEco,
  startEco,
  tickEco,
} from "./eco.js";

const NOW = 1_000_000;

function finishShowing(state: EcoState, rng: () => number): { state: EcoState; pads: EcoPad[] } {
  let current = state;
  const pads: EcoPad[] = [];
  let now = state.lastTickAt;
  for (let guard = 0; guard < 200; guard += 1) {
    now = Math.max(now, current.nextShowAt);
    const step = tickEco(current, now, rng);
    current = step.state;
    for (const event of step.events) {
      if (event.type === "show") pads.push(event.pad);
    }
    if (current.phase === "input") break;
  }
  expect(current.phase).toBe("input");
  return { state: current, pads };
}

function pressAll(state: EcoState, rng: () => number, now: number) {
  let current = state;
  let at = now;
  for (const pad of state.sequence) {
    at += 50;
    current = pressEco(current, pad, at, rng).state;
  }
  return current;
}

describe("motor do Eco", () => {
  it("começa nível 1 com três pads, três vidas e sequência determinística", () => {
    const a = startEco(NOW, createEcoRng(7));
    const b = startEco(NOW, createEcoRng(7));
    const c = startEco(NOW, createEcoRng(8));
    expect(a.status).toBe("playing");
    expect(a.phase).toBe("show");
    expect(a.level).toBe(1);
    expect(a.lives).toBe(ECO_START_LIVES);
    expect(a.sequence).toHaveLength(ECO_START_LENGTH);
    expect(a.sequence).toEqual(b.sequence);
    expect(a.sequence.every((pad) => pad >= 0 && pad <= 3)).toBe(true);
    expect(a.sequence).not.toEqual(c.sequence);
    expect(a.score).toBe(0);
    expect(a.nextShowAt).toBe(NOW + 450);
  });

  it("mostra a sequência no ritmo e só então libera a vez", () => {
    const rng = createEcoRng(11);
    let state = startEco(NOW, rng);
    expect(tickEco(state, NOW + 449, rng).events).toEqual([]);
    expect(tickEco(state, NOW + 449, rng).state).toBe(state);

    const first = tickEco(state, state.nextShowAt, rng);
    state = first.state;
    expect(first.events).toEqual([
      { type: "show", pad: state.sequence[0], index: 0, level: 1, durationMs: 480 },
    ]);
    expect(state.showIndex).toBe(1);

    const second = tickEco(state, state.nextShowAt, rng);
    state = second.state;
    expect(second.events[0]).toMatchObject({ type: "show", pad: state.sequence[1], index: 1 });

    const third = tickEco(state, state.nextShowAt, rng);
    state = third.state;
    expect(third.events[0]).toMatchObject({ type: "show", pad: state.sequence[2], index: 2 });
    expect(state.showIndex).toBe(3);
    expect(tickEco(state, state.nextShowAt - 1, rng).events).toEqual([]);

    const turn = tickEco(state, state.nextShowAt, rng);
    expect(turn.events).toEqual([{ type: "turn", level: 1 }]);
    expect(turn.state.phase).toBe("input");
    expect(tickEco(turn.state, turn.state.nextShowAt + 10_000, rng).events).toEqual([]);
  });

  it("ignora batidas durante a reprodução e acerta a sequência completando o nível", () => {
    const rng = createEcoRng(21);
    let state = startEco(NOW, rng);
    const duringShow = pressEco(state, state.sequence[0]!, NOW, rng);
    expect(duringShow.events).toEqual([]);
    expect(duringShow.state).toBe(state);

    const shown = finishShowing(state, rng);
    state = shown.state;
    expect(shown.pads).toEqual(state.sequence);

    const first = pressEco(state, state.sequence[0]!, NOW + 1_000, rng);
    expect(first.events).toEqual([
      {
        type: "correct",
        pad: state.sequence[0],
        index: 0,
        progress: 1,
        total: 3,
        level: 1,
      },
    ]);
    expect(first.state.score).toBe(0);
    expect(first.state.inputIndex).toBe(1);

    const finished = pressAll(first.state, rng, NOW + 1_000);
    expect(finished.score).toBe(100);
    expect(finished.completedLevels).toBe(1);
    expect(finished.level).toBe(2);
    expect(finished.sequence).toHaveLength(4);
    expect(finished.sequence.slice(0, 3)).toEqual(state.sequence);
    expect(finished.phase).toBe("show");
    expect(finished.inputIndex).toBe(0);
    expect(finished.lives).toBe(3);
  });

  it("pad errado tira uma vida, zera a entrada e repete a mesma sequência", () => {
    const rng = createEcoRng(31);
    let state = finishShowing(startEco(NOW, rng), rng).state;
    state = pressEco(state, state.sequence[0]!, NOW + 100, rng).state;
    expect(state.inputIndex).toBe(1);
    const wrongPad = ((state.sequence[1]! + 1) % 4) as EcoPad;
    const wrong = pressEco(state, wrongPad, NOW + 200, rng);
    expect(wrong.events).toEqual([{ type: "wrong", pad: wrongPad, lives: 2, level: 1 }]);
    expect(wrong.state.lives).toBe(2);
    expect(wrong.state.inputIndex).toBe(0);
    expect(wrong.state.phase).toBe("show");
    expect(wrong.state.showIndex).toBe(0);
    expect(wrong.state.sequence).toEqual(state.sequence);
    expect(wrong.state.score).toBe(0);
    expect(wrong.events.some((event) => event.type === "finish")).toBe(false);
  });

  it("três erros encerram a partida com duração e estatísticas", () => {
    const rng = createEcoRng(41);
    let state = finishShowing(startEco(NOW, rng), rng).state;
    const firstSeq = state.sequence;
    const wrongPad = ((state.sequence[0]! + 1) % 4) as EcoPad;
    let now = NOW + 1_000;
    state = pressEco(state, wrongPad, now, rng).state;
    expect(state.lives).toBe(2);
    state = finishShowing(state, rng).state;
    expect(state.sequence).toEqual(firstSeq);
    now = state.lastTickAt + 100;
    state = pressEco(state, wrongPad, now, rng).state;
    expect(state.lives).toBe(1);
    state = finishShowing(state, rng).state;
    const lastAt = state.lastTickAt + 5_000;
    const last = pressEco(state, wrongPad, lastAt, rng);
    expect(last.events).toEqual([
      { type: "wrong", pad: wrongPad, lives: 0, level: 1 },
      { type: "finish" },
    ]);
    expect(last.state.status).toBe("finished");
    expect(last.state.lives).toBe(0);
    expect(last.state.finishedAt).toBe(lastAt);
    expect(resultOfEco(last.state)).toMatchObject({
      score: 0,
      completedLevels: 0,
      mistakes: 3,
      correctPresses: 0,
      durationMs: lastAt - NOW,
    });
    expect(resultOfEco(last.state).durationMs).toBeGreaterThan(0);
    expect(pressEco(last.state, wrongPad, NOW + 9_000, rng).events).toEqual([]);
  });

  it("completa os 12 níveis e encerra com o placar máximo de 7800", () => {
    const rng = createEcoRng(51);
    let state = startEco(NOW, rng);
    let now = NOW;
    let totalPoints = 0;
    for (let level = 1; level <= ECO_MAX_LEVEL; level += 1) {
      const shown = finishShowing(state, rng);
      expect(shown.pads).toHaveLength(level + 2);
      const before = state.score;
      now = shown.state.lastTickAt;
      let result = { state: shown.state, events: [] as ReturnType<typeof pressEco>["events"] };
      for (const pad of shown.state.sequence) {
        now += 40;
        result = pressEco(result.state, pad, now, rng);
      }
      state = result.state;
      expect(state.score - before).toBe(100 * level);
      totalPoints += 100 * level;
      expect(result.events[1]).toMatchObject({
        type: "level_complete",
        level,
        points: 100 * level,
      });
      if (level < ECO_MAX_LEVEL) {
        expect(result.events.some((event) => event.type === "finish")).toBe(false);
        expect(state.level).toBe(level + 1);
        expect(state.phase).toBe("show");
      } else {
        expect(result.events.at(-1)).toEqual({ type: "finish" });
        expect(result.events[1]).toMatchObject({ type: "level_complete", completed: true });
        expect(state.status).toBe("finished");
        expect(state.level).toBe(ECO_MAX_LEVEL);
      }
    }
    expect(totalPoints).toBe(7_800);
    expect(state.score).toBe(7_800);
    expect(state.score).toBeLessThanOrEqual(ECO_MAX_SCORE);
    expect(state.completedLevels).toBe(ECO_MAX_LEVEL);
    expect(accuracyOfEco(state)).toBe(100);
    expect(resultOfEco(state).durationMs).toBeGreaterThan(0);
  });

  it("estado idle não reage e precisão conta acertos e erros", () => {
    const rng = createEcoRng(1);
    const idle = idleEco();
    expect(tickEco(idle, NOW, rng).events).toEqual([]);
    expect(pressEco(idle, 0, NOW, rng).events).toEqual([]);
    expect(resultOfEco(idle).durationMs).toBe(0);
    expect(accuracyOfEco({ correctPresses: 0, mistakes: 0 })).toBe(0);
    expect(accuracyOfEco({ correctPresses: 3, mistakes: 1 })).toBe(75);
    expect(ecoShowInterval(1)).toBe(620);
    expect(ecoShowInterval(12)).toBe(400);
    expect(ecoShowInterval(99)).toBe(360);
  });
});
