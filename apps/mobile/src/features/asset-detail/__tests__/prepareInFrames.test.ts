import { preparePoints, preparePointsInFrames, type PrepareOptions } from '../chart/prepare';
import type { ChartPoint } from '../chart/resample';

const T0 = 1_795_768_800_000;
const OPTIONS: PrepareOptions = {
  range: '1W',
  precision: 2,
  locale: 'en-US',
  hour12: true,
  timeZone: 'UTC',
};

function points(count: number): ChartPoint[] {
  return Array.from({ length: count }, (_, index) => {
    const price = (100 + index / 10).toFixed(2);
    return { ts: T0 + index * 60_000, price, value: Number(price) };
  });
}

describe('preparing a range over several frames', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('gives the same text as preparing it at once, from the next frame', () => {
    const done = jest.fn();
    preparePointsInFrames(points(240), OPTIONS, done);
    expect(done).not.toHaveBeenCalled();
    jest.runAllTimers();
    expect(done).toHaveBeenCalledTimes(1);
    expect(done.mock.calls[0]![0]).toEqual(preparePoints(points(240), OPTIONS));
  });

  it('stops each slice once its time is up and goes on in the next frame', () => {
    const frames = jest.spyOn(globalThis, 'requestAnimationFrame');
    const done = jest.fn();
    // With no time to spare, each frame prepares one point.
    preparePointsInFrames(points(10), OPTIONS, done, 0);
    jest.runAllTimers();
    expect(frames).toHaveBeenCalledTimes(10);
    expect(done.mock.calls[0]![0]).toHaveLength(10);
    frames.mockRestore();
  });

  it('prepares nothing once canceled', () => {
    const done = jest.fn();
    const cancel = preparePointsInFrames(points(240), OPTIONS, done);
    cancel();
    jest.runAllTimers();
    expect(done).not.toHaveBeenCalled();
  });

  it('finishes at once with no points', () => {
    const done = jest.fn();
    preparePointsInFrames([], OPTIONS, done);
    jest.runAllTimers();
    expect(done).toHaveBeenCalledWith([]);
  });
});
