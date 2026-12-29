import type { ReactNode } from 'react';
import { Notice } from './notice';

export const DRAFT_LABEL = 'Borrador pendiente de aprobación legal';

/** The same words and style wherever a text still has to be approved. */
export const DraftNotice = ({ children }: { children?: ReactNode }) => (
  <Notice tone="warning" title={DRAFT_LABEL}>
    {children}
  </Notice>
);
