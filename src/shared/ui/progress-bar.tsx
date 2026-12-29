interface ProgressBarProps {
  label: string;
  value: number;
  max: number;
}

export const ProgressBar = ({ label, value, max }: ProgressBarProps) => (
  <div>
    <p className="mb-2 flex flex-wrap justify-between gap-x-3 text-sm font-semibold text-muted">
      <span className="min-w-0 wrap-anywhere">{label}</span>
      <span aria-hidden className="tabular-nums">
        {Math.round((value / max) * 100)} %
      </span>
    </p>
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className="h-2 overflow-hidden rounded-full bg-violet"
    >
      <div
        className="h-full rounded-full bg-primary transition-all"
        style={{ width: `${(value / max) * 100}%` }}
      />
    </div>
  </div>
);
