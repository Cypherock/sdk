import { hexToUint8Array } from '@cypherock/sdk-utils';
import { ISignTxnTestCase } from './types';
import { queryToUint8Array } from '../__helpers__';
import {
  initiateQuery,
  inputQuery,
  ironwoodBundle,
  metaQuery,
  outputQueries,
  result,
  shieldedOutputQuery,
  signature,
  v5Params,
  v6Params,
} from './common';

const transparentTxn: ISignTxnTestCase = {
  name: 'v5 transparent to transparent',
  params: v5Params,
  queries: [
    initiateQuery,
    metaQuery(v5Params),
    inputQuery(v5Params),
    ...outputQueries(v5Params),
    {
      name: 'Signature request',
      data: queryToUint8Array({ signTxn: { signature: { index: 0 } } }),
    },
  ],
  results: [
    result('Confirmation', { confirmation: {} }),
    result('Metadata accepted', { metaAccepted: {} }),
    result('Input accepted', { inputAccepted: {} }),
    result('Output 0 accepted', { outputAccepted: {} }),
    result('Output 1 accepted', { outputAccepted: {} }),
    result('Signature', {
      signature: { signature: hexToUint8Array(signature) },
    }),
  ],
  mocks: { eventCalls: [[0], [1], [2], [3], [4]] },
  output: { signatures: [signature] },
};

const bundle = hexToUint8Array(ironwoodBundle);
const chunks = [
  bundle.slice(0, 2048),
  bundle.slice(2048, 4096),
  bundle.slice(4096),
];

const shieldedTxn: ISignTxnTestCase = {
  name: 'v6 transparent to shielded',
  params: v6Params,
  queries: [
    initiateQuery,
    metaQuery(v6Params),
    inputQuery(v6Params),
    ...outputQueries(v6Params),
    shieldedOutputQuery,
    ...chunks.map((chunk, i) => ({
      name: `Ironwood chunk ${i}`,
      data: queryToUint8Array({
        signTxn: {
          ironwoodChunk: {
            chunkPayload: {
              chunk,
              chunkIndex: i,
              totalChunks: 3,
              remainingSize: [2452, 404, 0][i],
            },
          },
        },
      }),
    })),
    {
      name: 'Signature request',
      data: queryToUint8Array({ signTxn: { signature: { index: 0 } } }),
    },
  ],
  results: [
    result('Confirmation', { confirmation: {} }),
    result('Metadata accepted', { metaAccepted: {} }),
    result('Input accepted', { inputAccepted: {} }),
    result('Output accepted', { outputAccepted: {} }),
    result('Shielded output accepted', { shieldedOutputAccepted: {} }),
    ...chunks.map((_, i) =>
      result(`Ironwood chunk ${i} accepted`, {
        ironwoodChunkAccepted: { chunkAck: { chunkIndex: i } },
      }),
    ),
    result('Signature', {
      signature: { signature: hexToUint8Array(signature) },
    }),
  ],
  mocks: { eventCalls: [[0], [1], [2], [3], [4]] },
  output: { signatures: [signature] },
};

const valid: ISignTxnTestCase[] = [transparentTxn, shieldedTxn];

export default valid;
