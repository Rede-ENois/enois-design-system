/**
 * A página do Playwright, com os eventos que a prova do sandbox escuta. O `playwright-core` não é
 * dependência do DS, então o tipo dele não está aqui.
 */
import type { ProvaSandboxPagina } from "./prova-sandbox-pagina";

export interface ProvaSandboxNavegador extends ProvaSandboxPagina {
  on(evento: "pageerror", f: (erro: Error) => void): void;
  on(evento: "request", f: (pedido: { url(): string }) => void): void;
  goto(url: string): Promise<unknown>;
  waitForTimeout(ms: number): Promise<void>;
  frames(): ProvaSandboxNavegador[];
}
