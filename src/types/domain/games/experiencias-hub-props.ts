import type { ExperienciasHubHighlight } from "./experiencias-hub-highlight.js";
import type { ExperienciasHubHistoryEntry } from "./experiencias-hub-history-entry.js";
import type { ExperienciasHubItem } from "./experiencias-hub-item.js";

/** Props do hub de Experiências: cartões, destaques, histórico e favoritos opcionais. */
export type ExperienciasHubProps = {
  items: ExperienciasHubItem[];
  highlights?: readonly ExperienciasHubHighlight[];
  history?: readonly ExperienciasHubHistoryEntry[];
  favorites?: readonly string[];
  onToggleFavorite?: (id: string) => void;
};
