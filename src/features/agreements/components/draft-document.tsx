'use client';

import { useCallback } from 'react';
import { describeConditions } from '@/shared/domain/loan';
import { formatMoney } from '@/shared/lib/money';
import { DraftNotice } from '@/shared/ui/draft-notice';
import { InstallmentTable } from '@/shared/ui/installment-table';
import { KeyValues, type KeyValue } from '@/shared/ui/key-values';
import { partyNames } from '../domain/party-names';
import { SAFEGUARDS, type SafeguardId } from '../domain/safeguards';
import type { Agreement } from '../domain/types';

/** The document as it can be read inside the web. Reaching its end, or showing it whole, counts as read. */
export function DraftDocument({
  agreement,
  documentId,
  onRead,
  ownData = [],
}: {
  agreement: Agreement;
  documentId: SafeguardId;
  onRead: (id: SafeguardId) => void;
  /** The official data of the guarantor, only when the guarantor is who reads. */
  ownData?: readonly KeyValue[] | undefined;
}) {
  const { folio, version, quote } = agreement;
  const end = useCallback(
    (node: HTMLParagraphElement | null) => {
      if (!node) return;
      const observer = new IntersectionObserver((entries) => {
        if (entries.some(({ isIntersecting }) => isIntersecting)) onRead(documentId);
      });
      observer.observe(node);
      return () => observer.disconnect();
    },
    [documentId, onRead],
  );
  return (
    <article className="space-y-4 text-sm leading-relaxed wrap-anywhere">
      <DraftNotice>Vista de demostración del documento, sin validez jurídica.</DraftNotice>
      <KeyValues
        items={[
          ['Folio', folio],
          ['Versión', String(version)],
          ...partyNames(agreement),
          ...ownData,
          ['Monto prestado', `${formatMoney(quote.terms.principalCents)} MXN`],
          ['Total a pagar', `${formatMoney(quote.totalCents)} MXN`],
          ...describeConditions(quote),
        ]}
      />
      <h3 className="font-bold">Cláusulas</h3>
      <p>Las cláusulas del documento están pendientes de la redacción y aprobación legal.</p>
      <h3 className="font-bold">Tabla de pagos</h3>
      <InstallmentTable quote={quote} isFull label={`Tabla de pagos: ${SAFEGUARDS[documentId].label}`} />
      <p ref={end} className="font-semibold">
        Fin del documento.
      </p>
    </article>
  );
}
