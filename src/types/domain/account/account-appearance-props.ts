import type { AccountAppearanceSectionProps } from "./account-appearance-section-props.js";

/**
 * Página única de "Aparência e personalização" (issue do app: customizações em demasia e
 * configurações espalhadas): tema e cores do app, aparência do perfil, uso saudável e
 * personalização, avisos e privacidade, empilhados numa tela só. Cada seção só aparece quando
 * o app manda o conteúdo; o que não vier fica de fora, sem buraco.
 */
export type AccountAppearanceProps = AccountAppearanceSectionProps & {
  /** Destino do "Voltar": o hub de conta. */
  backHref: string;
};
