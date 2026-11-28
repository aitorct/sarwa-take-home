// Checks the config plugin that gives the app's Android theme a window background in each theme.
const { setWindowBackground, setWindowColor } = require('../plugins/with-window-background');

function styles() {
  return {
    resources: {
      style: [
        {
          $: { name: 'AppTheme', parent: 'Theme.AppCompat.DayNight.NoActionBar' },
          item: [{ $: { name: 'colorPrimary' }, _: '@color/colorPrimary' }],
        },
      ],
    },
  };
}

describe('with-window-background', () => {
  it('points the app theme’s window background at the color', () => {
    const [theme] = setWindowBackground(styles()).resources.style;
    expect(theme.item).toContainEqual({
      $: { name: 'android:windowBackground' },
      _: '@color/window_background',
    });
  });

  it('sets it once when the plugin runs again', () => {
    const [theme] = setWindowBackground(setWindowBackground(styles())).resources.style;
    const backgrounds = theme.item.filter((item) => item.$.name === 'android:windowBackground');
    expect(backgrounds).toHaveLength(1);
  });

  it('writes the color, replacing an earlier value', () => {
    const colors = setWindowColor(setWindowColor({ resources: {} }, '#FFFFFF'), '#EEF1FA');
    expect(colors.resources.color).toEqual([{ $: { name: 'window_background' }, _: '#EEF1FA' }]);
  });
});
