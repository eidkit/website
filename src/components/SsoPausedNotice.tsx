import Link from '@docusaurus/Link';
import Translate, { translate } from '@docusaurus/Translate';
import Admonition from '@theme/Admonition';
import type { ReactNode } from 'react';
import { SSO_ENABLED } from '../flags';

/** Warns that SSO is paused. Renders nothing while SSO_ENABLED is true. */
export default function SsoPausedNotice(): ReactNode {
  if (SSO_ENABLED) return null;
  return (
    <Admonition
      type="warning"
      title={translate({ id: 'sso.paused.notice.title', message: 'EidKit SSO este suspendat temporar' })}
    >
      <p>
        <Translate
          id="sso.paused.notice.body"
          values={{
            email: <Link href="mailto:hello@eidkit.ro">hello@eidkit.ro</Link>,
          }}
        >
          {'Serviciul EidKit SSO nu este disponibil momentan. Informațiile despre SSO de pe această pagină descriu serviciul așa cum funcționează când este activ. SDK-ul pentru Android și iOS nu este afectat. Întrebări: {email}.'}
        </Translate>
      </p>
    </Admonition>
  );
}
