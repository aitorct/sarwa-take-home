// The type both platform files implement. Metro picks Button.ios.tsx or Button.android.tsx;
// TypeScript resolves this declaration.
import type { ReactElement } from 'react';

import type { ButtonProps } from './Button.types';

export declare function Button(props: ButtonProps): ReactElement;
