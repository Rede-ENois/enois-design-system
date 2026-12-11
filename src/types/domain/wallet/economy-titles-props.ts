import type { EconomyTitle } from "./economy-title.js";

export type EconomyTitlesProps = {
  titles?: EconomyTitle[];
  /** Legenda sob a lista (o que entra nos títulos e o que ficou de fora). */
  footnote?: string;
  className?: string;
};
