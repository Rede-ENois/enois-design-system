import type { MinaActionKey } from "./mina-action-key.js";
import type { MinaState } from "./mina-state.js";

/** Props da cena 2D da mina (camadas de rocha, minerador, rocha de minério e chefe). */
export type MinaSceneProps = {
  state: MinaState;
  bossAtivo: boolean;
  pendingAction: MinaActionKey | null;
  gain: { id: number; amount: number } | null;
  onMine: () => void;
  onHitBoss: () => void;
};
