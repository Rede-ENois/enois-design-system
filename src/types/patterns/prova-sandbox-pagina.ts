/**
 * O que a prova do sandbox usa de um documento do Playwright (a página do pai e o quadro). O
 * `playwright-core` não é dependência do DS, então o tipo dele não está aqui: este é o contrato.
 */
export interface ProvaSandboxPagina {
  url(): string;
  evaluate<R>(f: (argumento: string) => R, argumento: string): Promise<R>;
  evaluate<R>(f: () => R): Promise<R>;
  locator(seletor: string): { click(): Promise<void>; fill(valor: string): Promise<void> };
}
