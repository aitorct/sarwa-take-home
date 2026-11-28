import config from '../../../../app.config';
import { darkColors, lightColors } from '../colors';

/** A config plugin's options, by its name. */
function options(name: string): unknown {
  const entry = config.plugins?.find((plugin) => Array.isArray(plugin) && plugin[0] === name);
  return Array.isArray(entry) ? entry[1] : undefined;
}

describe('the launch backgrounds', () => {
  it('give the splash screen each theme’s screen background', () => {
    expect(options('expo-splash-screen')).toMatchObject({
      backgroundColor: lightColors.bg,
      dark: { backgroundColor: darkColors.bg },
    });
  });

  it('give Android’s window the same backgrounds', () => {
    expect(options('./plugins/with-window-background')).toEqual({
      light: lightColors.bg,
      dark: darkColors.bg,
    });
  });
});
