/** Estado do resgate da faísca do Quebra-cabeça. */
export type QuebraCabecaRewardStatus =
  | "idle"
  | "pending"
  | "error"
  | "login"
  | "granted"
  | "already_claimed"
  | "below_goal"
  | "ineligible";
