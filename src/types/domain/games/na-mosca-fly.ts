import type { NaMoscaFlyKind } from "./na-mosca-fly-kind.js";

/** Um bicho na arena, em coordenadas normalizadas (0..1 do lado do quadrado). */
export type NaMoscaFly = {
  id: number;
  kind: NaMoscaFlyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  bornAt: number;
  expiresAt: number;
  turnAt: number;
};
