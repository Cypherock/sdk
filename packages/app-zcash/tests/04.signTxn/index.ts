import { MockDeviceConnection } from '@cypherock/sdk-interfaces';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from '@jest/globals';

import { clearMocks, expectMockCalls, setupMocks } from './__helpers__';
import fixtures from './__fixtures__';
import { keyIndex, nonce } from './__fixtures__/common';

import { ZcashApp } from '../../src';

describe('zcashApp.signTxn', () => {
  let connection: MockDeviceConnection;
  let zcashApp: ZcashApp;

  beforeEach(async () => {
    clearMocks();

    connection = await MockDeviceConnection.create();
    zcashApp = await ZcashApp.create(connection);
  });

  afterEach(async () => {
    await zcashApp.destroy();
  });

  describe('should be able to get signatures', () => {
    fixtures.valid.forEach(testCase => {
      test(testCase.name, async () => {
        const onEvent = setupMocks(testCase);
        const getBranchIdSignature = jest.fn(
          testCase.params.getBranchIdSignature,
        );

        const output = await zcashApp.signTxn({
          ...testCase.params,
          onEvent,
          getBranchIdSignature,
        });
        expect(output).toEqual(testCase.output);
        expect(getBranchIdSignature).toHaveBeenCalledTimes(1);
        expect(getBranchIdSignature).toHaveBeenCalledWith(nonce, keyIndex);

        expectMockCalls(testCase);
      });
    });
  });

  describe('should throw error with invalid arguments', () => {
    fixtures.invalidArgs.forEach(testCase => {
      test(testCase.name, async () => {
        setupMocks(testCase);

        const rejectedPromise = zcashApp.signTxn(testCase.params);

        await expect(rejectedPromise).rejects.toThrow(testCase.errorInstance);
        if (testCase.errorMessage) {
          try {
            await rejectedPromise;
          } catch (error: any) {
            expect(error.message).toMatch(testCase.errorMessage);
          }
        }
      });
    });
  });

  describe('should throw error when device returns invalid data', () => {
    fixtures.invalidData.forEach(testCase => {
      test(testCase.name, async () => {
        setupMocks(testCase);

        const rejectedPromise = zcashApp.signTxn(testCase.params);

        await expect(rejectedPromise).rejects.toThrow(testCase.errorInstance);
        if (testCase.errorMessage) {
          try {
            await rejectedPromise;
          } catch (error: any) {
            expect(error.message).toMatch(testCase.errorMessage);
          }
        }

        expectMockCalls(testCase);
      });
    });
  });

  describe('should throw error when device returns error', () => {
    fixtures.error.forEach(testCase => {
      test(testCase.name, async () => {
        setupMocks(testCase);

        const rejectedPromise = zcashApp.signTxn(testCase.params);

        await expect(rejectedPromise).rejects.toThrow(testCase.errorInstance);
        if (testCase.errorMessage) {
          await expect(rejectedPromise).rejects.toThrowError(
            testCase.errorMessage,
          );
        }

        expectMockCalls(testCase);
      });
    });
  });
});
