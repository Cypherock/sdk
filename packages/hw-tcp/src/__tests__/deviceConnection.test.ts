import {
  DeviceConnectionError,
  DeviceConnectionErrorType,
} from '@cypherock/sdk-interfaces';
import { afterEach, beforeEach, describe, expect, test } from '@jest/globals';
import * as net from 'net';

import { DeviceConnection } from '..';

const sleep = (ms: number) =>
  new Promise(resolve => {
    setTimeout(resolve, ms);
  });

const waitFor = async (condition: () => boolean | Promise<boolean>) => {
  const deadline = Date.now() + 2000;
  while (!(await condition())) {
    if (Date.now() > deadline) throw new Error('Timed out');
    await sleep(5);
  }
};

/** Same connection rules as the emulator: the newest connection wins */
class FakeEmulator {
  public accepted = 0;

  public isRunning = true;

  public client?: net.Socket;

  public received = Buffer.alloc(0);

  private readonly server = net.createServer(socket => {
    this.accepted += 1;
    this.client?.destroy();
    socket.on('error', () => socket.destroy());

    if (!this.isRunning) {
      socket.destroy();
      return;
    }

    this.client = socket;
    socket.on('data', data => {
      this.received = Buffer.concat([this.received, data]);
    });
  });

  public start() {
    return new Promise<number>(resolve => {
      this.server.listen(0, '127.0.0.1', () =>
        resolve((this.server.address() as net.AddressInfo).port),
      );
    });
  }

  public stop() {
    this.client?.destroy();
    return new Promise<void>(resolve => {
      this.server.close(() => resolve());
    });
  }
}

describe('DeviceConnection', () => {
  let emulator: FakeEmulator;
  let port: number;

  beforeEach(async () => {
    emulator = new FakeEmulator();
    port = await emulator.start();
  });

  afterEach(async () => {
    await emulator.stop();
  });

  test('lists the emulator when it is running', async () => {
    expect(await DeviceConnection.list({ port })).toEqual([
      expect.objectContaining({
        path: `tcp://127.0.0.1:${port}`,
        type: 'tcp',
      }),
    ]);
  });

  test('lists nothing when the port is closed or the firmware is stopped', async () => {
    emulator.isRunning = false;
    expect(await DeviceConnection.list({ port })).toEqual([]);

    const unused = new FakeEmulator();
    const unusedPort = await unused.start();
    await unused.stop();
    expect(await DeviceConnection.list({ port: unusedPort })).toEqual([]);
  });

  test('listing does not disturb an open connection', async () => {
    const connection = await DeviceConnection.create({ port });
    await waitFor(() => emulator.accepted === 2);

    expect(await DeviceConnection.list({ port })).toHaveLength(1);
    await sleep(100);

    expect(emulator.accepted).toBe(2);
    expect(await connection.isConnected()).toBe(true);
    await connection.destroy();
  });

  test('a connection made while listing is not replaced', async () => {
    const [device] = await DeviceConnection.list({ port });
    const listing = DeviceConnection.list({ port });
    const connection = await DeviceConnection.connect(device);
    await Promise.all([listing, DeviceConnection.list({ port })]);
    await sleep(100);

    expect(await connection.isConnected()).toBe(true);
    await connection.destroy();
  });

  test('sends zero padded 64 byte frames without a report ID', async () => {
    const connection = await DeviceConnection.create({ port });
    await connection.send(Uint8Array.from([0x55, 0x55, 1]));
    await waitFor(() => emulator.received.length >= 64);

    const expected = Buffer.alloc(64);
    expected.set([0x55, 0x55, 1]);
    expect(emulator.received).toEqual(expected);

    await expect(connection.send(new Uint8Array(65))).rejects.toThrow();
    await connection.destroy();
  });

  test('reassembles frames from partial and combined reads', async () => {
    const connection = await DeviceConnection.create({ port });
    await waitFor(() => emulator.accepted === 2);
    const data = Buffer.concat([1, 2, 3].map(v => Buffer.alloc(64, v)));

    emulator.client?.write(data.subarray(0, 40));
    await sleep(20);
    expect(await connection.peek()).toHaveLength(0);
    emulator.client?.write(data.subarray(40));
    await waitFor(async () => (await connection.peek()).length === 3);

    for (const value of [1, 2, 3]) {
      expect(await connection.receive()).toEqual(
        new Uint8Array(64).fill(value),
      );
    }
    expect(await connection.receive()).toBeUndefined();
    await connection.destroy();
  });

  test('reports a closed socket as a disconnected device', async () => {
    const connection = await DeviceConnection.create({ port });
    await waitFor(() => emulator.accepted === 2);
    emulator.client?.destroy();
    await waitFor(async () => !(await connection.isConnected()));

    await expect(connection.send(new Uint8Array(64))).rejects.toEqual(
      new DeviceConnectionError(DeviceConnectionErrorType.CONNECTION_CLOSED),
    );
    // The address is released, so it is probed again
    expect(await DeviceConnection.list({ port })).toHaveLength(1);
    expect(emulator.accepted).toBe(3);
  });

  test('rejects an invalid path and a closed port', async () => {
    const [device] = await DeviceConnection.list({ port });

    await expect(
      DeviceConnection.connect({ ...device, path: '/dev/hidraw0' }),
    ).rejects.toThrow('Invalid TCP device path');

    await emulator.stop();
    await expect(DeviceConnection.connect(device)).rejects.toThrow(
      DeviceConnectionError,
    );
    emulator = new FakeEmulator();
    await emulator.start();
  });
});
