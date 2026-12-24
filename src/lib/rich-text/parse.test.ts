import { describe, expect, it } from "vitest";

import type { RichNode } from "../../types/lib/rich-text/rich-node.js";

import { parseInline, parseRichText } from "./parse.js";

/** Achata a árvore e devolve os nós do tipo pedido (para checar sem escrever o caminho inteiro). */
function nodesOfKind(nodes: RichNode[], kind: RichNode["kind"]): RichNode[] {
  return nodes.flatMap((node) => [
    ...(node.kind === kind ? [node] : []),
    ...nodesOfKind(node.children ?? [], kind),
    ...nodesOfKind(node.nested ?? [], kind),
  ]);
}

/** O texto que o leitor vê, na ordem em que aparece. */
function flattenText(nodes: RichNode[]): string {
  return nodes
    .map((node) => {
      if (node.kind === "codeBlock") return node.text ?? "";
      if (node.kind === "text" || node.kind === "code" || node.kind === "mention") {
        return node.text ?? "";
      }
      if (node.children && node.children.length > 0) return flattenText(node.children);
      return node.text ?? "";
    })
    .join("");
}

describe("parseRichText — o que já existia continua igual", () => {
  it("texto sem marcação sai como um parágrafo único", () => {
    const blocks = parseRichText("bom dia, pessoal");

    expect(blocks).toHaveLength(1);
    expect(blocks[0].kind).toBe("paragraph");
    expect(flattenText(blocks)).toBe("bom dia, pessoal");
  });

  it("não estraga conta com asterisco solto nem underscore no meio da palavra", () => {
    expect(nodesOfKind(parseInline("2 * 3 * 4"), "italic")).toHaveLength(0);
    expect(nodesOfKind(parseInline("user_id_temporario"), "italic")).toHaveLength(0);
    expect(flattenText(parseInline("2 * 3 * 4"))).toBe("2 * 3 * 4");
  });

  it("negrito, itálico, riscado, código e spoiler", () => {
    expect(parseInline("**forte**")[0]).toMatchObject({ kind: "bold", text: "forte" });
    expect(parseInline("*leve*")[0]).toMatchObject({ kind: "italic", text: "leve" });
    expect(parseInline("_leve_")[0]).toMatchObject({ kind: "italic", text: "leve" });
    expect(parseInline("~~cortado~~")[0]).toMatchObject({ kind: "strike", text: "cortado" });
    expect(parseInline("`codigo`")[0]).toMatchObject({ kind: "code", text: "codigo" });
    expect(parseInline("||segredo||")[0]).toMatchObject({ kind: "spoiler", text: "segredo" });
  });

  it("título, citação, divisória e blocos de código", () => {
    expect(parseRichText("# titulo")[0]).toMatchObject({ kind: "heading", level: 1 });
    expect(parseRichText("## dois")[0]).toMatchObject({ kind: "heading", level: 2 });
    expect(parseRichText("> citado")[0].kind).toBe("quote");
    expect(parseRichText("---")[0].kind).toBe("divider");
    expect(parseRichText("```\nlinha\n```")[0]).toMatchObject({
      kind: "codeBlock",
      text: "linha",
    });
  });

  it("listas com marcador e numeradas", () => {
    const bullets = parseRichText("- um\n- dois");
    expect(bullets[0]).toMatchObject({ kind: "list", ordered: false });
    expect(bullets[0].children).toHaveLength(2);

    const ordered = parseRichText("1. um\n2. dois");
    expect(ordered[0]).toMatchObject({ kind: "list", ordered: true });
  });

  it("link, menção e endereço solto", () => {
    expect(parseInline("[texto](https://a.com)")[0]).toMatchObject({
      kind: "link",
      href: "https://a.com",
    });
    expect(parseInline("@mel")[0]).toMatchObject({ kind: "mention", text: "@mel" });
    expect(parseInline("veja https://a.com/x")[1]).toMatchObject({
      kind: "link",
      href: "https://a.com/x",
    });
  });

  it("menção aceita hífen no username, mas não hífen solto", () => {
    expect(parseInline("@wesley-rodrigues")[0]).toMatchObject({
      kind: "mention",
      text: "@wesley-rodrigues",
    });
    expect(parseInline("@wesley- ")[0]).toMatchObject({ kind: "mention", text: "@wesley" });
    expect(parseInline("@wesley-.")[0]).toMatchObject({ kind: "mention", text: "@wesley" });
  });

  it("e-mail não vira menção", () => {
    const nodes = parseInline("escreve para mel@exemplo.com");
    expect(nodesOfKind(nodes, "mention")).toHaveLength(0);
    expect(flattenText(nodes)).toBe("escreve para mel@exemplo.com");
  });
});

