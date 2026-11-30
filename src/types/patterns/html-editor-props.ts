import type { ReactNode } from "react";

export type HtmlEditorProps = {
  /** Identificador do campo, para o label apontar para o textarea. */
  id: string;
  value: string;
  onChange: (value: string) => void;
  label: string;
  /** Explicação curta do que roda e do que não roda dentro do quadro. */
  description: string;
  placeholder: string;
  /** Texto do estado vazio da pré-visualização. */
  emptyPreview: string;
  maxLength: number;
  /** Altura do quadro de pré-visualização. */
  previewClassName: string;
  /**
   * The live preview of `value`: the same sandboxed frame the final render uses, so what the author
   * sees here is what readers see later. Shown while the preview is on and the value is not blank.
   */
  preview: ReactNode;
  /**
   * Liga a prévia ao vivo com o botão que alterna "Editar HTML"/"Prévia". Desligada, o campo fica
   * sempre à mão e a prévia (`preview`) é desenhada logo abaixo dele.
   *
   * Use `false` onde o arquivo é longo: alternar desmonta o campo, e um `value` controlado com
   * centenas de milhares de caracteres pode redesenhar com um valor antigo — o campo esmaece por um
   * instante e o que não foi gravado naquele intervalo se perde.
   */
  livePreview?: boolean;
};
