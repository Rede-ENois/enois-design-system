/** A transfer dispute waiting for a decision. */
export type DisputeData = {
  id: string;
  /** Formatted transferred amount. */
  amountLabel: string;
  reason: string;
  /** Formatted opening date and time. */
  createdAtLabel: string;
  entryRef: string;
  /** What the person who sent the money wrote. Null when there was no message. */
  description?: string | null;
  /** "Aberta" / "Em investigação" — already translated for the screen. */
  stateLabel: string;
  /** Who took it, when it is in investigation. */
  investigatingByLabel?: string | null;
  /**
   * Read when the card is opened. `null` = still loading; `undefined` = no detail loaded yet.
   */
  investigation?: import("./dispute-investigation.js").DisputeInvestigation | null;
};
