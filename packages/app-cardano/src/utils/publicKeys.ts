import {
  assert,
  convertBits,
  blake2b,
  bech32Encode,
} from '@cypherock/sdk-utils';

const enum CARDANO_NETWORK_ID {
  TESTNET = 0x00,
  MAINNET = 0x01,
}

const NETWORK_ID: number = CARDANO_NETWORK_ID.TESTNET;
const STAKE_BECH32_PREFIX =
  NETWORK_ID === CARDANO_NETWORK_ID.MAINNET ? 'stake' : 'stake_test';
const PAYMENT_BECH32_PREFIX =
  NETWORK_ID === CARDANO_NETWORK_ID.MAINNET ? 'addr' : 'addr_test';

/**
 * @brief Derive payment address for cardano network
 * @details Base address, CIP-19 header type 0 (payment key hash, stake key
 * hash): https://cips.cardano.org/cip/CIP-0019
 * Bech32 prefix: https://cips.cardano.org/cip/CIP-0005
 *
 * @param paymentPublicKey  Payment derivation public key
 * @param stakePublicKey    Stake derivation public key
 *
 * @returns Payment address
 */
export const derivePaymentAddress = (
  paymentPublicKey: Uint8Array,
  stakePublicKey: Uint8Array,
): string => {
  const rawPaymentAddr = new Uint8Array(1 + 28 + 28);
  rawPaymentAddr.set(Uint8Array.from([NETWORK_ID]), 0);

  const blake2bPaymentPubKey = blake2b(paymentPublicKey, undefined, 28);
  rawPaymentAddr.set(blake2bPaymentPubKey, 1);

  const blake2bStakePubKey = blake2b(stakePublicKey, undefined, 28);
  rawPaymentAddr.set(blake2bStakePubKey, 1 + 28);

  const rawPaymentAddr5bit = convertBits(5, 8, rawPaymentAddr, true);
  assert(rawPaymentAddr5bit, 'rawPaymentAddr5bit is null');

  return bech32Encode(PAYMENT_BECH32_PREFIX, rawPaymentAddr5bit, 180);
};

/**
 * @brief Derive stake address for cardano network
 * @details Reward address, CIP-19 header type 14 (stake key hash):
 * https://cips.cardano.org/cip/CIP-0019
 * Bech32 prefix: https://cips.cardano.org/cip/CIP-0005
 *
 * @param stakePublicKey    Stake derivation public key
 *
 * @returns Stake address
 */
export const deriveStakeAddress = (stakePublicKey: Uint8Array): string => {
  const rawStakeAddr = new Uint8Array(1 + 28);
  rawStakeAddr.set(Uint8Array.from([0xe0 | NETWORK_ID]), 0); // eslint-disable-line no-bitwise

  const blake2bHashedPubKey = blake2b(stakePublicKey, undefined, 28);
  rawStakeAddr.set(blake2bHashedPubKey, 1);

  const rawStakeAddr5bit = convertBits(5, 8, rawStakeAddr, true);
  assert(rawStakeAddr5bit, 'rawStakeAddr5bit is null');

  return bech32Encode(STAKE_BECH32_PREFIX, rawStakeAddr5bit, 180);
};
