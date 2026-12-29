'use client';

import { useState } from 'react';
import { IdentityConsentField } from '@/features/profile/components/identity-consent-field';
import { focusWhenFree } from '@/shared/ui/after-loading';
import { notifyError } from '@/shared/ui/notify-error';
import { useIdentityConsent } from '../../_components/use-identity-consent';

export function DocumentsConsent() {
  const consent = useIdentityConsent();
  const [isChecked, setIsChecked] = useState(false);
  const attempt = async (operation: () => Promise<unknown>) => {
    try {
      await operation();
      return true;
    } catch (error) {
      notifyError(error);
      return false;
    }
  };
  return (
    <IdentityConsentField
      inputName="identityConsent"
      grantedOn={consent.grantedOn}
      isChecked={isChecked}
      error={undefined}
      onCheck={(checked) => {
        setIsChecked(checked);
        if (checked)
          void attempt(consent.grant).then((isSaved) => {
            setIsChecked(isSaved);
            // The box is replaced by the line that says it was given.
            if (isSaved) focusWhenFree(() => document.querySelector<HTMLElement>('[data-consent-summary]'));
          });
      }}
      onWithdraw={() => {
        setIsChecked(false);
        return attempt(consent.revoke);
      }}
    />
  );
}
