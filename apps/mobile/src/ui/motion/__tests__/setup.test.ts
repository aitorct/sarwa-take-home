import * as SplashScreen from 'expo-splash-screen';

import '../setup';
import { duration } from '../tokens';

jest.mock('expo-splash-screen', () => ({ setOptions: jest.fn() }));
jest.mock('../feedback', () => ({ prepareFeedback: jest.fn() }));

describe('the motion setup', () => {
  it('cross-fades the splash screen into the first frame over the standard duration', () => {
    expect(SplashScreen.setOptions).toHaveBeenCalledWith({
      fade: true,
      duration: duration.standard,
    });
  });
});
