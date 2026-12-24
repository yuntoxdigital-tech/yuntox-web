'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { notify } from '@/shared/ui/notify';
import { IS_DEMO } from '@/shared/config/env';
import { maskPhone, onlyDigits } from '@/shared/lib/phone';
import { Button } from '@/shared/ui/button';
import { LoadingOverlay } from '@/shared/ui/loading-overlay';
import { Notice } from '@/shared/ui/notice';
import { TextField } from '@/shared/ui/text-field';
import { AuthHeading } from './auth-heading';
import { reportAuthError } from './auth-messages';

const CODE_LENGTH = 6;
const RESEND_DELAY_SECONDS = 30;

interface CodeFormProps {
  phone: string;
  demoCode: string;
  onVerify: (code: string) => Promise<void>;
  onResend: () => Promise<void>;
}

/** One field instead of six boxes: SMS autofill, paste and screen readers work natively. */
export function CodeForm({ phone, demoCode, onVerify, onResend }: CodeFormProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [failure, setFailure] = useState<string>();
  const [pendingAction, setPendingAction] = useState<'verify' | 'resend' | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_DELAY_SECONDS);

  useEffect(() => {
    if (secondsLeft === 0) return;
    const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const run = async (action: 'verify' | 'resend', task: () => Promise<void>) => {
    setPendingAction(action);
    setError(undefined);
    setFailure(undefined);
    try {
      await task();
      // A verified code opens another page, so it stays pending until then.
      if (action === 'resend') setPendingAction(null);
    } catch (cause) {
      setFailure(reportAuthError(cause));
      setPendingAction(null);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (code.length < CODE_LENGTH) setError(`Ingresa los ${CODE_LENGTH} dígitos.`);
    else void run('verify', () => onVerify(code));
  };

  const resend = () =>
    run('resend', async () => {
      await onResend();
      setCode('');
      setSecondsLeft(RESEND_DELAY_SECONDS);
      notify('success', 'Código nuevo solicitado.');
    });

  return (
    <form noValidate onSubmit={submit} className="space-y-5">
      <LoadingOverlay
        isOpen={pendingAction !== null}
        message={pendingAction === 'resend' ? 'Enviando código…' : 'Verificando código…'}
      />
      <AuthHeading title="Ingresa tu código">
        Código de {CODE_LENGTH} dígitos para el número {maskPhone(phone)}.
      </AuthHeading>
      {failure ? <Notice tone="error">{failure}</Notice> : null}
      <TextField
        label="Código de verificación"
        placeholder="6 dígitos"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        value={code}
        onChange={(event) => setCode(onlyDigits(event.target.value).slice(0, CODE_LENGTH))}
        error={error}
      />
      {IS_DEMO ? (
        <Notice>
          Todavía no enviamos SMS. Usa el código{' '}
          <strong className="font-semibold text-ink">{demoCode}</strong>.
        </Notice>
      ) : null}
      <Button type="submit" fullWidth isLoading={pendingAction === 'verify'}>
        Verificar
      </Button>
      <Button
        variant="ghost"
        fullWidth
        disabled={secondsLeft > 0}
        isLoading={pendingAction === 'resend'}
        onClick={() => void resend()}
      >
        {secondsLeft > 0 ? `Reenviar código en ${secondsLeft} s` : 'Reenviar código'}
      </Button>
    </form>
  );
}
