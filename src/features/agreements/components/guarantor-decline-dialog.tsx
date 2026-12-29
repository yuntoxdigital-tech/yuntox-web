'use client';

import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { ChoiceGroup } from '@/shared/ui/choice-group';
import { Dialog } from '@/shared/ui/dialog';
import { DECLINE_REASONS, type DeclineReason } from '../domain/guarantor';

interface GuarantorDeclineDialogProps {
  isOpen: boolean;
  isPending: boolean;
  onClose: () => void;
  onConfirm: (reason: DeclineReason | undefined) => void;
}

export function GuarantorDeclineDialog({
  isOpen,
  isPending,
  onClose,
  onConfirm,
}: GuarantorDeclineDialogProps) {
  const [reason, setReason] = useState<DeclineReason>();
  return (
    <Dialog isOpen={isOpen} title="¿No puedes ser aval?" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-muted">Se avisa a quien te invitó.</p>
        <ChoiceGroup<DeclineReason>
          legend="Motivo (opcional)"
          name="declineReason"
          options={DECLINE_REASONS}
          {...(reason ? { selected: reason } : {})}
          onChange={(event) => setReason(event.target.value as DeclineReason)}
        />
        {/* With the content, not in a fixed footer, which at 200% left no room to read an option. */}
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            Volver
          </Button>
          <Button isLoading={isPending} onClick={() => onConfirm(reason)}>
            Sí, no puedo
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
