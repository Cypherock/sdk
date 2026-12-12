import { hexToUint8Array } from '@cypherock/sdk-utils';
import { IGetPublicKeyTestCase } from './types';
import { queryToUint8Array, resultToUint8Array } from '../__helpers__';

const walletId = new Uint8Array([
  166, 30, 137, 229, 122, 74, 9, 201, 225, 16, 102, 63, 162, 8, 217, 116, 107,
  202, 143, 146, 81, 40, 206, 204, 243, 123, 199, 175, 58, 1, 150, 199,
]);

const publicKey =
  '048b06a92e9b9ba66ccdd5f34521d4a4b9a6b94ed054332b88218a023ba395c46fb1d374baea4f0a5ce75e5a0f5bd3826a30d571b84795ca46e9556d4481fa6f29';

const createTestCase = (
  name: string,
  derivationPath: number[],
): IGetPublicKeyTestCase => ({
  name,
  params: { walletId, derivationPath },
  queries: [
    {
      name: 'Initiate query',
      data: queryToUint8Array({
        getPublicKey: { initiate: { walletId, derivationPath } },
      }),
    },
  ],
  results: [
    {
      name: 'Public key',
      data: resultToUint8Array({
        getPublicKey: { result: { publicKey: hexToUint8Array(publicKey) } },
      }),
    },
  ],
  mocks: { eventCalls: [[0], [1], [2], [3], [4]] },
  output: { publicKey },
});

const valid: IGetPublicKeyTestCase[] = [
  createTestCase(
    'Receive address 0',
    [0x8000002c, 0x80000085, 0x80000000, 0, 0],
  ),
  createTestCase(
    'Change address 1',
    [0x8000002c, 0x80000085, 0x80000000, 1, 1],
  ),
];

export default valid;
