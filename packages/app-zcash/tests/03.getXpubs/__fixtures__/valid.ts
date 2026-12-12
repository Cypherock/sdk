import { IGetXpubsTestCase } from './types';
import { queryToUint8Array, resultToUint8Array } from '../__helpers__';

const walletId = new Uint8Array([
  166, 30, 137, 229, 122, 74, 9, 201, 225, 16, 102, 63, 162, 8, 217, 116, 107,
  202, 143, 146, 81, 40, 206, 204, 243, 123, 199, 175, 58, 1, 150, 199,
]);

const xpub0 =
  'xpub6CMHRULEZ6FmrUd9sFbJuN5Z6ucNrGT2tPrTHvYmyxz1D2DQKzaZE2SHNn5JXBnrChBxHExRZEcuTVqpvjrjZyfD5nwQGU6L8uhUvhcfxLr';
const xpub1 =
  'xpub6CMHRULEZ6FmuA4ZGQaKv3GnvbuBVTnpNKKkDz6zrr9bLyG8Kad9uWbv7ZsTPe3qN5g9ZkfExVFLsbsU7UHMqfP2Zhxi4rjZeF5ABcqYC4w';

const singleXpub: IGetXpubsTestCase = {
  name: 'Single account',
  params: {
    walletId,
    derivationPaths: [{ path: [0x8000002c, 0x80000085, 0x80000000] }],
  },
  queries: [
    {
      name: 'Initiate query',
      data: queryToUint8Array({
        getXpubs: {
          initiate: {
            walletId,
            derivationPaths: [{ path: [0x8000002c, 0x80000085, 0x80000000] }],
          },
        },
      }),
    },
  ],
  results: [
    {
      name: 'Xpubs',
      data: resultToUint8Array({
        getXpubs: { result: { xpubs: [xpub0] } },
      }),
    },
  ],
  mocks: { eventCalls: [[0], [1], [2], [3]] },
  output: { xpubs: [xpub0] },
};

const xpubsInBatches: IGetXpubsTestCase = {
  name: 'Two accounts in two batches',
  params: {
    walletId,
    derivationPaths: [
      { path: [0x8000002c, 0x80000085, 0x80000000] },
      { path: [0x8000002c, 0x80000085, 0x80000001] },
    ],
  },
  queries: [
    {
      name: 'Initiate query',
      data: queryToUint8Array({
        getXpubs: {
          initiate: {
            walletId,
            derivationPaths: [
              { path: [0x8000002c, 0x80000085, 0x80000000] },
              { path: [0x8000002c, 0x80000085, 0x80000001] },
            ],
          },
        },
      }),
    },
    {
      name: 'Fetch next query',
      data: queryToUint8Array({ getXpubs: { fetchNext: {} } }),
    },
  ],
  results: [
    {
      name: 'First batch',
      data: resultToUint8Array({
        getXpubs: { result: { xpubs: [xpub0] } },
      }),
    },
    {
      name: 'Second batch',
      data: resultToUint8Array({
        getXpubs: { result: { xpubs: [xpub1] } },
      }),
    },
  ],
  mocks: { eventCalls: [[0], [1], [2], [3]] },
  output: { xpubs: [xpub0, xpub1] },
};

const valid: IGetXpubsTestCase[] = [singleXpub, xpubsInBatches];

export default valid;
