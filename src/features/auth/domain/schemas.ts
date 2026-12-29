import { z } from 'zod';
import { CONSENT_REQUIRED } from '@/shared/config/messages';
import { isPhone, toNationalPhone } from '@/shared/lib/phone';
import { isStrongPassword } from './password';

const phone = z.string().transform(toNationalPhone).refine(isPhone, 'Ingresa los 10 dígitos de tu número.');
const newPassword = z.string().refine(isStrongPassword, 'La contraseña aún no cumple todos los requisitos.');

export const signInSchema = z.object({ phone, password: z.string().min(1, 'Ingresa tu contraseña.') });

export const registrationSchema = z.object({
  phone,
  password: newPassword,
  accepted: z.boolean().refine(Boolean, CONSENT_REQUIRED),
});

export const recoverySchema = z.object({ phone });

export const newPasswordSchema = z
  .object({ password: newPassword, confirmation: z.string() })
  .refine(({ password, confirmation }) => password === confirmation, {
    path: ['confirmation'],
    message: 'Las contraseñas deben coincidir.',
  });
