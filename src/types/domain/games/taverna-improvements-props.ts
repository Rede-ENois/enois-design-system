import type { TavernaMelhoriaId } from "./taverna-melhoria-id.js";
import type { TavernaMelhoria } from "./taverna-melhoria.js";
import type { TavernaSoundName } from "./taverna-sound-name.js";

/** Seção de melhorias da taverna. */
export type TavernaImprovementsProps = {
  melhorias: TavernaMelhoria[];
  moedas: number;
  pendingAction: string | null;
  onImprove: (id: TavernaMelhoriaId) => void;
  onSound: (name: TavernaSoundName) => void;
};
