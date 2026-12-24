import { useId, type ComponentProps } from 'react';

interface ChoiceGroupProps<Value extends string> extends Omit<
  ComponentProps<'input'>,
  'type' | 'value' | 'className' | 'id'
> {
  legend: string;
  /** Label of each value. Values left out are not offered. */
  options: Readonly<Partial<Record<Value, string>>>;
  /** Controlled value. Leave it out when the group is registered in a form. */
  selected?: Value;
  hint?: string;
}

/** Native radio buttons drawn as chips: arrow keys and form registration work for free. */
export const ChoiceGroup = <Value extends string>({
  legend,
  options,
  selected,
  hint,
  ...props
}: ChoiceGroupProps<Value>) => {
  const hintId = useId();
  return (
    <fieldset className="min-w-0" aria-describedby={hint ? hintId : undefined}>
      <legend className="mb-1.5 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {(Object.entries(options) as [Value, string][]).map(([value, label]) => (
          <label
            key={value}
            className="relative flex min-h-11 cursor-pointer items-center rounded-control border border-control px-4 text-sm font-semibold transition-colors hover:bg-field has-checked:border-primary has-checked:bg-violet has-checked:text-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
          >
            <input
              type="radio"
              value={value}
              {...(selected === undefined ? {} : { checked: selected === value })}
              {...props}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            {label}
          </label>
        ))}
      </div>
      {hint ? (
        <p id={hintId} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </fieldset>
  );
};
