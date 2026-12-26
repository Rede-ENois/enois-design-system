import type { ImageEditorAdjustments } from "../../types/patterns/image-editor/image-editor-adjustments.js";
import type { ImageEditorAspectPreset } from "../../types/patterns/image-editor/image-editor-aspect-preset.js";
import type { ImageEditorCropRect } from "../../types/patterns/image-editor/image-editor-crop-rect.js";
import type { ImageEditorHistory } from "../../types/patterns/image-editor/image-editor-history.js";
import type { ImageEditorImageSize } from "../../types/patterns/image-editor/image-editor-image-size.js";
import type { ImageEditorOutputSize } from "../../types/patterns/image-editor/image-editor-output-size.js";
import type { ImageEditorState } from "../../types/patterns/image-editor/image-editor-state.js";

const MAX_HISTORY = 50;
const MIN_CROP = 0.04;

export const DEFAULT_ADJUSTMENTS: ImageEditorAdjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  exposure: 0,
};

export const DEFAULT_EDITOR_STATE: ImageEditorState = {
  crop: { x: 0, y: 0, width: 1, height: 1 },
  aspect: "free",
  customAspectWidth: 4,
  customAspectHeight: 3,
  rotation: 0,
  flipHorizontal: false,
  flipVertical: false,
  adjustments: DEFAULT_ADJUSTMENTS,
  annotations: [],
  backgroundRemoved: false,
  backgroundTolerance: 25,
  outputSize: "original",
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function orientedSize(size: ImageEditorImageSize, rotation: number): ImageEditorImageSize {
  const quarter = ((Math.round(rotation / 90) % 4) + 4) % 4;
  return quarter % 2 === 1 ? { width: size.height, height: size.width } : { ...size };
}

export function aspectValueFor(
  aspect: ImageEditorAspectPreset,
  customWidth: number,
  customHeight: number,
): number | null {
  switch (aspect) {
    case "1:1":
      return 1;
    case "4:3":
      return 4 / 3;
    case "3:4":
      return 3 / 4;
    case "16:9":
      return 16 / 9;
    case "9:16":
      return 9 / 16;
    case "custom":
      return customWidth > 0 && customHeight > 0 ? customWidth / customHeight : null;
    default:
      return null;
  }
}

/** Recorte centralizado com a proporção pedida (em pixels da imagem orientada) e zoom 1..4. */
export function cropRectForAspect(
  aspectValue: number | null,
  imageWidth: number,
  imageHeight: number,
  zoom = 1,
  center: { x: number; y: number } = { x: 0.5, y: 0.5 },
): ImageEditorCropRect {
  const safeZoom = clamp(zoom, 1, 4);
  let width = 1;
  let height = 1;
  if (aspectValue !== null && imageWidth > 0 && imageHeight > 0) {
    const imageAspect = imageWidth / imageHeight;
    if (aspectValue > imageAspect) {
      width = 1;
      height = imageAspect / aspectValue;
    } else {
      height = 1;
      width = aspectValue / imageAspect;
    }
  }
  width = Math.max(MIN_CROP, width / safeZoom);
  height = Math.max(MIN_CROP, height / safeZoom);
  const cx = clamp(center.x, width / 2, 1 - width / 2);
  const cy = clamp(center.y, height / 2, 1 - height / 2);
  return clampCrop({ x: cx - width / 2, y: cy - height / 2, width, height });
}

export function clampCrop(crop: ImageEditorCropRect): ImageEditorCropRect {
  const width = clamp(crop.width, MIN_CROP, 1);
  const height = clamp(crop.height, MIN_CROP, 1);
  return {
    x: clamp(crop.x, 0, 1 - width),
    y: clamp(crop.y, 0, 1 - height),
    width,
    height,
  };
}

export function cropCenter(crop: ImageEditorCropRect): { x: number; y: number } {
  return { x: crop.x + crop.width / 2, y: crop.y + crop.height / 2 };
}

export function currentZoom(
  crop: ImageEditorCropRect,
  aspect: ImageEditorAspectPreset,
  customWidth: number,
  customHeight: number,
  imageWidth: number,
  imageHeight: number,
): number {
  const base = cropRectForAspect(
    aspectValueFor(aspect, customWidth, customHeight),
    imageWidth,
    imageHeight,
    1,
  );
  if (crop.width <= 0) return 1;
  return clamp(base.width / crop.width, 1, 4);
}

export function moveCrop(crop: ImageEditorCropRect, dx: number, dy: number): ImageEditorCropRect {
  return clampCrop({ ...crop, x: crop.x + dx, y: crop.y + dy });
}

/** Redimensiona pelo handle de canto mantendo o canto oposto fixo. */
export function resizeCropRect(
  crop: ImageEditorCropRect,
  handle: "nw" | "ne" | "sw" | "se",
  pointer: { x: number; y: number },
  aspectValue: number | null,
  imageWidth: number,
  imageHeight: number,
): ImageEditorCropRect {
  const px = clamp(pointer.x, 0, 1);
  const py = clamp(pointer.y, 0, 1);
  const left = handle === "nw" || handle === "sw";
  const top = handle === "nw" || handle === "ne";
  let anchorX = left ? crop.x + crop.width : crop.x;
  let anchorY = top ? crop.y + crop.height : crop.y;
  let width = Math.max(MIN_CROP, Math.abs(px - anchorX));
  let height = Math.max(MIN_CROP, Math.abs(py - anchorY));

  if (aspectValue !== null && imageWidth > 0 && imageHeight > 0) {
    // aspect em pixels = (width * imageWidth) / (height * imageHeight)
    const normalizedRatio = (aspectValue * imageHeight) / imageWidth;
    if (width / height > normalizedRatio) {
      height = width / normalizedRatio;
    } else {
      width = height * normalizedRatio;
    }
    // Recalcula o canto oposto se o ajuste de proporção empurrou além da borda.
    if (width > 1) {
      width = 1;
      height = width / normalizedRatio;
    }
    if (height > 1) {
      height = 1;
      width = height * normalizedRatio;
    }
  }

  let x = left ? anchorX - width : anchorX;
  let y = top ? anchorY - height : anchorY;
  // Mantém o anchor original se a proporção não pôde ser respeitada na borda.
  if (x < 0) {
    if (aspectValue !== null) width = Math.min(width, left ? anchorX : 1 - anchorX);
    x = left ? Math.max(0, anchorX - width) : anchorX;
  }
  if (y < 0) {
    if (aspectValue !== null) height = Math.min(height, top ? anchorY : 1 - anchorY);
    y = top ? Math.max(0, anchorY - height) : anchorY;
  }
  if (x + width > 1) width = 1 - x;
  if (y + height > 1) height = 1 - y;
  anchorX = x;
  anchorY = y;
  return clampCrop({ x: anchorX, y: anchorY, width, height });
}

export function filterString(adjustments: ImageEditorAdjustments): string {
  const brightness = clamp(100 + adjustments.brightness + adjustments.exposure, 0, 300);
  const contrast = clamp(100 + adjustments.contrast, 0, 300);
  const saturation = clamp(100 + adjustments.saturation, 0, 300);
  return `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
}

export function outputDimensions(
  orientedWidth: number,
  orientedHeight: number,
  crop: ImageEditorCropRect,
  outputSize: ImageEditorOutputSize,
): { width: number; height: number } {
  const cropWidth = Math.max(1, Math.round(orientedWidth * clamp(crop.width, MIN_CROP, 1)));
  const cropHeight = Math.max(1, Math.round(orientedHeight * clamp(crop.height, MIN_CROP, 1)));
  const maxSide = outputSize === "original" ? null : Number(outputSize);
  if (!maxSide) return { width: cropWidth, height: cropHeight };
  const longest = Math.max(cropWidth, cropHeight);
  const scale = Math.min(1, maxSide / longest);
  return {
    width: Math.max(1, Math.round(cropWidth * scale)),
    height: Math.max(1, Math.round(cropHeight * scale)),
  };
}

export function sourcePrefersPng(mimeType: string | undefined): boolean {
  if (!mimeType) return false;
  const normalized = mimeType.toLowerCase();
  return (
    normalized === "image/png" ||
    normalized === "image/webp" ||
    normalized === "image/gif" ||
    normalized === "image/avif"
  );
}

export function createHistory(
  present: ImageEditorState = DEFAULT_EDITOR_STATE,
): ImageEditorHistory {
  return { past: [], present, future: [] };
}

export function commitHistory(
  history: ImageEditorHistory,
  next: ImageEditorState,
): ImageEditorHistory {
  if (next === history.present) return history;
  return {
    past: [...history.past.slice(-(MAX_HISTORY - 1)), history.present],
    present: next,
    future: [],
  };
}

export function undoHistory(history: ImageEditorHistory): ImageEditorHistory {
  const previous = history.past[history.past.length - 1];
  if (!previous) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redoHistory(history: ImageEditorHistory): ImageEditorHistory {
  const next = history.future[0];
  if (!next) return history;
  return {
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(1),
  };
}

export function rotateState(
  state: ImageEditorState,
  direction: "left" | "right",
): ImageEditorState {
  const delta = direction === "right" ? 90 : -90;
  const rotation = (((state.rotation + delta) % 360) + 360) % 360;
  const nextRotation = rotation as ImageEditorState["rotation"];
  // A rotação troca os eixos: o recorte normalizado acompanha o giro da imagem.
  const crop =
    nextRotation % 180 === state.rotation % 180
      ? state.crop
      : clampCrop({
          x: 1 - state.crop.y - state.crop.height,
          y: state.crop.x,
          width: state.crop.height,
          height: state.crop.width,
        });
  return { ...state, rotation: nextRotation, crop };
}
