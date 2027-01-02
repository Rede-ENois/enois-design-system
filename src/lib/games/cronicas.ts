import type { CronicasApostaStatus } from "../../types/domain/games/cronicas-aposta-status.js";
import type { CronicasClasseId } from "../../types/domain/games/cronicas-classe-id.js";
import type { CronicasClasseInfo } from "../../types/domain/games/cronicas-classe-info.js";
import type { CronicasComportamento } from "../../types/domain/games/cronicas-comportamento.js";
import type { CronicasIntencaoTom } from "../../types/domain/games/cronicas-intencao-tom.js";
import type { CronicasItemId } from "../../types/domain/games/cronicas-item-id.js";
import type { CronicasItemInventario } from "../../types/domain/games/cronicas-item-inventario.js";
import type { CronicasItemTipo } from "../../types/domain/games/cronicas-item-tipo.js";
import type { CronicasState } from "../../types/domain/games/cronicas-state.js";

export const CRONICAS_MAX_NIVEL = 20;
export const CRONICAS_PASSOS_EXPEDICAO = 4;
export const CRONICAS_APOSTA_MINIMA = 10;
export const CRONICAS_APOSTA_MAXIMA = 100;
export const CRONICAS_ALVO_DIARIA = 3;

const CLASSE_GUERREIRO: CronicasClasseInfo = {
  id: "guerreiro",
  atributos: { forca: 6, agilidade: 3, intelecto: 2, vitalidade: 6 },
  habilidadeId: "golpe_firme",
  custoMp: 3,
};

const CLASSE_ARCANISTA: CronicasClasseInfo = {
  id: "arcanista",
  atributos: { forca: 2, agilidade: 3, intelecto: 7, vitalidade: 4 },
  habilidadeId: "faisca_arcana",
  custoMp: 4,
};

const CLASSE_LADINO: CronicasClasseInfo = {
  id: "ladino",
  atributos: { forca: 3, agilidade: 7, intelecto: 3, vitalidade: 4 },
  habilidadeId: "punhal_sombrio",
  custoMp: 3,
};

const CLASSES_POR_ID: Record<CronicasClasseId, CronicasClasseInfo> = {
  guerreiro: CLASSE_GUERREIRO,
  arcanista: CLASSE_ARCANISTA,
  ladino: CLASSE_LADINO,
};

/** Classes na ordem exibida na escolha inicial. */
export const CRONICAS_CLASSES: readonly CronicasClasseInfo[] = [
  CLASSE_GUERREIRO,
  CLASSE_ARCANISTA,
  CLASSE_LADINO,
];

/** Consumíveis usáveis em combate, na ordem exibida. */
export const CRONICAS_CONSUMIVEIS: readonly CronicasItemId[] = [
  "pocao_pequena",
  "pocao_media",
  "pocao_grande",
  "tonico_mana",
];

/** Comportamentos de inimigo conhecidos pelo backend. */
export const CRONICAS_COMPORTAMENTOS: readonly CronicasComportamento[] = [
  "basico",
  "investida",
  "regenerador",
  "furia",
  "venenoso",
  "esquivo",
];

/** Tipo de cada item do catálogo fechado. */
export const CRONICAS_ITEM_TIPO: Record<CronicasItemId, CronicasItemTipo> = {
  arma_graveto: "arma",
  espada_curta: "arma",
  espada_longa: "arma",
  cajado_arcano: "arma",
  adagas_sombrias: "arma",
  lamina_forjada: "arma",
  armadura_couro: "armadura",
  cota_malha: "armadura",
  manto_runico: "armadura",
  armadura_forjada: "armadura",
  amuleto_faisca: "acessorio",
  anel_vigor: "acessorio",
  botas_vento: "acessorio",
  pocao_pequena: "consumivel",
  pocao_media: "consumivel",
  pocao_grande: "consumivel",
  tonico_mana: "consumivel",
  fibra_vegetal: "material",
  pele_curtida: "material",
  broto_radiante: "material",
  teia_seda: "material",
  juba_alfa: "material",
  osso_antigo: "material",
  essencia_arcana: "material",
  nucleo_golem: "material",
  lingote_escoria: "material",
  nucleo_brasa: "material",
  coracao_forja: "material",
};

export function classeCronicas(id: CronicasClasseId): CronicasClasseInfo {
  return CLASSES_POR_ID[id];
}

/** XP para sair do nível informado (espelha a curva do servidor). */
export function xpNecessarioCronicas(nivel: number): number {
  return 40 + (Math.max(1, Math.floor(nivel)) - 1) * 35;
}

export function percentualCronicas(atual: number, maximo: number): number {
  if (!Number.isFinite(atual) || !Number.isFinite(maximo) || maximo <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((atual / maximo) * 100)));
}

export function apostaMaximaCronicas(ouro: number): number {
  if (!Number.isFinite(ouro)) return 0;
  return Math.max(0, Math.min(CRONICAS_APOSTA_MAXIMA, Math.floor(ouro)));
}

export function pagamentoApostaCronicas(aposta: number): number {
  if (!Number.isFinite(aposta)) return 0;
  return Math.max(0, Math.floor(aposta)) * 2;
}

export function statusApostaCronicas(
  ouro: number,
  aposta: number,
  confirmado: boolean,
): CronicasApostaStatus {
  const valor = Number.isFinite(aposta) ? Math.max(0, Math.floor(aposta)) : 0;
  if (valor === 0) return "sem_aposta";
  if (valor < CRONICAS_APOSTA_MINIMA) return "abaixo_minimo";
  if (valor > CRONICAS_APOSTA_MAXIMA) return "acima_maximo";
  if (valor > ouro) return "sem_ouro";
  if (!confirmado) return "confirmacao";
  return "ok";
}

export function tomIntencaoCronicas(intencao: string): CronicasIntencaoTom {
  switch (intencao) {
    case "golpe_pesado":
      return "perigo";
    case "carregando":
      return "aviso";
    case "curando":
      return "cura";
    case "veneno":
      return "veneno";
    default:
      return "neutro";
  }
}

export function comportamentoCronicas(valor: string): CronicasComportamento {
  return (CRONICAS_COMPORTAMENTOS as readonly string[]).includes(valor)
    ? (valor as CronicasComportamento)
    : "basico";
}

export function tipoItemCronicas(id: string): CronicasItemTipo {
  if (id in CRONICAS_ITEM_TIPO) return CRONICAS_ITEM_TIPO[id as CronicasItemId];
  return "material";
}

export function consumiveisCronicas(state: CronicasState): CronicasItemInventario[] {
  return state.inventario.filter(
    (item) => tipoItemCronicas(item.id) === "consumivel" && item.qtd > 0,
  );
}

export function podeIniciarExpedicaoCronicas(
  state: CronicasState,
  zonaId: string,
  aposta: number,
  confirmado: boolean,
): boolean {
  const zona = state.zonas.find((item) => item.id === zonaId);
  if (!zona || !zona.desbloqueada) return false;
  const status = statusApostaCronicas(state.ouro, aposta, confirmado);
  return status === "sem_aposta" || status === "ok";
}
