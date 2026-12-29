'use client';

import { useRef, useState } from 'react';
import { counterpartyNameError } from '@/features/agreements/domain/rules';

/** The name of the other person, inside the calculator form. `kept` is used where something else keeps it. */
export function useCounterparty(initial: string, kept?: { value: string; write: (name: string) => void }) {
  const [own, setOwn] = useState(initial);
  const name = kept ? kept.value : own;
  const setName = kept ? kept.write : setOwn;
  const [isRequired, setIsRequired] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  /** Focuses the field and returns false when the name is missing. */
  const check = () => {
    if (!counterpartyNameError(name)) return true;
    setIsRequired(true);
    field.current?.focus();
    return false;
  };
  return {
    name: name.trim(),
    check,
    fieldProps: {
      value: name,
      ref: field,
      onChange: setName,
      error: isRequired ? counterpartyNameError(name) : undefined,
    },
    require: () => setIsRequired(true),
  };
}
