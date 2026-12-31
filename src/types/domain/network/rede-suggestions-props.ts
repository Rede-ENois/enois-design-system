import type { NetworkRedeInviteState } from "./network-rede-invite-state.js";
import type { NetworkRedeUser } from "./network-rede-user.js";
import type { RedeProfileRenderer } from "./rede-profile-renderer.js";

export type RedeSuggestionsSectionProps = {
  suggestions: NetworkRedeUser[];
  loading: boolean;
  inviteStates: Record<string, NetworkRedeInviteState>;
  onInvite: (userId: string) => void;
  renderProfile?: RedeProfileRenderer;
};
