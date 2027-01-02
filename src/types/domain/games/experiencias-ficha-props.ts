import type { ExperienciasFichaCredit } from "./experiencias-ficha-credit.js";

/** Props da ficha do jogo (como jogar, recompensa/risco e créditos de assets). */
export type ExperienciasFichaProps = {
  title: string;
  category: string;
  howToPlay: string;
  rewardLabel?: string;
  riskLabel?: string;
  riskFree?: boolean;
  credits: readonly ExperienciasFichaCredit[];
};
