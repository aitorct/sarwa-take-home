/** The app bar's bottom edge, from the window's top, in dp: the status bar included. */
export type AppBarHeights = {
  /** Expanded, with the large title. It grows with the title at large font sizes. */
  expanded: number;
  /** Collapsed, with the small title. */
  collapsed: number;
};

export type LargeAppBarProps = {
  /** The screen's title, such as "Stocks". */
  title: string;
  /** The React tag of the list's native scroll view, which the bar follows. */
  scrollViewTag: number | undefined;
  /** The heights the bar last reported, or the defaults until it has measured. */
  heights: AppBarHeights;
  /** Called when the bar has measured new heights, as at a new font scale. */
  onHeightsChange: (heights: AppBarHeights) => void;
};
