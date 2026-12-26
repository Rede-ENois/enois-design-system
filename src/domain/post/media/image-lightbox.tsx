import { useState } from "react";

import { useMessages } from "../../../messages/messages-context.js";
import type { ImageLightboxProps } from "../../../types/domain/post/image-lightbox-props.js";
import type { MediaViewerItem } from "../../../types/domain/post/media-viewer-item.js";

import { MediaViewer } from "./media-viewer.js";

/**
 * Ampliação de uma imagem (ou galeria de imagens) no visualizador unificado: zoom, arrasto,
 * tela cheia, landscape e navegação por setas/teclado/swipe. O portal do diálogo impede que o
 * content-visibility do card prenda a ampliação no feed.
 */
export function ImageLightbox({ src, gallery = [], children }: ImageLightboxProps) {
  const messages = useMessages().imageLightbox;
  const [open, setOpen] = useState(false);

  const galleryItems: MediaViewerItem[] = gallery
    .filter((item) => item.src)
    .map((item, index) => ({
      id: item.id ?? `image-${index}`,
      kind: "image" as const,
      src: item.src,
    }));
  const items: MediaViewerItem[] =
    galleryItems.length > 0
      ? galleryItems
      : src
        ? [{ id: "image", kind: "image" as const, src }]
        : [];
  const found = items.findIndex((item) => item.src === src);

  return (
    <MediaViewer
      open={open}
      onOpenChange={setOpen}
      items={items}
      initialIndex={found >= 0 ? found : 0}
      labels={{
        title: messages.title,
        close: messages.close,
        previous: messages.previous,
        next: messages.next,
        position: messages.position,
      }}
      trigger={children}
    />
  );
}
