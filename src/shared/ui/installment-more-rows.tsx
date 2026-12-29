import { Button } from './button';

export const INITIAL_ROWS = 6;

/** Schedules can have 999 rows, so they are added in batches instead of all at once. */
const BATCH_SIZE = 60;

interface MoreRowsProps {
  total: number;
  visible: number;
  isCollapsible: boolean | undefined;
  onChange: (visible: number) => void;
}

export function MoreRows({ total, visible, isCollapsible, onChange }: MoreRowsProps) {
  const remaining = total - visible;
  const isOpen = remaining <= 0;
  // What fits in one batch opens whole and closes again, with the same words everywhere.
  const isWhole = isCollapsible || total <= BATCH_SIZE;
  if (total <= INITIAL_ROWS || (!isWhole && isOpen)) return null;
  const whole = isOpen ? 'Ver menos' : `Ver tabla completa (${total} pagos)`;
  return (
    <div className="mt-3 text-center">
      <Button
        variant="ghost"
        aria-expanded={isWhole ? isOpen : undefined}
        onClick={() => {
          if (!isWhole) onChange(visible + BATCH_SIZE);
          else onChange(isOpen ? INITIAL_ROWS : total);
        }}
      >
        {isWhole ? whole : `Mostrar más (${remaining} por ver)`}
      </Button>
    </div>
  );
}
