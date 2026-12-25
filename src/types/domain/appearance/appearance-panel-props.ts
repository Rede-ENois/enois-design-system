import type { AppearanceDialogProps } from "./appearance-dialog-props.js";

/**
 * O conteúdo da "Aparência" do app (sem o diálogo em volta): é o mesmo miolo que o
 * `AppearanceDialog` mostra, para a página única de "Aparência e personalização" reaproveitar.
 */
export type AppearancePanelProps = Omit<
  AppearanceDialogProps,
  "open" | "onOpenChange" | "sellDialog" | "onReset"
>;
