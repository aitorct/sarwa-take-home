// The type both platform files implement. Metro picks LargeAppBar.ios.tsx or
// LargeAppBar.android.tsx; TypeScript resolves this declaration.
import type { ReactElement } from 'react';

import type { LargeAppBarProps } from './LargeAppBar.types';

export declare function LargeAppBar(props: LargeAppBarProps): ReactElement | null;
