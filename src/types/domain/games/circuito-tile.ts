/** Tubo do quadro do Circuito: máscara-base (N=1, L=2, S=4, O=8) e rotação atual (0–3). */
export type CircuitoTile = {
  base: number;
  rotation: number;
  lamp: boolean;
};
