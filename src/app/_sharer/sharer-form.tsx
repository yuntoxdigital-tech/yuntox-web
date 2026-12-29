'use client';

import { useState } from 'react';
import { z } from 'zod';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { TextField } from '@/shared/ui/text-field';
import { focusFirstError } from '@/shared/lib/focus-first-error';

const COPY = {
  share: {
    intro: 'Antes de compartir necesitamos estos datos tuyos.',
    minor: 'Solo personas mayores de 18 años pueden compartir.',
    submit: 'Guardar y ver la liga',
  },
  respond: {
    intro: 'Antes de aceptar necesitamos dos datos tuyos.',
    minor: 'Solo personas mayores de 18 años pueden aceptar.',
    submit: 'Guardar y continuar',
  },
} as const;
export type Purpose = keyof typeof COPY;

export interface SharerData {
  email: string;
  firstNames?: string;
  paternalSurname?: string;
}

interface SharerFormProps {
  purpose: Purpose;
  email: string;
  isNameAsked: boolean;
  isPending: boolean;
  onSubmit: (data: SharerData) => void;
}

/** The charge notices need an address, and a minor cannot sign a loan. The rest of the profile comes later. */
export function SharerForm({ purpose, email, isNameAsked, isPending, onSubmit }: SharerFormProps) {
  const copy = COPY[purpose];
  const [value, setValue] = useState(email);
  const [firstNames, setFirstNames] = useState('');
  const [paternalSurname, setSurname] = useState('');
  const [isAdult, setIsAdult] = useState(false);
  const [wasTried, setWasTried] = useState(false);
  const isEmail = z.email().safeParse(value.trim()).success;
  const names = { firstNames: firstNames.trim(), paternalSurname: paternalSurname.trim() };
  const isNamed = !isNameAsked || Boolean(names.firstNames && names.paternalSurname);
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setWasTried(true);
        if (isNamed && isEmail && isAdult)
          return onSubmit({ email: value.trim(), ...(isNameAsked && names) });
        const form = event.currentTarget;
        // After the error is drawn, the first wrong field takes the focus.
        focusFirstError(form);
      }}
    >
      <p className="text-sm leading-relaxed text-muted">{copy.intro}</p>
      {isNameAsked ? (
        <>
          <TextField
            label="Tu nombre"
            placeholder="Ej. Ana Lucía"
            hint="La otra persona lo verá antes de responder."
            autoComplete="given-name"
            maxLength={40}
            value={firstNames}
            onChange={(event) => setFirstNames(event.target.value)}
            error={wasTried && !names.firstNames ? 'Escribe tu nombre.' : undefined}
          />
          <TextField
            label="Tu primer apellido"
            placeholder="Ej. López"
            autoComplete="family-name"
            maxLength={40}
            value={paternalSurname}
            onChange={(event) => setSurname(event.target.value)}
            error={wasTried && !names.paternalSurname ? 'Escribe tu apellido.' : undefined}
          />
        </>
      ) : null}
      <TextField
        label="Tu correo electrónico"
        placeholder="nombre@correo.com"
        type="email"
        autoComplete="email"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        error={wasTried && !isEmail ? 'Revisa el correo.' : undefined}
      />
      <Checkbox
        label="Confirmo que tengo 18 años o más."
        checked={isAdult}
        onChange={(event) => setIsAdult(event.target.checked)}
        error={wasTried && !isAdult ? copy.minor : undefined}
      />
      <Button type="submit" fullWidth isLoading={isPending}>
        {copy.submit}
      </Button>
    </form>
  );
}
