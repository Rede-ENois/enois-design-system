import type { ExperienciasHubHighlight } from "./experiencias-hub-highlight.js";
import type { ExperienciasHubItem } from "./experiencias-hub-item.js";

export type ExperienciasHubProps = {
  items: ExperienciasHubItem[];
  highlights?: readonly ExperienciasHubHighlight[];
};
