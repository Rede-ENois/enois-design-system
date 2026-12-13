// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import type { InstanciaKof } from "./kof-runtime.mjs";
import { LIMITES_UI, ehHospedeiro, eventoAtual, executarKof, invocarKof } from "./kof-runtime.mjs";

/**
 * O adaptador `ui` contra o interpretador GERADO — sem navegador e sem o quadro. O objeto `ui` daqui
 * é o mesmo formato do quadro (hospedeiro selado, closures com `invocar`), e os eventos são
 * entregues pelo `invocarKof`, como o sandbox faz. É a prova rápida da semântica; o navegador real
 * (o sandbox de verdade, com CSP e iframe opaco) é `ui-sandbox-browser.test.ts`.
 */

/** Uma página de mentira: os "elementos" com `data-kof-id` do HTML. */
function pagina(html: string) {
  document.body.innerHTML = html;
  const porId = (id: string): HTMLElement => {
    for (const no of document.querySelectorAll("[data-kof-id]")) {
      if (no.getAttribute("data-kof-id") === id) return no as HTMLElement;
    }
    throw new Error(`sem #${id}`);
  };
  return { html, porId };
}

/** O `ui` do quadro, no formato do sandbox, sobre a página de mentira. */
function adaptador(p: ReturnType<typeof pagina>) {
  const chamadas: Array<{ campo: string; argumentos: unknown[] }> = [];
  const ouvintes = new Map<string, (evento: object) => unknown>();
  const antes = (campo: string, argumentos: unknown[]) => chamadas.push({ campo, argumentos });
  const api: Record<string, (...a: never[]) => unknown> = {
    onClick(id: string, _r: unknown) {
      antes("onClick", [id]);
      return "";
    },
    setText(id: string, texto: string) {
      antes("setText", [id, texto]);
      p.porId(id).textContent = String(texto);
      return "";
    },
    getValue(id: string) {
      antes("getValue", [id]);
      const no = p.porId(id) as HTMLInputElement;
      return no.value ?? no.textContent ?? "";
    },
    show(id: string) {
      antes("show", [id]);
      p.porId(id).style.display = "";
      return "";
    },
    hide(id: string) {
      antes("hide", [id]);
      p.porId(id).style.display = "none";
      return "";
    },
    isVisible(id: string) {
      antes("isVisible", [id]);
      return p.porId(id).style.display !== "none";
    },
    sleep(ms: number) {
      antes("sleep", [ms]);
      return ms;
    },
    [Symbol.for("kof.hospedeiro")]: undefined,
  };
  const ui = {
    __kof: true,
    kind: "object",
    hospedeiro(campo: string) {
      if (!(campo in api)) throw erro("ui." + campo + " não existe", "UI001");
      const funcao = { __kof: true, kind: "closure", params: [] } as {
        __kof: boolean;
        kind: string;
        params: never[];
        invocar: (a: unknown[]) => unknown;
      };
      const alvo = api as Record<string, (...a: never[]) => unknown>;
      funcao.invocar = (a: unknown[]) => alvo[campo](...(a as never[]));
      Object.defineProperty(funcao, Symbol.for("kof.hospedeiro"), { value: true });
      return funcao;
    },
  };
  Object.defineProperty(ui, Symbol.for("kof.hospedeiro"), { value: true });
  function erro(mensagem: string, codigo: string) {
    const e = new Error(mensagem) as Error & { ui: boolean; code: string };
    e.ui = true;
    e.code = codigo;
    return e;
  }
  return { ui, chamadas, ouvintes };
}

/** Roda um script com o adaptador e devolve a instância viva (para os retornos). */
async function rodar(codigo: string, p: ReturnType<typeof pagina>) {
  const { ui, chamadas, ouvintes } = adaptador(p);
  const r = await executarKof(codigo, { ui: () => ui });
  return { ...r, chamadas, ouvintes };
}

/** O evento que o quadro entrega a um retorno. */
const evento = (id: string, extra: Partial<{ valor: string; chave: string; enter: boolean }> = {}) => ({
  id,
  valor: "",
  chave: "",
  enter: false,
  ...extra,
});

