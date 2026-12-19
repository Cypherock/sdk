import * as superMocks from '../../__helpers__';
import { IGetXpubsTestCase } from '../__fixtures__/types';
import { Query, Result } from '../../../src/proto/generated/zcash/core';

export function setupMocks(testCase: IGetXpubsTestCase) {
  return superMocks.setupMocks(testCase);
}

export function clearMocks() {
  superMocks.clearMocks();
}

export function expectMockCalls(testCase: IGetXpubsTestCase) {
  superMocks.expectMockCalls(testCase);
}

export function queryToUint8Array(queryData: Query): Uint8Array {
  return Uint8Array.from(Query.encode(Query.create(queryData)).finish());
}

export function resultToUint8Array(resultData: Result): Uint8Array {
  return Uint8Array.from(Result.encode(Result.create(resultData)).finish());
}
