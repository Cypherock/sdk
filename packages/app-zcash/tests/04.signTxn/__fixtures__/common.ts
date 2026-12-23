import { hexToUint8Array } from '@cypherock/sdk-utils';
import { ISignTxnParams } from '../../../src';
import { queryToUint8Array, resultToUint8Array } from '../__helpers__';

export const walletId = new Uint8Array([
  166, 30, 137, 229, 122, 74, 9, 201, 225, 16, 102, 63, 162, 8, 217, 116, 107,
  202, 143, 146, 81, 40, 206, 204, 243, 123, 199, 175, 58, 1, 150, 199,
]);

export const accountPath = [0x8000002c, 0x80000085, 0x80000000];

const prevTxnId =
  '13a741ece4087ee041adbd6e3b231875fab93fa5e1bbd265f0ef01b77ba9bc95';
const fromScript = '76a914b17cbad58cbfd750be21d9ce0920a8b69143054188ac';
const toScript = '76a9142cb7f4bf3b382616079c702b01a24ad66abb88c188ac';

export const signature =
  '30440220345a434afb0300aff5450a32f287ab97c38defe950bba6cb60bba9737972bd81022075ee65baf8526b28e22746c53b8377db2bbb2ac2612d813e00147bb9176fdb45';

export const nonce = new Uint8Array(32).map((_, i) => i + 1);
// nonzero, so tests prove the device value is passed through and not defaulted
export const keyIndex = 3;
export const branchIdSignature = new Uint8Array(64).map((_, i) => 0xff - i);

// 2 full 2048 byte chunks and 1 partial chunk
export const ironwoodBundle = 'ab'.repeat(4500);

export const v5Params: ISignTxnParams = {
  walletId,
  derivationPath: accountPath,
  txn: {
    version: 5,
    consensusBranchId: 0x77190ad9,
    lockTime: 0,
    expiryHeight: 3662500,
    inputs: [
      {
        prevTxnId,
        prevIndex: 1,
        value: '5000000',
        scriptPubKey: fromScript,
        changeIndex: 0,
        addressIndex: 0,
      },
    ],
    outputs: [
      { value: '1000000', scriptPubKey: toScript, isChange: false },
      {
        value: '3998000',
        scriptPubKey: fromScript,
        isChange: true,
        changesIndex: 0,
      },
    ],
  },
  getBranchIdSignature: async () => branchIdSignature,
};

export const shieldedOutput = {
  address:
    'u1ufqw7y3mxt6u3yc8zxt4nhcy6xmpz5qu86xk4ajmtl0mrkyjy5mtp8nqh3esf4cfpyhjd4ekjkkm6dny3mxxwmaz7rxtnt2qfzdewhdy',
  value: '1000000',
  rseed: 'c3a7e9f0b1d2e4c6a8f0e2d4c6b8a0f2e4d6c8b0a2f4e6d8c0b2a4f6e8d0c2b4',
  actionIndex: 1,
};

export const v6Params: ISignTxnParams = {
  ...v5Params,
  txn: {
    ...v5Params.txn,
    version: 6,
    outputs: [
      {
        value: '3997000',
        scriptPubKey: fromScript,
        isChange: true,
        changesIndex: 0,
      },
    ],
    shieldedOutputs: [shieldedOutput],
    ironwoodBundle,
  },
};

export const initiateQuery = {
  name: 'Initiate query',
  data: queryToUint8Array({
    signTxn: { initiate: { walletId, derivationPath: accountPath } },
  }),
};

export const metaQuery = (params: ISignTxnParams) => ({
  name: 'Metadata',
  data: queryToUint8Array({
    signTxn: {
      meta: {
        version: params.txn.version,
        consensusBranchId: params.txn.consensusBranchId,
        lockTime: params.txn.lockTime,
        expiryHeight: params.txn.expiryHeight,
        inputCount: params.txn.inputs.length,
        outputCount: params.txn.outputs.length,
        shieldedOutputCount: params.txn.shieldedOutputs?.length ?? 0,
        ironwoodBundleSize: (params.txn.ironwoodBundle?.length ?? 0) / 2,
        sighash: 1,
        consensusBranchIdSignature: branchIdSignature,
      },
    },
  }),
});

export const inputQuery = (params: ISignTxnParams) => ({
  name: 'Input',
  data: queryToUint8Array({
    signTxn: {
      input: {
        prevTxnHash: hexToUint8Array(prevTxnId).reverse(),
        prevOutputIndex: 1,
        value: '5000000',
        scriptPubKey: hexToUint8Array(fromScript),
        sequence: 0xffffffff,
        changeIndex: params.txn.inputs[0].changeIndex,
        addressIndex: params.txn.inputs[0].addressIndex,
      },
    },
  }),
});

export const outputQueries = (params: ISignTxnParams) =>
  params.txn.outputs.map((output, i) => ({
    name: `Output ${i}`,
    data: queryToUint8Array({
      signTxn: {
        output: {
          value: output.value,
          scriptPubKey: hexToUint8Array(output.scriptPubKey),
          isChange: output.isChange,
          changesIndex: output.changesIndex,
        },
      },
    }),
  }));

export const shieldedOutputQuery = {
  name: 'Shielded output',
  data: queryToUint8Array({
    signTxn: {
      shieldedOutput: {
        address: shieldedOutput.address,
        value: shieldedOutput.value,
        rseed: hexToUint8Array(shieldedOutput.rseed),
        actionIndex: shieldedOutput.actionIndex,
      },
    },
  }),
};

export const result = (name: string, signTxn: any) => ({
  name,
  data: resultToUint8Array({ signTxn }),
});

export const confirmationResult = result('Confirmation', {
  confirmation: { nonce, keyIndex },
});
