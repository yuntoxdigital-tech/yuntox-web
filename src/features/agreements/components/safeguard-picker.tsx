'use client';

import { useState } from 'react';
import type { Agreement } from '../domain/types';
import { OpenedPicker } from './opened-picker';

/** Restarting opens the step again on the newest version. */
export function SafeguardPicker({ agreement }: { agreement: Agreement }) {
  const [restarts, setRestarts] = useState(0);
  return <OpenedPicker key={restarts} agreement={agreement} onRestart={() => setRestarts(restarts + 1)} />;
}
