import type { ReactNode } from "react";

import type { PortfolioShareStatus } from "../portfolio-explore/portfolio-share-status.js";
import type { ProfileHtmlFrameProps } from "../profile/profile-html-frame-props.js";

import type { PortfolioAuthor } from "./portfolio-author.js";
import type { PortfolioBlock } from "./portfolio-block.js";

export type PortfolioShowcaseProps = {
  author: PortfolioAuthor;
  /** URL do perfil de quem assina. */
  profileHref: string;
  /** A página em HTML/CSS; nula quando o autor só publicou peças. */
  html: string | null;
  blocks: PortfolioBlock[];
  publishedAt: string | null;
  /** Desenha a página no quadro isolado do app (tema e modo lite moram lá). */
  renderHtmlFrame: (props: ProfileHtmlFrameProps) => ReactNode;
  /**
   * Imprimir a vitrine (e salvar em PDF pelo próprio navegador). Sem o gesto, a ação não aparece:
   * quem embute a vitrine decide se o visitante pode levar uma cópia.
   */
  onPrint?: () => void;
  /** Compartilhar a vitrine pelo endereço da página; sem o gesto, o botão não aparece. */
  onShare?: () => void;
  /** O resultado da última tentativa de compartilhar, dito em voz alta ao lado do botão. */
  shareStatus?: PortfolioShareStatus;
  /** Sem nada publicado: a última versão saiu do ar. */
  unavailable?: boolean;
};
