import { useState } from "react";

import { useAdapters } from "../../../adapters/adapters-context.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { MediaGridProps } from "../../../types/domain/post/media-grid-props.js";
import type { MediaItemData } from "../../../types/domain/post/media-item-data.js";
import type { MediaViewerItem } from "../../../types/domain/post/media-viewer-item.js";

import { LiteVideo } from "./lite-video.js";
import { mediaBoxStyle, rememberImageBox } from "./media-box.js";
import { MediaViewer } from "./media-viewer.js";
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

/** Grade de mídias do post (imagens e vídeos, na ordem original) com visualizador unificado. */
export function MediaGrid({
  items: media,
  compact = false,
  mediaSpoiler = false,
  lite = false,
  registerVideoRef,
  gallery,
}: MediaGridProps) {
  const allMessages = useMessages();
  const messages = allMessages.mediaGrid;
  const imageMessages = allMessages.imageLightbox;
  const { resolveMediaUrl, resolveMediaOriginalUrl } = useAdapters();
  const [viewer, setViewer] = useState<{ index: number; time: number } | null>(null);
  const [resumeTimes, setResumeTimes] = useState<Record<string, number>>({});
  const items = media.filter((item) => item.cdnUrl);

  if (items.length === 0) return null;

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

  const mediaItems = items.filter(
    (item) => item.mimeType.startsWith("image/") || item.mimeType.startsWith("video/"),
  );
  if (mediaItems.length === 0) return null;

  const hasVideo = mediaItems.some((item) => item.mimeType.startsWith("video/"));
  const viewerItems: MediaViewerItem[] =
    !hasVideo && gallery && gallery.length > 0
      ? gallery
          .filter((item) => item.src)
          .map((item, index) => ({
            id: item.id ?? `image-${index}`,
            kind: "image" as const,
            src: item.src,
          }))
      : mediaItems
          .map((item) => ({
            id: item.id,
            kind: item.mimeType.startsWith("video/") ? ("video" as const) : ("image" as const),
            src:
              (item.mimeType.startsWith("video/")
                ? resolveMediaOriginalUrl(item.cdnUrl)
                : resolveMediaUrl(item.cdnUrl)) ?? "",
            width: item.width,
            height: item.height,
          }))
          .filter((item) => Boolean(item.src));

  const openViewer = (item: MediaItemData, time = 0) => {
    const resolved =
      (item.mimeType.startsWith("video/")
        ? resolveMediaOriginalUrl(item.cdnUrl)
        : resolveMediaUrl(item.cdnUrl)) ?? "";
    const found = viewerItems.findIndex((entry) => entry.id === item.id || entry.src === resolved);
    setViewer({ index: found >= 0 ? found : 0, time });
  };

  const single = mediaItems.length === 1;
  const viewerIsImageOnly = viewerItems.every((item) => item.kind === "image");
  const viewerLabels = viewerIsImageOnly
    ? {
        title: imageMessages.title,
        close: imageMessages.close,
        previous: imageMessages.previous,
        next: imageMessages.next,
        position: imageMessages.position,
      }
    : undefined;

  return (
    <>
      <SpoilerMedia active={mediaSpoiler} label={messages.spoilerReveal}>
        {() => (
          <div
            className={`grid gap-2 ${single ? "grid-cols-1" : "grid-cols-2"} ${
              compact ? "max-w-[280px]" : ""
            }`}
          >
            {mediaItems.map((item) => {
              if (item.mimeType.startsWith("video/")) {
                return (
                  <div
                    key={item.id}
                    className="relative overflow-hidden rounded-xl border border-border-soft bg-black"
                  >
                    <LiteVideo
                      src={resolveMediaOriginalUrl(item.cdnUrl)}
                      width={item.width}
                      height={item.height}
                      registerRef={registerVideoRef}
                      lite={lite}
                      resumeTime={resumeTimes[item.id]}
                      onOpenViewer={(time) => openViewer(item, time)}
                    />
                  </div>
                );
              }
              const resolved = resolveMediaUrl(item.cdnUrl);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openViewer(item)}
                  aria-label={messages.openImage}
                  className="cursor-zoom-in overflow-hidden rounded-xl border border-border-soft bg-surface-1 text-left"
                >
                  <img
                    src={resolved}
                    alt=""
                    loading="lazy"
                    {...reservedSize(item, resolved, single)}
                    className={
                      single
                        ? `h-auto w-full object-contain ${compact ? "max-h-[280px]" : "max-h-[36rem]"}`
                        : "aspect-square w-full object-contain"
                    }
                  />
                </button>
              );
            })}
          </div>
        )}
      </SpoilerMedia>

      <MediaViewer
        open={viewer !== null}
        onOpenChange={(open) => {
          if (!open) setViewer(null);
        }}
        items={viewerItems}
        initialIndex={viewer?.index ?? 0}
        initialVideoTime={viewer?.time ?? 0}
        labels={viewerLabels}
        onVideoTime={(id, time) =>
          setResumeTimes((current) => (current[id] === time ? current : { ...current, [id]: time }))
        }
      />
    </>
  );
}
