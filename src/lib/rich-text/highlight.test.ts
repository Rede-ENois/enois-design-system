import { describe, expect, it } from "vitest";

import type { CodeTokenKind } from "../../types/lib/rich-text/code-token-kind.js";
import type { CodeToken } from "../../types/lib/rich-text/code-token.js";

import { highlightCode } from "./highlight.js";

/** O código como o tokenizador o viu, reconstruído pela concatenação dos recortes. */
const join = (tokens: CodeToken[]): string => tokens.map((token) => token.text).join("");

/** Todos os papéis presentes (sem repetição), na ordem de aparição. */
function kinds(tokens: CodeToken[]): CodeTokenKind[] {
  const seen: CodeTokenKind[] = [];
  for (const token of tokens) if (!seen.includes(token.kind)) seen.push(token.kind);
  return seen;
}

const SAMPLES: Array<[string, string]> = [
  ["java", "public class A {\n    int x = 1; // obs\n}"],
  ["javascript", "const a = `x ${1}`; function f(x) { return x; }"],
  ["typescript", "interface I { readonly n: number } type T = string | null;"],
  ["python", "def f(x):\n    return '''abc'''  # comentário"],
  ["kotlin", 'fun main() { val s: String = "olá" }'],
  ["go", 'func main() { fmt.Println("oi") }'],
  ["rust", "fn main() { let v: Vec<u8> = vec![1]; }"],
  ["c", 'int main(void) { char *p = "a"; return 0; }'],
  ["cpp", "template<class T> void f(T x) { new T(); }"],
  ["csharp", "public record P(string Nome); // fim"],
  ["php", "<?php $a = 'x'; function f() { echo 1; }"],
  ["ruby", "def hi\n  puts 'olá' # c\nend"],
  ["swift", "func greet(_ n: String) -> String { return n }"],
  ["sql", "SELECT nome, COUNT(*) FROM users WHERE id IN (1, 2) -- fim"],
  ["bash", 'for f in *.txt; do grep -i "a" "$f"; done # ok'],
  ["json", '{"a": 1, "b": [true, null], "c": "tem /* não é comentário */"}'],
  ["xml", "<a href='x'>texto &amp;</a><!-- c -->"],
  ["html", '<img src="a" onerror="p()"><b>oi</b>'],
  ["css", ".x { color: #fff; margin: 2px } /* c */"],
  ["yaml", "chave: valor\nlista:\n  - 1 # n"],
  ["toml", "[sec]\nchave = 1.5 # c\nquando = 2026-12-24T10:00:00Z"],
  ["lua", 'local function f() print("a") end -- c'],
  ["scala", "def f(x: Int): String = x.toString"],
  ["dart", "void main() { var s = 'a'; print(s); }"],
  ["markdown", "# título\n`código` [l](https://a) **n**\n> cita"],
  [
    "kof",
    'main() {\n  val m = listOf(1, 2)\n  if (m.size() > 0) println("oi") else return null\n}',
  ],
];

describe("highlightCode", () => {
  it.each(SAMPLES)("reconstrói o código caractere a caractere em %s", (lang, code) => {
    const tokens = highlightCode(code, lang);
    expect(join(tokens)).toBe(code);
    expect(tokens.every((token) => token.text !== "")).toBe(true);
  });

  it("texto vazio não produz token", () => {
    expect(highlightCode("", "java")).toEqual([]);
  });

  it("sem linguagem, linguagem nula ou desconhecida: o código sai puro, e inteiro", () => {
    const code = "x = 1 // isso é texto, não comentário destacado";
    expect(highlightCode(code)).toEqual([{ text: code, kind: "plain" }]);
    expect(highlightCode(code, null)).toEqual([{ text: code, kind: "plain" }]);
    expect(highlightCode(code, "batata")).toEqual([{ text: code, kind: "plain" }]);
  });

  it("marca palavra-chave, tipo, número, string e comentário em Java", () => {
    const tokens = highlightCode('public class A { int x = 1; String s = "a"; }', "java");
    const kindOf = (text: string): CodeTokenKind | undefined =>
      tokens.find((token) => token.text === text)?.kind;
    expect(kindOf("public")).toBe("keyword");
    expect(kindOf("class")).toBe("keyword");
    expect(kindOf("int")).toBe("keyword");
    expect(kindOf("String")).toBe("type");
    expect(kindOf("1")).toBe("number");
    expect(kindOf('"a"')).toBe("string");
    expect(kinds(tokens)).toContain("operator");
  });

  it("comentário e string são lidos antes das palavras: keyword dentro deles não vira keyword", () => {
    const tokens = highlightCode('// return null\nString a = "class";', "java");
    expect(tokens[0]).toEqual({ text: "// return null", kind: "comment" });
    expect(tokens.find((token) => token.kind === "string")?.text).toBe('"class"');
    // O `null` do comentário e o `class` da string não saem como token de keyword nenhum.
    expect(
      tokens.some((token) => token.kind === "keyword" && /^(null|class)$/.test(token.text)),
    ).toBe(false);
  });

  it("aspas triplas do Python seguram o quebra-linha e o markdown por dentro", () => {
    const tokens = highlightCode('x = """**negrito**\nnada é marcacao aqui"""', "python");
    const str = tokens.find((token) => token.kind === "string");
    expect(str?.text).toBe('"""**negrito**\nnada é marcacao aqui"""');
  });

  it("string com aspas escapadas não corta no meio", () => {
    const tokens = highlightCode('let s = "ele disse \\"oi\\" ok";', "javascript");
    expect(tokens.find((token) => token.kind === "string")?.text).toBe('"ele disse \\"oi\\" ok"');
  });

  it("JSON pinta a chave do par e não a string do valor", () => {
    const tokens = highlightCode('{"chave": "valor"}', "json");
    expect(tokens.find((token) => token.kind === "type")?.text).toBe('"chave"');
    expect(tokens.filter((token) => token.kind === "string").map((token) => token.text)).toEqual([
      '"valor"',
    ]);
  });

  it("atalho de linguagem resolve para a mesma gramática", () => {
    const py = "def f(): pass";
    expect(highlightCode(py, "py")).toEqual(highlightCode(py, "python"));
    expect(highlightCode("const x = 1", "JS")).toEqual(highlightCode("const x = 1", "javascript"));
    expect(highlightCode("echo oi", "sh")).toEqual(highlightCode("echo oi", "bash"));
    expect(highlightCode("# a", "md")).toEqual(highlightCode("# a", "markdown"));
    expect(highlightCode("SELECT 1", "PostgreSQL")).toEqual(highlightCode("SELECT 1", "sql"));
    // O SQL lê comando das duas formas; o texto destacado continua o que o autor escreveu.
    expect(highlightCode("SELECT 1", "sql")[0]).toEqual({ text: "SELECT", kind: "keyword" });
    expect(highlightCode("select 1", "sql")[0]).toEqual({ text: "select", kind: "keyword" });
  });

  it("linguagem desconhecida não quebra nada de fora: texto comum sai comum", () => {
    const tokens = highlightCode("qualquer coisa aqui", "batata");
    expect(join(tokens)).toBe("qualquer coisa aqui");
  });
});

