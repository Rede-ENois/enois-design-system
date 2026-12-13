import type { ImageLightboxItem } from "./image-lightbox-item.js";
import type { MediaItemData } from "./media-item-data.js";

export type MediaGridProps = {
  /** Loaded media of the post or comment, in order (items without a URL are skipped). */
  items: MediaItemData[];
  /** Encolhe as imagens para espaços apertados (comentários). */
  compact?: boolean;
  mediaSpoiler?: boolean;
  /** Modo lite: vídeo vira convite para o palco em tela cheia. */
  lite?: boolean;
  /** Registers the video in the feed autoplay coordinator once revealed. */
  registerVideoRef?: (element: HTMLVideoElement | null) => (() => void) | undefined;
  /**
   * As imagens da publicação inteira, já resolvidas, para a ampliação caminhar entre elas mesmo
   * quando o cartão só mostra um pedaço (anexos escondidos, comentário) — #1355.
   */
  gallery?: ImageLightboxItem[];
};
