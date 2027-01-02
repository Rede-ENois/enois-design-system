import type { MinaMelhoriaId } from "./mina-melhoria-id.js";
import type { MinaMelhoria } from "./mina-melhoria.js";
import type { MinaSoundName } from "./mina-sound-name.js";

/** Seção de melhorias da Mina Infinita. */
export type MinaImprovementsProps = {
  melhorias: MinaMelhoria[];
  minerio: number;
  cristais: number;
  pendingAction: string | null;
  onImprove: (id: MinaMelhoriaId) => void;
  onSound: (name: MinaSoundName) => void;
};
