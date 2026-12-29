import { useEffect, useRef, useState } from "react";

import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { MediaViewerItem } from "../../../types/domain/post/media-viewer-item.js";
import type { MediaViewerLabels } from "../../../types/domain/post/media-viewer-labels.js";
import type { MediaViewerProps } from "../../../types/domain/post/media-viewer-props.js";
import type { ScreenOrientationLike } from "../../../types/domain/post/screen-orientation-like.js";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../../../ui/dialog.js";

import { ImageViewer } from "./image-viewer.js";
import { MediaViewerControls } from "./media-viewer-controls.js";
import {
  MEDIA_VIEWER_ZOOM_STEP,
  clampItemIndex,
  clampZoom,
  nextItemIndex,
  stepZoom,
} from "./media-viewer-geometry.js";
import { VideoViewer } from "./video-viewer.js";

function screenOrientation(): ScreenOrientationLike | undefined {
  if (typeof screen === "undefined") return undefined;
  const target = screen as unknown as { orientation?: ScreenOrientationLike };
  return target.orientation;
}

/**
 * Visualizador unificado de imagens e vídeos do post: zoom/arrasto/pinça na imagem, carrossel
 * por todos os itens da publicação (imagens e vídeos na ordem original), tela cheia (API
 * Fullscreen com fallback visual) e modo landscape (Screen Orientation quando existe, com
 * fallback de layout). Ao trocar de mídia, zoom e posição voltam ao centro.
 */
