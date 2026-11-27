import { describe, expect, it } from 'vitest';

import { parseTailArgs } from './cli-args.ts';

describe('parseTailArgs', () => {
  it('keeps every id, with or without --seconds', () => {
    expect(parseTailArgs(['AAPL', 'MSFT'])).toEqual({ ids: ['AAPL', 'MSFT'] });
    expect(parseTailArgs(['AAPL'])).toEqual({ ids: ['AAPL'] });
    expect(parseTailArgs(['AAPL', 'MSFT', '--seconds', '60'])).toEqual({
      ids: ['AAPL', 'MSFT'],
      seconds: 60,
    });
    expect(parseTailArgs(['--seconds', '5', 'AAPL'])).toEqual({ ids: ['AAPL'], seconds: 5 });
  });

  it('names what it can’t use', () => {
    expect(parseTailArgs([])).toEqual({ error: expect.stringMatching(/Name the ids/) });
    expect(parseTailArgs(['AAPL', '--seconds'])).toEqual({
      error: expect.stringMatching(/--seconds takes/),
    });
    expect(parseTailArgs(['AAPL', '--seconds', 'soon'])).toEqual({
      error: expect.stringMatching(/--seconds takes/),
    });
    expect(parseTailArgs(['AAPL', '--raw'])).toEqual({ error: 'Unknown option --raw' });
  });
});
