import type { PescariaLanceFase } from "./pescaria-lance-fase.js";
import type { PescariaLanceModo } from "./pescaria-lance-modo.js";
import type { PescariaLancePeixe } from "./pescaria-lance-peixe.js";
import type { PescariaLocalId } from "./pescaria-local-id.js";

/** Lance ativo: dados da fisga (atraso/janela) ou da recolhida (duração e zonas em permille). */
export type PescariaLance = {
  id: number;
  modo: PescariaLanceModo;
  localId: PescariaLocalId;
  fase: PescariaLanceFase;
  peixe: PescariaLancePeixe;
  atrasoMs: number | null;
  janelaMs: number | null;
  duracaoMs: number | null;
  zonaInicio: number | null;
  zonaFim: number | null;
  zonaPerfeitaInicio: number | null;
  zonaPerfeitaFim: number | null;
};
