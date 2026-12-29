import {
  DeviceAppError,
  DeviceAppErrorType,
  deviceAppErrorTypeDetails,
} from '@cypherock/sdk-interfaces';
import { hexToUint8Array } from '@cypherock/sdk-utils';
import { ISignTxnTestCase } from './types';
import { queryToUint8Array } from '../__helpers__';
import {
  confirmationResult,
  initiateQuery,
  inputQuery,
  ironwoodBundle,
  metaQuery,
  outputQueries,
  result,
  shieldedOutputQuery,
  v5Params,
  v6Params,
} from './common';

const withUnknownError: ISignTxnTestCase = {
  name: 'With unknown error',
  params: v5Params,
  queries: [initiateQuery],
  results: [result('error', { commonError: { unknownError: 1 } })],
  errorInstance: DeviceAppError,
  errorMessage:
    deviceAppErrorTypeDetails[DeviceAppErrorType.UNKNOWN_ERROR].message,
};

const withUserRejection: ISignTxnTestCase = {
  name: 'With user rejection after outputs',
  params: v5Params,
  queries: [
    initiateQuery,
    metaQuery(v5Params),
    inputQuery(v5Params),
    ...outputQueries(v5Params),
  ],
  results: [
    confirmationResult,
    result('Metadata accepted', { metaAccepted: {} }),
    result('Input accepted', { inputAccepted: {} }),
    result('Output 0 accepted', { outputAccepted: {} }),
    result('error', { commonError: { userRejection: 1 } }),
  ],
  errorInstance: DeviceAppError,
  errorMessage:
    deviceAppErrorTypeDetails[DeviceAppErrorType.USER_REJECTION].message,
};

// the device answers metadata with corrupt data when the branch id signature is wrong
const withBadBranchIdSignature: ISignTxnTestCase = {
  name: 'With rejected branch id signature',
  params: v5Params,
  queries: [initiateQuery, metaQuery(v5Params)],
  results: [
    confirmationResult,
    result('error', { commonError: { corruptData: 1 } }),
  ],
  errorInstance: DeviceAppError,
  errorMessage:
    deviceAppErrorTypeDetails[DeviceAppErrorType.CORRUPT_DATA].message,
};

const bundle = hexToUint8Array(ironwoodBundle);

// the device answers the last chunk with an error when the bundle is rejected
const withRejectedBundle: ISignTxnTestCase = {
  name: 'With rejected ironwood bundle',
  params: v6Params,
  queries: [
    initiateQuery,
    metaQuery(v6Params),
    inputQuery(v6Params),
    ...outputQueries(v6Params),
    shieldedOutputQuery,
    ...[
      [0, 2048, 2452],
      [2048, 4096, 404],
      [4096, 4500, 0],
    ].map(([start, end, remainingSize], i) => ({
      name: `Ironwood chunk ${i}`,
      data: queryToUint8Array({
        signTxn: {
          ironwoodChunk: {
            chunkPayload: {
              chunk: bundle.slice(start, end),
              chunkIndex: i,
              totalChunks: 3,
              remainingSize,
            },
          },
        },
      }),
    })),
  ],
  results: [
    confirmationResult,
    result('Metadata accepted', { metaAccepted: {} }),
    result('Input accepted', { inputAccepted: {} }),
    result('Output accepted', { outputAccepted: {} }),
    result('Shielded output accepted', { shieldedOutputAccepted: {} }),
    result('Chunk 0 accepted', {
      ironwoodChunkAccepted: { chunkAck: { chunkIndex: 0 } },
    }),
    result('Chunk 1 accepted', {
      ironwoodChunkAccepted: { chunkAck: { chunkIndex: 1 } },
    }),
    result('error', { commonError: { corruptData: 1 } }),
  ],
  errorInstance: DeviceAppError,
  errorMessage:
    deviceAppErrorTypeDetails[DeviceAppErrorType.CORRUPT_DATA].message,
};

const error: ISignTxnTestCase[] = [
  withUnknownError,
  withUserRejection,
  withBadBranchIdSignature,
  withRejectedBundle,
];

export default error;
