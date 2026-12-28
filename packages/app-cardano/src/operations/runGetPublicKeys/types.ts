import {
  DerivationScheme,
  IGetPublicKeysDerivationPath,
} from '../../proto/generated/types';

export enum GetPublicKeysEvent {
  INIT = 0,
  CONFIRM = 1,
  PASSPHRASE = 2,
  PIN_CARD = 3,
  VERIFY_STAKE = 4,
  VERIFY_PAYMENT = 5,
}

export type GetPublicKeysEventHandler = (event: GetPublicKeysEvent) => void;

export interface IGetPublicKeysParams {
  onEvent?: GetPublicKeysEventHandler;

  walletId: Uint8Array;
  derivationPaths: IGetPublicKeysDerivationPath[];
  /** root key scheme (CIP-3), Icarus or Ledger */
  derivationScheme: DerivationScheme;
}

export interface IGetPublicKeysResult {
  publicKeys: {
    payment: string[];
    stake: string[];
  };
  addresses: {
    stake: string[];
    payment: string[];
  };
}
