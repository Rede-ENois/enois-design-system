/** Estado do resgate da faísca do Anzol. */
export type AnzolRewardStatus =
  | "idle"
  | "pending"
  | "error"
  | "login"
  | "granted"
  | "already_claimed"
  | "below_goal"
  | "ineligible";
