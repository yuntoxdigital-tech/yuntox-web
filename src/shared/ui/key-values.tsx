import type { ReactNode } from 'react';

export type KeyValue = readonly [label: string, value: ReactNode];

export const KeyValues = ({ items }: { items: readonly KeyValue[] }) => (
  <dl className="divide-y divide-line">
    {items.map(([label, value]) => (
      <div key={label} className="flex flex-wrap items-baseline gap-x-4 py-2.5 text-sm">
        <dt className="max-w-full text-muted">{label}</dt>
        <dd className="ml-auto max-w-full text-right font-semibold wrap-break-word tabular-nums">{value}</dd>
      </div>
    ))}
  </dl>
);
