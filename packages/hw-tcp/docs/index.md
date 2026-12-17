# TCP DeviceConnection

Package name: `@cypherock/sdk-hw-tcp`

This package allows you to connect with the Cypherock X1 emulator over TCP. It is
meant for development and testing only; a Cypherock X1 hardware wallet does not
support TCP.

Supported Platform includes `NodeJS`, `Electron`

The emulator serves one host at a time, and a new connection closes the previous
one. `list()` and `create()` open a short connection to check if the emulator is
running, so they disconnect any other process using it. They do not disturb a
connection which is already open in the same process.

## 1. Usage

Install packages: `npm i @cypherock/sdk-hw-tcp`

```ts
import { DeviceConnection } from '@cypherock/sdk-hw-tcp';

const connection = await DeviceConnection.create();
```

## 2. Static Methods

### 2.1. `async DeviceConnection.create(address?: { host?: string; port?: number })`

Creates a connection instance of the running emulator. Throws error if it is not
running.

**Arguments**:<br/>
`address`: Address of the emulator, `127.0.0.1:7703` by default

**Result**: `Promise<DeviceConnection>`

**Example:**

```ts
const connection = await DeviceConnection.create();
```

### 2.2. `async DeviceConnection.list(address?: { host?: string; port?: number })`

Lists the emulator if it is running

**Arguments**:<br/>
`address`: Address of the emulator, `127.0.0.1:7703` by default

**Result**: `Promise<IDevice[]>`

**Example:**

```ts
const deviceList = await DeviceConnection.list();
```

### 2.3. `async DeviceConnection.connect(device: IDevice)`

Creates a connection instance of the provided device.

**Arguments**:<br/>
`device`: `IDevice`

**Result**: `Promise<DeviceConnection>`

**Example:**

```ts
const deviceList = await DeviceConnection.list();

if (deviceList.length === 0) {
  throw new Error('No device found');
}

const connection = await DeviceConnection.connect(deviceList[0]);
```

## 3. Methods

### 3.1. `async connection.isConnected()`

Returns if the device is connected

**Arguments**: `None`

**Result**: `Promise<boolean>`

**Example:**

```ts
console.log(await connection.isConnected());
```

### 3.2. `async connection.getDeviceState()`

Returns the state of the device.

**Arguments**: `None`

**Result**: `Promise<DeviceState>`

```
enum DeviceState {
  BOOTLOADER,
  INITIAL,
  MAIN,
}
```

**Example:**

```ts
console.log(await connection.getDeviceState());
```

### 3.3. `async connection.destroy()`

Destroys the connection instance.

**Arguments**: `None`

**Result**: `Promise<void>`

**Example:**

```ts
await connection.destroy();
```

## 4. Methods you won't need in most cases

Documentation pending
