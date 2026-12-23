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
} from '../../utils';
import { ISignTxnParams, ISignTxnResult, SignTxnEvent } from './types';

export * from './types';

const logger = createLoggerWithPrefix(rootLogger, 'SignTxn');

const SIGHASH_ALL = 1;
const DEFAULT_SEQUENCE = 0xffffffff;

const assertSignTxnParams = (params: ISignTxnParams) => {
  assert(params, 'Params should be defined');
  assert(params.walletId, 'walletId should be defined');
  assert(params.derivationPath, 'derivationPath should be defined');
  assert(
    params.derivationPath.length === 3,
    'derivationPath should be of depth 3',
  );
  assert(params.txn, 'txn should be defined');
  assert(
    typeof params.getBranchIdSignature === 'function',
    'getBranchIdSignature should be defined',
  );

  const { txn } = params;
  assert(
    txn.version === 5 || txn.version === 6,
    'txn.version should be 5 or 6',
  );
  assert(txn.inputs.length > 0, 'txn.inputs should not be empty');
  assert(txn.outputs, 'txn.outputs should be defined');

  if (txn.version === 6) {
    assert(
      txn.shieldedOutputs && txn.shieldedOutputs.length > 0,
      'txn.shieldedOutputs should not be empty for version 6',
    );
    assert(
      txn.ironwoodBundle,
      'txn.ironwoodBundle should be defined for version 6',
    );
    (txn.shieldedOutputs ?? []).forEach(output => {
      assert(
        output.rseed && hexToUint8Array(output.rseed).length === 32,
        'txn.shieldedOutputs[].rseed should be 32 bytes',
      );
      assert(
        Number.isInteger(output.actionIndex) && output.actionIndex >= 0,
        'txn.shieldedOutputs[].actionIndex should be a non-negative integer',
      );
    });
  } else {
    assert(
      !txn.shieldedOutputs?.length,
      'txn.shieldedOutputs should not be defined for version 5',
    );
    assert(
      !txn.ironwoodBundle,
      'txn.ironwoodBundle should not be defined for version 5',
    );
  }
};

export const signTxn = async (
  sdk: ISDK,
  params: ISignTxnParams,
): Promise<ISignTxnResult> => {
  assertSignTxnParams(params);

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

  const { txn } = params;
  const shieldedOutputs = txn.shieldedOutputs ?? [];
  const ironwoodBundle = txn.ironwoodBundle
    ? hexToUint8Array(txn.ironwoodBundle)
    : new Uint8Array([]);

  await helper.sendQuery({
    initiate: {
      walletId: params.walletId,
      derivationPath: params.derivationPath,
    },
  });
  const { confirmation } = await helper.waitForResult();
  assertOrThrowInvalidResult(confirmation);
  assertOrThrowInvalidResult(confirmation.nonce.length === 32);
  forceStatusUpdate(SignTxnEvent.CONFIRM);

  const consensusBranchIdSignature = await params.getBranchIdSignature(
    confirmation.nonce,
    confirmation.keyIndex,
  );
  assert(
    consensusBranchIdSignature?.length === 64,
    'getBranchIdSignature should return 64 bytes',
  );

  await helper.sendQuery({
    meta: {
      version: txn.version,
      consensusBranchId: txn.consensusBranchId,
      lockTime: txn.lockTime,
      expiryHeight: txn.expiryHeight,
      inputCount: txn.inputs.length,
      outputCount: txn.outputs.length,
      shieldedOutputCount: shieldedOutputs.length,
      ironwoodBundleSize: ironwoodBundle.length,
      sighash: SIGHASH_ALL,
      consensusBranchIdSignature,
    },
  });
  const { metaAccepted } = await helper.waitForResult();
  assertOrThrowInvalidResult(metaAccepted);

  for (const input of txn.inputs) {
    // Device needs transaction hash which is reversed byte order of the transaction id
    const prevTxnHash = hexToUint8Array(input.prevTxnId).reverse();

    await helper.sendQuery({
      input: {
        prevTxnHash,
        prevOutputIndex: input.prevIndex,
        value: input.value,
        scriptPubKey: hexToUint8Array(input.scriptPubKey),
        sequence: input.sequence ?? DEFAULT_SEQUENCE,
        changeIndex: input.changeIndex,
        addressIndex: input.addressIndex,
      },
    });
    const { inputAccepted } = await helper.waitForResult();
    assertOrThrowInvalidResult(inputAccepted);
  }

  for (const output of txn.outputs) {
    await helper.sendQuery({
      output: {
        value: output.value,
        scriptPubKey: hexToUint8Array(output.scriptPubKey),
        isChange: output.isChange,
        changesIndex: output.changesIndex,
      },
    });
    const { outputAccepted } = await helper.waitForResult();
    assertOrThrowInvalidResult(outputAccepted);
  }

  for (const shieldedOutput of shieldedOutputs) {
    await helper.sendQuery({
      shieldedOutput: {
        address: shieldedOutput.address,
        value: shieldedOutput.value,
        rseed: hexToUint8Array(shieldedOutput.rseed),
        actionIndex: shieldedOutput.actionIndex,
      },
    });
    const { shieldedOutputAccepted } = await helper.waitForResult();
    assertOrThrowInvalidResult(shieldedOutputAccepted);
  }

  if (ironwoodBundle.length > 0) {
    await helper.sendInChunks(
      ironwoodBundle,
      'ironwoodChunk',
      'ironwoodChunkAccepted',
    );
  }

  const signatures: string[] = [];

  for (let i = 0; i < txn.inputs.length; i += 1) {
    await helper.sendQuery({
      signature: { index: i },
    });
    const { signature } = await helper.waitForResult();
    assertOrThrowInvalidResult(signature);
    signatures.push(uint8ArrayToHex(signature.signature));
    forceStatusUpdate(SignTxnEvent.PIN_CARD);
  }

  return { signatures };
};
