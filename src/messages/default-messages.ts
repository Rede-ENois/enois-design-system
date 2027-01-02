import type { Messages } from "../types/messages/messages.js";

import { accountMessages } from "./defaults/account.js";
import { anzolMessages } from "./defaults/anzol.js";
import { appearanceMessages } from "./defaults/appearance.js";
import { authMessages } from "./defaults/auth.js";
import { avatarMessages } from "./defaults/avatar.js";
import { balancaMessages } from "./defaults/balanca.js";
import { blogDraftsMessages } from "./defaults/blog-drafts.js";
import { blogMessages } from "./defaults/blog.js";
import { calendarMessages } from "./defaults/calendar.js";
import { callsMessages } from "./defaults/calls.js";
import { cestaMessages } from "./defaults/cesta.js";
import { circuitoMessages } from "./defaults/circuito.js";
import { colagemMessages } from "./defaults/colagem.js";
import { colecoesMessages } from "./defaults/colecoes.js";
import { communitiesMessages } from "./defaults/communities.js";
import { communityProjectsMessages } from "./defaults/community-projects.js";
import { companiesMessages } from "./defaults/companies.js";
import { confessionarioMessages } from "./defaults/confessionario.js";
import { conversationsMessages } from "./defaults/conversations.js";
import { cosmeticsMessages } from "./defaults/cosmetics.js";
import { cronicasMessages } from "./defaults/cronicas.js";
import { desabafosMessages } from "./defaults/desabafos.js";
import { desafiosMessages } from "./defaults/desafios.js";
import { desviaMessages } from "./defaults/desvia.js";
import { developersMessages } from "./defaults/developers.js";
import { diarioMessages } from "./defaults/diario.js";
import { doacoesMessages } from "./defaults/doacoes.js";
import { ecoMessages } from "./defaults/eco.js";
import { editorMessages } from "./defaults/editor.js";
import { emotesMessages } from "./defaults/emotes.js";
import { empilhaMessages } from "./defaults/empilha.js";
import { enquetesMessages } from "./defaults/enquetes.js";
import { eventsMessages } from "./defaults/events.js";
import { experienciasFichaMessages } from "./defaults/experiencias-ficha.js";
import { experienciasHubMessages } from "./defaults/experiencias-hub.js";
import { experienciasLojaMessages } from "./defaults/experiencias-loja.js";
import { experienciasPerfilMessages } from "./defaults/experiencias-perfil.js";
import { experienciasRankingMessages } from "./defaults/experiencias-ranking.js";
import { forgotPasswordMessages } from "./defaults/forgot-password.js";
import { fortalezaMessages } from "./defaults/fortaleza.js";
import { gamesMessages } from "./defaults/games.js";
import { gatosMessages } from "./defaults/gatos.js";
import { groupAdminMessages } from "./defaults/group-admin.js";
import { jobsMessages } from "./defaults/jobs.js";
import { labirintoMessages } from "./defaults/labirinto.js";
import { legalMessages } from "./defaults/legal.js";
import { marketplaceMessages } from "./defaults/marketplace.js";
import { minaMessages } from "./defaults/mina.js";
import { moderationMessages } from "./defaults/moderation.js";
import { moderatorWorkspaceMessages } from "./defaults/moderator-workspace.js";
import { muraisMessages } from "./defaults/murais.js";
import { naMoscaMessages } from "./defaults/na-mosca.js";
import { networkMessages } from "./defaults/network.js";
import { noticesMessages } from "./defaults/notices.js";
import { notificationsMessages } from "./defaults/notifications.js";
import { onboardingMessages } from "./defaults/onboarding.js";
import { paporetoMessages } from "./defaults/paporeto.js";
import { paresMessages } from "./defaults/pares.js";
import { patternsMessages } from "./defaults/patterns.js";
import { pescariaMessages } from "./defaults/pescaria.js";
import { portfolioExploreMessages } from "./defaults/portfolio-explore.js";
import { portfolioMessages } from "./defaults/portfolio.js";
import { postDestinosMessages } from "./defaults/post-destinos.js";
import { postMessages } from "./defaults/post.js";
import { profilePortfolioLinkMessages } from "./defaults/profile-portfolio-link.js";
import { profileMessages } from "./defaults/profile.js";
import { pulaMessages } from "./defaults/pula.js";
import { pwaMessages } from "./defaults/pwa.js";
import { quebraCabecaMessages } from "./defaults/quebra-cabeca.js";
import { releaseNotesMessages } from "./defaults/release-notes.js";
import { reportsMessages } from "./defaults/reports.js";
import { ritmoMessages } from "./defaults/ritmo.js";
import { roleplayMessages } from "./defaults/roleplay.js";
import { sanctionsMessages } from "./defaults/sanctions.js";
import { searchMessages } from "./defaults/search.js";
import { securityMessages } from "./defaults/security.js";
import { shellMessages } from "./defaults/shell.js";
import { streakMessages } from "./defaults/streak.js";
import { studyPairProposalsMessages } from "./defaults/study-pair-proposals.js";
import { studyPairsMessages } from "./defaults/study-pairs.js";
import { supportUsMessages } from "./defaults/support-us.js";
import { supportMessages } from "./defaults/support.js";
import { talentBankMessages } from "./defaults/talent-bank.js";
import { tavernaMessages } from "./defaults/taverna.js";
import { termometroMessages } from "./defaults/termometro.js";
import { tracoMessages } from "./defaults/traco.js";
import { uiMessages } from "./defaults/ui.js";
import { walletEconomyMessages } from "./defaults/wallet-economy.js";
import { walletMessages } from "./defaults/wallet.js";
import { wellbeingMessages } from "./defaults/wellbeing.js";
import { whatsNewMessages } from "./defaults/whats-new.js";
import { wrappedMessages } from "./defaults/wrapped.js";

