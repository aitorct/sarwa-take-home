// The type both platform files implement. Metro picks RowMenu.ios.tsx or RowMenu.android.tsx;
// TypeScript resolves this declaration.
import type { ReactElement } from 'react';

import type { RowMenuProps } from './RowMenu.types';

export declare function RowMenu(props: RowMenuProps): ReactElement | null;
