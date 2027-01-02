import type { CronicasAtributoId } from "../../types/domain/games/cronicas-atributo-id.js";
import type { CronicasClasseId } from "../../types/domain/games/cronicas-classe-id.js";
import type { CronicasConquistaId } from "../../types/domain/games/cronicas-conquista-id.js";
import type { CronicasEvento } from "../../types/domain/games/cronicas-evento.js";
import type { CronicasHabilidadeId } from "../../types/domain/games/cronicas-habilidade-id.js";
import type { CronicasInimigoId } from "../../types/domain/games/cronicas-inimigo-id.js";
import type { CronicasItemId } from "../../types/domain/games/cronicas-item-id.js";
import type { CronicasMissaoId } from "../../types/domain/games/cronicas-missao-id.js";
import type { CronicasZonaId } from "../../types/domain/games/cronicas-zona-id.js";
import type { CronicasMessages } from "../../types/messages/cronicas-messages.js";

export function nomeClasse(copy: CronicasMessages["cronicas"], id: string | null): string {
  if (!id) return "";
  return id in copy.classes ? copy.classes[id as CronicasClasseId].name : id;
}

export function nomeHabilidade(copy: CronicasMessages["cronicas"], id: string | null): string {
  if (!id) return "";
  return id in copy.abilities ? copy.abilities[id as CronicasHabilidadeId].name : id;
}

export function nomeInimigo(copy: CronicasMessages["cronicas"], id: string | null): string {
  if (!id) return "";
  return id in copy.enemies ? copy.enemies[id as CronicasInimigoId] : id;
}

export function nomeItem(copy: CronicasMessages["cronicas"], id: string | null): string {
  if (!id) return "";
  return id in copy.itens ? copy.itens[id as CronicasItemId].name : id;
}

export function nomeZona(copy: CronicasMessages["cronicas"], id: string | null): string {
  if (!id) return "";
  return id in copy.zones ? copy.zones[id as CronicasZonaId].name : id;
}

export function nomeAtributo(copy: CronicasMessages["cronicas"], id: string | null): string {
  if (!id) return "";
  return id in copy.attributes ? copy.attributes[id as CronicasAtributoId] : id;
}

export function nomeMissao(copy: CronicasMessages["cronicas"], id: string | null): string {
  if (!id) return "";
  return id in copy.missions ? copy.missions[id as CronicasMissaoId].name : id;
}

export function nomeConquista(copy: CronicasMessages["cronicas"], id: string | null): string {
  if (!id) return "";
  return id in copy.achievements ? copy.achievements[id as CronicasConquistaId].name : id;
}

export function infoItem(
  copy: CronicasMessages["cronicas"],
  id: string | null,
): { name: string; description: string } {
  if (!id) return { name: "", description: "" };
  return id in copy.itens ? copy.itens[id as CronicasItemId] : { name: id, description: "" };
}

/** Traduz um evento estruturado do backend para a frase do diário de combate. */
export function descricaoEvento(
  copy: CronicasMessages["cronicas"],
  evento: CronicasEvento,
  contexto: {
    nomeInimigo: string;
    inimigoId: string;
    chefeAtual: boolean;
    nomeHabilidade: string;
  },
): string | null {
  const ref = evento.ref;
  switch (evento.tipo) {
    case "dano": {
      if (evento.alvo === "inimigo") {
        if (evento.esquiva) return copy.events.esquiva(contexto.nomeInimigo);
        if (ref === "habilidade") {
          return copy.events.habilidade(contexto.nomeHabilidade, evento.valor, evento.critico);
        }
        return copy.events.ataque(contexto.nomeInimigo, evento.valor, evento.critico);
      }
      return copy.events.danoInimigo(
        contexto.nomeInimigo,
        evento.valor,
        ref === "golpe_pesado",
        ref === "furia",
      );
    }
    case "defesa":
      return copy.events.defesa(evento.valor);
    case "cura":
      return evento.alvo === "inimigo"
        ? copy.events.curaInimigo(nomeInimigo(copy, ref), evento.valor)
        : copy.events.itemCura(nomeItem(copy, ref), evento.valor);
    case "mana":
      return copy.events.itemMana(nomeItem(copy, ref), evento.valor);
    case "veneno":
      return ref === "aplicado"
        ? copy.events.venenoAplicado(evento.valor)
        : copy.events.venenoDano(evento.valor);
    case "carregando":
      return copy.events.carregando(nomeInimigo(copy, ref));
    case "vitoria":
      return copy.events.vitoria(nomeInimigo(copy, ref), evento.valor, evento.valorSecundario);
    case "item":
      return copy.events.itemRecebido(nomeItem(copy, ref));
    case "nivel":
      return copy.events.nivel(evento.valor);
    case "derrota":
      return copy.events.derrota;
    case "fuga":
      return copy.events.fuga;
    case "aposta_ganha":
      return copy.events.apostaGanha(evento.valor);
    case "aposta_perdida":
      return copy.events.apostaPerdida(evento.valor);
    case "inicio":
      return copy.events.inicio(nomeClasse(copy, ref));
    case "expedicao":
      return copy.events.expedicao(nomeZona(copy, ref), evento.valor);
    case "encontro":
      return copy.events.encontro(
        nomeInimigo(copy, ref),
        ref === contexto.inimigoId && contexto.chefeAtual,
      );
    case "atributo":
      return copy.events.atributo(nomeAtributo(copy, ref));
    case "equipar":
      return copy.events.equipar(nomeItem(copy, ref));
    case "desequipar":
      return copy.events.desequipar(nomeItem(copy, ref));
    case "compra":
      return copy.events.compra(nomeItem(copy, ref));
    case "forja":
      return copy.events.forja(nomeItem(copy, ref));
    case "missao":
      return copy.events.missao(nomeMissao(copy, ref), evento.valor);
    case "conquista":
      return copy.events.conquista(nomeConquista(copy, ref), copy.faiscas(evento.valor));
    case "diaria":
      return copy.events.diaria(copy.faiscas(evento.valor));
    case "descanso":
      return copy.events.descanso;
    default:
      return null;
  }
}
