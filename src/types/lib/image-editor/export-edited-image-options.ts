export type ExportEditedImageOptions = {
  /** Imagem já com o fundo removido (mesmas dimensões da original), para não recalcular. */
  mattedSrc?: string | null;
  sourceMimeType?: string;
  doc?: Document;
};
