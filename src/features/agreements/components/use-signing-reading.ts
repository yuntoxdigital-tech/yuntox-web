'use client';

import { useCallback, useState } from 'react';
import { readMarks, saveMark } from '../data/document-reading';
import type { SafeguardId } from '../domain/safeguards';
import { isReadyToSign, readingMark } from '../domain/signing-reading';
import type { Agreement } from '../domain/types';

/** Signing opens once every document was read to the end and, for the guarantor, its box is marked. */
export function useSigningReading(agreement: Agreement, registered?: readonly SafeguardId[]) {
  const [own, setMarks] = useState(readMarks);
  // With the API only what it registered counts: nothing read on this screen.
  const marks = registered ? registered.map((id) => readingMark(agreement, id)) : own;
  const [isAccepted, setAccepted] = useState(false);
  const isRead = (id: SafeguardId) => marks.includes(readingMark(agreement, id));
  const markRead = useCallback(
    (id: SafeguardId) => {
      const mark = readingMark(agreement, id);
      saveMark(mark);
      setMarks((current) => (current.includes(mark) ? current : [...current, mark]));
    },
    [agreement],
  );
  return { isRead, markRead, isAccepted, setAccepted, isReady: isReadyToSign(agreement, marks, isAccepted) };
}

export type SigningReading = ReturnType<typeof useSigningReading>;
