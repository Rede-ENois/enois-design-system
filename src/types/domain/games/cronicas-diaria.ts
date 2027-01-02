/** Caçada diária: 3 abates no dia valem 1 faísca pelo orçamento oficial. */
export type CronicasDiaria = {
  dia: string;
  abates: number;
  alvo: number;
  concluida: boolean;
  resgatada: boolean;
  recompensaMf: number;
};
