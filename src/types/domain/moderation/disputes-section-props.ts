import type { DisputeData } from "./dispute-data.js";

export type DisputesSectionProps = {
  loading: boolean;
  disputes: DisputeData[];
  /** A decision is being recorded: the buttons of every card are disabled. */
  pending?: boolean;
  /** Read the investigation of one dispute (the card shows it when it arrives). */
  onOpen?: (disputeId: string) => void;
  /**
   * The dispute holds: the transfer is reverted. The note is the mandatory justification —
   * the component does not call without it.
   */
  onUphold: (disputeId: string, note: string) => void;
  /** The dispute does not hold: whoever disputed is restricted. Same mandatory note. */
  onReject: (disputeId: string, note: string) => void;
  /** "Leave in investigation": no decision, no money moved; it just stays in the queue. */
  onInvestigate?: (disputeId: string) => void;
};
