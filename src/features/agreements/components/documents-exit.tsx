import { ROUTES } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';

interface DocumentsExitProps {
  folio: string;
  /** Who is looking delivers the documents. */
  delivers: boolean;
  isComplete: boolean;
}

/** Who delivers moves on only with everything asked for. Leaving is always possible. */
export function DocumentsExit({ folio, delivers, isComplete }: DocumentsExitProps) {
  const isDone = delivers && isComplete;
  return (
    <>
      {delivers && !isDone ? (
        <Button fullWidth disabled>
          Continuar
        </Button>
      ) : null}
      <ButtonLink href={ROUTES.agreement(folio)} variant={isDone ? 'primary' : 'secondary'} fullWidth>
        {isDone ? 'Continuar' : 'Volver al acuerdo'}
      </ButtonLink>
    </>
  );
}
