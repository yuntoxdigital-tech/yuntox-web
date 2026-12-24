import { toast } from 'sonner';
import { beforeEach, expect, it, vi } from 'vitest';
import { AppError, type AppErrorKind } from '@/shared/http/app-error';
import { notifyError } from './notify-error';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), warning: vi.fn(), error: vi.fn() } }));
// No dialog is open. The browser tests cover how toasts and dialogs live together.
vi.stubGlobal('document', { querySelector: () => null, querySelectorAll: () => [] });
beforeEach(() => vi.clearAllMocks());

it.each<[AppErrorKind, 'warning' | 'error']>([
  ['timeout', 'warning'],
  ['tooManyRequests', 'warning'],
  ['conflict', 'warning'],
  ['unavailable', 'error'],
  ['validation', 'error'],
  ['network', 'error'],
])('reports %s as %s with the message of its code', (kind, tone) => {
  notifyError(new AppError(kind, 'some-code'), { 'some-code': 'Qué pasó.' });
  expect(toast[tone]).toHaveBeenCalledExactlyOnceWith(
    expect.any(String),
    expect.objectContaining({ description: 'Qué pasó.' }),
  );
});

it('offers the way back in when the session ended', () => {
  notifyError(new AppError('unauthorized'));
  expect(toast.warning).toHaveBeenCalledWith(
    expect.any(String),
    expect.objectContaining({ action: expect.objectContaining({ label: 'Iniciar sesión' }) }),
  );
});
