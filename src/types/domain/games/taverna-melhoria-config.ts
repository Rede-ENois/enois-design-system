/** Curva de custo e produção de uma linha de melhoria (espelha TavernaIdleService). */
export type TavernaMelhoriaConfig = {
  inicial: number;
  maximo: number;
  custoBase: number;
  crescimento: number;
  producaoPorNivel: number;
};
