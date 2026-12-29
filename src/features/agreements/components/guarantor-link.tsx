import { ExternalTextLink } from '@/shared/ui/external-text-link';
import { Notice } from '@/shared/ui/notice';
import { CopyActions } from './copy-actions';

/** Only the demo: what the API would send by WhatsApp. */
export const GuarantorLink = ({ link }: { link: string }) => (
  <>
    <Notice>Es una demostración: no se envió nada. Copia la liga y ábrela con la cuenta del aval.</Notice>
    <p data-guarantor-url className="text-sm break-all">
      {link}
    </p>
    <CopyActions actions={[{ label: 'Copiar liga', text: link, done: 'Liga copiada.' }]} />
    <ExternalTextLink href={link}>
      Abrir invitación<span className="sr-only"> (en otra pestaña)</span>
    </ExternalTextLink>
  </>
);
