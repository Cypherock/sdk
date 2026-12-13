import { DerivationScheme } from '../../proto/generated/types';

export enum SignTxnEvent {
  INIT = 0,
  CONFIRM = 1,
  VERIFY = 2,
  PASSPHRASE = 3,
  PIN_CARD = 4,
}

export type SignTxnEventHandler = (event: SignTxnEvent) => void;

export interface IUnsignedTransaction {
  txnDataHex: string;
}

export interface ISignTxnChange {
  /** position of the change output in the transaction body */
  outputIndex: number;
  /** `m/1852'/1815'/account'/chain/index` */
  path: number[];
}

export interface ISignTxnParams {
  onEvent?: SignTxnEventHandler;

  walletId: Uint8Array;
  /**
   * one per signing key, `m/1852'/1815'/account'/chain/index`, all of the same
   * account and without repeats
   */
  derivationPaths: number[][];
  /**
   * the account's own change output, hidden on the device after it checks
   * that the output is the base address of `path` in the signing account
   */
  change?: ISignTxnChange;
  /** root key scheme (CIP-3), Icarus or Ledger */
  derivationScheme: DerivationScheme;
  txn: IUnsignedTransaction;
}

export interface ISignTxnResult {
  /** hex, in the order of `derivationPaths` */
  signatures: string[];
}
