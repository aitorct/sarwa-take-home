import { keepOrder } from '../order';

describe('keepOrder', () => {
  it('adopts the incoming order at launch, when there is no order yet', () => {
    expect(keepOrder(undefined, ['NVDA', 'AAPL'], false)).toEqual(['NVDA', 'AAPL']);
    expect(keepOrder([], ['NVDA', 'AAPL'], false)).toEqual(['NVDA', 'AAPL']);
  });

  it('adopts the incoming order on a pull to refresh', () => {
    expect(keepOrder(['AAPL', 'NVDA'], ['NVDA', 'AAPL', 'MSFT'], true)).toEqual([
      'NVDA',
      'AAPL',
      'MSFT',
    ]);
  });

  it('keeps the current order through any other refetch', () => {
    expect(keepOrder(['AAPL', 'NVDA', 'MSFT'], ['NVDA', 'MSFT', 'AAPL'], false)).toEqual([
      'AAPL',
      'NVDA',
      'MSFT',
    ]);
  });

  it('drops ids the response no longer has, and appends new ones in their incoming order', () => {
    expect(keepOrder(['AAPL', 'INTC', 'NVDA'], ['TSLA', 'NVDA', 'AAPL', 'META'], false)).toEqual([
      'AAPL',
      'NVDA',
      'TSLA',
      'META',
    ]);
  });

  it('puts an id that left and returned at the end, until the next pull', () => {
    const without = keepOrder(['AAPL', 'INTC', 'NVDA'], ['AAPL', 'NVDA'], false);
    expect(without).toEqual(['AAPL', 'NVDA']);
    expect(keepOrder(without, ['AAPL', 'INTC', 'NVDA'], false)).toEqual(['AAPL', 'NVDA', 'INTC']);
  });

  it('adopts the market-cap order again after every stock hid and came back', () => {
    // HIDE=* empties the list, so the next response arrives with no order to keep.
    const empty = keepOrder(['AAPL', 'NVDA'], [], false);
    expect(empty).toEqual([]);
    expect(keepOrder(empty, ['NVDA', 'AAPL'], false)).toEqual(['NVDA', 'AAPL']);
  });
});
