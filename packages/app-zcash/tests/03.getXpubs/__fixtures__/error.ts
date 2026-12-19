import {
  DeviceAppError,
  DeviceAppErrorType,
  deviceAppErrorTypeDetails,
} from '@cypherock/sdk-interfaces';
import { IGetXpubsTestCase } from './types';
import { queryToUint8Array, resultToUint8Array } from '../__helpers__';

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
};

const error: IGetXpubsTestCase[] = [
  {
    name: 'With unknown error',
    ...commonParams,
    results: [
      {
        name: 'error',
        data: resultToUint8Array({
          getXpubs: { commonError: { unknownError: 1 } },
        }),
      },
    ],
    errorInstance: DeviceAppError,
    errorMessage:
      deviceAppErrorTypeDetails[DeviceAppErrorType.UNKNOWN_ERROR].message,
  },
  {
    name: 'With user rejection',
    ...commonParams,
    results: [
      {
        name: 'error',
        data: resultToUint8Array({
          getXpubs: { commonError: { userRejection: 1 } },
        }),
      },
    ],
    errorInstance: DeviceAppError,
    errorMessage:
      deviceAppErrorTypeDetails[DeviceAppErrorType.USER_REJECTION].message,
  },
];

export default error;
