import { feedback } from '../../motion';
import { commitRange } from '../RangeSelector.types';

describe('commitRange', () => {
  let play: jest.SpyInstance;

  beforeEach(() => {
    play = jest.spyOn(feedback.selection, 'play');
  });

  afterEach(() => {
    play.mockRestore();
  });

  it('plays one selection haptic and reports a new range', () => {
    const onChange = jest.fn();
    commitRange('1W', '1D', onChange);
    expect(play).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('1W');
  });

  it('does nothing when the selected range is tapped again', () => {
    const onChange = jest.fn();
    commitRange('1D', '1D', onChange);
    expect(play).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });
});
