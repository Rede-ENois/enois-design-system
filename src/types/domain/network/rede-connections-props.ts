import type { NetworkRedeUser } from "./network-rede-user.js";
import type { RedeProfileRenderer } from "./rede-profile-renderer.js";

export type RedeConnectionsSectionProps = {
  connections: NetworkRedeUser[];
  onRemove: (user: NetworkRedeUser) => void;
  renderProfile?: RedeProfileRenderer;
};
