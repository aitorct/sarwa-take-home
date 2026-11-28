// The type both platform files implement. Metro picks Icon.ios.tsx or Icon.android.tsx;
// TypeScript resolves this declaration.
import type { ReactElement } from 'react';

import type { IconProps } from './Icon.types';

export declare function Icon(props: IconProps): ReactElement;
