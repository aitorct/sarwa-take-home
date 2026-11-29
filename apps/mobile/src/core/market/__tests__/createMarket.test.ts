import { onlineManager } from '@tanstack/react-query';

import { GRACE_MS } from '@/core/status/health';

import { createTestMarket } from '../testing';

describe('a market’s requests', () => {
  it('ask for the app’s language, so the server translates what it can', async () => {
    const { market, requestHeaders } = createTestMarket({ language: 'ar' });
    await market.api.client.getJson('/assets').catch(() => undefined);
    expect(requestHeaders[0]).toMatchObject({ 'accept-language': 'ar' });
  });
});

describe('a market and the query managers', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    onlineManager.setOnline(true);
  });

  afterEach(() => {
    onlineManager.setOnline(true);
    jest.useRealTimers();
  });

  it('leaves the online manager to the app’s market when it follows no queries, as the gallery’s', () => {
    const gallery = createTestMarket({ followQueries: false });
    gallery.market.start();
    // Its socket never opens, so its health shows a problem once the grace period ends.
    jest.advanceTimersByTime(GRACE_MS + 1000);
    expect(gallery.market.health.get().problem).toBeDefined();
    expect(onlineManager.isOnline()).toBe(true);
    gallery.market.stop();
    expect(onlineManager.isOnline()).toBe(true);
  });

  it('points the online manager at its health by default, as the app’s market', () => {
    const app = createTestMarket();
    app.market.start();
    jest.advanceTimersByTime(GRACE_MS + 1000);
    expect(onlineManager.isOnline()).toBe(false);
    app.market.stop();
  });
});
