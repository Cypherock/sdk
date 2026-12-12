export enum GetPublicKeyEvent {
  INIT = 0,
  CONFIRM = 1,
  PASSPHRASE = 2,
  PIN_CARD = 3,
  VERIFY = 4,
}

export type GetPublicKeyEventHandler = (event: GetPublicKeyEvent) => void;

export interface IGetPublicKeyParams {
  onEvent?: GetPublicKeyEventHandler;

  walletId: Uint8Array;
  derivationPath: number[]; // m/44'/133'/0'/0/i or m/44'/133'/0'/1/i
}

export interface IGetPublicKeyResult {
  publicKey: string; // 65 byte uncompressed public key
}
