import {
  DeviceAppError,
  DeviceAppErrorType,
  deviceAppErrorTypeDetails,
} from '@cypherock/sdk-interfaces';
import { ISignTxnTestCase } from './types';
import { initiateQuery, result, v5Params } from './common';

const commonParams = {
  params: v5Params,
  queries: [initiateQuery],
  errorInstance: DeviceAppError,
  errorMessage:
    deviceAppErrorTypeDetails[DeviceAppErrorType.INVALID_MSG_FROM_DEVICE]
      .message,
};

const invalidData: ISignTxnTestCase[] = [
  {
    name: 'Invalid protobuf data',
    ...commonParams,
    results: [
      {
        name: 'error',
        data: new Uint8Array([
          109, 112, 102, 98, 72, 57, 117, 109, 75, 69, 83, 117, 117, 49, 103,
          78, 100, 105, 87, 83, 116, 106, 71, 54, 67, 110, 104, 77, 86, 49, 113,
        ]),
      },
    ],
  },
  {
    name: 'Incomplete protobuf message',
    ...commonParams,
    results: [{ name: 'error', data: new Uint8Array([10]) }],
  },
  {
    name: 'Empty response data',
    ...commonParams,
    results: [{ name: 'error', data: new Uint8Array([]) }],
  },
  {
    name: 'Confirmation without nonce',
    ...commonParams,
    results: [result('Confirmation', { confirmation: {} })],
  },
  {
    name: 'Confirmation with 31 byte nonce',
    ...commonParams,
    results: [
      result('Confirmation', { confirmation: { nonce: new Uint8Array(31) } }),
    ],
  },
];

export default invalidData;
