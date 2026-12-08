import { describe, expect, it } from "vitest";

import { extrairScriptsKof, linhaDe, removerScriptsKof } from "./leitura.js";

describe("extrairScriptsKof", () => {
  it("acha um script simples com sua linha de abertura", () => {
    const html = '<p>oi</p>\n<script type="text/kof">\nmain() {\n  println(1)\n}\n</script>';
    const scripts = extrairScriptsKof(html);
    expect(scripts).toHaveLength(1);
    expect(scripts[0].codigo).toContain("println(1)");
    expect(scripts[0].linhaInicial).toBe(2);
    expect(scripts[0].linhaFinal).toBe(6);
  });

  it("vários scripts na ordem, com linhas independentes", () => {
    const html = [
      "<h1>t</h1>",
      '<script type="text/kof">main() { println(1) }</script>',
      "<p>meio</p>",
      "<p>antes</p>",
      '<script type="text/kof">main() { println(2) }</script>',
    ].join("\n");
    const scripts = extrairScriptsKof(html);
    expect(scripts.map((s) => s.codigo.trim())).toEqual([
      "main() { println(1) }",
      "main() { println(2) }",
    ]);
    expect(scripts.map((s) => s.linhaInicial)).toEqual([2, 5]);
  });

  it("ignora script sem tipo ou de outro tipo", () => {
    const html =
      '<script>console.log(1)</script><script type="text/javascript">x()</script><script type="text/kof">main() {}</script>';
    const scripts = extrairScriptsKof(html);
    expect(scripts).toHaveLength(1);
    expect(scripts[0].codigo).toBe("main() {}");
  });

  it("aceita aspas variadas, maiúsculas e atributos extra", () => {
    const html = [
      "<script defer type='TEXT/KOF'>a</scrIPT>",
      '<script type = "text/kof" id="um">b</script>',
      "<script type=text/kof>c</script>",
    ].join("");
    const scripts = extrairScriptsKof(html);
    expect(scripts.map((s) => s.codigo)).toEqual(["a", "b", "c"]);
  });

  it("script sem fechamento vai até o fim do HTML", () => {
    const html = '<div>x</div>\n<script type="text/kof">main() {';
    const scripts = extrairScriptsKof(html);
    expect(scripts).toHaveLength(1);
    expect(scripts[0].codigo).toBe("main() {");
    expect(scripts[0].fimTag).toBe(html.length);
  });

  it("entidades dentro do código chegam como texto cru", () => {
    const html = '<script type="text/kof">var a = "x &amp; y"</script>';
    expect(extrairScriptsKof(html)[0].codigo).toBe('var a = "x &amp; y"');
  });

  it("HTML sem scripts volta vazio", () => {
    expect(extrairScriptsKof("<p>normal</p>")).toEqual([]);
  });
});

describe("removerScriptsKof", () => {
  it("tira os scripts e mantém o resto", () => {
    const html = '<p>a</p><script type="text/kof">main() {}</script><p>b</p>';
    expect(removerScriptsKof(html)).toBe("<p>a</p><p>b</p>");
  });

  it("preserva as linhas do que sobra (o que fica não muda de lugar)", () => {
    const html = '<script type="text/kof">m</script>\n<p>linha 2</p>';
    const saida = removerScriptsKof(html);
    expect(saida).toBe("\n<p>linha 2</p>");
  });
});

describe("linhaDe", () => {
  it("conta linhas a partir de 1", () => {
    expect(linhaDe("ab\ncd", 0)).toBe(1);
    expect(linhaDe("ab\ncd", 3)).toBe(2);
  });
});
