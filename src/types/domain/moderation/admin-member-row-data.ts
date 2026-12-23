/** One member row of the administrative member list (community or group). */
export type AdminMemberRowData = {
  userId: string;
  /** "@" without the sign; null when the profile was already deleted. */
  username: string | null;
  name: string | null;
  avatar: string | null;
  /** Already localized role label ("Dono", "Admin", "Membro"...). */
  roleLabel: string;
  /** Already formatted join date. */
  joinedAtLabel: string;
  /**
   * Already formatted last login (from the platform's session table); null when the account never
   * logged in. The row shows the label from the messages, not the raw date.
   */
  lastLoginLabel: string | null;
};
