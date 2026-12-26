export type MediaViewerItem = {
  id: string;
  kind: "image" | "video";
  src: string;
  width?: number | null;
  height?: number | null;
};