describe("ui — o evento da página para o script", () => {
  it("o estado por closure persiste entre cliques (var local do main)", async () => {
    const p = pagina('<button data-kof-id="mais">+</button><span data-kof-id="n">0</span>');
    let retorno: unknown = null;
    const ui = {
      __kof: true,
      kind: "object",
      hospedeiro: (campo: string) => {
        const funcao: Record<string, unknown> = { __kof: true, kind: "closure", params: [] };
        funcao.invocar = (a: unknown[]) => {
          if (campo === "onClick") retorno = a[1];
          if (campo === "setText") p.porId(a[0] as string).textContent = String(a[1]);
          return "";
        };
        Object.defineProperty(funcao, Symbol.for("kof.hospedeiro"), { value: true });
        return funcao;
      },
    };
    Object.defineProperty(ui, Symbol.for("kof.hospedeiro"), { value: true });
    const r = await executarKof(
      `main() {
         var total = 0
         ui.onClick("mais", () -> {
           total = total + 1
           ui.setText("n", total)
         })
       }`,
      { ui: () => ui },
    );
    expect(r.error).toBeUndefined();
    expect(retorno).not.toBeNull();
    for (let i = 0; i < 3; i++) await invocarKof(r.instancia, retorno, { linha: 5 });
    expect(p.porId("n").textContent).toBe("3");
  });

  it("`ui.atual()` dentro do retorno é o evento entregue; no `main`, é null", async () => {
    const p = pagina('<button data-kof-id="a">A</button><span data-kof-id="x"></span>');
    let retorno: unknown = null;
    let instanciaAtual: InstanciaKof = null as unknown as InstanciaKof;
    const ui = {
      __kof: true,
      kind: "object",
      hospedeiro: (campo: string) => {
        const funcao: Record<string, unknown> = { __kof: true, kind: "closure", params: [] };
        funcao.invocar = (a: unknown[]) => {
          if (campo === "onClick") retorno = a[1];
          if (campo === "setText") p.porId(a[0] as string).textContent = String(a[1]);
          if (campo === "atual") return eventoAtual(instanciaAtual);
          return "";
        };
        Object.defineProperty(funcao, Symbol.for("kof.hospedeiro"), { value: true });
        return funcao;
      },
    };
    Object.defineProperty(ui, Symbol.for("kof.hospedeiro"), { value: true });
    const r = await executarKof(
      `main() {
         dentroDoMain = ui.atual()
         ui.onClick("a", () -> { ui.setText("x", ui.atual().id) })
       }`,
      { ui: (i) => ((instanciaAtual = i), ui) },
    );
    // `dentroDoMain` não é um nome do script: o script declara o próprio.
    expect(r.error).toMatch(/SEM011|não declarad/);
    const r2 = await executarKof(`main() {\n  var aqui = ui.atual()\n  if (aqui != null) { ui.setText("x", "viu") }\n  ui.onClick("a", () -> { ui.setText("x", ui.atual().id) })\n}`, {
      ui: (i) => ((instanciaAtual = i as never), ui),
    });
    expect(r2.error).toBeUndefined();
    expect(p.porId("x").textContent).toBe("");
    await invocarKof(r2.instancia, retorno, { linha: 4, atual: evento("a1") });
    expect(p.porId("x").textContent).toBe("a1");
    // Fora do retorno, o evento não existe mais.
    expect(eventoAtual(instanciaAtual)).toBeNull();
  });

  it("eventoAtual segue o retorno em andamento e volta a null depois", async () => {
    const p = pagina('<button data-kof-id="a">A</button>');
    let retorno: unknown = null;
    let instanciaAtual: InstanciaKof = null as unknown as InstanciaKof;
    const vistos: unknown[] = [];
    const ui = {
      __kof: true,
      kind: "object",
      hospedeiro: (campo: string) => {
        const funcao: Record<string, unknown> = { __kof: true, kind: "closure", params: [] };
        funcao.invocar = (a: unknown[]) => {
          if (campo === "onClick") retorno = a[1];
          if (campo === "ver") vistos.push(eventoAtual(instanciaAtual));
          return "";
        };
        Object.defineProperty(funcao, Symbol.for("kof.hospedeiro"), { value: true });
        return funcao;
      },
    };
    Object.defineProperty(ui, Symbol.for("kof.hospedeiro"), { value: true });
    const r = await executarKof(`main() { ui.onClick("a", () -> { ui.ver() }) }`, {
      ui: (i) => ((instanciaAtual = i), ui),
    });
    // `ui.ver()` só é chamado pelo retorno: ainda não houve entrega quando ele roda pela 1ª vez.
    expect(vistos).toEqual([]);
    await invocarKof(r.instancia, retorno, { linha: 1, atual: evento("z", { valor: "oi", enter: true }) });
    const ultimo = vistos[0] as { components: { name: string; value: unknown }[] };
    expect(Object.fromEntries(ultimo.components.map((c) => [c.name, c.value]))).toEqual({
      id: "z",
      valor: "oi",
      chave: "",
      enter: true,
    });
    expect(eventoAtual(instanciaAtual)).toBeNull();
  });

  it("nomeado: o retorno de uma função declarada roda com o `ui` do main", async () => {
    const p = pagina('<button data-kof-id="a">A</button><span data-kof-id="x"></span>');
    let retorno: unknown = null;
    const ui = {
      __kof: true,
      kind: "object",
      hospedeiro: (campo: string) => {
        const funcao: Record<string, unknown> = { __kof: true, kind: "closure", params: [] };
        funcao.invocar = (a: unknown[]) => {
          if (campo === "onClick") retorno = a[1];
          if (campo === "setText") p.porId(a[0] as string).textContent = String(a[1]);
          return "";
        };
        Object.defineProperty(funcao, Symbol.for("kof.hospedeiro"), { value: true });
        return funcao;
      },
    };
    Object.defineProperty(ui, Symbol.for("kof.hospedeiro"), { value: true });
    const r = await executarKof(`main() { ui.onClick("a", clicar) }\nvoid clicar() { ui.setText("x", "nomeado") }`, {
      ui: () => ui,
    });
    expect(r.error).toBeUndefined();
    expect((retorno as { fnName?: string }).fnName).toBe("clicar");
    await invocarKof(r.instancia, retorno, { linha: 2 });
    expect(p.porId("x").textContent).toBe("nomeado");
  });
});

