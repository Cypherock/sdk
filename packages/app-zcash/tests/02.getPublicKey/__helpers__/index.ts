import * as superMocks from '../../__helpers__';
import { IGetPublicKeyTestCase } from '../__fixtures__/types';
import { Query, Result } from '../../../src/proto/generated/zcash/core';

export function setupMocks(testCase: IGetPublicKeyTestCase) {
  return superMocks.setupMocks(testCase);
}

export function clearMocks() {
  superMocks.clearMocks();
}

export function expectMockCalls(testCase: IGetPublicKeyTestCase) {
  superMocks.expectMockCalls(testCase);
}

export function queryToUint8Array(queryData: Query): Uint8Array {
  return Uint8Array.from(Query.encode(Query.create(queryData)).finish());
}

export function resultToUint8Array(resultData: Result): Uint8Array {
  return Uint8Array.from(Result.encode(Result.create(resultData)).finish());
}