describe("parseRichText — o que o GitHub faz e agora funciona aqui", () => {
  it("aninha formatação dentro de formatação", () => {
    const nodes = parseInline("**forte com _leve_ dentro**");
    expect(nodes[0]).toMatchObject({ kind: "bold" });
    expect(nodesOfKind(nodes, "italic")).toHaveLength(1);
    expect(flattenText(nodes)).toBe("forte com leve dentro");
  });

  it("link com formatação no rótulo", () => {
    const nodes = parseInline("[**forte** link](https://a.com)");
    expect(nodes[0]).toMatchObject({ kind: "link", href: "https://a.com" });
    expect(nodesOfKind(nodes, "bold")).toHaveLength(1);
  });

  it("negrito com underscore duplo", () => {
    expect(parseInline("__forte__")[0]).toMatchObject({ kind: "bold", text: "forte" });
  });

  it("crase vence as outras marcações", () => {
    expect(parseInline("`a * b * c`")[0]).toMatchObject({ kind: "code", text: "a * b * c" });
  });

  it("escape deixa o caractere literal", () => {
    const nodes = parseInline("\\*não é itálico\\*");
    expect(nodesOfKind(nodes, "italic")).toHaveLength(0);
    expect(flattenText(nodes)).toBe("*não é itálico*");
  });

  it("tabela com cabeçalho e alinhamento", () => {
    const blocks = parseRichText("| nome | nota |\n| --- | ---: |\n| ana | 10 |");
    const table = blocks[0];

    expect(table.kind).toBe("table");
    expect(table.children).toHaveLength(2);

    const [head, row] = table.children ?? [];
    expect(head.header).toBe(true);
    expect(head.children?.[1]).toMatchObject({ kind: "tableCell", align: "right" });
    expect(flattenText(row.children ?? [])).toBe("ana10");
  });

  it("linha com pipe sem separador continua sendo texto", () => {
    const blocks = parseRichText("a | b\nc | d");
    expect(blocks[0].kind).toBe("paragraph");
  });

  it("lista com caixa de marcar", () => {
    const list = parseRichText("- [ ] pendente\n- [x] feito")[0];
    expect(list.children?.[0]).toMatchObject({ kind: "listItem", checked: false });
    expect(list.children?.[1]).toMatchObject({ kind: "listItem", checked: true });
    expect(flattenText(list.children ?? [])).toBe("pendentefeito");
  });

  it("lista dentro de lista", () => {
    const list = parseRichText("- um\n  - dentro\n- dois")[0];
    expect(list.children).toHaveLength(2);
    expect(list.children?.[0].nested?.[0]).toMatchObject({ kind: "list" });
    expect(flattenText(list.children?.[0].nested ?? [])).toBe("dentro");
  });

  it("imagem vira nó de imagem com o texto alternativo", () => {
    expect(parseInline("![foto](/media/abc)")[0]).toMatchObject({
      kind: "image",
      text: "foto",
      href: "/media/abc",
    });
  });

  it("pontuação colada no endereço não entra no link", () => {
    const nodes = parseInline("olha https://a.com/x.");
    expect(nodes[1]).toMatchObject({ kind: "link", href: "https://a.com/x" });
    expect(nodes[2]).toMatchObject({ kind: "text", text: "." });
  });

  it("colchete sem link completo fica como texto, sem deixar `](…)` no post (#1388)", () => {
    expect(parseInline("[30 dias](https://30comdeus.squareweb.app/)\n\nDepois")).toEqual([
      expect.objectContaining({ kind: "link", href: "https://30comdeus.squareweb.app/" }),
      expect.objectContaining({ kind: "text", text: "\n\nDepois" }),
    ]);
    // Link que é o próprio endereço não vira endereço solto dentro do texto do link.
    const espelho = parseInline("[https://x.com/a](https://x.com/a)");
    expect(espelho).toHaveLength(1);
    expect(espelho[0]).toMatchObject({ kind: "link", href: "https://x.com/a" });
    // Endereço inválido: some a marcação, sobra o texto.
    expect(parseInline("[sem link](javascript:alert(1)) resto")[0]).toMatchObject({
      kind: "text",
      text: "sem link",
    });
    expect(parseInline("ver [a](  ) fim")[1]).toMatchObject({ kind: "text", text: "a" });
    // `![…]` sem endereço válido também não fica `](…)` no texto.
    expect(parseInline("![foto](javascript:alert(1))")[0]).toMatchObject({
      kind: "text",
      text: "!foto",
    });
    // Sem `)` o trecho é texto mesmo; nada de consumir além da marcação.
    expect(parseInline("[x](a")).toEqual([{ kind: "text", text: "[x](a" }]);
  });

  it("endereço solto continua link e parênteses do endereço são equilibrados", () => {
    expect(parseInline("Veja [o post] em https://a.com")).toEqual([
      { kind: "text", text: "Veja [o post] em " },
      { kind: "link", href: "https://a.com", text: "https://a.com" },
    ]);
    // Link que é o próprio endereço: o texto antes já foi consumido, é só um link.
    expect(parseInline("[https://x.com/a](https://x.com/a)")[0]).toMatchObject({
      kind: "link",
      href: "https://x.com/a",
    });
    // URL solta com parêntese interno continua inteira: o `)` de fora é pontuação.
    expect(parseInline("link http://x.com/a_(b). fim")[1]).toMatchObject({
      kind: "link",
      href: "http://x.com/a_(b)",
    });
    // `[texto](url com (par)))`: fecha no parêntese que equilibra; o de fora fica como pontuação.
    expect(
      parseInline("veja [aqui](https://pt.wikipedia.org/wiki/X_(desambiguação)) ok")[1],
    ).toMatchObject({ kind: "link", href: "https://pt.wikipedia.org/wiki/X_(desambiguação)" });
  });

  it("não abre marcação sem fechamento", () => {
    expect(parseInline("**sem fim")[0]).toMatchObject({ kind: "text", text: "**sem fim" });
    expect(parseInline("|sem fim|")[0]).toMatchObject({ kind: "text" });
  });
});