export function MediaViewer({
  open,
  onOpenChange,
  items,
  initialIndex = 0,
  initialVideoTime = 0,
  initialMuted = false,
  labels: labelOverrides,
  onVideoTime,
  trigger,
}: MediaViewerProps) {
  const defaults = useMessages().mediaViewer;
  const labels: MediaViewerLabels = { ...defaults, ...labelOverrides };
  const [index, setIndex] = useState(() => clampItemIndex(initialIndex, items.length));
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [fallbackFullscreen, setFallbackFullscreen] = useState(false);
  const [landscape, setLandscape] = useState(false);
  const [muted, setMuted] = useState(initialMuted);
  const dialogRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const closeGuardRef = useRef(false);
  const orientationLockedRef = useRef(false);

  const total = items.length;
  const safeIndex = clampItemIndex(index, total);
  const active: MediaViewerItem | undefined = total > 0 ? items[safeIndex] : undefined;
  const isFullscreen = nativeFullscreen || fallbackFullscreen;

  const releaseOrientation = () => {
    if (!orientationLockedRef.current) return;
    orientationLockedRef.current = false;
    try {
      screenOrientation()?.unlock?.();
    } catch {
      // API de orientação recusou: o layout landscape continua valendo.
    }
  };

  const lockOrientation = () => {
    const orientation = screenOrientation();
    if (typeof orientation?.lock !== "function") return;
    try {
      const result = orientation.lock("landscape");
      if (result && typeof result.catch === "function") result.catch(() => undefined);
      orientationLockedRef.current = true;
    } catch {
      // Sem bloqueio de orientação: o fallback é a interface em modo landscape.
    }
  };

  const exitNativeFullscreen = () => {
    if (typeof document === "undefined" || typeof document.exitFullscreen !== "function") return;
    if (!document.fullscreenElement) return;
    try {
      const result = document.exitFullscreen();
      if (result && typeof result.catch === "function") {
        result.catch(() => setNativeFullscreen(false));
      }
    } catch {
      setNativeFullscreen(false);
    }
  };

  const reportActiveVideoTime = () => {
    if (active?.kind !== "video") return;
    onVideoTime?.(active.id, videoRef.current?.currentTime ?? 0);
  };

  const close = () => {
    if (closeGuardRef.current) return;
    closeGuardRef.current = true;
    reportActiveVideoTime();
    releaseOrientation();
    exitNativeFullscreen();
    setFallbackFullscreen(false);
    onOpenChange(false);
  };

  const handleOpenChange = (next: boolean) => {
    if (next) {
      onOpenChange(true);
      return;
    }
    close();
  };

  const goTo = (nextIndex: number) => {
    if (total <= 0) return;
    const target = clampItemIndex(nextIndex, total);
    if (target === safeIndex) return;
    reportActiveVideoTime();
    setIndex(target);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setMuted(initialMuted);
  };

  const step = (delta: number) => {
    if (total <= 1) return;
    goTo(nextItemIndex(safeIndex, delta, total));
  };

  const changeZoom = (next: number) => {
    const clamped = clampZoom(next);
    setZoom(clamped);
    if (clamped <= 1) setPan({ x: 0, y: 0 });
  };

  const zoomIn = () => changeZoom(stepZoom(zoom, MEDIA_VIEWER_ZOOM_STEP));
  const zoomOut = () => changeZoom(stepZoom(zoom, -MEDIA_VIEWER_ZOOM_STEP));
  const resetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const toggleFullscreen = () => {
    if (nativeFullscreen) {
      exitNativeFullscreen();
      return;
    }
    if (fallbackFullscreen) {
      setFallbackFullscreen(false);
      return;
    }
    const element = dialogRef.current as
      (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void }) | null;
    if (!element) {
      setFallbackFullscreen(true);
      return;
    }
    const request = element.requestFullscreen ?? element.webkitRequestFullscreen;
    if (typeof request === "function") {
      try {
        const result = request.call(element);
        if (result && typeof result.catch === "function") {
          result.catch(() => setFallbackFullscreen(true));
        }
        return;
      } catch {
        setFallbackFullscreen(true);
        return;
      }
    }
    setFallbackFullscreen(true);
  };

  const toggleLandscape = () => {
    const next = !landscape;
    setLandscape(next);
    if (next) lockOrientation();
    else releaseOrientation();
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) videoRef.current.muted = next;
  };

  useEffect(() => {
    if (!open) return;
    closeGuardRef.current = false;
    setIndex(clampItemIndex(initialIndex, items.length));
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setNativeFullscreen(false);
    setFallbackFullscreen(false);
    setLandscape(false);
    setMuted(initialMuted);
  }, [open, initialIndex, items.length, initialMuted]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setNativeFullscreen(
        Boolean(document.fullscreenElement && dialogRef.current === document.fullscreenElement),
      );
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (open) return;
    releaseOrientation();
    setFallbackFullscreen(false);
    setLandscape(false);
  }, [open]);

  useEffect(() => {
    return () => {
      if (orientationLockedRef.current) {
        orientationLockedRef.current = false;
        try {
          screenOrientation()?.unlock?.();
        } catch {
          // ignora
        }
      }
      if (
        typeof document !== "undefined" &&
        typeof document.exitFullscreen === "function" &&
        document.fullscreenElement &&
        document.fullscreenElement === dialogRef.current
      ) {
        try {
          const result = document.exitFullscreen();
          if (result && typeof result.catch === "function") result.catch(() => undefined);
        } catch {
          // ignora
        }
      }
    };
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
      return;
    }
    if (active?.kind !== "image") return;
    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      zoomIn();
    } else if (event.key === "-") {
      event.preventDefault();
      zoomOut();
    } else if (event.key === "0") {
      event.preventDefault();
      resetZoom();
    }
  };

  const handleEscape = (event: KeyboardEvent) => {
    if (nativeFullscreen) {
      event.preventDefault();
      exitNativeFullscreen();
      return;
    }
    if (fallbackFullscreen) {
      event.preventDefault();
      setFallbackFullscreen(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}

      {active ? (
        <DialogContent
          ref={dialogRef}
          hideClose
          aria-describedby={undefined}
          data-media-viewer="true"
          data-landscape={landscape ? "true" : "false"}
          data-fullscreen={isFullscreen ? "true" : "false"}
          onKeyDown={handleKeyDown}
          onEscapeKeyDown={handleEscape}
          onClick={(event) => {
            event.stopPropagation();
            if (event.target === event.currentTarget) close();
          }}
          className={cn(
            "flex h-dvh w-screen max-w-none max-h-none grid-cols-1 items-center justify-center gap-0 overflow-hidden overflow-y-hidden border-0 bg-black p-0 shadow-none duration-0 sm:rounded-none",
            isFullscreen && "left-0 top-0 translate-x-0 translate-y-0",
          )}
        >
          <DialogTitle className="sr-only">{labels.title}</DialogTitle>

          <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-black">
            <div
              data-testid="media-viewer-surface"
              className={cn(
                "flex h-full w-full min-h-0 min-w-0 items-center justify-center",
                landscape || isFullscreen ? "p-0" : "px-1 pb-20 pt-14 sm:px-4",
              )}
            >
              {active.kind === "image" ? (
                <ImageViewer
                  key={active.id}
                  src={active.src}
                  scale={zoom}
                  pan={pan}
                  onScaleChange={changeZoom}
                  onPanChange={setPan}
                  onSwipe={(direction) => step(direction)}
                />
              ) : (
                <VideoViewer
                  key={active.id}
                  src={active.src}
                  muted={muted}
                  onMutedChange={setMuted}
                  initialTime={
                    safeIndex === clampItemIndex(initialIndex, total) ? initialVideoTime : 0
                  }
                  videoRef={videoRef}
                />
              )}
            </div>

            <MediaViewerControls
              labels={labels}
              kind={active.kind}
              index={safeIndex}
              total={total}
              zoom={zoom}
              onZoomIn={zoomIn}
              onZoomOut={zoomOut}
              onResetZoom={resetZoom}
              fullscreen={isFullscreen}
              onToggleFullscreen={toggleFullscreen}
              landscape={landscape}
              onToggleLandscape={toggleLandscape}
              muted={muted}
              onToggleMute={toggleMute}
              onPrevious={() => step(-1)}
              onNext={() => step(1)}
              onClose={close}
            />
          </div>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
