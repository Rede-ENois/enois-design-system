import type { NotificationTab } from "./notification-tab.js";
import type { NotificationsPopoverProps } from "./notifications-popover-props.js";

/** The notifications header, tabs and lists, shared by the bell popover and the full page. */
export type NotificationsPanelProps = Omit<NotificationsPopoverProps, "open" | "onOpenChange"> & {
  variant: "popover" | "page";
  /** Called after any navigation inside the panel (the popover closes itself on it). */
  onNavigate?: () => void;
  /** Full page with every notification; the popover footer links to it when set. */
  allHref?: string;
  /**
   * More pages exist (full page only).
   * @deprecated Use `hasMoreByTab`. Kept for consumers that do not split by tab; ignored when
   * `hasMoreByTab` is set. Removal is planned for a future major.
   */
  hasMore?: boolean;
  /**
   * Whether each notices tab has more pages (full page only). When set, it alone decides the
   * button and `hasMore` is ignored.
   */
  hasMoreByTab?: Record<Exclude<NotificationTab, "solicitacoes">, boolean>;
  loadingMore?: boolean;
  /** Called with the notices tab the click came from; a handler that ignores it keeps working. */
  onLoadMore?: (tab: Exclude<NotificationTab, "solicitacoes">) => void;
};