describe("ui — o erro do script sai com código e linha", () => {
  it("operação inexistente: UI001, na linha em que o script a chamou", async () => {
    const p = pagina("<div data-kof-id='a'></div>");
    const r = await rodar(`main() {\n  ui.naoExiste("a")\n}`, p);
    expect(r.error).toBe("✕ ui.naoExiste não existe (linha 2) [UI001]");
  });

  it("um `spawn` que falhou não é engolido pelo run do oficial", async () => {
    const p = pagina("<div data-kof-id='a'></div>");
    const r = await rodar(`main() {\n  spawn {\n    ui.naoExiste("a")\n  }\n}`, p);
    expect(r.error).toBe("✕ ui.naoExiste não existe (linha 3) [UI001]");
  });

  it("o retorno que falha leva a linha do nó (não a do registro do ouvinte)", async () => {
    const p = pagina("<div data-kof-id='a'></div>");
    let retorno: unknown = null;
    const ui = {
      __kof: true,
      kind: "object",
      hospedeiro: (campo: string) => {
        const funcao: Record<string, unknown> = { __kof: true, kind: "closure", params: [] };
        funcao.invocar = (a: unknown[]) => {
          if (campo === "onClick") retorno = a[1];
          if (campo === "falhar") throw Object.assign(new Error("falhou"), { ui: true, code: "UI099" });
          return "";
        };
        Object.defineProperty(funcao, Symbol.for("kof.hospedeiro"), { value: true });
        return funcao;
      },
    };
    Object.defineProperty(ui, Symbol.for("kof.hospedeiro"), { value: true });
    const r = await executarKof(`main() {\n  ui.onClick("a", () -> {\n    ui.falhar()\n  })\n}`, { ui: () => ui });
    const falha = await invocarKof(r.instancia, retorno, { linha: 2 }).then(
      () => null,
      (e) => e,
    );
    expect(falha?.code).toBe("UI099");
    expect(falha?.kofLinha).toBe(3);
  });

  it("sem adaptador, `ui` falha com UI000 — o script continua sendo lido pelo oficial", async () => {
    const r = await executarKof(`main() { ui.setText("a", "b") }`);
    expect(r.error).toBe("✕ ui: o DOM desta página não está disponível neste script (linha 1) [UI000]");
  });
});

describe("ui — limites e segurança", () => {
  it("o objeto `ui` e as funções dele são hospedeiros selados", async () => {
    const p = pagina("<div data-kof-id='a'></div>");
    let visto = false;
    const ui = {
      __kof: true,
      kind: "object",
      hospedeiro: (campo: string) => {
        const funcao: Record<string, unknown> = { __kof: true, kind: "closure", params: [] };
        funcao.invocar = (a: unknown[]) => {
          if (campo === "sonda") visto = ehHospedeiro(a[0]) && ehHospedeiro(a[1]);
          return "";
        };
        Object.defineProperty(funcao, Symbol.for("kof.hospedeiro"), { value: true });
        return funcao;
      },
    };
    Object.defineProperty(ui, Symbol.for("kof.hospedeiro"), { value: true });
    await executarKof(`main() { ui.sonda(ui, ui.setText) }`, { ui: () => ui });
    expect(visto).toBe(true);
  });

  it("os limites do adaptador vêm de LIMITES_UI (os mesmos no quadro, no CI e nos docs)", () => {
    expect(LIMITES_UI).toEqual({
      passosPorScript: 400_000,
      ouvintes: 50,
      elementos: 500,
      operacoesPorSegundo: 500,
      eventosPorSegundo: 50,
      passosPorOperacao: 10,
    });
    expect(Object.isFrozen(LIMITES_UI)).toBe(true);
  });

  it("o sandbox usa `estado.oficials` (o bug do `oficials` solto não volta)", () => {
    const fonte = readFileSync(resolve(process.cwd(), "sandbox/kof-sandbox.html"), "utf8");
    // Dentro do adaptador, `oficials` é a constante local; fora dele, só `estado.oficials`.
    const adaptador = fonte.slice(fonte.indexOf("function criarUi("), fonte.indexOf("async function processar()"));
    expect(adaptador).toContain("const oficials = estado.oficials;");
    expect(fonte.replace(adaptador, "")).not.toMatch(/[^.\w]oficials\./);
    expect(fonte).toContain("const oficials = estado.oficials;");
    expect(fonte).toContain("oficials.invocarKof(instancia, retorno");
    expect(fonte).toContain("oficials.eventoAtual(instancia)");
  });
});
