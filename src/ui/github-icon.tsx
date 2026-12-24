import type { ComponentProps } from "react";

/**
 * A marca do GitHub, desenhada aqui.
 *
 * O lucide-react tirou os icones de marca na v1 (o `Github` nao existe mais la). Como o app so
 * usa esse icone para linkar para o repositorio do projeto — uso de logo apontando para a marca,
 * que e o caso previsto pelas regras da marca — o desenho fica aqui, em um componente proprio.
 *
 * O path e o `mark-github-16` do Octicons (Primer). O desenho que estava aqui antes tinha um
 * numero colado no meio (`1.48.54A5.1`), o parser SVG cortava o path no meio e o icone saia como
 * um arco de "boca" em vez da marca — com erro no console do navegador a cada pagina que usa.
 */
export const GITHUB_ICON_PATH =
  "M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656";

export function GithubIcon({ className, ...props }: ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className={className} {...props}>
      <path d={GITHUB_ICON_PATH} />
    </svg>
  );
}
