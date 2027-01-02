import type { ExperienciasHubAchievement } from "./experiencias-hub-achievement.js";
import type { ExperienciasHubHighlight } from "./experiencias-hub-highlight.js";
import type { ExperienciasHubHistoryEntry } from "./experiencias-hub-history-entry.js";
import type { ExperienciasHubItem } from "./experiencias-hub-item.js";

/** Props do hub de Experiências: cartões, destaques, histórico, conquistas, favoritos e saldo. */
export type ExperienciasHubProps = {
  items: ExperienciasHubItem[];
  highlights?: readonly ExperienciasHubHighlight[];
  history?: readonly ExperienciasHubHistoryEntry[];
  achievements?: readonly ExperienciasHubAchievement[];
  favorites?: readonly string[];
  balanceLabel?: string;
  balanceHref?: string;
  onToggleFavorite?: (id: string) => void;
};
