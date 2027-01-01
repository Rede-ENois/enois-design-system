import type { ExperienciasHubHighlight } from "./experiencias-hub-highlight.js";
import type { ExperienciasHubItem } from "./experiencias-hub-item.js";

/** Props do hub de Experiências: cartões, destaques e favoritos opcionais do aparelho. */
export type ExperienciasHubProps = {
  items: ExperienciasHubItem[];
  highlights?: readonly ExperienciasHubHighlight[];
  favorites?: readonly string[];
  onToggleFavorite?: (id: string) => void;
};
