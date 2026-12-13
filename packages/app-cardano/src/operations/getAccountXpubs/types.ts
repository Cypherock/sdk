import {
  DerivationScheme,
  IGetAccountXpubsDerivationPath,
} from '../../proto/generated/types';

export enum GetAccountXpubsEvent {
  INIT = 0,
  CONFIRM = 1,
  PASSPHRASE = 2,
  PIN_CARD = 3,
}

export type GetAccountXpubsEventHandler = (event: GetAccountXpubsEvent) => void;

export interface IGetAccountXpubsParams {
  onEvent?: GetAccountXpubsEventHandler;

  walletId: Uint8Array;
  /** account paths, `m/1852'/1815'/account'` */
  derivationPaths: IGetAccountXpubsDerivationPath[];
  /** root key scheme (CIP-3), Icarus or Ledger */
  derivationScheme: DerivationScheme;
}

export interface IAccountXpubHex {
  /** ed25519 public key, hex */
  publicKey: string;
  /** chain code, hex */
  chainCode: string;
}

export interface IGetAccountXpubsResult {
  /** in the order of `derivationPaths` */
  xpubs: IAccountXpubHex[];
}
