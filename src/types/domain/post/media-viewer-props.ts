import type { ReactElement } from "react";

import type { MediaViewerItem } from "./media-viewer-item.js";
import type { MediaViewerLabels } from "./media-viewer-labels.js";

export type MediaViewerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: MediaViewerItem[];
  initialIndex?: number;
  initialVideoTime?: number;
  initialMuted?: boolean;
  labels?: Partial<MediaViewerLabels>;
  onVideoTime?: (itemId: string, time: number) => void;
  /** Gatilho opcional (ex.: a miniatura que abre o visualizador). */
  trigger?: ReactElement;
};
