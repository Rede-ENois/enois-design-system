import type { FortalezaConquista } from "./fortaleza-conquista.js";
import type { FortalezaDesafio } from "./fortaleza-desafio.js";
import type { FortalezaMapa } from "./fortaleza-mapa.js";
import type { FortalezaPartida } from "./fortaleza-partida.js";
import type { FortalezaSituacao } from "./fortaleza-situacao.js";
import type { FortalezaUltimoResultado } from "./fortaleza-ultimo-resultado.js";

/** View autoritativa da Última Fortaleza devolvida pelo backend. */
export type FortalezaState = {
  game: "fortaleza";
  version: number;
  servidorEm: number;
  situacao: FortalezaSituacao;
  partida: FortalezaPartida | null;
  ultimoResultado: FortalezaUltimoResultado | null;
  mapas: FortalezaMapa[];
  desafio: FortalezaDesafio;
  conquistas: FortalezaConquista[];
  melhorOnda: number;
};
