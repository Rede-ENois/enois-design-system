import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Eye, History, Loader2, Pencil, Redo2, RotateCcw, Undo2 } from "lucide-react";

import {
  DEFAULT_ADJUSTMENTS,
  DEFAULT_EDITOR_STATE,
  clampCrop,
  commitHistory,
  createHistory,
  cropCenter,
  cropRectForAspect,
  currentZoom,
  redoHistory,
  rotateState,
  undoHistory,
} from "../../lib/image-editor/editor-state.js";
import { exportEditedImage, removeBackgroundPreview } from "../../lib/image-editor/export-image.js";
import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { ImageEditorAnnotation } from "../../types/patterns/image-editor/image-editor-annotation.js";
import type { ImageEditorAspectPreset } from "../../types/patterns/image-editor/image-editor-aspect-preset.js";
import type { ImageEditorHistory } from "../../types/patterns/image-editor/image-editor-history.js";
import type { ImageEditorImageSize } from "../../types/patterns/image-editor/image-editor-image-size.js";
import type { ImageEditorOutputSize } from "../../types/patterns/image-editor/image-editor-output-size.js";
import type { ImageEditorProps } from "../../types/patterns/image-editor/image-editor-props.js";
import type { ImageEditorState } from "../../types/patterns/image-editor/image-editor-state.js";
import type { ImageEditorTool } from "../../types/patterns/image-editor/image-editor-tool.js";
import { Button } from "../../ui/button.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../ui/tabs.js";

import { BackgroundRemoval } from "./background-removal.js";
import { DrawingToolbar } from "./drawing-toolbar.js";
import { ImageAdjustmentPanel } from "./image-adjustment-panel.js";
import { ImageCanvas } from "./image-canvas.js";
import { ImageCropper } from "./image-cropper.js";
import { ImagePreview } from "./image-preview.js";

const EMPTY_SIZE: ImageEditorImageSize = { width: 0, height: 0 };

