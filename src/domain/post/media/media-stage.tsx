import { useRef } from "react";

import { useMessages } from "../../../messages/messages-context.js";
import type { MediaStageProps } from "../../../types/domain/post/media-stage-props.js";
import type { MediaViewerItem } from "../../../types/domain/post/media-viewer-item.js";

import { MediaViewer } from "./media-viewer.js";

/**
 * Palco do Modo lite: o vídeo escolhido abre no visualizador unificado em tela cheia (com
 * landscape, fullscreen, som e sem remontar o player nas transições), enquanto o resto da página
 * sai de cena — pausado e sem segurar buffer. Nada é desmontado no feed.
 */
export function MediaStage({ src, initialTime = 0, muted = false, onClose }: MediaStageProps) {
  const messages = useMessages().mediaStage;
  const closed = useRef(false);
  const items: MediaViewerItem[] = [{ id: "media-stage", kind: "video", src }];

  const close = (time: number) => {
    if (closed.current) return;
    closed.current = true;
    onClose(time);
  };

  return (
    <MediaViewer
      open
      onOpenChange={() => undefined}
      items={items}
      initialIndex={0}
      initialVideoTime={initialTime}
      initialMuted={muted}
      labels={{
        title: messages.title,
        close: messages.close,
        mute: messages.mute,
        unmute: messages.unmute,
      }}
      onVideoTime={(_id, time) => close(time)}
    />
  );
}
