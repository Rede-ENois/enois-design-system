/** Estado do resgate da faísca diária do Eco, decidido pelo app a partir do servidor. */
export type EcoRewardStatus =
  | "idle"
  | "pending"
  | "error"
  | "login"
  | "granted"
  | "already_claimed"
  | "below_goal"
  | "ineligible";
