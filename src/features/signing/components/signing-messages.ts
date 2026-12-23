/** Reasons sent by our server when DIGID fails. */
export const SIGNING_MESSAGES: Record<string, string> = {
  'signing-off': 'La firma con DIGID no está activada en este ambiente.',
  'signing-not-found': 'Este documento ya no está disponible.',
  'signing-cancelled': 'El documento se canceló y sus enlaces ya no funcionan.',
  'signing-started': 'Alguien ya firmó, así que el documento no se puede cancelar.',
  'signing-credentials': 'DIGID rechazó las credenciales del servicio. Avisa al equipo de YUNTOX.',
  'signing-rejected': 'DIGID no aceptó la operación. Revisa los datos o inténtalo más tarde.',
  'signing-timeout': 'DIGID tardó demasiado en responder. Inténtalo más tarde.',
  'signing-unavailable': 'DIGID no responde en este momento. Inténtalo más tarde.',
  'invalid-signing-request': 'Revisa los nombres y correos de quienes firman.',
};
