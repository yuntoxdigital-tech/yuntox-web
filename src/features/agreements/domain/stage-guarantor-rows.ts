/** The rows of the table while the guarantor is waited for. */
import type { Stage } from './stage';
import type { Cell, Reader } from './stage-table';

export const GUARANTOR_ROWS: Record<
  'guarantor' | 'guarantorData' | 'guarantorMissing',
  { stage: Stage; read: (reader: Reader) => Cell }
> = {
  guarantor: {
    stage: 'accepted',
    read: (reader) =>
      reader.side === 'guarantor'
        ? ['Te toca aceptar participar como aval', 'Abre tu invitación para revisar y decidir.']
        : ['Esperando firma del aval', 'Falta que acepte y complete sus datos.', 'formalize'],
  },
  // The guarantor accepted and its data is missing.
  guarantorData: {
    stage: 'accepted',
    read: (reader) =>
      reader.side === 'guarantor'
        ? ['Te toca completar tus datos', 'Después sigue tu firma.']
        : ['Esperando firma del aval', 'Falta que complete sus datos.', 'formalize'],
  },
  guarantorMissing: {
    stage: 'accepted',
    read: (reader) => {
      if (reader.side === 'guarantor')
        return ['Tu invitación ya no está vigente', 'No tienes nada pendiente.'];
      const guidance = 'Proponer otro aval no tiene un nuevo cobro.';
      if (reader.isExpiredInvitation)
        return [
          reader.isBorrower
            ? 'La invitación venció: reenvíala o propón a otra persona'
            : 'La invitación al aval venció: falta que el prestatario la reenvíe o proponga a otra persona',
          guidance,
          'formalize',
        ];
      return [
        reader.isBorrower
          ? 'Tu aval no puede o no respondió: propón a otra persona'
          : 'Falta que el prestatario proponga otro aval',
        guidance,
        'formalize',
      ];
    },
  },
};
