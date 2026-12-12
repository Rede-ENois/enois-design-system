/**
 * O `chromium` do Playwright, pelo contrato que a prova do sandbox usa. O `playwright-core` não é
 * dependência do DS, então o tipo dele não está aqui.
 */
import type { ProvaSandboxNavegador } from "./prova-sandbox-navegador";

export interface ProvaSandboxChromium {
  chromium: {
    launch(opcoes: { executablePath: string; args?: string[] }): Promise<{
      newContext(opcoes?: { viewport?: { width: number; height: number } }): Promise<{
        newPage(): Promise<ProvaSandboxNavegador>;
      }>;
      close(): Promise<void>;
    }>;
  };
}
