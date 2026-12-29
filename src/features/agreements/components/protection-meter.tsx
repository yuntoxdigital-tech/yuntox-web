import { classNames } from '@/shared/lib/class-names';
import { METER_SEGMENTS, protectionOf, type SafeguardId } from '../domain/safeguards';

const FILLS = { low: 'bg-meter-low', medium: 'bg-meter-medium', high: 'bg-success' } as const;

/** The name and the number of sections say what the color shows. */
export function ProtectionMeter({ safeguards }: { safeguards: readonly SafeguardId[] }) {
  const { points, label, level } = protectionOf(safeguards);
  const text = `${label}: ${points} de ${METER_SEGMENTS} secciones`;
  return (
    <div className="rounded-card border border-line bg-white p-3 shadow-card">
      <p role="status" className="flex flex-wrap justify-between gap-x-3 text-sm">
        <span className="font-extrabold">{label}</span>
        <span className="text-muted tabular-nums">
          {points} de {METER_SEGMENTS} secciones
        </span>
      </p>
      <div
        role="meter"
        aria-label="Nivel de protección"
        aria-valuemin={0}
        aria-valuemax={METER_SEGMENTS}
        aria-valuenow={points}
        aria-valuetext={text}
        className="mt-2 grid grid-cols-9 gap-1"
      >
        {Array.from({ length: METER_SEGMENTS }, (_, index) => (
          <span
            key={index}
            data-filled={index < points || undefined}
            className={classNames(
              'h-3 rounded-sm border',
              index < points ? `border-ink ${FILLS[level]}` : 'border-control bg-white',
            )}
          />
        ))}
      </div>
    </div>
  );
}
