/* eslint-disable class-methods-use-this */
import {
  DeviceConnectionError,
  DeviceConnectionErrorType,
  IDevice,
  IDeviceConnection,
  PoolData,
} from '@cypherock/sdk-interfaces';
import type { Socket } from 'net';
import * as uuid from 'uuid';

import {
  FrameReader,
  FRAME_SIZE,
  getAvailableDevices,
  ITcpAddress,
  openSocket,
  pathToAddress,
  reserveAddress,
  TCP_CONNECTION_TYPE,
} from './helpers';
import { logger } from './logger';

export default class DeviceConnection implements IDeviceConnection {
  private readonly device: IDevice;

  private readonly socket: Socket;

  private readonly onClosed: () => void;

  private readonly frameReader = new FrameReader();

  private readonly pool: PoolData[] = [];

  private sequenceNumber = 0;

  private isPortOpen = true;

  private constructor(device: IDevice, socket: Socket, onClosed: () => void) {
    this.device = { ...device };
    this.socket = socket;
    this.onClosed = onClosed;

    this.socket.on('data', this.onData.bind(this));
    this.socket.on('error', this.onError.bind(this));
    this.socket.on('close', this.onClose.bind(this));
  }

  public async getConnectionType() {
    return TCP_CONNECTION_TYPE;
  }

  public static async connect(device: IDevice) {
    const address = pathToAddress(device.path);
    const release = await reserveAddress(address);

    try {
      return new DeviceConnection(device, await openSocket(address), release);
    } catch (error) {
      release();
      logger.warn('Error while connecting to device');
      logger.warn(error as Error);
      throw new DeviceConnectionError(
        DeviceConnectionErrorType.FAILED_TO_CONNECT,
      );
    }
  }

  public static async list(address?: Partial<ITcpAddress>) {
    return getAvailableDevices(address);
  }

  public static async create(address?: Partial<ITcpAddress>) {
    const devices = await getAvailableDevices(address);

    if (devices.length <= 0)
      throw new DeviceConnectionError(DeviceConnectionErrorType.NOT_CONNECTED);

    return DeviceConnection.connect(devices[0]);
  }

  public async getDeviceState() {
    return this.device.deviceState;
  }

  public async getNewSequenceNumber() {
    this.sequenceNumber += 1;
    return this.sequenceNumber;
  }

  public async getSequenceNumber() {
    return this.sequenceNumber;
  }

  public async isConnected() {
    return this.isPortOpen;
  }

  public async destroy() {
    this.socket.destroy();
    this.onClose();
  }

  // Data is received for as long as the socket is open
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  public async beforeOperation() {}

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  public async afterOperation() {}

  /**
   * Writes one frame, zero padded to 64 bytes. Unlike HID, there is no report
   * ID before the frame.
   */
  public async send(data: Uint8Array) {
    if (data.length > FRAME_SIZE) {
      throw new Error(`Packet is longer than ${FRAME_SIZE} bytes`);
    }

    if (!this.isPortOpen) {
      throw new DeviceConnectionError(
        DeviceConnectionErrorType.CONNECTION_CLOSED,
      );
    }

    const frame = Buffer.alloc(FRAME_SIZE);
    frame.set(data);

    await new Promise<void>((resolve, reject) => {
      this.socket.write(frame, error => (error ? reject(error) : resolve()));
    });
  }

  public async receive() {
    return this.pool.shift()?.data;
  }

  public async peek() {
    return [...this.pool];
  }

  private onData(data: Buffer) {
    for (const frame of this.frameReader.push(data)) {
      this.pool.push({ id: uuid.v4(), data: frame });
    }
  }

  private onClose() {
    this.isPortOpen = false;
    this.onClosed();
  }

  private onError(error: Error) {
    logger.error('Error on device connection');
    logger.error(error);
  }
}
