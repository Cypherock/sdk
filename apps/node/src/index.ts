import DeviceConnection, {
  updateLogger as updateLoggerHid,
} from '@cypherock/sdk-hw-hid';
import DeviceConnectionSerialport from '@cypherock/sdk-hw-serialport';
import { ManagerApp, updateLogger } from '@cypherock/sdk-app-manager';
import { updateLogger as updateLoggerCore } from '@cypherock/sdk-core';
import { IDeviceConnection } from '@cypherock/sdk-interfaces';
import * as bitcoinJsLib from 'bitcoinjs-lib';
import * as nearApiJs from 'near-api-js';
import * as solanaWeb3 from '@solana/web3.js';
import { setBitcoinJSLib } from '@cypherock/sdk-app-btc';
import { setEthersLib } from '@cypherock/sdk-app-evm';
import { setNearApiJs } from '@cypherock/sdk-app-near';
import { setSolanaWeb3 } from '@cypherock/sdk-app-solana';
import { CardanoApp, DerivationScheme } from '@cypherock/sdk-app-cardano';
import { ethers } from 'ethers';
import { createServiceLogger } from './logger';

const run = async () => {
  updateLogger(createServiceLogger);
  updateLoggerCore(createServiceLogger);
  updateLoggerHid(createServiceLogger);

  setBitcoinJSLib(bitcoinJsLib);
  setEthersLib(ethers);
  setNearApiJs(nearApiJs);
  setSolanaWeb3(solanaWeb3);

  let connection: IDeviceConnection;

  try {
    connection = await DeviceConnection.create();
  } catch (error) {
    connection = await DeviceConnectionSerialport.create();
  }

  const managerApp = await ManagerApp.create(connection);

  const deviceInfo = await managerApp.getDeviceInfo();
  console.log(deviceInfo);

  const wallets = await managerApp.getWallets();
  console.log(wallets);

  const cardanoApp = await CardanoApp.create(connection);

  console.log(
    `Retrieving wallet information, you will be prompted for permission.`,
  );
  console.log(`Found ${wallets.walletList.length} wallet(s):`);

  for (const w of wallets.walletList) {
    const result = await cardanoApp.getUserVerifiedPublicKey({
      walletId: w.id,
      derivationScheme: DerivationScheme.DERIVATION_SCHEME_ICARUS,
      // CIP-1852 payment path: m/1852'/1815'/account'/0/index
      // Only the payment path is sent; the device derives the stake key
      // (m/1852'/1815'/account'/2/0) itself and returns both.
      derivationPath: [
        0x80000000 + 1852,
        0x80000000 + 1815,
        0x80000000 + 0 /* account */,
        0,
        0 /* address index */,
      ],
    });

    console.log(`\t${w.name}:`);
    console.log(`\t - ID: ${Buffer.from(w.id).toString('hex').toUpperCase()}`);
    console.log(`\t - Payment public key: ${result.publicKey.payment}`);
    console.log(`\t - Stake public key:   ${result.publicKey.stake}`);
    console.log(`\t - Payment address:    ${result.address.payment}`);
    console.log(`\t - Stake address:      ${result.address.stake}`);
  }

  cardanoApp.destroy();
  managerApp.destroy();

  // await managerApp.authDevice();
  // await managerApp.trainCard({ onWallets: async () => true });
  // await managerApp.authCard();

  // await managerApp.updateFirmware({
  //   getDevices: async () => [
  //     ...(await DeviceConnection.list()),
  //     ...(await DeviceConnectionSerialport.list()),
  //   ],
  //   createConnection: async d =>
  //     d.type === 'hid'
  //       ? DeviceConnection.connect(d)
  //       : DeviceConnectionSerialport.connect(d),
  //   allowPrerelease: true,
  // });
};

run();
