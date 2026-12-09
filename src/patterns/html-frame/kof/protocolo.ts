/**
 * O contrato entre o app (pai, `KofHtmlFrame`) e o quadro do KofScript (`sandbox/kof-sandbox.html`,
 * servido pela própria app e montado por `srcdoc` — a mesma origem do app, mas sandbox sem
 * `allow-same-origin`, ou seja, ORIGEM OPACA depois do sandbox).
 *
 * O canal e `postMessage` so: o pai nao le o documento e o documento nao le o pai — tudo passa por
 * mensagens, cada uma com `protocolo` + `tipo` + `token` conferidos. Um `tipo` que nao esta aqui nao
 * existe, e um `tipo` desconhecido que chega e ignorado. Nao ha ponte generica: nao existe
 * "executar isto no quadro" nem "ler aquilo do app".
 */
import type { MensagemQuadro } from "../../../types/patterns/kof-mensagem-quadro.js";
import type { OrigemKof } from "../../../types/patterns/kof-origem.js";
import type { PacoteKof } from "../../../types/patterns/kof-pacote.js";
import type { RuntimeKof } from "../../../types/patterns/kof-runtime.js";
import type { TipoMensagemQuadro } from "../../../types/patterns/kof-tipo-mensagem-quadro.js";

export const PROTOCOLO_KOF = 1;

const TIPOS_DO_QUADRO: ReadonlySet<string> = new Set<TipoMensagemQuadro>([
  "KOF_QUADRO_PRONTO",
  "KOF_SCRIPTS",
  "KOF_RESULTADO",
  "KOF_FIM",
  "KOF_ALTURA",
  "KOF_ERRO",
]);

/**
 * A mensagem do quadro e deste contrato, com este token? O envelope e conferido aqui porque
 * `postMessage` aceita `"*"` no envio, e sem esta checagem qualquer janela poderia se passar pelo
 * quadro. A ORIGEM nao entra aqui: o quadro roda com origem OPACA (sandbox sem
 * `allow-same-origin`), então o navegador entrega `event.origin` como `"null"` e o valor certo
 * sai de `event.source` — quem prova que a mensagem veio DESTE quadro e o chamador
 * (`KofHtmlFrame`), antes de chamar esta funcao.
 */
export function mensagemDoQuadro(dados: unknown, token: string): MensagemQuadro | null {
  if (dados === null || typeof dados !== "object") return null;
  const m = dados as Record<string, unknown>;
  if (m.protocolo !== PROTOCOLO_KOF || typeof m.tipo !== "string" || !TIPOS_DO_QUADRO.has(m.tipo))
    return null;
  if (m.token !== token) return null;
  switch (m.tipo) {
    case "KOF_ALTURA":
      return typeof m.altura === "number" &&
        Number.isFinite(m.altura) &&
        m.altura >= 0 &&
        m.altura <= 100_000
        ? (m as unknown as MensagemQuadro)
        : null;
    case "KOF_SCRIPTS":
    case "KOF_FIM":
      return Number.isInteger(m.scripts) && (m.scripts as number) >= 0
        ? (m as unknown as MensagemQuadro)
        : null;
    case "KOF_RESULTADO":
      return typeof m.output === "string" &&
        (m.error === null || typeof m.error === "string") &&
        Number.isInteger(m.indice) &&
        (m.linha === null || Number.isInteger(m.linha))
        ? (m as unknown as MensagemQuadro)
        : null;
    case "KOF_ERRO":
      return ["HTML_GRANDE", "SCRIPT_GRANDE", "RUNTIME_INVALIDO"].includes(String(m.codigo))
        ? (m as unknown as MensagemQuadro)
        : null;
    default:
      return m as unknown as MensagemQuadro;
  }
}

/** O caso normal: tudo em `/kof/` da própria app (origem vazia = a do documento). */
export const ORIGEM_KOF_PADRAO: OrigemKof = {
  origem: "",
  caminhoRuntime: "/kof/kof-runtime.mjs",
  caminhoPacote: "/kof/pacote.json",
};

/** URL absoluta do interpretador (o pai baixa e confere; o quadro recebe o texto). */
export function urlDoRuntime(o: OrigemKof): string {
  // Origem vazia = própria origem do documento: o caminho relativo resolve nela (e `new URL` com
  // base "/" não vale).
  return o.origem === "" ? o.caminhoRuntime : new URL(o.caminhoRuntime, `${o.origem}/`).href;
}

/** URL absoluta do `pacote.json`. */
export function urlDoPacote(o: OrigemKof): string {
  return o.origem === "" ? o.caminhoPacote : new URL(o.caminhoPacote, `${o.origem}/`).href;
}

/** O pacote so vale se tiver a versao e o hash do arquivo no formato esperado. */
export function lerPacote(dados: unknown): PacoteKof | null {
  if (dados === null || typeof dados !== "object") return null;
  const p = dados as Record<string, unknown>;
  return typeof p.versao === "string" &&
    /^[0-9]+\.[0-9]+\.[0-9]+$/.test(p.versao) &&
    typeof p.sha256Runtime === "string" &&
    /^[0-9a-f]{64}$/.test(p.sha256Runtime)
    ? { versao: p.versao, sha256Runtime: p.sha256Runtime }
    : null;
}

/** SHA-256 (hex) do texto, pelo `crypto.subtle` (disponivel no app e no quadro). */
export async function sha256Hex(texto: string): Promise<string> {
  const resumo = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(resumo))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * O jeito padrao de buscar os arquivos do quadro: `no-store` para a versao certa nao envelhecer em
 * cache e `omit` porque a busca nao leva credencial nenhuma. A origem e a do proprio app; `cors`
 * fica porque o mesmo pacote tambem serve testes e Storybook de outra porta.
 */
export async function buscarSemCredencial(url: string): Promise<string> {
  const resposta = await fetch(url, { credentials: "omit", cache: "no-store", mode: "cors" });
  if (!resposta.ok) throw new Error(`o KofScript respondeu ${resposta.status}`);
  return resposta.text();
}

/** O que o pai faz antes de entregar o interpretador: baixa, confere e devolve. */
export async function prepararRuntime(
  origem: OrigemKof,
  buscar: (url: string) => Promise<string>,
): Promise<RuntimeKof> {
  const [texto, pacoteTexto] = await Promise.all([
    buscar(urlDoRuntime(origem)),
    buscar(urlDoPacote(origem)),
  ]);
  let pacote: PacoteKof | null = null;
  try {
    pacote = lerPacote(JSON.parse(pacoteTexto));
  } catch {
    pacote = null;
  }
  if (!pacote) throw new Error("pacote.json do KofScript não tem versão/SHA-256 válidos");
  const sha256 = await sha256Hex(texto);
  if (sha256 !== pacote.sha256Runtime)
    throw new Error("o interpretador não confere com o pacote.json do build");
  return { texto, sha256, versao: pacote.versao };
}

/** Os limites do quadro, iguais no navegador, no CI e no documento. */
export const LIMITES_KOF = {
  /** Passos do interpretador por script (≈0,37 s num aparelho comum; o Playground usa 10 milhoes). */
  passosPorScript: 400_000,
  /** HTML de uma pagina, ja sanitizado pelo backend. */
  tamanhoHtml: 200_000,
  /** Tamanho de UM script. */
  tamanhoScript: 200_000,
} as const;
