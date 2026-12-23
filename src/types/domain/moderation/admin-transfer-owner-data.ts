export type AdminTransferOwnerData = {
  userId: string;
  username: string | null;
  name: string | null;
  avatar: string | null;
  /** Already formatted last login; null when the account never opened a session. */
  lastLoginLabel: string | null;
};
