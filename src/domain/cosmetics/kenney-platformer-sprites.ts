// Kenney (CC0 1.0) Platformer Characters used by Crônicas de Énóis, see
// `src/assets/kenney-platformer/LICENSE.md`. `new URL(..., import.meta.url)` keeps the module
// loadable by plain Node (SSR, tests).
export const KENNEY_PLATFORMER_SPRITES = {
  "pc-adventurer-action": new URL(
    "../../assets/kenney-platformer/pc-adventurer-action.webp",
    import.meta.url,
  ).href,
  "pc-adventurer-idle": new URL(
    "../../assets/kenney-platformer/pc-adventurer-idle.webp",
    import.meta.url,
  ).href,
  "pc-female-action": new URL(
    "../../assets/kenney-platformer/pc-female-action.webp",
    import.meta.url,
  ).href,
  "pc-female-idle": new URL("../../assets/kenney-platformer/pc-female-idle.webp", import.meta.url)
    .href,
  "pc-soldier-action": new URL(
    "../../assets/kenney-platformer/pc-soldier-action.webp",
    import.meta.url,
  ).href,
  "pc-soldier-idle": new URL("../../assets/kenney-platformer/pc-soldier-idle.webp", import.meta.url)
    .href,
} as const;
