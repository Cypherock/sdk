import { IGetXpubsTestCase } from './types';

const commonParams = {
  queries: [{ name: 'empty', data: new Uint8Array([]) }],
  results: [{ name: 'empty', data: new Uint8Array([]) }],
  errorInstance: Error,
  errorMessage: /AssertionError/,
};

const validParams = {
  walletId: new Uint8Array([
    166, 30, 137, 229, 122, 74, 9, 201, 225, 16, 102, 63, 162, 8, 217, 116, 107,
    202, 143, 146, 81, 40, 206, 204, 243, 123, 199, 175, 58, 1, 150, 199,
  ]),
  derivationPaths: [{ path: [0x8000002c, 0x80000085, 0x80000000] }],
};

const invalidArgs: IGetXpubsTestCase[] = [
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
    params: { ...validParams, walletId: undefined } as any,
  },
  {
    name: 'No derivation paths',
    ...commonParams,
    params: { ...validParams, derivationPaths: undefined } as any,
  },
  {
    name: 'Empty derivation paths',
    ...commonParams,
    params: { ...validParams, derivationPaths: [] },
  },
  {
    name: 'Address depth derivation path',
    ...commonParams,
    params: {
      ...validParams,
      derivationPaths: [{ path: [0x8000002c, 0x80000085, 0x80000000, 0, 0] }],
    },
  },
];

export default invalidArgs;
