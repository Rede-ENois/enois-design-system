/** Peça ativa do Gatos: gato (0–6), rotação, espelhamento, posição e fala sorteada. */
export type GatosActive = {
  cat: number;
  rotation: number;
  mirrored: boolean;
  x: number;
  y: number;
  phrase: number;
};
