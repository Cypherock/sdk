import { ISDK } from '@cypherock/sdk-core';
import {
  createStatusListener,
  assert,
  createLoggerWithPrefix,
  uint8ArrayToHex,
} from '@cypherock/sdk-utils';
import { APP_VERSION } from '../../constants/appId';
import {
  GetAccountXpubsStatus,
  IAccountXpub,
  SeedGenerationStatus,
} from '../../proto/generated/types';
import {
  OperationHelper,
  logger as rootLogger,
  assertDerivationScheme,
  assertOrThrowInvalidResult,
} from '../../utils';
import {
  GetAccountXpubsEvent,
  IGetAccountXpubsParams,
  IGetAccountXpubsResult,
} from './types';

export * from './types';

const logger = createLoggerWithPrefix(rootLogger, 'GetAccountXpubs');

const HARDENED = 0x80000000;
// the device accepts at most this many paths in one request
const MAX_PATHS = 30;

export const getAccountXpubs = async (
  sdk: ISDK,
  params: IGetAccountXpubsParams,
): Promise<IGetAccountXpubsResult> => {
  assert(params, 'Params should be defined');
  assert(params.walletId, 'walletId should be defined');
  assert(params.derivationPaths, 'derivationPaths should be defined');
  assert(
    params.derivationPaths.length > 0,
    'derivationPaths should not be empty',
  );
  assert(
    params.derivationPaths.length <= MAX_PATHS,
    `derivationPaths should not have more than ${MAX_PATHS} paths`,
  );
  assert(
    params.derivationPaths.every(
      ({ path }) => path.length === 3 && path.every(i => i >= HARDENED),
    ),
    'derivationPaths should be hardened account paths of depth 3',
  );
  assertDerivationScheme(params.derivationScheme);

  await sdk.checkAppCompatibility(APP_VERSION);

  const { onStatus, forceStatusUpdate } = createStatusListener({
    enums: GetAccountXpubsEvent,
    operationEnums: GetAccountXpubsStatus,
    seedGenerationEnums: SeedGenerationStatus,
    onEvent: params.onEvent,
    logger,
  });

  const helper = new OperationHelper({
    sdk,
    queryKey: 'getAccountXpubs',
    resultKey: 'getAccountXpubs',
    onStatus,
  });

  await helper.sendQuery({
    initiate: {
      walletId: params.walletId,
      derivationPaths: params.derivationPaths,
      derivationScheme: params.derivationScheme,
    },
  });

  let xpubs: IAccountXpub[] = [];
  const hasMore = () => xpubs.length < params.derivationPaths.length;
  do {
    const result = await helper.waitForResult();
    assertOrThrowInvalidResult(result.result);
    assert(
      result.result.xpubs.length > 0,
      'device returned an empty batch of xpubs',
    );
    xpubs = [...xpubs, ...result.result.xpubs];
    forceStatusUpdate(GetAccountXpubsEvent.PIN_CARD);
    if (hasMore()) {
      await helper.sendQuery({
        fetchNext: {},
      });
    }
  } while (hasMore());

  assert(
    xpubs.length === params.derivationPaths.length,
    'device returned more xpubs than requested',
  );

  return {
    xpubs: xpubs.map(xpub => ({
      publicKey: uint8ArrayToHex(xpub.publicKey),
      chainCode: uint8ArrayToHex(xpub.chainCode),
    })),
  };
};
