'use client';

import { Download, Share2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Checkbox } from '@/shared/ui/checkbox';
import type { KeyValue } from '@/shared/ui/key-values';
import { notifyError } from '@/shared/ui/notify-error';
import { agreementPdfBlob, downloadAgreementPdf } from '../data/agreement-pdf';
import { signableDocuments } from '../domain/rules';
import { SAFEGUARDS, type SafeguardId } from '../domain/safeguards';
import type { Agreement } from '../domain/types';
import { DocumentSummary } from './document-summary';
import { DraftDocument } from './draft-document';
import { guarantorAcceptance } from './guarantor-acceptance';
import { shareDocument } from './share-document';
import type { SigningReading } from './use-signing-reading';

/** What is going to be signed, read before the signature opens. */
export function SigningReadingPanel({
  agreement,
  reading,
  ownData,
}: {
  agreement: Agreement;
  reading: SigningReading;
  ownData?: readonly KeyValue[] | undefined;
}) {
  const documents = signableDocuments(agreement);

  const download = async (id: SafeguardId) => {
    try {
      await downloadAgreementPdf(agreement, { id, title: SAFEGUARDS[id].label });
    } catch (error) {
      notifyError(error);
    }
  };
  const share = async (id: SafeguardId) => {
    try {
      const blob = await agreementPdfBlob(
        agreement,
        { id, title: SAFEGUARDS[id].label },
        'BORRADOR SIN VALIDEZ JURÍDICA',
      );
      await shareDocument(
        new File([blob], `YUNTOX-borrador-${id}-${agreement.folio}.pdf`, { type: 'application/pdf' }),
      );
    } catch (error) {
      notifyError(error);
    }
  };

  return (
    <Card title="Lee antes de firmar" description="La firma se activa al llegar al final de cada documento.">
      <div className="space-y-4">
        <DocumentSummary agreement={agreement} />
        {documents.map((id) => (
          <section key={id} className="space-y-3">
            <h3 className="font-bold wrap-anywhere">{SAFEGUARDS[id].label}</h3>
            <p className="text-sm text-muted">{reading.isRead(id) ? 'Leído' : 'Por leer'}</p>
            <div
              role="region"
              aria-label={SAFEGUARDS[id].label}
              // Reachable with the keyboard, which is how it is scrolled without a pointer.
              tabIndex={0}
              className="max-h-[60dvh] overflow-y-auto rounded-control border border-line p-[min(1rem,3vw)]"
            >
              <DraftDocument
                agreement={agreement}
                documentId={id}
                onRead={reading.markRead}
                ownData={ownData}
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="secondary"
                icon={Download}
                aria-label={`Descargar PDF: ${SAFEGUARDS[id].label}`}
                onClick={() => void download(id)}
              >
                Descargar PDF
              </Button>
              <Button
                variant="secondary"
                icon={Share2}
                aria-label={`Compartir: ${SAFEGUARDS[id].label}`}
                onClick={() => void share(id)}
              >
                Compartir
              </Button>
            </div>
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
