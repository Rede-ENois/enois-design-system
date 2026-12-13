import { useState } from "react";

import { ChevronLeft, ChevronRight, X } from "lucide-react";

import { useMessages } from "../../../messages/messages-context.js";
import type { ImageLightboxProps } from "../../../types/domain/post/image-lightbox-props.js";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "../../../ui/dialog.js";

const STEP_CLASS =
  "grid size-11 place-items-center rounded-full bg-black/80 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";

/** O portal do diálogo impede que o content-visibility do card prenda a ampliação no feed.
 *
 * Com mais de uma imagem na publicação o diálogo é uma galeria: setas nas laterais e teclado
 * (← →) trocam de imagem sem fechar e reabrir (#1355).
 */
export function ImageLightbox({ src, gallery = [], children }: ImageLightboxProps) {
  const messages = useMessages().imageLightbox;
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState<number | null>(null);

  const images = gallery.filter((item) => item.src);
  const hasGallery = images.length > 1;
  const start = images.findIndex((item) => item.src === src);
  const current = index ?? (start >= 0 ? start : 0);
  const shown = hasGallery && images[current] ? images[current].src : src;

  const step = (delta: number) => {
    if (!hasGallery) return;
    // Sem parar nas pontas: da última vai para a primeira, como folhear um álbum.
    setIndex((current + delta + images.length) % images.length);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        // Cada abertura começa na imagem que foi clicada.
        if (!next) setIndex(null);
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent
        hideClose
        aria-describedby={undefined}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            step(-1);
          }
          if (event.key === "ArrowRight") {
            event.preventDefault();
            step(1);
          }
        }}
        onClick={(event) => {
          event.stopPropagation();
          if (event.target === event.currentTarget) setOpen(false);
        }}
        className="flex h-[90dvh] w-[90vw] max-w-none items-center justify-center overflow-hidden border-0 bg-transparent p-0 shadow-none"
      >
        <DialogTitle className="sr-only">{messages.title}</DialogTitle>

        <img src={shown} alt="" className="max-h-full max-w-full object-contain" />

        {hasGallery && (
          <>
            <p role="status" className="sr-only">
              {messages.position(current + 1, images.length)}
            </p>

            <button
              type="button"
              aria-label={messages.previous}
              title={messages.previous}
              onClick={() => step(-1)}
              className={`absolute left-2 top-1/2 -translate-y-1/2 ${STEP_CLASS}`}
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label={messages.next}
              title={messages.next}
              onClick={() => step(1)}
              className={`absolute right-2 top-1/2 -translate-y-1/2 ${STEP_CLASS}`}
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </>
        )}

        <DialogClose
          aria-label={messages.close}
          title={messages.close}
          className="absolute right-0 top-0 grid size-10 place-items-center rounded-full bg-black/80 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
        >
          <X className="size-5" aria-hidden="true" />
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
