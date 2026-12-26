export type ImageEditorAnnotation = {
  id: string;
  /** Ferramenta que criou o traço; move nunca vira anotação. */
  tool: "freehand" | "line" | "arrow" | "rectangle" | "ellipse" | "text";
  color: string;
  /** Espessura relativa ao menor lado da saída (0.002 a 0.06). */
  strokeWidth: number;
  /** Pontos normalizados (0 a 1) dentro da área de saída recortada. */
  points: { x: number; y: number }[];
  text?: string;
};
