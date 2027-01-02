import type { TavernaObjetivoId } from "./taverna-objetivo-id.js";
import type { TavernaObjetivo } from "./taverna-objetivo.js";
import type { TavernaSoundName } from "./taverna-sound-name.js";

/** Seção de objetivos diários da taverna. */
export type TavernaObjectivesProps = {
  objetivos: TavernaObjetivo[];
  pendingAction: string | null;
  onClaim: (id: TavernaObjetivoId) => void;
  onSound: (name: TavernaSoundName) => void;
};
