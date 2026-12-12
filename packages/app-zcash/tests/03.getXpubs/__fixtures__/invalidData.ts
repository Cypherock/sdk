import {
  DeviceAppError,
  DeviceAppErrorType,
  deviceAppErrorTypeDetails,
} from '@cypherock/sdk-interfaces';
import { IGetXpubsTestCase } from './types';
import { queryToUint8Array } from '../__helpers__';

const walletId = new Uint8Array([
  166, 30, 137, 229, 122, 74, 9, 201, 225, 16, 102, 63, 162, 8, 217, 116, 107,
  202, 143, 146, 81, 40, 206, 204, 243, 123, 199, 175, 58, 1, 150, 199,
]);
const derivationPaths = [{ path: [0x8000002c, 0x80000085, 0x80000000] }];

const commonParams = {
  params: { walletId, derivationPaths },
  queries: [
    {
      name: 'Initiate query',
      data: queryToUint8Array({
        getXpubs: { initiate: { walletId, derivationPaths } },
      }),
    },
  ],
  errorInstance: DeviceAppError,
  errorMessage:
    deviceAppErrorTypeDetails[DeviceAppErrorType.INVALID_MSG_FROM_DEVICE]
      .message,
};

const invalidData: IGetXpubsTestCase[] = [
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
];

export default invalidData;
