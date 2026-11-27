// The type both platform files implement. Metro picks RangeSelector.ios.tsx or
// RangeSelector.android.tsx; TypeScript resolves this declaration.
import type { ReactElement } from 'react';

import type { RangeSelectorProps } from './RangeSelector.types';

export declare function RangeSelector<K extends string>(props: RangeSelectorProps<K>): ReactElement;
