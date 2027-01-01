/** Estado do resgate da faísca do Labirinto. */
export type LabirintoRewardStatus =
  | "idle"
  | "pending"
  | "error"
  | "login"
  | "granted"
  | "already_claimed"
  | "below_goal"
  | "ineligible";
