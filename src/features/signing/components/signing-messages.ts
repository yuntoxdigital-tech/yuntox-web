/** What each answer of DIGID means for the person. Our server sends the code, never DIGID's own text. */
export const SIGNING_MESSAGES: Record<string, string> = {
  'signing-off': 'La firma con DIGID no está configurada en este ambiente.',
  'signing-not-found': 'El documento ya no está disponible.',
  'signing-cancelled': 'El documento se canceló y sus enlaces ya no funcionan.',
  'signing-started': 'El documento ya tiene al menos una firma y no se puede cancelar.',
  'signing-credentials': 'DIGID rechazó las credenciales del servicio. Contacta al equipo de YUNTOX.',
  'signing-rejected': 'DIGID rechazó la operación. Revisa los datos e inténtalo de nuevo.',
  'signing-timeout': 'DIGID no respondió a tiempo. Inténtalo de nuevo en unos minutos.',
  'signing-unavailable': 'El servicio de DIGID no está disponible. Inténtalo de nuevo en unos minutos.',
  'signing-invalid-response':
    'DIGID envió una respuesta que no pudimos interpretar. Contacta al equipo de YUNTOX.',
  'too-many-requests': 'Se alcanzó el límite de operaciones de firma. Inténtalo de nuevo en unos minutos.',
  'invalid-signing-request': 'Revisa los nombres y correos de las personas firmantes.',
};
