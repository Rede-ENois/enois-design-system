import { useEffect, useMemo, useRef, useState } from "react";

import { Check, Copy } from "lucide-react";

import { highlightCode } from "../../lib/rich-text/highlight.js";
import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { CodeBlockProps } from "../../types/domain/post/code-block-props.js";
import type { CodeTokenKind } from "../../types/lib/rich-text/code-token-kind.js";

/**
 * Bloco de código destacado — desenho inspirado no Carbon, cores do tema.
 *
 * Sai tudo como elementos React com texto cru: o tokenizador classifica recortes do original e o
 * `<span>` recebe cada recorte como nó de texto, então nem `<script>`, nem atributo, nem HTML
 * dentro do código publicado tem como virar elemento da página. O conteúdo não roda em lugar
 * nenhum — é formatação visual.
 *
 * A faixa de linhas é `sticky` e `select-none`: o número acompanha o scroll horizontal sem sair do
 * lugar e não entra na seleção de quem copia com o mouse; o botão copia o texto cru do bloco, que é
 * a mesma coisa que o autor escreveu.
 */
export function CodeBlock({ text, lang, className }: CodeBlockProps) {
  const messages = useMessages().richText.codeBlock;
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
    },
    [],
  );

  const tokens = useMemo(() => highlightCode(text, lang), [text, lang]);
  // Uma quebra no fim (`a\n`) não cria uma linha nova: contar o `split` a seco pintava um número
  // a mais ao lado de um nada, e o último número ficava sem texto correspondente.
  const lineCount = useMemo(() => text.replace(/\n$/, "").split("\n").length, [text]);
  const numbered = lineCount > 1;

  const copy = () => {
    void navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopied(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
      })
      .catch(() => {});
  };

  return (
    <figure
      className={cn(
        "my-2 overflow-hidden rounded-xl border border-border-soft bg-surface-2",
        className,
      )}
    >
      <figcaption className="flex items-center justify-between gap-2 border-b border-border-soft px-3 py-1.5">
        <span className="truncate font-mono text-xs text-text-subtle">
          {lang ?? messages.noLanguage}
        </span>

        <button
          type="button"
          onClick={copy}
          aria-label={copied ? messages.copied : messages.copy}
          className="flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-xs text-text-subtle transition hover:bg-surface-3 hover:text-primary"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? messages.copied : messages.copy}
        </button>
      </figcaption>

      <div className="overflow-x-auto">
        <pre className="flex min-w-full font-mono text-sm leading-6">
          {numbered && (
            <span
              aria-hidden
              // `leading-6` igual ao do código: com o entrelinha padrão do `text-xs` (16px) contra
              // 24px do código, o número sumia de baixo da linha em poucos itens.
              className="sticky left-0 shrink-0 select-none border-r border-border-soft bg-surface-2 py-2 pl-3 pr-2 text-right text-xs leading-6 text-text-date"
            >
              {Array.from({ length: lineCount }, (_, i) => (
                <span key={i} className="block">
                  {i + 1}
                </span>
              ))}
            </span>
          )}

          <code className="block whitespace-pre px-3 py-2">
            {tokens.map((token, index) => (
              <span key={index} className={TOKEN_CLASS[token.kind]}>
                {token.text}
              </span>
            ))}
          </code>
        </pre>
      </div>
    </figure>
  );
}

/** O tempo que o botão mostra "copiado" antes de voltar. */
const COPIED_MS = 2000;

/** Papel sintático → classe do tema; `plain` herda a cor do bloco, sem classe nenhuma. */
const TOKEN_CLASS: Record<CodeTokenKind, string> = {
  plain: "",
  keyword: "text-code-keyword",
  type: "text-code-type",
  literal: "text-code-literal",
  builtin: "text-code-function",
  function: "text-code-function",
  string: "text-code-string",
  comment: "text-code-comment",
  number: "text-code-number",
  operator: "text-code-operator",
};
