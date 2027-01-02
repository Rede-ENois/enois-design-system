import type { PescariaCaptura } from "./pescaria-captura.js";
import type { PescariaConquista } from "./pescaria-conquista.js";
import type { PescariaDesafio } from "./pescaria-desafio.js";
import type { PescariaEquipamento } from "./pescaria-equipamento.js";
import type { PescariaJogador } from "./pescaria-jogador.js";
import type { PescariaLance } from "./pescaria-lance.js";
import type { PescariaLivroItem } from "./pescaria-livro-item.js";
import type { PescariaLocal } from "./pescaria-local.js";
import type { PescariaSituacao } from "./pescaria-situacao.js";
import type { PescariaUltimoResultado } from "./pescaria-ultimo-resultado.js";

/** View autoritativa da Pescaria de Bolso devolvida pelo backend. */
export type PescariaState = {
  game: "pescaria";
  version: number;
  servidorEm: number;
  situacao: PescariaSituacao;
  lance: PescariaLance | null;
  ultimoResultado: PescariaUltimoResultado | null;
  locais: PescariaLocal[];
  equipamentos: PescariaEquipamento[];
  jogador: PescariaJogador;
  saco: PescariaCaptura[];
  sacoCapacidade: number;
  livro: PescariaLivroItem[];
  desafio: PescariaDesafio;
  conquistas: PescariaConquista[];
};
