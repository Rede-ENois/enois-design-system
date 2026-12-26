/** A support ticket in the moderation queue. */
export type SupportTicketData = {
  id: string;
  /** Category code; the view shows its label. */
  category: string;
  /** OPEN, IN_PROGRESS or CLOSED; drives the badge and the available action. */
  status: string;
  subject: string;
  message: string;
  /** Contact e-mail as the panel receives it (masked). */
  contactEmail: string;
  /**
   * Handle of the account that opened the ticket (`@handle` link to the profile), when the app
   * knows it. The e-mail stays masked; this is what moderation uses to open the account.
   */
  accountUsername?: string | null;
  /** Display name of that account, when available. */
  accountName?: string | null;
  /** App path to the account profile (`/perfil/<username>`). Required to render the link. */
  accountHref?: string | null;
  imageUrl: string | null;
  /** Legacy single reply; the section passes it on through `renderThread` (`TicketThread`). */
  adminReply: string | null;
  githubIssueNumber: number | null;
  githubIssueUrl: string | null;
  /** Formatted opening date and time. */
  createdAtLabel: string;
  /** Formatted reply date and time, when there is one. */
  repliedAtLabel: string | null;
};
