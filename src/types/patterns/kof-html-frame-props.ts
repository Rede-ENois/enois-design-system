import type { OrigemKof } from "./kof-origem.js";
import type { ResultadoKof } from "./kof-resultado.js";

/** Props do `KofHtmlFrame`: a página com KofScript, no quadro isolado da origem de conteúdo. */
export interface KofHtmlFrameProps {
  /** O HTML da página, já sanitizado pelo backend (com os `<script type="text/kof">`). */
  html: string;
  /** Onde vive o quadro (a origem de conteúdo). Sem origem configurada, o quadro não rende nada. */
  origem?: OrigemKof;
  title: string;
  className?: string;
  /** Altura até a página informar a sua (o padrão é a de um "post de ~800 caracteres"). */
  altura?: number;
  /** Teto de passos por script (o padrão do produto). */
  tetoDePassos?: number;
  /** Busca o texto de um arquivo da origem do quadro. Trocável nos testes; por padrão, HTTP sem credencial. */
  buscar?: (url: string) => Promise<string>;
  /** Cada script que terminou (com `output` ou `error`), na ordem da página. */
  aoResultado?: (resultado: ResultadoKof) => void;
}
