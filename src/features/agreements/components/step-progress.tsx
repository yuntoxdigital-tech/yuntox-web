import { ProgressBar } from '@/shared/ui/progress-bar';

const STEPS = ['Condiciones', 'Protección', 'Revisión general'] as const;
const NAMES: Partial<Record<(typeof STEPS)[number], string>> = { Protección: 'Protección y garantías' };

/** Where a new agreement is before it is shared. */
export const StepProgress = ({ step }: { step: (typeof STEPS)[number] }) => {
  const position = STEPS.indexOf(step) + 1;
  return (
    <div className="mb-6">
      <ProgressBar
        label={`Paso ${position} de ${STEPS.length} · ${NAMES[step] ?? step}`}
        value={position}
        max={STEPS.length}
      />
    </div>
  );
};
