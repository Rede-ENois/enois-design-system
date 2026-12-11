import { cn } from "../../lib/utils.js";
import type { NameSwatchProps } from "../../types/domain/name/name-swatch-props.js";

/** Amostra redonda de uma cor da paleta do nome do perfil. */
export function NameSwatch({ color, label, pressed, onSelect }: NameSwatchProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={() => onSelect(color)}
      className={cn(
        "profile-name-swatch h-8 w-8 rounded-full border-2 transition",
        pressed
          ? "border-text-strong ring-2 ring-primary ring-offset-2 ring-offset-surface-card"
          : "border-transparent",
      )}
      style={{ "--profile-name-swatch": color }}
    />
  );
}
