export type AppErrorKind =
  | 'network'
  | 'timeout'
  | 'unavailable'
  | 'tooManyRequests'
  | 'unauthorized'
  | 'forbidden'
  | 'notFound'
  | 'conflict'
  | 'validation'
  | 'storage'
  | 'unexpected';

/** Single failure type for every adapter, demo or remote. `code` carries the business reason, if any. */
export class AppError extends Error {
  constructor(
    readonly kind: AppErrorKind,
    readonly code?: string,
  ) {
    super(code ? `${kind}:${code}` : kind);
    this.name = 'AppError';
  }
}

const MESSAGES: Record<AppErrorKind, string> = {
  network: 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.',
  timeout: 'La respuesta tardó demasiado. Inténtalo de nuevo.',
  unavailable: 'El servicio no está disponible en este momento. Inténtalo más tarde.',
  tooManyRequests: 'Hiciste muchos intentos. Espera un momento y vuelve a intentarlo.',
  unauthorized: 'Tu sesión terminó. Vuelve a iniciar sesión.',
  forbidden: 'No tienes permiso para hacer esto.',
  notFound: 'No encontramos lo que buscas.',
  conflict: 'La información cambió mientras trabajabas. Revisa el estado actual.',
  validation: 'Revisa los datos e inténtalo de nuevo.',
  storage: 'No pudimos leer o guardar los datos en este navegador.',
  unexpected: 'Algo salió mal. Inténtalo de nuevo.',
};

export function describeError(error: unknown, messagesByCode: Record<string, string> = {}): string {
  if (!(error instanceof AppError)) return MESSAGES.unexpected;
  return messagesByCode[error.code ?? ''] ?? MESSAGES[error.kind];
}
