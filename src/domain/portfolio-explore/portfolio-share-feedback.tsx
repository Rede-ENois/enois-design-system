import { useMessages } from "../../messages/messages-context.js";
import type { PortfolioShareStatus } from "../../types/domain/portfolio-explore/portfolio-share-status.js";

/**
 * O resultado do último compartilhar, numa linha educada para leitores de tela. Sem tentativa
 * ainda, a linha não ocupa espaço; depois dela, fica no lugar para a próxima mensagem ser lida.
 */
export function PortfolioShareFeedback({ status }: { status?: PortfolioShareStatus }) {
  const messages = useMessages().portfolioExplore;

  if (!status || status === "idle") {
    return null;
  }

  return (
    <p aria-live="polite" className="text-xs font-normal text-text-subtle">
      {messages.shareStatus[status]}
    </p>
  );
}
