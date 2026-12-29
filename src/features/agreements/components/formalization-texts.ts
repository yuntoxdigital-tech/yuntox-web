/** What who started reads while the service is not paid. */
export const FORMALIZATION_PENDING = 'Formalización pendiente: revisa tu correo para completarla';

/** Added in the demo, which sends nothing, so the sentence before it does not leave anybody waiting. */
export const noEmailInDemo = (next: string): string =>
  `En esta demostración no se envía ese correo: ${next}.`;
