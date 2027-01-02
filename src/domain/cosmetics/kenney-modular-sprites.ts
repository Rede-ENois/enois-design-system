// Kenney (CC0 1.0) Modular Characters assembled for Taverna Idle, see
// `src/assets/kenney-modular/LICENSE.md`. `new URL(..., import.meta.url)` keeps the module
// loadable by plain Node (SSR, tests).
export const KENNEY_MODULAR_SPRITES = {
  "mod-bard": new URL("../../assets/kenney-modular/mod-bard.webp", import.meta.url).href,
  "mod-cook": new URL("../../assets/kenney-modular/mod-cook.webp", import.meta.url).href,
  "mod-keeper": new URL("../../assets/kenney-modular/mod-keeper.webp", import.meta.url).href,
  "mod-patron-1": new URL("../../assets/kenney-modular/mod-patron-1.webp", import.meta.url).href,
  "mod-patron-2": new URL("../../assets/kenney-modular/mod-patron-2.webp", import.meta.url).href,
  "mod-patron-3": new URL("../../assets/kenney-modular/mod-patron-3.webp", import.meta.url).href,
  "mod-waiter": new URL("../../assets/kenney-modular/mod-waiter.webp", import.meta.url).href,
} as const;
