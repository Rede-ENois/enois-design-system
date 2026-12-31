/** Estado do resgate da faísca diária do Empilha. */
export type EmpilhaRewardStatus =
  | "idle"
  | "pending"
  | "error"
  | "login"
  | "granted"
  | "already_claimed"
  | "below_goal"
  | "ineligible";