describe("Kof — a gramática medida do runtime oficial, não Java/Kotlin disfarçado", () => {
  const of = (text: string, kind: CodeTokenKind) => ({ text, kind });

  it("declaração sem palavra-chave (`nome(params) { }`) pinta o nome como função", () => {
    const tokens = highlightCode("soma(a, b): Int {\n  return a + b\n}", "kof");
    expect(tokens).toContainEqual(of("soma", "function"));
    expect(tokens).toContainEqual(of("return", "keyword"));
    expect(tokens).toContainEqual(of("Int", "type"));
  });

  it("tem keywords, tipos e literais próprios", () => {
    const tokens = highlightCode(
      'var a = 1\nval b: String = "x"\nif (a > 0) { println("sim") } else { return null }',
      "kof",
    );
    expect(tokens).toContainEqual(of("var", "keyword"));
    expect(tokens).toContainEqual(of("val", "keyword"));
    expect(tokens).toContainEqual(of("else", "keyword"));
    expect(tokens).toContainEqual(of("String", "type"));
    expect(tokens).toContainEqual(of("println", "builtin"));
    expect(tokens).toContainEqual(of("null", "literal"));
  });

  it("os apelidos de tipo minúsculos do runtime também são tipo", () => {
    const tokens = highlightCode("x: int = 1\ny: bool = true", "kof");
    expect(tokens).toContainEqual(of("int", "type"));
    expect(tokens).toContainEqual(of("bool", "type"));
  });

  it("o realce não julga sintaxe: `fun`, `fn`, `func` saem como nome comum em Kof", () => {
    // Declarar inválido é do runtime; a tabela daqui não toma partido sobre nomes que não conhece.
    for (const name of ["fun", "fn", "func"]) {
      const keywords = highlightCode(`${name} teste() { }`, "kof")
        .filter((token) => token.kind === "keyword")
        .map((token) => token.text);
      expect(keywords).not.toContain(name);
    }
  });

  it("números com sufixo e hex do jeito do Kof", () => {
    const tokens = highlightCode("a = 0xFF\nb = 10L\nc = 1.5f", "kof");
    const numbers = tokens.filter((token) => token.kind === "number").map((token) => token.text);
    expect(numbers).toEqual(["0xFF", "10L", "1.5f"]);
  });

  it("switch com seta (`case 1 -> expr`) não parte a seta", () => {
    const tokens = highlightCode('switch (x) { case 1 -> println("um") }', "kof");
    expect(tokens).toContainEqual(of("switch", "keyword"));
    expect(tokens).toContainEqual(of("case", "keyword"));
    expect(tokens).toContainEqual(of("->", "operator"));
  });

  it("`$` não é caractere de identificador em Kof (interpolação não existe na linguagem)", () => {
    // `$` não casa regra nenhuma e `x` não é palavra da tabela: os dois caem no texto puro junto.
    expect(highlightCode("$x", "kof")).toEqual([{ text: "$x", kind: "plain" }]);
  });

  it("Kof e Java têm tabelas diferentes", () => {
    // `val` é do Kof, não do Java. Fora das tabelas, `fun` é só um nome nas duas — sem veredito.
    expect(highlightCode("val", "kof")[0].kind).toBe("keyword");
    expect(highlightCode("val", "java")[0].kind).toBe("plain");
    expect(highlightCode("fun", "kof")[0].kind).toBe("plain");
    expect(highlightCode("fun", "java")[0].kind).toBe("plain");
  });
});
