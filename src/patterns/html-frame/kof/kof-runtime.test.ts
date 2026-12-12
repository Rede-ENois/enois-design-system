import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { VERSAO, executarKof } from "./kof-runtime.mjs";

const pacote = JSON.parse(readFileSync(new URL("./pacote.json", import.meta.url), "utf8")) as {
  versao: string;
  sha256Runtime: string;
};

/**
 * Prova do que importa: o arquivo é o interpretador OFICIAL (hash registrado no `pacote.json`),
 * ele roda os exemplos do Playground com a semântica do Playground, e o teto de passos devolve um
 * erro honesto em vez de travar — sem segundo interpretador, sem simulação.
 */
describe("kof-runtime.mjs — o oficial, conferido", () => {
  it("o texto no disco bate com o SHA-256 registrado", async () => {
    const texto = readFileSync(new URL("./kof-runtime.mjs", import.meta.url), "utf8");
    const resumo = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
    const hex = Array.from(new Uint8Array(resumo))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    expect(hex).toBe(pacote.sha256Runtime);
    expect(VERSAO).toBe(pacote.versao);
  });

  it("roda o exemplo oficial com a saída oficial", async () => {
    const r = await executarKof('main() { println("Olá, Kof!") println("2 + 2 = " + (2 + 2)) }');
    expect(r.output).toBe("Olá, Kof!\n2 + 2 = 4");
    expect(r.error).toBeUndefined();
    expect(r.instancia).not.toBeNull();
  });

  it("erros vêm formatados como no Playground (✕ msg (linha N) [CÓDIO])", async () => {
    const r = await executarKof("main() { println(nada) }");
    expect(r.error).toMatch(/^✕ .+\(linha 1\) \[SEM011\]$/);
  });

  it("laço sem fim PARA no teto de passos — com erro honesto, não com trava", async () => {
    const t0 = Date.now();
    const r = await executarKof("main() { var i = 0 while (true) { i = i + 1 } }", {
      maxPassos: 100_000,
    });
    expect(Date.now() - t0).toBeLessThan(5_000);
    expect(r.error).toContain("limite de passos");
  });

  it("o teto é por execução: MAX_STEPS volta ao valor do bundle depois", async () => {
    await executarKof("main() { var i = 0 while (true) { i = i + 1 } }", { maxPassos: 10_000 });
    const r2 = await executarKof('main() { println("depois") }');
    expect(r2.output).toBe("depois");
    expect(r2.error).toBeUndefined();
  });
});
