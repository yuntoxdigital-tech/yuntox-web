'use client';

import { createContext, useContext } from 'react';
import type { LoanField } from '../domain/changed-fields';

export const ModifiedFields = createContext<ReadonlySet<LoanField>>(new Set());

export const useIsModified = (field: LoanField): boolean => useContext(ModifiedFields).has(field);
