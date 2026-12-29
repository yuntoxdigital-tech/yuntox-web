'use client';

import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Notice } from '@/shared/ui/notice';
import { ProgressBar } from '@/shared/ui/progress-bar';
import { cleanName } from '../domain/documents';
import type { Upload } from './use-upload';

interface UploadStatusProps {
  upload: Upload;
  onCancel: () => void;
  onRetry: (file: File) => void;
}

export function UploadStatus({ upload, onCancel, onRetry }: UploadStatusProps) {
  const [isAsking, setIsAsking] = useState(false);
  if (upload.phase === 'idle') return null;
  if (upload.phase === 'rejected') return <Notice tone="error">{upload.message}</Notice>;
  if (upload.phase === 'sending')
    return (
      <div className="space-y-2">
        <ProgressBar
          label={`Subiendo ${cleanName(upload.file.name)}`}
          value={Math.round(upload.progress * 100)}
          max={100}
        />
        <Button variant="ghost" onClick={() => setIsAsking(true)}>
          Cancelar carga
        </Button>
        <ConfirmDialog
          isOpen={isAsking}
          title="¿Cancelar la carga?"
          confirmLabel="Sí, cancelar la carga"
          isDestructive
          isPending={false}
          onClose={() => setIsAsking(false)}
          onConfirm={() => {
            setIsAsking(false);
            onCancel();
          }}
        >
          <p className="text-sm text-muted">El archivo no se guardará.</p>
        </ConfirmDialog>
      </div>
    );
  return (
    <div className="space-y-2">
      <Notice tone="error">{upload.message}</Notice>
      <Button variant="secondary" onClick={() => onRetry(upload.file)}>
        Reintentar
      </Button>
    </div>
  );
}
