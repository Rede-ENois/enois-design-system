/** Evento estruturado devolvido no log de cada ação (para o DS montar as mensagens). */
export type CronicasEvento = {
  tipo: string;
  alvo: string;
  valor: number;
  valorSecundario: number;
  critico: boolean;
  esquiva: boolean;
  ref: string | null;
};
