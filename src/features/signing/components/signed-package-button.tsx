'use client';

import { Download } from 'lucide-react';
import { DOCUMENT_NAMES, type SignableDocument } from '@/shared/domain/signing';
import { saveBlob } from '@/shared/lib/save-blob';
import { Button } from '@/shared/ui/button';
import { notifyError } from '@/shared/ui/notify-error';
import { useSignedPackage } from '../data/signing-queries';
import { SIGNING_MESSAGES } from './signing-messages';

interface SignedPackageButtonProps {
  reference: string;
  folio: string;
  type: SignableDocument;
}

export function SignedPackageButton({ reference, folio, type }: SignedPackageButtonProps) {
  const signedPackage = useSignedPackage(reference, type);
  const { shortName } = DOCUMENT_NAMES[type];
  const download = () =>
    signedPackage.mutate(undefined, {
      onSuccess: (blob) => saveBlob(blob, `YUNTOX-${folio}-${shortName}-firmado.zip`),
      onError: (error) => notifyError(error, SIGNING_MESSAGES),
    });
  return (
    <Button variant="secondary" icon={Download} isLoading={signedPackage.isPending} onClick={download}>
      Descargar {shortName} firmado
    </Button>
  );
}
