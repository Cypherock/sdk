import { ISDK } from '@cypherock/sdk-core';
import {
  createStatusListener,
  assert,
  createLoggerWithPrefix,
} from '@cypherock/sdk-utils';
import { APP_VERSION } from '../../constants/appId';
import {
  GetXpubsStatus,
  SeedGenerationStatus,
} from '../../proto/generated/types';
import {
  assertOrThrowInvalidResult,
  OperationHelper,
  logger as rootLogger,
} from '../../utils';
import { GetXpubsEvent, IGetXpubsParams, IGetXpubsResult } from './types';

export * from './types';

const logger = createLoggerWithPrefix(rootLogger, 'GetXpubs');

export const getXpubs = async (
  sdk: ISDK,
  params: IGetXpubsParams,
): Promise<IGetXpubsResult> => {
  assert(params, 'Params should be defined');
  assert(params.walletId, 'walletId should be defined');
  assert(params.derivationPaths, 'derivationPaths should be defined');
  assert(
    params.derivationPaths.length > 0,
    'derivationPaths should not be empty',
  );
  assert(
    params.derivationPaths.every(item => item.path.length === 3),
    'derivationPaths should be of depth 3',
  );

  await sdk.checkAppCompatibility(APP_VERSION);

  const { onStatus, forceStatusUpdate } = createStatusListener({
    enums: GetXpubsEvent,
    operationEnums: GetXpubsStatus,
    seedGenerationEnums: SeedGenerationStatus,
    onEvent: params.onEvent,
    logger,
  });

  const helper = new OperationHelper({
    sdk,
    queryKey: 'getXpubs',
    resultKey: 'getXpubs',
    onStatus,
  });

  await helper.sendQuery({
    initiate: {
      walletId: params.walletId,
      derivationPaths: params.derivationPaths,
    },
  });

  let xpubs: string[] = [];
  const hasMore = () => xpubs.length !== params.derivationPaths.length;
  do {
    const result = await helper.waitForResult();
    assertOrThrowInvalidResult(result.result);
    xpubs = [...xpubs, ...result.result.xpubs];
    forceStatusUpdate(GetXpubsEvent.PIN_CARD);
    if (hasMore()) {
      await helper.sendQuery({
        fetchNext: {},
      });
    }
  } while (hasMore());

  return { xpubs };
};
