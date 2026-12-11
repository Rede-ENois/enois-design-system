import type { AppearanceMessages } from "../../messages/appearance-messages.js";

import type { AppearanceNameStyleSelection } from "./appearance-name-style-selection.js";

export type ProfileIdentitySectionProps = {
  messages: AppearanceMessages["appearanceDialog"];
  profileName?: string;
  nameStyle: AppearanceNameStyleSelection;
  onNameStyleChange: (next: AppearanceNameStyleSelection) => void;
  contributorTagColor?: string | null;
  /** Sem callback a seção da tag de contribuidor nem aparece (quem não é contribuidor). */
  onContributorTagColorChange?: (color: string | null) => void;
};
