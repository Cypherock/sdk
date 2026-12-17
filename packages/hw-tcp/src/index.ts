import DeviceConnection from './deviceConnection';

export { default as DeviceConnection } from './deviceConnection';
export { TCP_CONNECTION_TYPE, DEFAULT_HOST, DEFAULT_PORT } from './helpers';
export type { ITcpAddress } from './helpers';
export { updateLogger } from './logger';

export default DeviceConnection;
