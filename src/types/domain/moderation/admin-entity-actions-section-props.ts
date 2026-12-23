export type AdminEntityActionsSectionProps = {
  /** "community" or "group": the wording of the confirmation changes, the flow does not. */
  kind: "community" | "group";
  entityName: string;
  /** Already localized: the section heading and the destructive button label. */
  title: string;
  deleteLabel: string;
  /** Why the administrators can see this block, shown as the description. */
  description: string;
  deleting?: boolean;
  closing?: boolean;
  transferring?: boolean;
  /**
   * Deletes the entity with the trimmed reason; resolves `true` on success (the container redirects).
   * The confirmation closes either way.
   */
  onDelete: (reason: string) => Promise<boolean>;
  /** Optional "close without deleting" action (groups only); hidden when absent. */
  onClose?: (reason: string) => Promise<boolean>;
  /**
   * Optional ownership hand-over (issue #1392): hidden when absent. The label and the hint come
   * already localized from the container, which knows the current owner and who can receive it.
   */
  transfer?: {
    label: string;
    hint: string;
  };
  /**
   * Hands the entity over to an active member; resolves `true` on success. The confirmation closes
   * either way. Only rendered when {@link transfer} is present.
   */
  onTransfer?: (reason: string) => Promise<boolean>;
  error?: string | null;
};
