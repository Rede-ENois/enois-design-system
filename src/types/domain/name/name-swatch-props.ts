export type NameSwatchProps = {
  /** Cor da paleta (`PROFILE_NAME_COLORS`). */
  color: string;
  label: string;
  pressed: boolean;
  onSelect: (color: string) => void;
};
