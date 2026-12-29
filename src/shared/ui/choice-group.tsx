import { Check } from 'lucide-react';
import { useId, type ComponentProps, type ReactNode } from 'react';
import { classNames } from '@/shared/lib/class-names';
import { ModifiedMark } from './modified-mark';

/** `filter` narrows a list, `segmented` splits the width between a few values, `cards` explain each one. */
type ChoiceVariant = 'chips' | 'filter' | 'segmented' | 'cards';

interface ChoiceGroupProps<Value extends string> extends Omit<
  ComponentProps<'input'>,
  'type' | 'value' | 'className' | 'id'
> {
  legend: string;
  isLegendHidden?: boolean;
  /** Label of each value. Values left out are not offered. */
  options: Readonly<Partial<Record<Value, ReactNode>>>;
  /** What each value means, shown inside its card. */
  descriptions?: Readonly<Record<Value, string>>;
  /** Controlled value. Leave it out when the group is registered in a form. */
  selected?: Value;
  variant?: ChoiceVariant;
  /** One row that slides sideways on small screens. Focusing a choice brings it into view. */
  isScrollable?: boolean;
  hint?: string;
  isModified?: boolean | undefined;
}

const OPTION =
  'relative flex min-h-11 max-w-full min-w-0 cursor-pointer items-center justify-center gap-1.5 border px-[min(1rem,3vw)] wrap-anywhere text-sm font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary';

const VARIANTS: Record<ChoiceVariant, string> = {
  chips:
    'rounded-control border-control hover:bg-field has-checked:border-primary has-checked:bg-primary has-checked:text-white',
  filter: 'rounded-full border-control bg-white hover:bg-field has-checked:border-ink has-checked:bg-popular',
  segmented:
    // A basis in rem: with large text they take a row each instead of cutting a word.
    'grow basis-24 rounded-control border-control bg-white hover:bg-field has-checked:border-primary has-checked:bg-primary has-checked:text-white',
  cards:
    'flex-1 basis-32 flex-col items-start! rounded-control border-control bg-white py-3 text-left hover:bg-field has-checked:border-primary has-checked:bg-violet',
};

/** Native radio buttons drawn as chips: arrow keys and form registration work for free. */
export const ChoiceGroup = <Value extends string>({
  legend,
  isLegendHidden,
  options,
  descriptions,
  selected,
  variant = 'chips',
  isScrollable,
  hint,
  isModified,
  ...props
}: ChoiceGroupProps<Value>) => {
  const id = useId();
  const hintId = `${id}-hint`;
  const markId = `${id}-mark`;
  const describedBy = [isModified && markId, hint && hintId].filter(Boolean).join(' ');
  return (
    <fieldset className="min-w-0" aria-describedby={describedBy || undefined}>
      <legend className={classNames('mb-1.5 text-sm font-semibold', isLegendHidden && 'sr-only')}>
        {legend}
      </legend>
      {isModified ? <ModifiedMark id={markId} /> : null}
      <div
        className={classNames(
          'flex gap-2',
          // The padding leaves room for the focus outline inside the scrolling box.
          isScrollable ? '-m-1 overflow-x-auto p-1 sm:flex-wrap' : 'flex-wrap',
        )}
      >
        {(Object.entries(options) as [Value, ReactNode][]).map(([value, label]) => (
          <label
            key={value}
            className={classNames(OPTION, VARIANTS[variant], isScrollable && 'shrink-0 whitespace-nowrap')}
          >
            <input
              type="radio"
              value={value}
              {...(selected === undefined ? {} : { checked: selected === value })}
              {...(descriptions
                ? { 'aria-labelledby': `${id}-${value}`, 'aria-describedby': `${id}-${value}-about` }
                : {})}
              {...props}
              className="peer absolute inset-0 cursor-pointer opacity-0"
            />
            {descriptions ? (
              <>
                <span className="flex w-full items-center justify-between gap-2">
                  <span id={`${id}-${value}`} className="text-base font-extrabold">
                    {label}
                  </span>
                  {/* The mark says which one is chosen without relying on the color. */}
                  <Check aria-hidden className="invisible size-4 shrink-0 in-[label:has(:checked)]:visible" />
                </span>
                <span id={`${id}-${value}-about`} className="font-normal text-muted">
                  {descriptions[value]}
                </span>
              </>
            ) : (
              <>
                {variant === 'filter' ? (
                  <Check aria-hidden className="hidden size-4 shrink-0 peer-checked:block" />
                ) : null}
                {label}
              </>
            )}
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
