import { applyCommand, type AgreementCommand } from './lifecycle';
import { asGuarantor, mergeGuarantor } from './participation';
import type { Agreement } from './types';

export const GUARANTOR_CONTACT = { name: 'Persona Aval', whatsapp: '5500000012', email: 'aval@example.com' };

export const PROOF: AgreementCommand = {
  type: 'submitGuarantorProof',
  file: { id: 'f', name: 'a.pdf', type: 'application/pdf', size: 1 },
  name: GUARANTOR_CONTACT.name,
  email: GUARANTOR_CONTACT.email,
};

/** What the guarantor does, on what it reads, back on the record. */
export const asAval = (agreement: Agreement, now: string, ...commands: AgreementCommand[]): Agreement =>
  mergeGuarantor(
    agreement,
    commands.reduce((current, command) => {
      const result = applyCommand(current, command, now);
      if (!result.ok) throw new Error(`Rejected ${command.type}`);
      return result.value;
    }, asGuarantor(agreement)),
  );
