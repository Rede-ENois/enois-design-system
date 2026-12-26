import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from "react";

import {
  aspectValueFor,
  filterString,
  moveCrop,
  orientedSize,
  resizeCropRect,
} from "../../lib/image-editor/editor-state.js";
import { cn } from "../../lib/utils.js";
import type { ImageCanvasProps } from "../../types/patterns/image-editor/image-canvas-props.js";
import type { ImageEditorAnnotation } from "../../types/patterns/image-editor/image-editor-annotation.js";
import type { ImageEditorCropRect } from "../../types/patterns/image-editor/image-editor-crop-rect.js";

const VB = 1000;

function pointInElement(event: PointerEvent<Element>, element: Element): { x: number; y: number } {
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return { x: 0.5, y: 0.5 };
  return {
    x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
    y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
  };
}

function arrowHead(end: { x: number; y: number }, start: { x: number; y: number }, size: number) {
  const angle = Math.atan2(end.y - start.y, end.x - start.x);
  const a = {
    x: end.x - size * Math.cos(angle - Math.PI / 6),
    y: end.y - size * Math.sin(angle - Math.PI / 6),
  };
  const b = {
    x: end.x - size * Math.cos(angle + Math.PI / 6),
    y: end.y - size * Math.sin(angle + Math.PI / 6),
  };
  return `${end.x},${end.y} ${a.x},${a.y} ${b.x},${b.y}`;
}

function AnnotationShape({ annotation }: { annotation: ImageEditorAnnotation }) {
  const points = annotation.points.map((point) => ({ x: point.x * VB, y: point.y * VB }));
  const strokeWidth = Math.max(2, annotation.strokeWidth * VB);
  const common = {
    stroke: annotation.color,
    strokeWidth,
    fill: "none",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  if (annotation.tool === "freehand") {
    if (points.length === 0) return null;
    const d = points
      .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
      .join(" ");
    return <path d={d} {...common} />;
  }
  if (annotation.tool === "line" || annotation.tool === "arrow") {
    const start = points[0];
    const end = points[1] ?? points[0];
    if (!start || !end) return null;
    return (
      <g>
        <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} {...common} />
        {annotation.tool === "arrow" ? (
          <polygon
            points={arrowHead(end, start, Math.max(18, strokeWidth * 3))}
            fill={annotation.color}
          />
        ) : null}
      </g>
    );
  }
  if (annotation.tool === "rectangle") {
    const start = points[0];
    const end = points[1] ?? points[0];
    if (!start || !end) return null;
    return (
      <rect
        x={Math.min(start.x, end.x)}
        y={Math.min(start.y, end.y)}
        width={Math.abs(end.x - start.x)}
        height={Math.abs(end.y - start.y)}
        {...common}
      />
    );
  }
  if (annotation.tool === "ellipse") {
    const start = points[0];
    const end = points[1] ?? points[0];
    if (!start || !end) return null;
    return (
      <ellipse
        cx={(start.x + end.x) / 2}
        cy={(start.y + end.y) / 2}
        rx={Math.abs(end.x - start.x) / 2}
        ry={Math.abs(end.y - start.y) / 2}
        {...common}
      />
    );
  }
  const point = points[0];
  if (!point || !annotation.text) return null;
  return (
    <text
      x={point.x}
      y={point.y}
      fill={annotation.color}
      fontSize={Math.max(28, strokeWidth * 4)}
      fontWeight={600}
      dominantBaseline="hanging"
      textAnchor="start"
    >
      {annotation.text}
    </text>
  );
}

