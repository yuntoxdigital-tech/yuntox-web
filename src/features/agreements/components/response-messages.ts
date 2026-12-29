import { capitalize } from '@/shared/lib/capitalize';
import type { ToastTone } from '@/shared/ui/notify';
import type { ResponseCommand } from '../domain/lifecycle';
import { nounOf } from '../domain/noun';
import { counterpartName } from '../domain/rules';
import type { Agreement } from '../domain/types';

/** What who answered reads right after. Nothing says that a notice was pushed. */
export function responseMessage(
  command: ResponseCommand,
  agreement: Agreement,
): [message: string, tone: ToastTone] {
  const other = agreement.isInitiator ? agreement.counterpartyName : counterpartName(agreement);
  const name = capitalize(other);
  const messages: Record<ResponseCommand['type'], [string, ToastTone]> = {
    accept: [`¡Aceptaste la propuesta! Le avisamos a ${name}.`, 'success'],
    requestAdjustments: [`Solicitaste ajustes. ${name} podrá modificar su ${nounOf(agreement)}.`, 'warning'],
    decline: ['Rechazaste la propuesta. El proceso quedó cancelado.', 'neutral'],
  };
  return messages[command.type];
}
