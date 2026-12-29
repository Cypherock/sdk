export enum SignTxnEvent {
  INIT = 0,
  CONFIRM = 1,
  VERIFY = 2,
  PASSPHRASE = 3,
  PIN_CARD = 4,
}

export type SignTxnEventHandler = (event: SignTxnEvent) => void;

export interface ISignTxnInputData {
  prevTxnId: string; // display txid (hex), reversed before sending
  prevIndex: number;
  value: string; // zatoshi
  scriptPubKey: string; // hex, 25 byte P2PKH
  sequence?: number;
  changeIndex: number;
  addressIndex: number;
}

export interface ISignTxnOutputData {
  value: string; // zatoshi
  scriptPubKey: string; // hex
  isChange: boolean;
  changesIndex?: number;
}

export interface ISignTxnShieldedOutputData {
  address: string; // unified address
  value: string; // zatoshi
  rseed: string; // hex, 32 bytes
  actionIndex: number; // action in the Ironwood bundle carrying this note
}

export interface IUnsignedTransaction {
  version: 5 | 6;
  consensusBranchId: number;
  lockTime: number;
  expiryHeight: number;
  inputs: ISignTxnInputData[];
  outputs: ISignTxnOutputData[];
  shieldedOutputs?: ISignTxnShieldedOutputData[]; // v6 only
  ironwoodBundle?: string; // hex, v6 only
}

export interface ISignTxnParams {
  onEvent?: SignTxnEventHandler;

  walletId: Uint8Array;
  derivationPath: number[]; // account: m/44'/133'/0'
  txn: IUnsignedTransaction;
  /**
   * Called once per signing session with the 32 byte nonce the device issued
   * and the index of the server key the device verifies with.
   * Must return the server's 64 byte raw r ‖ s signature, made with
   * communication key `keyIndex`, over
   * "zec-bid/v1" ‖ txn.consensusBranchId (4 bytes BE) ‖ nonce.
   */
  getBranchIdSignature: (
    nonce: Uint8Array,
    keyIndex: number,
  ) => Promise<Uint8Array>;
}

export interface ISignTxnResult {
  signatures: string[]; // DER hex, without sighash type byte
}
