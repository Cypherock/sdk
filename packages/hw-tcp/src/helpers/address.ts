export interface ITcpAddress {
  host: string;
  port: number;
}

export const DEFAULT_HOST = '127.0.0.1';
export const DEFAULT_PORT = 7703;

const PATH_PREFIX = 'tcp://';

export const createAddress = (address?: Partial<ITcpAddress>): ITcpAddress => ({
  host: address?.host ?? DEFAULT_HOST,
  port: address?.port ?? DEFAULT_PORT,
});

export const addressToPath = ({ host, port }: ITcpAddress) =>
  `${PATH_PREFIX}${host}:${port}`;

export const pathToAddress = (path: string): ITcpAddress => {
  const separator = path.lastIndexOf(':');
  const host = path.slice(PATH_PREFIX.length, separator);
  const port = Number(path.slice(separator + 1));

  if (
    !path.startsWith(PATH_PREFIX) ||
    !host ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error(`Invalid TCP device path: ${path}`);
  }

  return { host, port };
};
