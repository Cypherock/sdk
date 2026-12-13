import { DeviceAppError, DeviceAppErrorType } from '@cypherock/sdk-interfaces';
import { assert } from '@cypherock/sdk-utils';
import { DerivationScheme, ICommonError } from '../proto/generated/types';

export function assertOrThrowInvalidResult<T>(
  condition: T,
): asserts condition is Exclude<T, null | undefined> {
  assert(
    condition,
    new DeviceAppError(DeviceAppErrorType.INVALID_MSG_FROM_DEVICE),
  );
}

export function assertDerivationScheme(scheme: DerivationScheme) {
  assert(
    scheme === DerivationScheme.DERIVATION_SCHEME_ICARUS ||
      scheme === DerivationScheme.DERIVATION_SCHEME_LEDGER,
    'derivationScheme should be icarus or ledger',
  );
}

const HARDENED = 0x80000000;
// the device accepts at most this many signing keys
const MAX_SIGNING_PATHS = 32;

/**
 * The checks the device makes on signing paths, done here first for a clear
 * error: 1 to 32 paths of 5 levels, the first three hardened, the same
 * account in all of them and none repeated.
 */
export function assertSigningPaths(paths: number[][]) {
  assert(Array.isArray(paths), 'derivationPaths should be defined');
  assert(paths.length > 0, 'derivationPaths should not be empty');
  assert(
    paths.length <= MAX_SIGNING_PATHS,
    `derivationPaths should not have more than ${MAX_SIGNING_PATHS} paths`,
  );
  assert(
    paths.every(
      path =>
        path.length === 5 &&
        path.slice(0, 3).every(i => i >= HARDENED) &&
        path.slice(3).every(i => i >= 0 && i < HARDENED),
    ),
    'derivationPaths should be 5 levels with only the first three hardened',
  );
  assert(
    paths.every(path => path[2] === paths[0][2]),
    'derivationPaths should all be of the same account',
  );
  assert(
    new Set(paths.map(path => path.join('/'))).size === paths.length,
    'derivationPaths should not repeat a path',
  );
}

/**
 * The checks the device makes on the change output: a 5 level path of the
 * signing account on the external or internal chain.
 */
export function assertChangeOutput(
  change: { outputIndex: number; path: number[] },
  signingPath: number[],
) {
  assert(
    Number.isInteger(change.outputIndex) && change.outputIndex >= 0,
    'change.outputIndex should be a non-negative integer',
  );
  const { path } = change;
  assert(
    path.length === 5 &&
      path.slice(0, 3).every(i => i >= HARDENED) &&
      (path[3] === 0 || path[3] === 1) &&
      path[4] >= 0 &&
      path[4] < HARDENED,
    'change.path should be an external or internal address path',
  );
  assert(
    path[2] === signingPath[2],
    'change.path should be of the signing account',
  );
}

export function parseCommonError(error?: ICommonError) {
  if (error === undefined) return;

  type CommonErrorKey = keyof ICommonError;
  const keys = Object.keys(error) as CommonErrorKey[];

  const errorTypesMap: Record<CommonErrorKey, DeviceAppErrorType> = {
    unknownError: DeviceAppErrorType.UNKNOWN_ERROR,
    deviceSetupRequired: DeviceAppErrorType.DEVICE_SETUP_REQUIRED,
    walletNotFound: DeviceAppErrorType.WALLET_NOT_FOUND,
    walletPartialState: DeviceAppErrorType.WALLET_PARTIAL_STATE,
    cardError: DeviceAppErrorType.CARD_OPERATION_FAILED,
    userRejection: DeviceAppErrorType.USER_REJECTION,
    corruptData: DeviceAppErrorType.CORRUPT_DATA,
  };

  for (const key of keys) {
    if (error[key] !== undefined) {
      throw new DeviceAppError(errorTypesMap[key], error[key]);
    }
  }
}