export function ImageEditor({
  imageSrc,
  sourceMimeType,
  fileName: _fileName,
  onCancel,
  onConfirm,
  className,
}: ImageEditorProps) {
  const messages = useMessages().imageEditor;
  const backgroundMessages = useMessages().backgroundRemoval;
  const [imageState, setImageState] = useState<"loading" | "ready" | "error">("loading");
  const [imageSize, setImageSize] = useState<ImageEditorImageSize>(EMPTY_SIZE);
  const [history, setHistory] = useState<ImageEditorHistory>(() => createHistory());
  const [activeTab, setActiveTab] = useState<"crop" | "adjust" | "background" | "draw">("crop");
  const [activeTool, setActiveTool] = useState<ImageEditorTool>("move");
  const [color, setColor] = useState("rgb(255, 255, 255)");
  const [strokeWidth, setStrokeWidth] = useState(0.012);
  const [text, setText] = useState("");
  const [draftAnnotation, setDraftAnnotation] = useState<ImageEditorAnnotation | null>(null);
  const draftRef = useRef<ImageEditorAnnotation | null>(null);
  const nextAnnotationId = useRef(1);
  const [mattedUrl, setMattedUrl] = useState<string | null>(null);
  const [mattedTolerance, setMattedTolerance] = useState<number | null>(null);
  const [backgroundBusy, setBackgroundBusy] = useState(false);
  const [backgroundError, setBackgroundError] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const previewUrlRef = useRef<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const present = history.present;
  const oriented = useMemo(() => {
    const quarter = present.rotation % 180 === 0;
    return quarter
      ? { width: imageSize.width, height: imageSize.height }
      : { width: imageSize.height, height: imageSize.width };
  }, [imageSize.height, imageSize.width, present.rotation]);

  const commit = useCallback((updater: (state: ImageEditorState) => ImageEditorState) => {
    setHistory((current) => commitHistory(current, updater(current.present)));
  }, []);

  useEffect(() => {
    let active = true;
    setImageState("loading");
    setImageSize(EMPTY_SIZE);
    setHistory(createHistory());
    setMattedUrl(null);
    setMattedTolerance(null);
    setBackgroundError(null);
    setBackgroundBusy(false);
    setPreviewing(false);
    setPreviewError(false);
    setActionError(null);
    if (previewUrlRef.current) {
      URL.revokeObjectURL?.(previewUrlRef.current);
      previewUrlRef.current = null;
      setPreviewUrl(null);
    }
    const probe = new Image();
    probe.onload = () => {
      if (!active) return;
      const width = probe.naturalWidth || probe.width;
      const height = probe.naturalHeight || probe.height;
      if (width > 0 && height > 0) {
        setImageSize({ width, height });
        setImageState("ready");
      } else {
        setImageState("error");
      }
    };
    probe.onerror = () => {
      if (active) setImageState("error");
    };
    probe.src = imageSrc;
    return () => {
      active = false;
      probe.onload = null;
      probe.onerror = null;
    };
  }, [imageSrc]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL?.(previewUrlRef.current);
    };
  }, []);

  // Recalcula o fundo removido quando o histórico/desfazer volta para um estado removido cuja
  // prévia ainda não existe (ou foi gerada com outra sensibilidade).
  useEffect(() => {
    if (imageState !== "ready" || !present.backgroundRemoved) return;
    if (mattedUrl && mattedTolerance === present.backgroundTolerance) return;
    let active = true;
    setBackgroundBusy(true);
    setBackgroundError(null);
    removeBackgroundPreview(imageSrc, imageSize, present.backgroundTolerance)
      .then(({ dataUrl }) => {
        if (!active) return;
        setMattedUrl(dataUrl);
        setMattedTolerance(present.backgroundTolerance);
      })
      .catch(() => {
        if (!active) return;
        setBackgroundError(backgroundMessages.error);
        setHistory((current) => ({
          ...current,
          present: { ...current.present, backgroundRemoved: false },
        }));
      })
      .finally(() => {
        if (active) setBackgroundBusy(false);
      });
    return () => {
      active = false;
    };
  }, [
    backgroundMessages.error,
    imageSize,
    imageSrc,
    imageState,
    mattedTolerance,
    mattedUrl,
    present.backgroundRemoved,
    present.backgroundTolerance,
  ]);

  const handleTabChange = (value: string) => {
    const tab = value as "crop" | "adjust" | "background" | "draw";
    setActiveTab(tab);
    setActiveTool(tab === "draw" ? (activeTool === "move" ? "freehand" : activeTool) : "move");
  };

  const handleAspectChange = (aspect: ImageEditorAspectPreset) => {
    commit((state) => {
      const width = oriented.width;
      const height = oriented.height;
      const aspectValue =
        aspect === "custom"
          ? state.customAspectWidth > 0 && state.customAspectHeight > 0
            ? state.customAspectWidth / state.customAspectHeight
            : null
          : aspect === "free"
            ? null
            : aspect === "1:1"
              ? 1
              : aspect === "4:3"
                ? 4 / 3
                : aspect === "3:4"
                  ? 3 / 4
                  : aspect === "16:9"
                    ? 16 / 9
                    : 9 / 16;
      return {
        ...state,
        aspect,
        crop: cropRectForAspect(aspectValue, width, height, 1, cropCenter(state.crop)),
      };
    });
  };

  const handleCustomAspectChange = (width: number, height: number) => {
    commit((state) => ({
      ...state,
      aspect: "custom",
      customAspectWidth: width,
      customAspectHeight: height,
      crop: cropRectForAspect(width / height, oriented.width, oriented.height, 1, {
        x: 0.5,
        y: 0.5,
      }),
    }));
  };

  const handleZoomChange = (zoom: number) => {
    commit((state) => {
      const aspectValue =
        state.aspect === "custom"
          ? state.customAspectWidth / state.customAspectHeight
          : state.aspect === "1:1"
            ? 1
            : state.aspect === "4:3"
              ? 4 / 3
              : state.aspect === "3:4"
                ? 3 / 4
                : state.aspect === "16:9"
                  ? 16 / 9
                  : state.aspect === "9:16"
                    ? 9 / 16
                    : null;
      return {
        ...state,
        crop: cropRectForAspect(
          aspectValue,
          oriented.width,
          oriented.height,
          zoom,
          cropCenter(state.crop),
        ),
      };
    });
  };

  const handleStartAnnotation = (point: { x: number; y: number }) => {
    if (activeTool === "move") return;
    if (activeTool === "text") {
      const trimmed = text.trim();
      if (!trimmed) return;
      const annotation: ImageEditorAnnotation = {
        id: `annotation-${nextAnnotationId.current++}`,
        tool: "text",
        color,
        strokeWidth,
        points: [point],
        text: trimmed,
      };
      commit((state) => ({ ...state, annotations: [...state.annotations, annotation] }));
      return;
    }
    const draft: ImageEditorAnnotation = {
      id: `annotation-${nextAnnotationId.current++}`,
      tool: activeTool,
      color,
      strokeWidth,
      points: activeTool === "freehand" ? [point] : [point, point],
    };
    draftRef.current = draft;
    setDraftAnnotation(draft);
  };

  const handleMoveAnnotation = (point: { x: number; y: number }) => {
    const draft = draftRef.current;
    if (!draft) return;
    const updated: ImageEditorAnnotation = {
      ...draft,
      points: draft.tool === "freehand" ? [...draft.points, point] : [draft.points[0], point],
    };
    draftRef.current = updated;
    setDraftAnnotation(updated);
  };

  const handleFinishAnnotation = () => {
    const draft = draftRef.current;
    if (!draft) return;
    draftRef.current = null;
    setDraftAnnotation(null);
    if (draft.tool !== "freehand" && draft.points.length >= 2) {
      const [start, end] = draft.points;
      if (Math.abs(end.x - start.x) < 0.004 && Math.abs(end.y - start.y) < 0.004) return;
    }
    commit((state) => ({ ...state, annotations: [...state.annotations, draft] }));
  };

  const handlePreview = async () => {
    if (previewing) {
      setPreviewing(false);
      setPreviewError(false);
      if (previewUrlRef.current) {
        URL.revokeObjectURL?.(previewUrlRef.current);
        previewUrlRef.current = null;
        setPreviewUrl(null);
      }
      return;
    }
    setPreviewing(true);
    setPreviewLoading(true);
    setPreviewError(false);
    try {
      const blob = await exportEditedImage(imageSrc, present, {
        mattedSrc: present.backgroundRemoved ? mattedUrl : null,
        sourceMimeType,
      });
      const url = typeof URL.createObjectURL === "function" ? URL.createObjectURL(blob) : "";
      previewUrlRef.current = url;
      setPreviewUrl(url);
    } catch {
      setPreviewError(true);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (imageState !== "ready" || confirming || backgroundBusy) return;
    setConfirming(true);
    setActionError(null);
    let blob: Blob;
    try {
      blob = await exportEditedImage(imageSrc, present, {
        mattedSrc: present.backgroundRemoved ? mattedUrl : null,
        sourceMimeType,
      });
    } catch {
      setActionError(messages.exportError);
      setConfirming(false);
      return;
    }
    try {
      await onConfirm(blob);
    } catch {
      setActionError(messages.saveError);
    } finally {
      setConfirming(false);
    }
  };

  const handleReset = () => {
    setBackgroundError(null);
    setMattedUrl(null);
    setMattedTolerance(null);
    setDraftAnnotation(null);
    draftRef.current = null;
    commit(() => ({
      ...DEFAULT_EDITOR_STATE,
      annotations: [],
      crop: { x: 0, y: 0, width: 1, height: 1 },
    }));
  };

  const handleBackgroundApply = () => {
    setBackgroundError(null);
    commit((state) => ({ ...state, backgroundRemoved: true }));
  };

  const handleBackgroundUndo = () => {
    setBackgroundError(null);
    commit((state) => ({ ...state, backgroundRemoved: false }));
  };

  const zoom = useMemo(
    () =>
      currentZoom(
        present.crop,
        present.aspect,
        present.customAspectWidth,
        present.customAspectHeight,
        oriented.width,
        oriented.height,
      ),
    [
      oriented.height,
      oriented.width,
      present.aspect,
      present.crop,
      present.customAspectHeight,
      present.customAspectWidth,
    ],
  );

  const previewSource = present.backgroundRemoved && mattedUrl ? mattedUrl : imageSrc;

  return (
    <div className={cn("flex min-h-0 flex-col gap-4", className)}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Pencil aria-hidden className="h-4 w-4 shrink-0 text-primary" />

          <h2 className="truncate text-base font-semibold text-text-strong">{messages.title}</h2>
        </div>

        <div className="flex items-center gap-1" role="group" aria-label={messages.history}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-full"
            aria-label={messages.undo}
            title={messages.undo}
            disabled={history.past.length === 0}
            onClick={() => setHistory(undoHistory)}
          >
            <Undo2 aria-hidden className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-full"
            aria-label={messages.redo}
            title={messages.redo}
            disabled={history.future.length === 0}
            onClick={() => setHistory(redoHistory)}
          >
            <Redo2 aria-hidden className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-full"
            aria-label={messages.reset}
            title={messages.reset}
            onClick={handleReset}
          >
            <RotateCcw aria-hidden className="h-4 w-4" />

            <span className="hidden sm:inline">{messages.reset}</span>
          </Button>
        </div>
      </header>

      {imageState === "loading" ? (
        <div
          role="status"
          className="flex min-h-56 items-center justify-center gap-2 rounded-xl border border-border-soft bg-surface-1 text-sm text-text-subtle"
        >
          <Loader2 aria-hidden className="h-4 w-4 animate-spin" />

          <span>{messages.loading}</span>
        </div>
      ) : imageState === "error" ? (
        <div
          role="alert"
          className="flex min-h-56 items-center justify-center rounded-xl border border-destructive/40 bg-destructive/10 p-6 text-center text-sm text-destructive"
        >
          {messages.unsupported}
        </div>
      ) : (
        <div className="grid min-h-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-3">
            {previewing ? (
              <ImagePreview previewUrl={previewUrl} loading={previewLoading} error={previewError} />
            ) : (
              <ImageCanvas
                imageSrc={previewSource}
                imageSize={imageSize}
                state={present}
                activeTool={activeTool}
                color={color}
                strokeWidth={strokeWidth}
                text={text}
                draftAnnotation={draftAnnotation}
                onCropChange={(crop) => commit((state) => ({ ...state, crop: clampCrop(crop) }))}
                onStartAnnotation={handleStartAnnotation}
                onMoveAnnotation={handleMoveAnnotation}
                onFinishAnnotation={handleFinishAnnotation}
              />
            )}
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                disabled={backgroundBusy}
                onClick={() => void handlePreview()}
              >
                {previewing ? (
                  <Pencil aria-hidden className="h-3.5 w-3.5" />
                ) : (
                  <Eye aria-hidden className="h-3.5 w-3.5" />
                )}
                <>{previewing ? messages.backToEdit : messages.preview}</>
              </Button>

              <span className="inline-flex items-center gap-1 text-xs text-text-subtle">
                <History aria-hidden className="h-3.5 w-3.5" />

                <span>{`${history.past.length}/${history.past.length + history.future.length + 1}`}</span>
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <Tabs value={activeTab} onValueChange={handleTabChange}>
              <TabsList rows="wrap" aria-label={messages.tabsLabel}>
                <TabsTrigger value="crop">{messages.tabs.crop}</TabsTrigger>

                <TabsTrigger value="adjust">{messages.tabs.adjust}</TabsTrigger>

                <TabsTrigger value="background">{messages.tabs.background}</TabsTrigger>

                <TabsTrigger value="draw">{messages.tabs.draw}</TabsTrigger>
              </TabsList>

              <div className="rounded-xl border border-border-soft bg-surface-card p-3">
                <TabsContent value="crop" className="mt-0">
                  <ImageCropper
                    aspect={present.aspect}
                    customAspectWidth={present.customAspectWidth}
                    customAspectHeight={present.customAspectHeight}
                    crop={present.crop}
                    rotation={present.rotation}
                    flipHorizontal={present.flipHorizontal}
                    flipVertical={present.flipVertical}
                    zoom={zoom}
                    outputSize={present.outputSize}
                    onAspectChange={handleAspectChange}
                    onCustomAspectChange={handleCustomAspectChange}
                    onZoomChange={handleZoomChange}
                    onRotate={(direction) => commit((state) => rotateState(state, direction))}
                    onFlipHorizontal={() =>
                      commit((state) => ({ ...state, flipHorizontal: !state.flipHorizontal }))
                    }
                    onFlipVertical={() =>
                      commit((state) => ({ ...state, flipVertical: !state.flipVertical }))
                    }
                    onOutputSizeChange={(size: ImageEditorOutputSize) =>
                      commit((state) => ({ ...state, outputSize: size }))
                    }
                  />
                </TabsContent>

                <TabsContent value="adjust" className="mt-0">
                  <ImageAdjustmentPanel
                    adjustments={present.adjustments}
                    onChange={(adjustments) => commit((state) => ({ ...state, adjustments }))}
                    onReset={() =>
                      commit((state) => ({ ...state, adjustments: { ...DEFAULT_ADJUSTMENTS } }))
                    }
                  />
                </TabsContent>

                <TabsContent value="background" className="mt-0">
                  <BackgroundRemoval
                    removed={present.backgroundRemoved}
                    tolerance={present.backgroundTolerance}
                    busy={backgroundBusy}
                    error={backgroundError}
                    onToleranceChange={(tolerance) =>
                      commit((state) => ({ ...state, backgroundTolerance: tolerance }))
                    }
                    onApply={handleBackgroundApply}
                    onUndo={handleBackgroundUndo}
                  />
                </TabsContent>

                <TabsContent value="draw" className="mt-0">
                  <DrawingToolbar
                    tool={activeTool === "move" ? "freehand" : activeTool}
                    color={color}
                    strokeWidth={strokeWidth}
                    text={text}
                    annotationCount={present.annotations.length}
                    onToolChange={(tool) => setActiveTool(tool)}
                    onColorChange={setColor}
                    onStrokeWidthChange={setStrokeWidth}
                    onTextChange={setText}
                    onClear={() => commit((state) => ({ ...state, annotations: [] }))}
                  />
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </div>
      )}

      {actionError ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {actionError}
        </p>
      ) : null}

      <footer className="flex flex-col-reverse gap-2 border-t border-border-soft pt-3 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          className="rounded-full sm:min-w-28"
          disabled={confirming}
          onClick={onCancel}
        >
          {messages.cancel}
        </Button>

        <Button
          type="button"
          className="rounded-full sm:min-w-32"
          disabled={imageState !== "ready" || confirming || backgroundBusy}
          onClick={() => void handleConfirm()}
        >
          {confirming ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : null}
          <>{confirming ? messages.confirming : messages.confirm}</>
        </Button>
      </footer>
    </div>
  );
}
