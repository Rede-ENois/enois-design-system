export type PwaMessages = {
  installPwaBanner: {
    ariaLabel: string;
    title: string;
    description: string;
    action: string;
    close: string;
    /** Small print under the invite when a browser cannot install on one tap. */
    popupHint: string;
    iosTitle: string;
    iosIntro: string;
    iosStepShareBefore: string;
    iosShare: string;
    iosStepShareAfter: string;
    iosStepAddBefore: string;
    iosAddToHome: string;
    iosStepConfirmBefore: string;
    iosAdd: string;
    iosStepConfirmAfter: string;
    iosOk: string;
  };
};
