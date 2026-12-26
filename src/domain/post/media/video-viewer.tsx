import { useCallback, useEffect, useRef, useState } from "react";

import type { VideoViewerProps } from "../../../types/domain/post/video-viewer-props.js";

/**
 * Vídeo do visualizador. Nasce com som e cai para mudo quando o navegador recusa autoplay com
 * áudio (iOS/PWA). A transição de landscape só muda o layout ao redor: este elemento não é
 * remontado, então o tempo e o estado de reprodução são preservados.
 */
export function VideoViewer({
  src,
  muted,
  onMutedChange,
  initialTime = 0,
  videoRef,
}: VideoViewerProps) {
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null);
  const mutedChangeRef = useRef(onMutedChange);
  const attach = useCallback(
    (element: HTMLVideoElement | null) => {
      videoRef.current = element;
      setVideoElement(element);
    },
    [videoRef],
  );

  useEffect(() => {
    mutedChangeRef.current = onMutedChange;
  }, [onMutedChange]);

  useEffect(() => {
    if (!videoElement) return;
    let cancelled = false;
    const attempt = videoElement.play();
    attempt?.catch(() => {
      if (cancelled || videoElement.muted) return;
      videoElement.muted = true;
      mutedChangeRef.current(true);
      void videoElement.play().catch(() => undefined);
    });
    return () => {
      cancelled = true;
    };
  }, [videoElement]);

  useEffect(() => {
    if (!videoElement || !Number.isFinite(initialTime) || initialTime <= 0) return;
    if (videoElement.readyState >= 1) videoElement.currentTime = initialTime;
  }, [initialTime, videoElement]);

  return (
    <video
      ref={attach}
      src={src}
      data-testid="media-viewer-video"
      autoPlay
      playsInline
      controls
      muted={muted}
      preload="metadata"
      onLoadedMetadata={(event) => {
        if (Number.isFinite(initialTime) && initialTime >= 0) {
          event.currentTarget.currentTime = initialTime;
        }
      }}
      className="max-h-full max-w-full bg-black object-contain"
    />
  );
}
