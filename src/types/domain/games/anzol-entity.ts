import type { AnzolSpecies } from "./anzol-species.js";

/** Bicho ou lixo passageiro: centro normalizado, velocidade em larguras de arena por segundo. */
export type AnzolEntity = {
  id: number;
  species: AnzolSpecies;
  x: number;
  y: number;
  speed: number;
  direction: 1 | -1;
  spawnedAt: number;
};
