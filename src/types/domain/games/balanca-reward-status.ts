/** Estado do resgate da faísca da Balança. */
export type BalancaRewardStatus =
  | "idle"
  | "pending"
  | "error"
  | "login"
  | "granted"
  | "already_claimed"
  | "below_goal"
  | "ineligible";
