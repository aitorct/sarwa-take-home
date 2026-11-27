import { darkColors, lightColors } from './colors';
import { darkShadows, lightShadows, radius, size, space } from './layout';
import { typography } from './typography';

export const lightTheme = {
  colors: lightColors,
  typography,
  space,
  size,
  radius,
  shadow: lightShadows,
};

export const darkTheme: typeof lightTheme = {
  colors: darkColors,
  typography,
  space,
  size,
  radius,
  shadow: darkShadows,
};
