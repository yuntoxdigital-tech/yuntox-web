'use client';

import { Dialog } from '@/shared/ui/dialog';
import { DocumentContent, type DocumentContentProps } from './document-content';

export const DocumentViewer = ({ onClose, ...content }: DocumentContentProps & { onClose: () => void }) => (
  <Dialog isOpen title={content.title} onClose={onClose}>
    <DocumentContent {...content} />
  </Dialog>
);
