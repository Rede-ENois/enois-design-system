/**
 * Um lado da contestação (quem mandou / quem recebeu), como o admin vê para decidir.
 *
 * Os números vêm prontos do app: o design system não converte faíscas nem busca dados.
 */
export type DisputeParty = {
  id: string;
  /** @ sem o "@". */
  username?: string | null;
  name?: string | null;
  /** A conta está restrita agora (sanção ativa). */
  restricted: boolean;
  hasWallet: boolean;
  /** Saldo do snapshot, já formatado. */
  balanceLabel: string;
  /** Saldo reconstruído pelo ledger, já formatado. */
  balanceLedgerLabel: string;
  activeSanctions: number;
  contestationsOpened: number;
  contestationsReceived: number;
  contestationsUpheld: number;
  contestationsRejected: number;
  contestationsPending: number;
};
