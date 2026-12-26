import type { ExportEditedImageOptions } from "../../types/lib/image-editor/export-edited-image-options.js";
import type { ImageEditorAnnotation } from "../../types/patterns/image-editor/image-editor-annotation.js";
import type { ImageEditorImageSize } from "../../types/patterns/image-editor/image-editor-image-size.js";
import type { ImageEditorState } from "../../types/patterns/image-editor/image-editor-state.js";

import { clamp, filterString, orientedSize, outputDimensions } from "./editor-state.js";
import { removeBackgroundFromImage, removeBackgroundPixels } from "./remove-background.js";

const JPEG_QUALITY = 0.9;

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Imagem não pôde ser carregada"));
    image.src = src;
  });
}

function drawAnnotation(
  context: CanvasRenderingContext2D,
  annotation: ImageEditorAnnotation,
  width: number,
  height: number,
): void {
  const minSide = Math.min(width, height);
  const lineWidth = Math.max(1, annotation.strokeWidth * minSide);
  context.save();
  context.strokeStyle = annotation.color;
  context.fillStyle = annotation.color;
  context.lineWidth = lineWidth;
  context.lineCap = "round";
  context.lineJoin = "round";
  const points = annotation.points.map((point) => ({ x: point.x * width, y: point.y * height }));
  if (annotation.tool === "freehand") {
    if (points.length > 0) {
      context.beginPath();
      context.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) context.lineTo(points[i].x, points[i].y);
      if (points.length === 1) context.lineTo(points[0].x + 0.1, points[0].y + 0.1);
      context.stroke();
    }
  } else if (annotation.tool === "line" || annotation.tool === "arrow") {
    const start = points[0];
    const end = points[1] ?? points[0];
    if (start && end) {
      context.beginPath();
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
      context.stroke();
      if (annotation.tool === "arrow") {
        const angle = Math.atan2(end.y - start.y, end.x - start.x);
        const head = Math.max(lineWidth * 3, 10);
        context.beginPath();
        context.moveTo(end.x, end.y);
        context.lineTo(
          end.x - head * Math.cos(angle - Math.PI / 6),
          end.y - head * Math.sin(angle - Math.PI / 6),
        );
        context.moveTo(end.x, end.y);
        context.lineTo(
          end.x - head * Math.cos(angle + Math.PI / 6),
          end.y - head * Math.sin(angle + Math.PI / 6),
        );
        context.stroke();
      }
    }
  } else if (annotation.tool === "rectangle") {
    const start = points[0];
    const end = points[1] ?? points[0];
    if (start && end) {
      context.strokeRect(
        Math.min(start.x, end.x),
        Math.min(start.y, end.y),
        Math.abs(end.x - start.x),
        Math.abs(end.y - start.y),
      );
    }
  } else if (annotation.tool === "ellipse") {
    const start = points[0];
    const end = points[1] ?? points[0];
    if (start && end) {
      const rx = Math.abs(end.x - start.x) / 2;
      const ry = Math.abs(end.y - start.y) / 2;
      if (rx > 0 && ry > 0 && typeof context.ellipse === "function") {
        context.beginPath();
        context.ellipse((start.x + end.x) / 2, (start.y + end.y) / 2, rx, ry, 0, 0, Math.PI * 2);
        context.stroke();
      }
    }
  } else if (annotation.tool === "text" && annotation.text) {
    const point = points[0] ?? { x: 0, y: 0 };
    const fontSize = Math.max(14, lineWidth * 4);
    context.font = `600 ${fontSize}px sans-serif`;
    context.textBaseline = "top";
    context.fillText(annotation.text, point.x, point.y);
  }
  context.restore();
}

/** Desenha o resultado final (orientação, recorte, ajustes e anotações) em um canvas. */
export function renderEditedCanvas(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  state: ImageEditorState,
  doc: Document = document,
  sourceAlreadyMatted = false,
): HTMLCanvasElement {
  const oriented = orientedSize({ width: sourceWidth, height: sourceHeight }, state.rotation);
  const base = doc.createElement("canvas");
  base.width = Math.max(1, oriented.width);
  base.height = Math.max(1, oriented.height);
  const baseContext = base.getContext("2d");
  if (!baseContext) throw new Error("Canvas indisponível");
  baseContext.save();
  baseContext.translate(base.width / 2, base.height / 2);
  baseContext.rotate((state.rotation * Math.PI) / 180);
  baseContext.scale(state.flipHorizontal ? -1 : 1, state.flipVertical ? -1 : 1);
  baseContext.drawImage(source, -sourceWidth / 2, -sourceHeight / 2, sourceWidth, sourceHeight);
  baseContext.restore();

  if (state.backgroundRemoved && !sourceAlreadyMatted) {
    const context = base.getContext("2d");
    if (context) {
      const pixels = context.getImageData(0, 0, base.width, base.height);
      const result = removeBackgroundPixels(
        pixels.data,
        base.width,
        base.height,
        state.backgroundTolerance,
      );
      pixels.data.set(result.data);
      context.putImageData(pixels, 0, 0);
    }
  }

  const cropX = Math.round(clamp(state.crop.x, 0, 1) * base.width);
  const cropY = Math.round(clamp(state.crop.y, 0, 1) * base.height);
  const cropWidth = Math.max(1, Math.round(clamp(state.crop.width, 0, 1) * base.width));
  const cropHeight = Math.max(1, Math.round(clamp(state.crop.height, 0, 1) * base.height));
  const target = outputDimensions(base.width, base.height, state.crop, state.outputSize);
  const output = doc.createElement("canvas");
  output.width = target.width;
  output.height = target.height;
  const context = output.getContext("2d");
  if (!context) throw new Error("Canvas indisponível");
  const filter = filterString(state.adjustments);
  if ("filter" in context) context.filter = filter;
  context.drawImage(base, cropX, cropY, cropWidth, cropHeight, 0, 0, target.width, target.height);
  if ("filter" in context) context.filter = "none";
  for (const annotation of state.annotations) {
    drawAnnotation(context, annotation, target.width, target.height);
  }
  return output;
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Falha ao gerar imagem"))),
      type,
      quality,
    );
  });
}

export async function exportEditedImage(
  imageSrc: string,
  state: ImageEditorState,
  options: ExportEditedImageOptions = {},
): Promise<Blob> {
  const doc = options.doc ?? document;
  const useMatted = Boolean(state.backgroundRemoved && options.mattedSrc);
  const image = await loadImageElement(useMatted ? options.mattedSrc! : imageSrc);
  const canvas = renderEditedCanvas(
    image,
    image.naturalWidth || image.width,
    image.naturalHeight || image.height,
    state,
    doc,
    useMatted,
  );
  const preserveAlpha =
    state.backgroundRemoved ||
    ["image/png", "image/webp", "image/gif", "image/avif"].includes(
      (options.sourceMimeType ?? "").toLowerCase(),
    );
  return canvasToBlob(
    canvas,
    preserveAlpha ? "image/png" : "image/jpeg",
    preserveAlpha ? undefined : JPEG_QUALITY,
  );
}

export async function removeBackgroundPreview(
  imageSrc: string,
  size: ImageEditorImageSize,
  tolerance: number,
  doc: Document = document,
): Promise<{ canvas: HTMLCanvasElement; dataUrl: string }> {
  const image = await loadImageElement(imageSrc);
  const canvas = removeBackgroundFromImage(image, size.width, size.height, tolerance, doc);
  return { canvas, dataUrl: canvas.toDataURL("image/png") };
}
