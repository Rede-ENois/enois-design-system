import type { MinaMarcoId } from "./mina-marco-id.js";
import type { MinaMarco } from "./mina-marco.js";
import type { MinaSoundName } from "./mina-sound-name.js";

/** Seção de marcos de profundidade da Mina Infinita. */
export type MinaMilestonesProps = {
  marcos: MinaMarco[];
  pendingAction: string | null;
  onClaim: (id: MinaMarcoId) => void;
  onSound: (name: MinaSoundName) => void;
};
