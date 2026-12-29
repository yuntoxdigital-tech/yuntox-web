'use client';

import type { Route } from 'next';
import { useState } from 'react';
import { IS_DEMO } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { focusWhenFree } from '@/shared/ui/after-loading';
import { Checkbox } from '@/shared/ui/checkbox';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { DraftNotice } from '@/shared/ui/draft-notice';
import { TextButton } from '@/shared/ui/text-button';
import { TextLink } from '@/shared/ui/text-link';

interface IdentityConsentFieldProps {
  grantedOn: string | null;
  isChecked: boolean;
  onCheck: (isChecked: boolean) => void;
  error: string | undefined;
  /** To bring the focus to the box when it is what is missing. */
  inputName: string;
  /** Resolves once it was withdrawn; false when it could not be. */
  onWithdraw: () => Promise<boolean>;
}

/** Asks for the express consent, or says when it was given and lets it be withdrawn. */
export function IdentityConsentField(props: IdentityConsentFieldProps) {
  const { grantedOn, isChecked, onCheck, error, inputName, onWithdraw } = props;
  const [isAsking, setIsAsking] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const withdraw = async () => {
    setIsPending(true);
    const isWithdrawn = await onWithdraw();
    setIsPending(false);
    if (!isWithdrawn) return;
    setIsAsking(false);
    // The button that opened the question is replaced by the box.
    focusWhenFree(() => document.getElementsByName(inputName)[0]);
  };

  return (
    <div className="space-y-2 rounded-control bg-field px-[min(1rem,3vw)] py-3">
      <DraftNotice>
        RFC, CURP, fecha de nacimiento, domicilio e identificación se usan para el contrato, el pagaré y la
        firma.
      </DraftNotice>
      {grantedOn ? (
        <>
          <p className="text-sm text-muted">{grantedOn}</p>
          <TextButton onClick={() => setIsAsking(true)}>Retirar mi autorización</TextButton>
        </>
      ) : (
        <Checkbox
          name={inputName}
          label="Autorizo expresamente el tratamiento de mis datos de identidad."
          checked={isChecked}
          error={error}
          onChange={(event) => onCheck(event.target.checked)}
        />
      )}
      <p>
        <TextLink href={`${ROUTES.privacy}#identidad` as Route}>Cómo se usan estos datos</TextLink>
      </p>
      <ConfirmDialog
        isOpen={isAsking}
        title="¿Retirar tu autorización?"
        confirmLabel={IS_DEMO ? 'Retirar y borrar mis datos' : 'Retirar autorización'}
        isDestructive
        isPending={isPending}
        onClose={() => setIsAsking(false)}
        onConfirm={() => void withdraw()}
      >
        <div className="space-y-2 text-sm leading-relaxed text-muted">
          <p>Sin ella no podrás formalizar acuerdos ni guardar estos datos hasta que la des de nuevo.</p>
          <p>
            {IS_DEMO
              ? 'Borraremos tu fecha de nacimiento, RFC, CURP y domicilio guardados.'
              : 'Pediremos que se borren tus datos de identidad guardados.'}
          </p>
          <p>
            En los acuerdos sin formalizar {IS_DEMO ? 'se borrarán' : 'pediremos que se borren'} los
            documentos y las referencias que entregaste. Si el acuerdo sigue abierto, el requisito vuelve a
            quedar pendiente y la otra persona recibe un aviso.
          </p>
          <p>
            Se conservan los acuerdos ya formalizados, con sus documentos, y la fecha en que retiraste el
            permiso.
          </p>
        </div>
      </ConfirmDialog>
    </div>
  );
}