describe("parseRichText — cerca com linguagem", () => {
  it("captura a linguagem declarada e deixa o código exatamente como foi escrito", () => {
    const blocks = parseRichText(
      'antes\n\n```java\npublic class A {\n    int x = 1; // 2 < & ""\n}\n```\ndepois',
    );

    expect(blocks.map((block) => block.kind)).toEqual(["paragraph", "codeBlock", "paragraph"]);
    expect(blocks[1]).toEqual({
      kind: "codeBlock",
      lang: "java",
      text: 'public class A {\n    int x = 1; // 2 < & ""\n}',
    });
  });

  it("conteúdo antigo, escrito sem linguagem, continua um codeBlock sem lang", () => {
    expect(parseRichText("```\nlinha\n```")[0]).toEqual({ kind: "codeBlock", text: "linha" });
  });

  it("múltiplos blocos no mesmo texto, cada um com a sua linguagem", () => {
    const blocks = parseRichText(
      "```js\nconst a = 1;\n```\nno meio do texto\n```python\nx = [1, 2]\n```",
    );

    const codes = blocks.filter((block) => block.kind === "codeBlock");
    expect(codes.map((block) => block.lang)).toEqual(["js", "python"]);
    expect(codes.map((block) => block.text)).toEqual(["const a = 1;", "x = [1, 2]"]);
  });

  it("dentro da cerca não há markdown: a string de informação é do texto, o corpo é cru", () => {
    const blocks = parseRichText("```md\n**negrito** e [x](javascript:alert(1))\n```");

    expect(blocks[0].text).toBe("**negrito** e [x](javascript:alert(1))");
    expect(blocks[0].children).toBeUndefined();
  });

  it("linha de crase com informação dentro do bloco é conteúdo, não fechamento", () => {
    const blocks = parseRichText("````\n```java\ncódigo\n```");

    expect(blocks[0].kind).toBe("codeBlock");
    expect(blocks[0].lang).toBeUndefined();
    expect(blocks[0].text).toBe("```java\ncódigo\n```");
  });

  it("a informação pode trazer mais palavras: a linguagem é a primeira", () => {
    expect(parseRichText("```js title=x\n1\n```")[0]).toMatchObject({ lang: "js" });
    expect(parseRichText("```   bash  \necho oi\n```")[0]).toMatchObject({ lang: "bash" });
  });

  it("informação que não é uma palavra de linguagem não vira linguagem", () => {
    expect(parseRichText("```🔥\n2\n```")[0]).toEqual({ kind: "codeBlock", text: "2" });
    const fake = parseRichText("```**negrito**\n2\n```")[0];
    expect(fake.text).toBe("2");
    expect(fake.lang).toBeUndefined();
  });

  it("cerca sem fechamento vai até o fim do texto sem quebrar o bloco", () => {
    const blocks = parseRichText("texto\n```\nnão fecha");

    expect(blocks[0]).toMatchObject({ kind: "paragraph" });
    expect(blocks[1]).toMatchObject({ kind: "codeBlock", text: "não fecha" });
  });

  it("indentação complexa e caracteres especiais sobrevivem byte a byte", () => {
    const code = '\t┌──┐\n  │ 100% ✓ ─┤\náéí\tnull? <b> & "`"';
    const blocks = parseRichText("```\n" + code + "\n```");

    expect(blocks[blocks.length - 1].text).toBe(code);
  });

  it("`java` como linguagem só na linha da cerca; no corpo é código normal", () => {
    const blocks = parseRichText("```java\njava não é tag aqui\n```");
    expect(blocks[0]).toMatchObject({ lang: "java", text: "java não é tag aqui" });
  });
});
