'use client';

import { Download } from 'lucide-react';
import { saveBlob } from '@/shared/lib/save-blob';
import { Button } from '@/shared/ui/button';
import { notifyError } from '@/shared/ui/notify-error';
import { useSignedPackage } from '../data/signing-queries';
import { SIGNING_MESSAGES } from './signing-messages';

export function SignedPackageButton({ reference, folio }: { reference: string; folio: string }) {
  const signedPackage = useSignedPackage(reference);
  const download = () =>
    signedPackage.mutate(undefined, {
      onSuccess: (blob) => saveBlob(blob, `YUNTOX-${folio}-firmado.zip`),
      onError: (error) => notifyError(error, SIGNING_MESSAGES),
    });
  return (
    <Button variant="secondary" icon={Download} isLoading={signedPackage.isPending} onClick={download}>
      Descargar documento firmado
    </Button>
  );
}
