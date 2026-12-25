export type ProfileEditMenuProps = {
  onEditInfo: () => void;
  onEditPhoto: () => void;
  onEditCover: () => void;
  onEditStatus: () => void;
  onEditResume: () => void;
  onEditBioHtml: () => void;
  /** Interface colors on this device. */
  onEditAppearance: () => void;
  /** The theme visitors see on the profile. */
  onEditLook: () => void;
  /**
   * Where the single "Aparência e personalização" page lives. When set, both appearance entries
   * open that page instead of calling `onEditAppearance`/`onEditLook`, so the app has one place for
   * theme, look and the rest of the personalization.
   */
  appearanceHref?: string;
  /** Where "Aparência do perfil" goes when the app has a single appearance page. */
  lookHref?: string;
  /** Avatar or cover upload in progress: their entries say so and wait. */
  photoBusy?: boolean;
  coverBusy?: boolean;
  /**
   * Where the professional profile lives: `setup` when it still has to be turned on. Absent when
   * the person cannot have one, and the entry is left out.
   */
  professional?: { href: string; setup: boolean } | null;
  /**
   * Where the person edits their own portfolio page. Absent when there is nothing to link to, and
   * the entry is left out.
   */
  portfolio?: { href: string } | null;
};
