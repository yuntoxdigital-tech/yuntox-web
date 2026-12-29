'use client';

import { useEffect, useState } from 'react';
import { IS_DEMO } from '@/shared/config/env';
import { describeError } from '@/shared/http/app-error';
import { isPhone } from '@/shared/lib/phone';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Notice } from '@/shared/ui/notice';
import { PageHeader } from '@/shared/ui/page-header';
import { notifyError } from '@/shared/ui/notify-error';
import { TextField } from '@/shared/ui/text-field';
import { useRequestCode, useVerifyCode } from '../data/guarantor-invitation-queries';
import { LOCK_MINUTES, type CodeOutcome } from '../domain/verification-code';

const OUTCOMES: Record<Exclude<CodeOutcome, 'ok'>, string> = {
  wrong: 'El código no es correcto. Revísalo.',
  expired: 'El código ya venció. Pide otro.',
  locked: 'Demasiados intentos. Espera 15 minutos y pide otro código.',
};

const countdown = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

const MESSAGES = { tooManyRequests: 'Espera un momento antes de pedir otro código.' };

/** Confirms the invited phone before anything about the loan is shown. */
export function GuarantorVerification({ token, phoneEnding }: { token: string; phoneEnding: string }) {
  const request = useRequestCode(token);
  const verify = useVerifyCode(token);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [wait, setWait] = useState(0);
  const sent = request.data;

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((left) => left - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const ask = () => {
    if (!isPhone(phone)) return setError('Escribe los 10 dígitos de tu celular.');
    // Said here, before a mistyped number spends attempts that end in a block.
    if (!phone.endsWith(phoneEnding))
      return setError(`Revisa el número: la invitación es para el celular que termina en ${phoneEnding}.`);
    setError(undefined);
    verify.reset();
    request.mutate(phone, {
      onSuccess: ({ waitSeconds }) => setWait(waitSeconds),
      onError: (failure) => notifyError(failure, MESSAGES),
    });
  };
  const confirm = () =>
    verify.mutate(
      { phone, code },
      {
        // The countdown lasts as long as the block.
        onSuccess: ({ outcome }) => (outcome === 'locked' ? setWait(LOCK_MINUTES * 60) : undefined),
        onError: (failure) => notifyError(failure),
      },
    );
  const outcome = verify.data && verify.data.outcome !== 'ok' ? OUTCOMES[verify.data.outcome] : undefined;

  return (
    <>
      <PageHeader
        title="Te invitaron a participar en un préstamo"
        description="YUNTOX es solo para préstamos entre personas que ya se conocen. Confirma tu celular para ver los detalles."
      />
      <Card
        title="Confirma que eres tú"
        description={`La invitación es para el celular que termina en ${phoneEnding}.`}
      >
        <form
          noValidate
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (sent) confirm();
            else ask();
          }}
        >
          <TextField
            label="Tu celular (10 dígitos)"
            placeholder="Ej. 5512345678"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            maxLength={10}
            value={phone}
            readOnly={Boolean(sent)}
            error={error}
            onChange={(event) => setPhone(event.target.value.replace(/\D/g, ''))}
          />
          {sent ? (
            <>
              {sent.demoCode ? (
                <Notice tone="warning" title="Código de prueba">
                  <span data-demo-code className="text-lg font-extrabold tracking-widest">
                    {sent.demoCode}
                  </span>{' '}
                  Es una demostración: no se envió ningún mensaje.
                </Notice>
              ) : (
                <Notice>
                  {IS_DEMO
                    ? 'Es una demostración: no se envía ningún mensaje. Revisa que sea el número invitado.'
                    : 'Si el número es el invitado, le llegará un código por WhatsApp.'}
                </Notice>
              )}
              <TextField
                label="Código de 6 dígitos"
                placeholder="000000"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                error={outcome ?? (verify.error ? describeError(verify.error) : undefined)}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
                autoFocus
              />
            </>
          ) : null}
          <Button type="submit" fullWidth isLoading={request.isPending || verify.isPending}>
            {sent ? 'Confirmar código' : 'Enviar código'}
          </Button>
          {sent ? (
            <div className="flex flex-wrap justify-between gap-3">
              <Button variant="ghost" disabled={wait > 0} onClick={ask}>
                {wait > 0 ? `Pedir otro en ${countdown(wait)}` : 'Pedir otro código'}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  request.reset();
                  verify.reset();
                  setCode('');
                }}
              >
                Cambiar número
              </Button>
            </div>
          ) : null}
        </form>
      </Card>
    </>
  );
}
