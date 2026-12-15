import type { OrigemKof } from "./kof-origem.js";
import type { ResultadoKof } from "./kof-resultado.js";
import type { ThemeName } from "./theme-name.js";

/**
 * Props do `KofHtmlFrame`: o HTML de qualquer superfície do É Nóis (post, página, bio, capa, blog...)
 * no quadro isolado que roda os `<script type="text/kof">` com o interpretador oficial.
 */
export interface KofHtmlFrameProps {
  /** O HTML da superfície, já sanitizado pelo backend (com os `<script type="text/kof">` dentro). */
  html: string;
  /**
   * De onde o app busca o documento do quadro, o interpretador e o `pacote.json`. Sem isto, os
   * caminhos relativos resolvem na origem do documento (o caso normal, `/kof/*` da própria app).
   */
  origem?: OrigemKof;
  title: string;
  className?: string;
  /**
   * Estilo do quadro: `"post"` (página dentro do card, altura inicial de página) ou `"campo"` (bio,
   * capa, banner, corpo de blog e de projeto — texto pequeno num campo do app, altura inicial da
   * primeira linha).
   */
  variante?: "post" | "campo";
  /**
   * Altura do quadro: a inicial (antes de o quadro medir o documento) e, depois, o teto — o quadro
   * cresce até ela e para.
   *
   * Deixar de fora é o caso do post embutido e do diálogo de tela cheia: o quadrado herda a altura
   * do contêiner e o quadro ocupa ele inteiro (quem rola é o quadro). Com ela, o quadro cai sozinho
   * para a altura do documento, até o teto.
   */
  altura?: number;
  /**
   * Tema do app: vai para o `color-scheme` do quadro, para o `light-dark()` e o `prefers-color-scheme`
   * do CSS do autor seguirem o app em vez do sistema operacional. Sem isto, o `color-scheme` do
   * documento resolve pelo sistema — tema escuro no app com sistema claro dava página clara.
   */
  theme?: ThemeName;
  /** Teto de passos por script (o padrão do produto). */
  tetoDePassos?: number;
  /** Busca o texto de um arquivo do app. Trocável nos testes; por padrão, HTTP sem credencial. */
  buscar?: (url: string) => Promise<string>;
  /** Cada script que terminou (com `output` ou `error`), na ordem do HTML. */
  aoResultado?: (resultado: ResultadoKof) => void;
}
