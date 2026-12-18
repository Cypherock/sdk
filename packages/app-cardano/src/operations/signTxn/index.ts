import { ISDK } from '@cypherock/sdk-core';
import {
  createStatusListener,
  assert,
  hexToUint8Array,
  uint8ArrayToHex,
  createLoggerWithPrefix,
} from '@cypherock/sdk-utils';
import { APP_VERSION } from '../../constants/appId';
import {
  SeedGenerationStatus,
  SignTxnStatus,
} from '../../proto/generated/types';
import {
  assertOrThrowInvalidResult,
  OperationHelper,
  logger as rootLogger,
  assertDerivationScheme,
  assertSigningPaths,
  assertChangeOutput,
} from '../../utils';
import { ISignTxnParams, ISignTxnResult, SignTxnEvent } from './types';

export * from './types';

const logger = createLoggerWithPrefix(rootLogger, 'SignTxn');

export const signTxn = async (
  sdk: ISDK,
  params: ISignTxnParams,
): Promise<ISignTxnResult> => {
  assert(params, 'Params should be defined');
  assert(params.walletId, 'walletId should be defined');
  assert(params.txn, 'txn should be defined');
  assert(typeof params.txn === 'object', 'txn should be an object');
  assert(
    typeof params.txn.txnDataHex === 'string',
    'txn.raw_data_hex should be a string',
  );
  assertSigningPaths(params.derivationPaths);
  if (params.change) {
    assertChangeOutput(params.change, params.derivationPaths[0]);
  }
  assertDerivationScheme(params.derivationScheme);

  await sdk.checkAppCompatibility(APP_VERSION);

  const { onStatus, forceStatusUpdate } = createStatusListener({
    enums: SignTxnEvent,
    operationEnums: SignTxnStatus,
    seedGenerationEnums: SeedGenerationStatus,
    onEvent: params.onEvent,
    logger,
  });

  const helper = new OperationHelper({
    sdk,
    queryKey: 'signTxn',
    resultKey: 'signTxn',
    onStatus,
  });

  const txnBytes = hexToUint8Array(params.txn.txnDataHex);

  await helper.sendQuery({
    initiate: {
      walletId: params.walletId,
      derivationPaths: params.derivationPaths.map(path => ({ path })),
      change: params.change,
      transactionSize: txnBytes.length,
      derivationScheme: params.derivationScheme,
    },
  });

  const { confirmation } = await helper.waitForResult();
  assertOrThrowInvalidResult(confirmation);
  forceStatusUpdate(SignTxnEvent.CONFIRM);

  await helper.sendInChunks(txnBytes, 'txnData', 'dataAccepted');

  // one signature per path, each answering its own request
  const signatures: string[] = [];
  while (signatures.length < params.derivationPaths.length) {
    await helper.sendQuery({
      signature: {},
    });
    const result = await helper.waitForResult();
    assertOrThrowInvalidResult(result.signature);
    signatures.push(uint8ArrayToHex(result.signature.signature));
  }

  forceStatusUpdate(SignTxnEvent.PIN_CARD);

  return {
    signatures,
  };
};
