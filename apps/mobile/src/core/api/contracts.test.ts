// Keeps the app's path to @markets/contracts working: Jest resolves the package and compiles its
// TypeScript source, and Zod runs here as it does on the devices. Plan 005's client lives here.
import {
  ApiError,
  AssetDetail,
  AssetListResponse,
  ClientMessage,
  HistoryResponse,
  PROTOCOL_VERSION,
  Quote,
  ServerMessage,
} from '@markets/contracts';
import * as fixtures from '@markets/contracts/fixtures';

describe('@markets/contracts in the app', () => {
  it('parses every fixture', () => {
    expect(Quote.parse(fixtures.quote)).toEqual(fixtures.quote);
    expect(AssetListResponse.parse(fixtures.assetListResponse)).toEqual(fixtures.assetListResponse);
    expect(AssetDetail.parse(fixtures.assetDetail)).toEqual(fixtures.assetDetail);
    expect(HistoryResponse.parse(fixtures.historyResponse)).toEqual(fixtures.historyResponse);
    expect(ApiError.parse(fixtures.apiError)).toEqual(fixtures.apiError);
    for (const message of [fixtures.subscribeMessage, fixtures.unsubscribeMessage]) {
      expect(ClientMessage.parse(message)).toEqual(message);
    }
    for (const message of [
      fixtures.snapshotMessage,
      fixtures.quotesMessage,
      fixtures.heartbeatMessage,
      fixtures.errorMessage,
    ]) {
      expect(ServerMessage.parse(message)).toEqual(message);
    }
  });

  it('rejects a message from another version', () => {
    expect(PROTOCOL_VERSION).toBe(1);
    const result = ServerMessage.safeParse({ ...fixtures.heartbeatMessage, v: 2 });
    expect(result.success).toBe(false);
  });
});
