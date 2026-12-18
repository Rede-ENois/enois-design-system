import type { ReactNode } from "react";

import type { LucideIcon } from "lucide-react";

export type PageHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  /** Ícone pequeno ao lado do título, na cor de destaque. */
  icon?: LucideIcon;
  /** Botões da página (criar, filtros rápidos). Ficam à direita no desktop e descem no celular. */
  actions?: ReactNode;
  /** Conteúdo extra dentro do mesmo cartão, abaixo do título (filtros, números). */
  children?: ReactNode;
  /**
   * O conteúdo extra sai do cartão no celular: fica só da largura do desktop para cima (`md`). Para
   * um destaque que não caberia numa coluna de celular sem espremer o que vem depois dele (a busca
   * ficava por baixo): no celular o cartão fica só com o título, e a tela põe o destaque na lista.
   */
  destaque?: boolean;
};
