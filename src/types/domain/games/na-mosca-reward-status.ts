/** Estado do resgate da faísca diária, decidido pelo app a partir da resposta do servidor. */
export type NaMoscaRewardStatus =
  | "idle"
  | "pending"
  | "error"
  | "login"
  | "granted"
  | "already_claimed"
  | "below_goal"
  | "ineligible";
