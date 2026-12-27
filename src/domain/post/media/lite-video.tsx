import { useCallback, useEffect, useRef, useState } from "react";

import { Maximize2, Play } from "lucide-react";

import { useMessages } from "../../../messages/messages-context.js";
import type { LiteVideoProps } from "../../../types/domain/post/lite-video-props.js";
import type { LiteVideoStage } from "../../../types/domain/post/lite-video-stage.js";

import { firstFrameSrc } from "./first-frame-src.js";
import { mediaBoxStyle, rememberVideoBox } from "./media-box.js";
import { MediaStage } from "./media-stage.js";

/**
 * Vídeo de publicação/comentário.
 *
 * Fora do Modo lite é o player de sempre, na página, com os controles nativos (e o autoplay mudo
 * coordenado do feed); com `onOpenViewer`, ganha o botão de abrir no visualizador unificado.
 * No Modo lite vira um convite: o quadro fica parado e um toque abre o palco/visualizador.
 */
export function LiteVideo({
  src,
  className = "max-h-96 w-full bg-surface-1",
  width,
  height,
  muted = true,
  registerRef,
  lite = false,
  onOpenViewer,
  resumeTime,
}: LiteVideoProps) {
  const messages = useMessages().liteVideo;
  const viewerMessages = useMessages().mediaViewer;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  // Onde a pessoa parou no palco: reabrir continua daí, sem tocar no player da página.
  const resumeAt = useRef(0);
  const [stage, setStage] = useState<LiteVideoStage | null>(null);

  const attach = useCallback(
    (element: HTMLVideoElement | null) => {
      videoRef.current = element;
      return registerRef?.(element);
    },
    [registerRef],
  );

  useEffect(() => {
    if (resumeTime === undefined) return;
    const video = videoRef.current;
    if (!video) return;
    const apply = () => {
      video.currentTime = resumeTime;
    };
    if (video.readyState >= 1) apply();
    else video.addEventListener("loadedmetadata", apply, { once: true });
    return () => video.removeEventListener("loadedmetadata", apply);
  }, [resumeTime]);

  if (!src) return null;

  const box = { style: mediaBoxStyle(src, width, height), onLoadedMetadata: rememberVideoBox(src) };

  if (!lite) {
    const video = (
      <video
        ref={attach}
        src={firstFrameSrc(src)}
        muted={muted}
        playsInline
        preload="metadata"
        controls
        className={className}
        {...box}
      />
    );

    if (!onOpenViewer) return video;

    return (
      <div className="relative">
        {video}

        <button
          type="button"
          aria-label={viewerMessages.openVideo}
          title={viewerMessages.openVideo}
          onClick={() => {
            videoRef.current?.pause();
            onOpenViewer(videoRef.current?.currentTime ?? 0);
          }}
          className="absolute right-2 top-2 grid size-9 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
        >
          <Maximize2 className="size-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        aria-label={messages.open}
        onClick={() => {
          if (onOpenViewer) {
            onOpenViewer(videoRef.current?.currentTime ?? resumeAt.current);
            return;
          }
          setStage({ time: resumeAt.current });
        }}
        className="relative block w-full text-left"
      >
        <video
          ref={attach}
          src={firstFrameSrc(src)}
          muted
          playsInline
          preload="metadata"
          className={className}
          {...box}
        />

        <span className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-black/60 text-white shadow-lg backdrop-blur">
            <Play className="ml-0.5 h-5 w-5" />
          </span>
        </span>
      </button>

      {stage && (
        <MediaStage
          src={src}
          initialTime={stage.time}
          onClose={(time) => {
            resumeAt.current = time;
            setStage(null);
          }}
        />
      )}
    </>
  );
}
