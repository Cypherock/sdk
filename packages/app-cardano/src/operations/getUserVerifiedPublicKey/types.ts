import { DerivationScheme } from '../../proto/generated/types';
import { GetPublicKeysEventHandler } from '../runGetPublicKeys/types';

export interface IGetUserVerifiedPublicKeyParams {
  onEvent?: GetPublicKeysEventHandler;

  walletId: Uint8Array;
  derivationPath: number[];
  /** root key scheme (CIP-3), Icarus or Ledger */
  derivationScheme: DerivationScheme;
}

export interface IGetUserVerifiedPublicKeyResult {
  publicKey: {
    stake: string;
    payment: string;
  };
  address: {
    stake: string;
    payment: string;
  };
}
