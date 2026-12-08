/**
 * Os `<script type="text/kof">` de uma pagina: onde cada um esta e o que ele tem dentro.
 *
 * Uma fonte so para os dois lados — o sanitizador do backend decide o que SOBREVIVE (o tipo do
 * script e do atributo `type`; o conteudo e texto), e o quadro usa esta mesma leitura para achar os
 * scripts no HTML que recebeu. Assim a linha que aparece num erro ("linha N do HTML") e a mesma que
 * o autor ve no editor, e nao ha dois parsers de script divergindo.
 *
 * A leitura e tolerant: script sem fechamento vai ate o fim, `type="TEXT/KOF"` vale, e espaco em
 * volta do tipo nao muda nada. Nada aqui EXECUTA: o conteudo e devolvido como texto.
 */
import type { ScriptKof } from "../../../types/patterns/kof-script.js";

const ABERTURA = /<script\b([^>]*)>/gi;
const TIPO_KOF = /(?:^|\s)type\s*=\s*(?:"text\/kof"|'text\/kof'|text\/kof(?=\s|$))/i;
const FECHAMENTO = /<\/script\s*>/gi;

/** Linhas ate `posicao` (1-based) — contagem de `\n`, a mesma do editor. */
export function linhaDe(html: string, posicao: number): number {
  let linha = 1;
  for (let i = 0; i < posicao && i < html.length; i++) {
    if (html.charCodeAt(i) === 10) linha++;
  }
  return linha;
}

/**
 * Todos os scripts Kof do HTML, na ordem em que aparecem. `<script>` de outro tipo (ou sem tipo) e
 * ignorado aqui — quem chama decide se ele sobrevive (o sanitizador do corpus remove todos).
 */
export function extrairScriptsKof(html: string): ScriptKof[] {
  const aberturas: Array<{ inicioTag: number; inicioConteudo: number }> = [];
  ABERTURA.lastIndex = 0;
  for (let m = ABERTURA.exec(html); m !== null; m = ABERTURA.exec(html)) {
    if (TIPO_KOF.test(m[1] ?? ""))
      aberturas.push({ inicioTag: m.index, inicioConteudo: m.index + m[0].length });
  }
  if (aberturas.length === 0) return [];

  const scripts: ScriptKof[] = [];
  let proxima = 0;
  FECHAMENTO.lastIndex = 0;
  for (
    let m = FECHAMENTO.exec(html);
    m !== null && proxima < aberturas.length;
    m = FECHAMENTO.exec(html)
  ) {
    // O fechamento pertence ao ULTIMO script aberto antes dele (scripts nao aninham).
    let dono = -1;
    for (let i = proxima; i < aberturas.length && aberturas[i].inicioConteudo <= m.index; i++)
      dono = i;
    if (dono < 0) continue;
    scripts.push(fechar(html, aberturas[dono], m.index, m.index + m[0].length));
    FECHAMENTO.lastIndex = m.index + m[0].length;
    proxima = dono + 1;
  }
  for (let i = proxima; i < aberturas.length; i++) {
    scripts.push(fechar(html, aberturas[i], html.length, html.length));
  }
  return scripts;
}

function fechar(
  html: string,
  abertura: { inicioTag: number; inicioConteudo: number },
  fimConteudo: number,
  fimTag: number,
): ScriptKof {
  return {
    codigo: html.slice(abertura.inicioConteudo, fimConteudo),
    linhaInicial: linhaDe(html, abertura.inicioTag),
    linhaFinal: linhaDe(html, fimConteudo),
    inicioTag: abertura.inicioTag,
    fimTag,
  };
}

/** Remove os scripts Kof do HTML (previa, cartao, contagem) e devolve o resto intacto. */
export function removerScriptsKof(html: string): string {
  const scripts = extrairScriptsKof(html);
  if (scripts.length === 0) return html;
  let resultado = "";
  let cursor = 0;
  for (const script of scripts) {
    resultado += html.slice(cursor, script.inicioTag);
    cursor = Math.max(cursor, script.fimTag);
  }
  return resultado + html.slice(cursor);
}

/** Os limites do quadro, os mesmos no navegador e no CI. */
export const LIMITES_KOF = {
  /** Passos do interpretador por script (≈0,37 s num aparelho comum). */
  passosPorScript: 400_000,
  /** HTML de uma pagina, ja sanitizado pelo backend. */
  tamanhoHtml: 200_000,
  /** Tamanho de UM script. */
  tamanhoScript: 200_000,
} as const;
