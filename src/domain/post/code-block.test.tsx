// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { CodeBlock } from "./code-block.js";
import { RichText } from "./rich-text.js";

const mentionHref = (username: string): string => `/perfil/${username}`;

// React 19 exige a flag para o act() do teste de interação com a área de transferência.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("CodeBlock", () => {
  it("mostra a linguagem, destaca o código e mantém o texto selecionável", () => {
    const html = renderToStaticMarkup(<CodeBlock text="public class A {}" lang="java" />);

    expect(html).toContain("java");
    expect(html).toContain('class="text-code-keyword"');
    expect(html).toContain("public");
    expect(html).toContain("<code");
  });

  it("numa linha só não numera; em várias, o contador anda ao lado do código", () => {
    const single = renderToStaticMarkup(<CodeBlock text="x = 1" lang="py" />);
    const multi = renderToStaticMarkup(<CodeBlock text={"x = 1\ny = 2"} lang="py" />);

    expect(single).not.toContain("select-none");
    expect(multi).toContain(">1<");
    expect(multi).toContain(">2<");
    // O número não entra na seleção nem no leitor de tela.
    expect(multi).toContain('aria-hidden="true"');
  });

  it("o número anda na mesma linha do código: entrelinha igual à do texto do bloco", () => {
    const html = renderToStaticMarkup(<CodeBlock text={"x = 1\ny = 2"} lang="py" />);
    const gutter = html.match(/<span aria-hidden="true" class="([^"]*)"/)?.[1] ?? "";

    // O código usa `leading-6` (24px); com o entrelinha padrão do `text-xs` (16px) o número
    // escorregava para cima da linha a cada item.
    expect(gutter.split(" ")).toContain("leading-6");
  });

  it("quebra no fim do texto não vira linha numerada a mais", () => {
    const gutterOf = (text: string): string =>
      renderToStaticMarkup(<CodeBlock text={text} lang="py" />).match(
        /<span aria-hidden="true"[^>]*>(.*?)<\/span><code/,
      )?.[1] ?? "";

    const withBreak = gutterOf("x = 1\ny = 2\n");
    expect(withBreak.match(/<span class="block">/g)).toHaveLength(2);
    expect(withBreak).not.toContain(">3<");
    // O texto que o autor escreveu termina com uma quebra sem nada depois: o contador é o mesmo.
    expect(withBreak).toBe(gutterOf("x = 1\ny = 2"));
  });

  it("linha longa rola na horizontal em vez de quebrar o código", () => {
    const html = renderToStaticMarkup(<CodeBlock text={`const x = "${"l".repeat(300)}";`} />);

    expect(html).toContain("overflow-x-auto");
    expect(html).toContain("whitespace-pre");
  });

  it("sem linguagem declara um bloco; com linguagem desconhecida, código puro", () => {
    expect(renderToStaticMarkup(<CodeBlock text="x = 1" />)).toContain("código");
    const unknown = renderToStaticMarkup(<CodeBlock text="batata 1" lang="batata" />);
    expect(unknown).toContain("batata");
    expect(unknown).not.toContain("text-code-keyword");
  });

  it("código malicioso não vira elemento: nem script, nem img, nem atributo", () => {
    const attack = `<script>alert(1)</script>\n<img src=x onerror="p()">\n<a href="javascript:x">`;
    const html = renderToStaticMarkup(<CodeBlock text={attack} lang="html" />);

    expect(html).not.toContain("<script");
    expect(html).not.toMatch(/<img[^>]*onerror/i);
    // O destaque fatia o texto em spans; a asserção é por pedaço escapado, não pela frase inteira.
    expect(html).toContain("&lt;script");
    expect(html).toContain("&quot;p()&quot;");
  });

  it("o botão copia o código original, sem numeração nem markup", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(window.navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const container = document.createElement("div");
    const root: Root = createRoot(container);
    try {
      act(() => {
        root.render(<CodeBlock text={"const a = 1;\nconst b = 2;"} lang="js" />);
      });
      const button = container.querySelector("button");
      expect(button).not.toBeNull();
      await act(async () => {
        button?.click();
      });

      expect(writeText).toHaveBeenCalledWith("const a = 1;\nconst b = 2;");
      expect(container.textContent).toContain("Copiado");
    } finally {
      act(() => {
        root.unmount();
      });
    }
  });
});

describe("RichText com blocos de código (o renderizador universal)", () => {
  it("posts, comentários e descrições desenham cerca pelo mesmo caminho", () => {
    const post = renderToStaticMarkup(
      <RichText
        content={"antes\n\n```java\nint x = 1;\n```\n\ndepois"}
        mentionHref={mentionHref}
      />,
    );
    const comment = renderToStaticMarkup(
      <RichText content={"```go\npackage main\n```"} mentionHref={mentionHref} />,
    );

    // Bloco entre parágrafos, na ordem, sem markdown interpretado dentro.
    expect(post.indexOf("<p")).toBeLessThan(post.indexOf("<figure"));
    expect(post.indexOf("<figure")).toBeLessThan(post.lastIndexOf("<p"));
    expect(post).toContain('class="text-code-keyword"');
    expect(post).toContain("depois");
    expect(comment).toContain("package");
    expect(comment).toContain("main");
    expect(comment).toContain('class="text-code-keyword"');
    expect(comment).toContain("go");
  });

  it("conteúdo antigo continua renderizando como antes: cerca sem linguagem é código puro", () => {
    const html = renderToStaticMarkup(
      <RichText content={"```\nlinha solta\n```"} mentionHref={mentionHref} />,
    );

    expect(html).toContain("linha solta");
    expect(html).not.toContain("text-code-keyword");
  });

  it("várias linguagens no mesmo post, cada bloco destacado pela sua", () => {
    const html = renderToStaticMarkup(
      <RichText
        content={"```java\npublic int x\n```\n```python\ndef f(): pass\n```"}
        mentionHref={mentionHref}
      />,
    );

    expect(html).toContain("java");
    expect(html).toContain("python");
    expect(html).toContain("def");
    expect((html.match(/text-code-keyword/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
