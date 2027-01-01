import type { EmpilhaBlock } from "./empilha-block.js";

/** Estado puro do Empilha: torre, bloco deslizante, vidas (erros), placar e combo. */
export type EmpilhaState = {
  status: "idle" | "playing" | "finished";
  blocks: EmpilhaBlock[];
  towerX: number;
  width: number;
  movingX: number;
  direction: 1 | -1;
  blockColor: number;
  blockIndex: number;
  nextBlockId: number;
  score: number;
  combo: number;
  bestCombo: number;
  placed: number;
  perfects: number;
  misses: number;
  startedAt: number;
  finishedAt: number;
  lastTickAt: number;
};
