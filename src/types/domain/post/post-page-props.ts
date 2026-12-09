import type { ReactNode } from "react";

export type PostPageProps = {
  /**
   * Endereço da página na ORIGEM DE CONTEUDO (`{CONTENT_ORIGIN}/pages/{postId}`); `null` quando a
   * origem não está configurada e a página roda no quadro isolado de reserva.
   */
  pageUrl: string | null;
  /** Altura do quadro embutido no post (o que passar rola por dentro). */
  embedHeight: number;
  /**
   * HTML da página como foi publicado (já sanitizado). É o que decide se a página tem KofScript:
   * com `<script type="text/kof">` no HTML, o quadro vira o `KofHtmlFrame`, que roda os scripts com
   * o interpretador oficial da própria app (`/kof/*`) — com ou sem origem de conteúdo. Sem o corpo
   * (ainda não chegou), a página segue exatamente o caminho de sempre.
   */
  pageHtml?: string | null;
  /**
   * Fallback frame (sandboxed HTML, full size, no inner padding, no auto height), rendered when
   * there is no `pageUrl`, both in the post and in the full-screen dialog.
   */
  frame: ReactNode;
};
