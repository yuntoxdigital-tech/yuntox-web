'use client';

import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import type { Agreement } from '../domain/types';
import { ReferenceList } from './reference-list';
import { ReferencesForm } from './references-form';
import type { AgreementAction } from './use-agreement-action';

interface ReferencesSectionProps {
  agreement: Agreement;
  action: AgreementAction;
  canDeliver: boolean;
  onSaved: () => void;
}

/** The two contacts: read, and written by who delivers, folded until asked for. */
export function ReferencesSection(props: ReferencesSectionProps) {
  const { agreement, action, canDeliver, onSaved } = props;
  const [isEditing, setIsEditing] = useState(false);
  const { references } = agreement.progress;
  const isWriting = canDeliver && isEditing;
  return (
    <>
      {references && !isWriting ? <ReferenceList references={references} /> : null}
      {canDeliver && !isWriting ? (
        <Button
          variant="secondary"
          {...(references ? {} : { icon: UserPlus, fullWidth: true })}
          onClick={() => setIsEditing(true)}
        >
          {references ? 'Cambiar referencias' : 'Agregar referencias'}
        </Button>
      ) : null}
      {isWriting ? (
        <ReferencesForm
          saved={references}
          isPending={action.isPending}
          onSave={(next) =>
            action.run(
              { type: 'submitEvidence', safeguard: 'personalReferences', references: next },
              {
                success: 'Referencias guardadas.',
                onDone: () => {
                  setIsEditing(false);
                  onSaved();
                },
              },
            )
          }
        />
      ) : null}
    </>
  );
}