export function ImageCanvas({
  imageSrc,
  imageSize,
  state,
  activeTool,
  color: _color,
  strokeWidth: _strokeWidth,
  text: _text,
  draftAnnotation,
  onCropChange,
  onStartAnnotation,
  onMoveAnnotation,
  onFinishAnnotation,
  className,
}: ImageCanvasProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const annotationRef = useRef<SVGSVGElement>(null);
  const drawRef = useRef<
    | { kind: "move"; startX: number; startY: number; crop: ImageEditorCropRect }
    | {
        kind: "resize";
        handle: "nw" | "ne" | "sw" | "se";
        crop: ImageEditorCropRect;
      }
    | null
  >(null);
  const drawingRef = useRef(false);
  const [limitHeight, setLimitHeight] = useState(0);

  useEffect(() => {
    const update = () => setLimitHeight(window.innerHeight * 0.52);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const oriented = orientedSize(imageSize, state.rotation);
  const ratio = oriented.width / Math.max(1, oriented.height);
  const aspect = aspectValueFor(state.aspect, state.customAspectWidth, state.customAspectHeight);
  const annotations = draftAnnotation ? [...state.annotations, draftAnnotation] : state.annotations;

  const handleStagePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (activeTool !== "move") return;
    const point = pointInElement(event, event.currentTarget);
    drawRef.current = {
      kind: "move",
      startX: point.x,
      startY: point.y,
      crop: state.crop,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handleStagePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = drawRef.current;
    if (!drag) return;
    const point = pointInElement(event, event.currentTarget);
    if (drag.kind === "move") {
      onCropChange(moveCrop(drag.crop, point.x - drag.startX, point.y - drag.startY));
    } else {
      onCropChange(
        resizeCropRect(drag.crop, drag.handle, point, aspect, oriented.width, oriented.height),
      );
    }
  };

  const endDrag = () => {
    drawRef.current = null;
  };

  const startHandle = (event: PointerEvent<SVGRectElement>, handle: "nw" | "ne" | "sw" | "se") => {
    event.stopPropagation();
    drawRef.current = { kind: "resize", handle, crop: state.crop };
    event.currentTarget.ownerSVGElement?.setPointerCapture?.(event.pointerId);
  };

  const handleAnnotationDown = (event: PointerEvent<SVGSVGElement>) => {
    if (activeTool === "move") return;
    event.stopPropagation();
    const point = pointInElement(event, event.currentTarget);
    drawingRef.current = activeTool !== "text";
    onStartAnnotation(point);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handleAnnotationMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!drawingRef.current) return;
    onMoveAnnotation(pointInElement(event, event.currentTarget));
  };

  const handleAnnotationUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    onFinishAnnotation();
  };

  const crop = state.crop;
  const x = crop.x * VB;
  const y = crop.y * VB;
  const w = crop.width * VB;
  const h = crop.height * VB;
  const handleSize = 14;

  return (
    <div className={cn("flex justify-center rounded-xl bg-surface-1 p-2", className)}>
      <div
        ref={stageRef}
        data-testid="image-editor-stage"
        className="relative aspect-[var(--stage-aspect)] w-full max-w-[var(--stage-max-w)] touch-none select-none overflow-hidden rounded-lg bg-muted"
        style={{
          "--stage-aspect": `${oriented.width} / ${oriented.height}`,
          "--stage-max-w": limitHeight > 0 ? `${Math.round(limitHeight * ratio)}px` : "100%",
          "--img-w": `${(imageSize.width / Math.max(1, oriented.width)) * 100}%`,
          "--img-h": `${(imageSize.height / Math.max(1, oriented.height)) * 100}%`,
          "--img-rotate": `${state.rotation}deg`,
          "--img-flip-x": state.flipHorizontal ? "-1" : "1",
          "--img-flip-y": state.flipVertical ? "-1" : "1",
          "--img-filter": filterString(state.adjustments),
          "--crop-left": `${state.crop.x * 100}%`,
          "--crop-top": `${state.crop.y * 100}%`,
          "--crop-width": `${state.crop.width * 100}%`,
          "--crop-height": `${state.crop.height * 100}%`,
        }}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
      >
        <img
          src={imageSrc}
          alt=""
          draggable={false}
          className="pointer-events-none absolute left-1/2 top-1/2 h-[var(--img-h)] w-[var(--img-w)] max-w-none select-none [filter:var(--img-filter)] [transform:translate(-50%,-50%)_rotate(var(--img-rotate))_scaleX(var(--img-flip-x))_scaleY(var(--img-flip-y))]"
        />

        {activeTool === "move" ? (
          <svg
            aria-hidden
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
          >
            <path
              d={`M 0 0 H 1000 V 1000 H 0 Z M ${x} ${y} H ${x + w} V ${y + h} H ${x} Z`}
              fillRule="evenodd"
              className="fill-background/70"
            />
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              className="fill-none stroke-primary"
              strokeWidth={4}
            />
            {(
              [
                ["nw", x, y],
                ["ne", x + w, y],
                ["sw", x, y + h],
                ["se", x + w, y + h],
              ] as const
            ).map(([handle, hx, hy]) => (
              <rect
                key={handle}
                x={hx - handleSize / 2}
                y={hy - handleSize / 2}
                width={handleSize}
                height={handleSize}
                rx={3}
                className="cursor-pointer fill-primary stroke-background"
                strokeWidth={2}
                onPointerDown={(event) => startHandle(event, handle)}
              />
            ))}
          </svg>
        ) : null}

        <div className="absolute left-[var(--crop-left)] top-[var(--crop-top)] h-[var(--crop-height)] w-[var(--crop-width)]">
          <svg
            ref={annotationRef}
            aria-hidden
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            className={cn(
              "h-full w-full touch-none",
              activeTool === "move"
                ? "pointer-events-none"
                : "cursor-crosshair pointer-events-auto",
            )}
            onPointerDown={handleAnnotationDown}
            onPointerMove={handleAnnotationMove}
            onPointerUp={handleAnnotationUp}
            onPointerCancel={handleAnnotationUp}
          >
            {annotations.map((annotation) => (
              <AnnotationShape key={annotation.id} annotation={annotation} />
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}
