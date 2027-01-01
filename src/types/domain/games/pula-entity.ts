/** Entidade da corrida do Pula: obstáculo terrestre, ave ou moeda (x,y no centro). */
export type PulaEntity = {
  id: number;
  kind: "obstacle" | "bird" | "coin";
  x: number;
  y: number;
  resolved: boolean;
};
