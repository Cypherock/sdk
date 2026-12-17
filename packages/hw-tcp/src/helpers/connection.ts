import { DeviceState, IDevice } from '@cypherock/sdk-interfaces';
import * as net from 'net';
import { addressToPath, createAddress, ITcpAddress } from './address';

export const TCP_CONNECTION_TYPE = 'tcp';

const CONNECT_TIMEOUT = 2000;
/**
 * The emulator accepts and immediately closes the socket when its firmware is
 * not running, so a probe needs to stay connected for a moment.
 */
const PROBE_SETTLE_TIME = 50;

/**
 * The emulator serves one host at a time and a new connection closes the
 * previous one. So this process must not probe an address it is already
 * connected to, nor connect while a probe is still running.
 */
const addressesInUse = new Map<string, number>();
const pendingProbes = new Map<string, Promise<boolean>>();

export const openSocket = (address: ITcpAddress) =>
  new Promise<net.Socket>((resolve, reject) => {
    const socket = net.connect(address);

    const onError = (error: Error) => {
      socket.destroy();
      reject(error);
    };

    socket.setTimeout(CONNECT_TIMEOUT, () =>
      onError(new Error(`Timed out connecting to ${addressToPath(address)}`)),
    );
    socket.once('error', onError);
    socket.once('connect', () => {
      socket.setTimeout(0);
      socket.removeAllListeners('timeout');
      socket.removeListener('error', onError);
      socket.setNoDelay(true);
      resolve(socket);
    });
  });

/**
 * Marks the address as used by this process. Returns the function to release it.
 */
export const reserveAddress = async (address: ITcpAddress) => {
  const path = addressToPath(address);
  addressesInUse.set(path, (addressesInUse.get(path) ?? 0) + 1);

  let isReleased = false;
  const release = () => {
    if (isReleased) return;
    isReleased = true;

    const count = (addressesInUse.get(path) ?? 1) - 1;
    if (count > 0) addressesInUse.set(path, count);
    else addressesInUse.delete(path);
  };

  await pendingProbes.get(path);

  return release;
};

const probe = async (address: ITcpAddress) => {
  let socket: net.Socket;

  try {
    socket = await openSocket(address);
  } catch (error) {
    return false;
  }

  return new Promise<boolean>(resolve => {
    const finish = (isAvailable: boolean) => {
      socket.destroy();
      resolve(isAvailable);
    };

    const timeout = setTimeout(() => finish(true), PROBE_SETTLE_TIME);
    const onClosed = () => {
      clearTimeout(timeout);
      finish(false);
    };

    socket.on('error', onClosed);
    socket.on('close', onClosed);
    // 'close' is only emitted once the incoming data is consumed
    socket.resume();
  });
};

const isAvailable = async (address: ITcpAddress) => {
  const path = addressToPath(address);

  if (addressesInUse.has(path)) return true;

  let pending = pendingProbes.get(path);
  if (!pending) {
    pending = probe(address).finally(() => pendingProbes.delete(path));
    pendingProbes.set(path, pending);
  }

  return pending;
};

export const getAvailableDevices = async (
  params?: Partial<ITcpAddress>,
): Promise<IDevice[]> => {
  const address = createAddress(params);

  if (!(await isAvailable(address))) return [];

  return [
    {
      path: addressToPath(address),
      deviceState: DeviceState.MAIN,
      vendorId: 0x3503,
      productId: 0x0103,
      serial: 'x1-emulator',
      type: TCP_CONNECTION_TYPE,
    },
  ];
};
