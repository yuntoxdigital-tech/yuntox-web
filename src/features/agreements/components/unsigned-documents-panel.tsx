'use client';

import { Card } from '@/shared/ui/card';
import { Checkbox } from '@/shared/ui/checkbox';
import type { UnsignedDocument } from '../data/unsigned-document-repository';
import { SAFEGUARDS } from '../domain/safeguards';
import type { Agreement } from '../domain/types';
import { DocumentSummary } from './document-summary';
import { guarantorAcceptance } from './guarantor-acceptance';
import { UnsignedFile } from './unsigned-file';
import type { SigningReading } from './use-signing-reading';

export function UnsignedDocumentsPanel({
  agreement,
  reading,
  documents,
}: {
  agreement: Agreement;
  reading: SigningReading;
  documents: readonly UnsignedDocument[];
}) {
  return (
    <Card title="Lee antes de firmar">
      <div className="space-y-4">
        <DocumentSummary agreement={agreement} />
        {documents.map((document) => (
          <section key={document.id} className="space-y-3">
            <h3 className="font-bold wrap-anywhere">{SAFEGUARDS[document.id].label}</h3>
            <UnsignedFile folio={agreement.folio} document={document} />
          </section>
        ))}
        {agreement.role === 'guarantor' ? (
          <Checkbox
            label={guarantorAcceptance(agreement)}
            checked={reading.isAccepted}
            onChange={(event) => reading.setAccepted(event.target.checked)}
          />
        ) : null}
      </div>
    </Card>
  );
}
