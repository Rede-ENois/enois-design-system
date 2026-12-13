import type { ReactElement } from "react";

import type { ImageLightboxItem } from "./image-lightbox-item.js";

export type ImageLightboxProps = {
  /** A imagem que o gatilho amplia; sem galeria, é a única que o diálogo mostra. */
  src: string | undefined;
  /**
   * As demais imagens da publicação, na ordem. Com mais de uma, o diálogo ganha setas e
   * teclado para caminhar entre elas (#1355).
   */
  gallery?: ImageLightboxItem[];
  children: ReactElement;
};
