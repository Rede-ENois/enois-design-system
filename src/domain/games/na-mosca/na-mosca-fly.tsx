import type { NaMoscaFlySpriteProps } from "../../../types/domain/games/na-mosca-fly-sprite-props.js";

/** Desenho do bicho (mosca, mosca de ouro ou vespa) em SVG; as asas animam por CSS. */
export function NaMoscaFlySprite({ kind }: NaMoscaFlySpriteProps) {
  const bodyTone =
    kind === "gold"
      ? "text-amber-400"
      : kind === "wasp"
        ? "text-amber-500"
        : "text-zinc-700 dark:text-zinc-200";
  const wingTone =
    kind === "gold"
      ? "fill-amber-100/80 stroke-amber-300/70"
      : "fill-sky-100/80 stroke-sky-300/70 dark:fill-sky-200/30 dark:stroke-sky-200/40";

  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
      className={`na-mosca-fly-sprite h-full w-full drop-shadow-md ${bodyTone}`}
    >
      <g className="na-mosca-wing-left">
        <ellipse
          cx="30"
          cy="36"
          rx="19"
          ry="9"
          transform="rotate(-28 30 36)"
          className={wingTone}
          strokeWidth="1.5"
        />
      </g>

      <g className="na-mosca-wing-right">
        <ellipse
          cx="70"
          cy="36"
          rx="19"
          ry="9"
          transform="rotate(28 70 36)"
          className={wingTone}
          strokeWidth="1.5"
        />
      </g>

      {kind === "wasp" ? (
        <>
          <polygon points="50,97 44,82 56,82" className="fill-zinc-800 dark:fill-zinc-300" />
          <ellipse cx="50" cy="58" rx="15" ry="24" fill="currentColor" />
          <path
            d="M37 48 Q50 55 63 48"
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
            className="stroke-zinc-800/80 dark:stroke-zinc-900/80"
          />
          <path
            d="M36 59 Q50 66 64 59"
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
            className="stroke-zinc-800/80 dark:stroke-zinc-900/80"
          />
          <path
            d="M39 70 Q50 76 61 70"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            className="stroke-zinc-800/80 dark:stroke-zinc-900/80"
          />
          <circle cx="50" cy="31" r="11" fill="currentColor" />
          <circle cx="45" cy="28" r="4.6" className="fill-white" />
          <circle cx="55" cy="28" r="4.6" className="fill-white" />
          <circle cx="44.6" cy="28.4" r="2" className="fill-zinc-950" />
          <circle cx="55.4" cy="28.4" r="2" className="fill-zinc-950" />
          <path
            d="M44 19 L40 11 M56 19 L60 11"
            strokeWidth="2.4"
            strokeLinecap="round"
            stroke="currentColor"
          />
        </>
      ) : (
        <>
          <ellipse cx="50" cy="57" rx="17" ry="22" fill="currentColor" />
          {kind === "gold" ? (
            <>
              <path
                d="M50 8 L53 15 L61 16 L55 21 L57 28 L50 24 L43 28 L45 21 L39 16 L47 15 Z"
                className="fill-amber-300"
              />
              <path
                d="M24 24 L26 28 L30 30 L26 32 L24 36 L22 32 L18 30 L22 28 Z"
                className="fill-amber-200"
              />
              <path
                d="M77 58 L79 62 L83 64 L79 66 L77 70 L75 66 L71 64 L75 62 Z"
                className="fill-amber-200"
              />
            </>
          ) : null}
          <circle cx="50" cy="33" r="13" fill="currentColor" />
          <circle cx="44.5" cy="30" r="5.2" className="fill-white" />
          <circle cx="55.5" cy="30" r="5.2" className="fill-white" />
          <circle cx="44" cy="30.6" r="2.3" className="fill-zinc-950" />
          <circle cx="56" cy="30.6" r="2.3" className="fill-zinc-950" />
          <path
            d="M39 58 L29 52 M40 66 L29 68 M61 58 L71 52 M60 66 L71 68"
            fill="none"
            strokeWidth="2.2"
            strokeLinecap="round"
            stroke="currentColor"
          />
        </>
      )}
    </svg>
  );
}
