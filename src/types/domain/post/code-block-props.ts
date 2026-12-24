/** O bloco de código que uma cerca do `RichText` desenhou (inspirado no Carbon, no tema do É Nóis). */
export type CodeBlockProps = {
  /** O código cru, exatamente como o autor escreveu — é o que o botão de copiar entrega. */
  text: string;
  /** A linguagem declarada na cerca; ausente ou desconhecida, o bloco sai como código puro. */
  lang?: string;
  className?: string;
};
