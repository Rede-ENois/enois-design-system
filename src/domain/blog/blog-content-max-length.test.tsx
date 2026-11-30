// @vitest-environment jsdom
import { type ReactNode, act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BLOG_CONTENT_MAX_LENGTH } from "../../constants/blog-content-max-length.js";
import { MentionTextarea } from "../post/editor/mention-textarea.js";

import { BlogPostEditor } from "./blog-post-editor.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;
let host: HTMLDivElement;

function mount(node: ReactNode) {
  host = document.createElement("div");
  document.body.appendChild(host);
  const mounted = createRoot(host);
  root = mounted;
  act(() => mounted.render(node));
}

afterEach(() => {
  const mounted = root;
  if (mounted) act(() => mounted.render(null));
  root = undefined;
  host?.remove();
});

const frame = (props: { html: string }) => <div data-frame>{props.html}</div>;

describe("teto do conteúdo do blog", () => {
  it("é o mesmo do post de página e do portfólio (200.000)", () => {
    expect(BLOG_CONTENT_MAX_LENGTH).toBe(200_000);
  });

  it("o post em HTML usa o teto no campo de código", () => {
    mount(
      <BlogPostEditor
        post={{ title: "t", body: "<p>oi</p>", bodyFormat: "HTML" }}
        backHref="/blogs"
        onSubmit={vi.fn()}
        renderMentionTextarea={(props) => (
          <MentionTextarea {...props} mentionResults={[]} onMentionQueryChange={() => {}} />
        )}
        renderRichText={() => <span />}
        renderHtmlFrame={frame}
      />,
    );
    expect(host.querySelector(`textarea[maxLength="${BLOG_CONTENT_MAX_LENGTH}"]`)).not.toBeNull();
    expect(host.querySelector('textarea[maxLength="20000"]')).toBeNull();
  });

  it("o post em texto usa o mesmo teto", () => {
    mount(
      <BlogPostEditor
        post={{ title: "t", body: "oi", bodyFormat: "MARKDOWN" }}
        backHref="/blogs"
        onSubmit={vi.fn()}
        renderMentionTextarea={(props) => (
          <MentionTextarea {...props} mentionResults={[]} onMentionQueryChange={() => {}} />
        )}
        renderRichText={() => <span />}
        renderHtmlFrame={frame}
      />,
    );
    expect(host.innerHTML).toContain(String(BLOG_CONTENT_MAX_LENGTH));
  });
});
