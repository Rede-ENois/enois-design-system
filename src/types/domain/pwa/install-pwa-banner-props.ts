export type InstallPwaBannerProps = {
  /** The install invite is visible. */
  showBanner: boolean;
  onInstall: () => void;
  onClose: () => void;
  /** The iOS "Add to Home Screen" steps dialog is open. */
  iosStepsOpen: boolean;
  onCloseIosSteps: () => void;
  /**
   * `banner` (default): the bottom card used on desktop. `popup`: a centered invite for the mobile
   * browser, where the page is dimmed behind the card and the install button is the one action.
   */
  layout?: "banner" | "popup";
};
