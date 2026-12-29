'use client';

import { X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import type { SafeguardId } from '../domain/safeguards';
import { RejectDialog } from './reject-dialog';
import type { AgreementAction } from './use-agreement-action';
import { discard } from './use-upload';

interface DocumentReviewProps {
  safeguard: SafeguardId;
  label: string;
  action: AgreementAction;
  /** The file under review, if one was sent. */
  fileId: string | undefined;
  /** To bring the focus somewhere when these buttons go away. */
  onReviewed: () => void;
}

/** Who reviews only reads and, if needed, rejects with a reason. */
export function DocumentReview({ safeguard, label, action, fileId, onReviewed }: DocumentReviewProps) {
  const [isRejecting, setIsRejecting] = useState(false);
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" icon={X} disabled={action.isPending} onClick={() => setIsRejecting(true)}>
        Rechazar
      </Button>
      {isRejecting ? (
        <RejectDialog
          label={label}
          isPending={action.isPending}
          onClose={() => setIsRejecting(false)}
          onReject={(reason) =>
            action.run(
              { type: 'rejectEvidence', safeguard, reason },
              {
                success: 'Documento rechazado.',
                onDone: () => {
                  setIsRejecting(false);
                  // The requirement asks for another file, so this copy has no use.
                  if (fileId) discard(fileId);
                  onReviewed();
                },
              },
            )
          }
        />
      ) : null}
    </div>
  );
}
