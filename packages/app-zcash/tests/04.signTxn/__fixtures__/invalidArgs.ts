import { ISignTxnTestCase } from './types';
import {
  confirmationResult,
  initiateQuery,
  shieldedOutput,
  v5Params,
  v6Params,
} from './common';

const commonParams = {
  queries: [{ name: 'empty', data: new Uint8Array([]) }],
  results: [{ name: 'empty', data: new Uint8Array([]) }],
  errorInstance: Error,
  errorMessage: /AssertionError/,
};

const invalidArgs: ISignTxnTestCase[] = [
  {
    name: 'Null',
    ...commonParams,
    params: null as any,
  },
  {
    name: 'Undefined',
    ...commonParams,
    params: undefined as any,
  },
  {
    name: 'Empty Object',
    ...commonParams,
    params: {} as any,
  },
  {
    name: 'No wallet id',
    ...commonParams,
    params: { ...v5Params, walletId: undefined } as any,
  },
  {
    name: 'No derivation path',
    ...commonParams,
    params: { ...v5Params, derivationPath: undefined } as any,
  },
  {
    name: 'Address depth derivation path',
    ...commonParams,
    params: {
      ...v5Params,
      derivationPath: [0x8000002c, 0x80000085, 0x80000000, 0, 0],
    },
  },
  {
    name: 'No txn',
    ...commonParams,
    params: { ...v5Params, txn: undefined } as any,
  },
  {
    name: 'Unsupported version',
    ...commonParams,
    params: { ...v5Params, txn: { ...v5Params.txn, version: 4 } } as any,
  },
  {
    name: 'No inputs',
    ...commonParams,
    params: { ...v5Params, txn: { ...v5Params.txn, inputs: [] } },
  },
  {
    name: 'No outputs',
    ...commonParams,
    params: {
      ...v5Params,
      txn: { ...v5Params.txn, outputs: undefined },
    } as any,
  },
  {
    name: 'v5 with ironwood bundle',
    ...commonParams,
    params: { ...v5Params, txn: { ...v5Params.txn, ironwoodBundle: 'ab' } },
  },
  {
    name: 'v5 with shielded outputs',
    ...commonParams,
    params: {
      ...v5Params,
      txn: { ...v5Params.txn, shieldedOutputs: v6Params.txn.shieldedOutputs },
    },
  },
  {
    name: 'v6 without shielded outputs',
    ...commonParams,
    params: { ...v6Params, txn: { ...v6Params.txn, shieldedOutputs: [] } },
  },
  {
    name: 'v6 without ironwood bundle',
    ...commonParams,
    params: {
      ...v6Params,
      txn: { ...v6Params.txn, ironwoodBundle: undefined },
    },
  },
  {
    name: 'v6 with short rseed',
    ...commonParams,
    params: {
      ...v6Params,
      txn: {
        ...v6Params.txn,
        shieldedOutputs: [{ ...shieldedOutput, rseed: 'ab'.repeat(31) }],
      },
    } as any,
  },
  {
    name: 'v6 with negative action index',
    ...commonParams,
    params: {
      ...v6Params,
      txn: {
        ...v6Params.txn,
        shieldedOutputs: [{ ...shieldedOutput, actionIndex: -1 }],
      },
    } as any,
  },
  {
    name: 'No getBranchIdSignature',
    ...commonParams,
    params: { ...v5Params, getBranchIdSignature: undefined } as any,
  },
  ...[63, 65].map(length => ({
    name: `getBranchIdSignature returns ${length} bytes`,
    ...commonParams,
    queries: [initiateQuery],
    results: [confirmationResult],
    params: {
      ...v5Params,
      getBranchIdSignature: async () => new Uint8Array(length),
    },
  })),
];

export default invalidArgs;