export const defaultMessages: Messages = {
  ...sanctionsMessages,
  ...uiMessages,
  ...avatarMessages,
  ...doacoesMessages,
  ...communitiesMessages,
  ...communityProjectsMessages,
  ...patternsMessages,
  ...shellMessages,
  ...authMessages,
  ...legalMessages,
  ...accountMessages,
  ...notificationsMessages,
  ...searchMessages,
  ...supportUsMessages,
  ...pwaMessages,
  ...wellbeingMessages,
  ...editorMessages,
  ...emotesMessages,
  ...postMessages,
  ...postDestinosMessages,
  ...gamesMessages,
  ...appearanceMessages,
  ...walletMessages,
  ...walletEconomyMessages,
  ...securityMessages,
  ...profileMessages,
  ...developersMessages,
  ...supportMessages,
  ...conversationsMessages,
  ...groupAdminMessages,
  ...marketplaceMessages,
  ...minaMessages,
  ...blogDraftsMessages,
  ...blogMessages,
  ...jobsMessages,
  ...moderationMessages,
  ...moderatorWorkspaceMessages,
  ...cosmeticsMessages,
  ...onboardingMessages,
  ...streakMessages,
  ...eventsMessages,
  ...studyPairsMessages,
  ...studyPairProposalsMessages,
  ...networkMessages,
  ...noticesMessages,
  ...companiesMessages,
  ...whatsNewMessages,
  ...releaseNotesMessages,
  ...reportsMessages,
  ...calendarMessages,
  ...callsMessages,
  ...roleplayMessages,
  ...colagemMessages,
  ...muraisMessages,
  ...colecoesMessages,
  ...enquetesMessages,
  ...diarioMessages,
  ...desabafosMessages,
  ...confessionarioMessages,
  ...termometroMessages,
  ...wrappedMessages,
  ...talentBankMessages,
  ...desafiosMessages,
  ...paporetoMessages,
  ...profilePortfolioLinkMessages,
  ...portfolioExploreMessages,
  ...portfolioMessages,
  ...forgotPasswordMessages,
  ...naMoscaMessages,
  ...ecoMessages,
  ...experienciasFichaMessages,
  ...experienciasLojaMessages,
  ...experienciasHubMessages,
  ...experienciasPerfilMessages,
  ...experienciasRankingMessages,
  ...empilhaMessages,
  ...ritmoMessages,
  ...anzolMessages,
  ...desviaMessages,
  ...labirintoMessages,
  ...circuitoMessages,
  ...cestaMessages,
  ...pulaMessages,
  ...balancaMessages,
  ...tracoMessages,
  ...quebraCabecaMessages,
  ...paresMessages,
  ...gatosMessages,
  ...tavernaMessages,
  ...cronicasMessages,
  ...fortalezaMessages,
  ...pescariaMessages,
};
