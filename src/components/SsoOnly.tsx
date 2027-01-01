import type { ReactNode } from 'react';
import { SSO_ENABLED } from '../flags';

/** Renders its children only while SSO_ENABLED is true. For use in MDX. */
export default function SsoOnly({ children }: { children: ReactNode }): ReactNode {
  return SSO_ENABLED ? children : null;
}
