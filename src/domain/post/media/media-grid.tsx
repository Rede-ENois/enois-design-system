import { useAdapters } from "../../../adapters/adapters-context.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { MediaGridProps } from "../../../types/domain/post/media-grid-props.js";
import type { MediaItemData } from "../../../types/domain/post/media-item-data.js";

import { ImageLightbox } from "./image-lightbox.js";
import { LiteVideo } from "./lite-video.js";
import { mediaBoxStyle, rememberImageBox } from "./media-box.js";
import { SpoilerMedia } from "./spoiler-media.js";

/**
 * The single image keeps its own proportion: with the size known (from the server, or from an
 * earlier load, see `media-box`), the aspect ratio holds its box from the first paint (the max
 * height still caps it). The tiles of several images are fixed squares already.
 */
function reservedSize(item: MediaItemData, src: string | undefined, single: boolean) {
  if (!single) return {};
  const known = item.width && item.height ? { width: item.width, height: item.height } : {};
  return {
    ...known,
    style: mediaBoxStyle(src, item.width, item.height),
    onLoad: rememberImageBox(src),
  };
}

/** Grade de mídias do post (vídeo único ou imagens) com visualização em tela cheia.
 *
 * `compact` encolhe as imagens para caber em espacos apertados (comentarios) sem quebrar
 * a largura em telas pequenas.
 */
export function MediaGrid({
  items: media,
  compact = false,
  mediaSpoiler = false,
  lite = false,
  registerVideoRef,
  gallery,
}: MediaGridProps) {
  const messages = useMessages().mediaGrid;
  const { resolveMediaUrl, resolveMediaOriginalUrl } = useAdapters();
  const items = media.filter((item) => item.cdnUrl);

  if (items.length === 0) return null;

  const isVideo = items.some((m) => m.mimeType.startsWith("video/"));

  // Áudio (gravado no comentário): player com controles, sem autoplay — som que começa sozinho no
  // meio de uma conversa é o oposto do que esta rede quer.
  if (items.some((m) => m.mimeType.startsWith("audio/"))) {
    return (
      <div className="space-y-2">
        {items.map((item) =>
          item.mimeType.startsWith("audio/") ? (
            <div key={item.id} className="rounded-xl border border-border-soft bg-surface-1 p-2">
              <audio
                src={resolveMediaOriginalUrl(item.cdnUrl)}
                controls
                preload="metadata"
                className="w-full"
              />
            </div>
          ) : (
            <MediaGrid
              key={item.id}
              items={[item]}
              compact={compact}
              mediaSpoiler={mediaSpoiler}
              lite={lite}
              registerVideoRef={registerVideoRef}
              gallery={gallery}
            />
          ),
        )}
      </div>
    );
  }

  if (isVideo) {
    return (
      <div className="overflow-hidden rounded-xl border border-border-soft">
        <SpoilerMedia active={mediaSpoiler} label={messages.spoilerReveal}>
          {(revealed) => (
            <LiteVideo
              src={resolveMediaOriginalUrl(items[0].cdnUrl)}
              width={items[0].width}
              height={items[0].height}
              registerRef={revealed ? registerVideoRef : undefined}
              lite={lite}
            />
          )}
        </SpoilerMedia>
      </div>
    );
  }

  // A ampliação caminha pela publicação inteira quando quem chama sabe quais são as imagens
  // (a grade pode mostrar só um pedaço: compacta, com vídeo ou áudio junto) — #1355.
  const lightboxGallery =
    gallery && gallery.length > 0
      ? gallery
      : items
          .filter((m) => m.mimeType.startsWith("image/") && m.cdnUrl)
          .map((m) => ({ id: m.id, src: resolveMediaUrl(m.cdnUrl) ?? "" }))
          .filter((item) => item.src);

  return (
    <>
      <SpoilerMedia active={mediaSpoiler} label={messages.spoilerReveal}>
        {() => (
          <div
            className={`grid gap-2 ${items.length === 1 ? "grid-cols-1" : "grid-cols-2"} ${
              compact ? "max-w-[280px]" : ""
            }`}
          >
            {items.map((m) => (
              <ImageLightbox key={m.id} src={resolveMediaUrl(m.cdnUrl)} gallery={lightboxGallery}>
                <button
                  type="button"
                  aria-label={messages.openImage}
                  className="cursor-zoom-in overflow-hidden rounded-xl border border-border-soft bg-surface-1 text-left"
                >
                  <img
                    src={resolveMediaUrl(m.cdnUrl)}
                    alt=""
                    loading="lazy"
                    {...reservedSize(m, resolveMediaUrl(m.cdnUrl), items.length === 1)}
                    className={
                      items.length === 1
                        ? `h-auto w-full object-contain ${compact ? "max-h-[280px]" : "max-h-[36rem]"}`
                        : "aspect-square w-full object-contain"
                    }
                  />
                </button>
              </ImageLightbox>
            ))}
          </div>
        )}
      </SpoilerMedia>
    </>
  );
}
