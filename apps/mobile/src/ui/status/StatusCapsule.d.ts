// The type both platform files implement. Metro picks StatusCapsule.ios.tsx or
// StatusCapsule.android.tsx; TypeScript resolves this declaration.
import type { ReactElement } from 'react';

import type { StatusCapsuleProps } from './StatusCapsule.types';

export declare function StatusCapsule(props: StatusCapsuleProps): ReactElement | null;
