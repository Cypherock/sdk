import { assert, uint8ArrayToHex } from '@cypherock/sdk-utils';
import {
  OperationHelper,
  assertOrThrowInvalidResult,
  derivePaymentAddress,
  deriveStakeAddress,
} from '../../utils';
import { IGetPublicKeysParams, GetPublicKeysEvent } from './types';

export * from './types';

export const runGetPublicKeysOnDevice = async (
  helper:
    | OperationHelper<'getPublicKeys', 'getPublicKeys'>
    | OperationHelper<'getUserVerifiedPublicKey', 'getUserVerifiedPublicKey'>,
  params: IGetPublicKeysParams,
  forceStatusUpdate: (flowStatus: number) => void,
  isUserVerified = false,
) => {
  await helper.sendQuery({
    initiate: {
      walletId: params.walletId,
      derivationPaths: params.derivationPaths,
      derivationScheme: params.derivationScheme,
    },
  });

  const publicKeys: { paymentKeys: Uint8Array[]; stakeKeys: Uint8Array[] } = {
    paymentKeys: [],
    stakeKeys: [],
  };

  /*
   * Only the user-verified flow shows the stake address on the device, after
   * which the device sends a `stake_verify` hint before the keys.
   *
   * The `result` query is required there even though the cardano app never
   * reads it: results are polled, and the device keeps returning its last
   * result (`stake_verify`) until the host sends a new query. In the batch
   * flow the first message is already the `result`, so no query is sent.
   */
  if (isUserVerified) {
    const stakeResult = await helper.waitForResult();
    assertOrThrowInvalidResult(stakeResult.stakeVerify);
    forceStatusUpdate(GetPublicKeysEvent.VERIFY_STAKE);

    await helper.sendQuery({
      result: {},
    });
  }

  const hasMore = () =>
    publicKeys.paymentKeys.length !== params.derivationPaths.length;
  do {
    const result = await helper.waitForResult();
    assertOrThrowInvalidResult(result.result);
    assert(
      result.result.paymentPubKeys.length > 0,
      'device returned an empty batch of public keys',
    );
    publicKeys.paymentKeys = [
      ...publicKeys.paymentKeys,
      ...result.result.paymentPubKeys,
    ];
    publicKeys.stakeKeys = [
      ...publicKeys.stakeKeys,
      ...result.result.stakePubKeys,
    ];
    forceStatusUpdate(GetPublicKeysEvent.PIN_CARD);
    if (hasMore()) {
      await helper.sendQuery({
        fetchNext: {},
      });
    }
  } while (hasMore());

  if (isUserVerified) {
    forceStatusUpdate(GetPublicKeysEvent.VERIFY_PAYMENT);
  }

  const addresses: { stake: string[]; payment: string[] } = {
    stake: [],
    payment: [],
  };
  for (let i = 0; i < publicKeys.paymentKeys.length; i += 1) {
    const stakeKey = publicKeys.stakeKeys[i];
    const paymentKey = publicKeys.paymentKeys[i];
    addresses.stake.push(deriveStakeAddress(stakeKey));
    addresses.payment.push(derivePaymentAddress(paymentKey, stakeKey));
  }

  return {
    publicKeys: {
      payment: publicKeys.paymentKeys.map(e => uint8ArrayToHex(e)),
      stake: publicKeys.stakeKeys.map(e => uint8ArrayToHex(e)),
    },
    addresses,
  };
};
