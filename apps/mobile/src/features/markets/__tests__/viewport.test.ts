import { Viewport } from '../viewport';

const bounds = (top: number, bottom: number) => ({
  getBoundingClientRect: () => ({ top, bottom }),
});
const settle = () => jest.advanceTimersByTime(250);
beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('requires positive overlap after chrome even when Legend List keeps the same candidates', () => {
  const view = new Viewport();
  view.configure(true, false, 0, 30, { expanded: 100, collapsed: 60 });
  view.setRoot(bounds(0, 500));
  view.observe('AAPL', bounds(60, 100));
  view.observe('MSFT', bounds(120, 170));
  view.observe('TSLA', bounds(470, 510));
  view.observe('BUFFER', bounds(140, 190));
  view.setCandidates(['AAPL', 'MSFT', 'TSLA']);
  settle();
  expect(view.snapshot()).toEqual(['MSFT']);
  view.scroll(20);
  settle();
  expect(view.snapshot()).toEqual(['AAPL', 'MSFT']);
});

it('releases each stacked tile separately, including on a layout change without scrolling', () => {
  const view = new Viewport();
  view.configure(true, false, 70, 0);
  view.setRoot(bounds(0, 480));
  let top = 70;
  view.observe('@tile/rise', { getBoundingClientRect: () => ({ top, bottom: top + 90 }) });
  view.observe('@tile/fall', bounds(140, 230));
  settle();
  expect(view.snapshot()).toEqual(['@tile/fall', '@tile/rise']);
  top = -20;
  view.schedule();
  settle();
  expect(view.snapshot()).toEqual(['@tile/fall']);
});

it('freezes a closing Watchlist and releases its demand on blur', () => {
  const view = new Viewport();
  view.setRoot(bounds(0, 100));
  const remove = view.observe('A', bounds(0, 60));
  view.observe('B', bounds(60, 120));
  let top = 120;
  view.observe('C', { getBoundingClientRect: () => ({ top, bottom: top + 60 }) });
  view.configure(true, false, 0, 0);
  settle();
  expect(view.snapshot()).toEqual(['A', 'B']);
  view.configure(true, true, 0, 0);
  remove();
  top = 80;
  view.schedule();
  settle();
  expect(view.snapshot()).toEqual(['A', 'B']);
  view.configure(true, false, 0, 0);
  settle();
  expect(view.snapshot()).toEqual(['B', 'C']);
  view.configure(false, false, 0, 0);
  expect(view.snapshot()).toEqual([]);
});
