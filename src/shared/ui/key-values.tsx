import type { ReactNode } from 'react';

export type KeyValue = readonly [label: string, value: ReactNode];

export const KeyValues = ({ items }: { items: readonly KeyValue[] }) => (
  <dl className="divide-y divide-line">
    {items.map(([label, value]) => (
      <div key={label} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
        <dt className="text-muted">{label}</dt>
        <dd className="min-w-0 text-right font-semibold wrap-anywhere tabular-nums">{value}</dd>
      </div>
    ))}
  </dl>
);
