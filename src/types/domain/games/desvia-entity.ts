import type { DesviaEntityKind } from "./desvia-entity-kind.js";

/**
 * Entidade que cai na arena: centro em fração da largura/altura, velocidade em alturas de arena
 * por segundo. `resolved` marca o que já passou pela faixa da nave (rasante ou estrela perdida)
 * para não contar duas vezes enquanto continua caindo na tela.
 */
export type DesviaEntity = {
  id: number;
  kind: DesviaEntityKind;
  x: number;
  y: number;
  speed: number;
  /** Horizontal drift in arena widths per second; optional diagonal meteors bounce inside the arena. */
  drift?: number;
  fast: boolean;
  resolved: boolean;
  spawnedAt: number;
};
