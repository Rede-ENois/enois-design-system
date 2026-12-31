/** Partícula efêmera da view (respingo + número flutuante). */
export type NaMoscaEffect = {
  id: number;
  type: "hit" | "gold" | "miss" | "sting" | "escape";
  x: number;
  y: number;
  points: number;
  createdAt: number;
};
