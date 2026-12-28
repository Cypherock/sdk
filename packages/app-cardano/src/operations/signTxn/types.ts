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
  /**
   * ed25519 signatures of the transaction id, hex, in the order of
   * `derivationPaths`. Each one pairs with its public key as a vkeywitness:
   * https://github.com/IntersectMBO/cardano-ledger/blob/9ef91412eec246062fa811513bc7e3f5d472c0fb/eras/conway/impl/cddl/data/conway.cddl#L773
   */
  signatures: string[];
}
