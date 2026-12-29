import { Calculator, CircleCheck, Circle, HandCoins, type LucideIcon } from 'lucide-react';
import { useId } from 'react';
import { classNames } from '@/shared/lib/class-names';
import { calculatorExample, type Perspective } from '../domain/calculator-examples';
import type { CalculatorType } from '../domain/loan-form-values';

interface CalculatorCard {
  type: CalculatorType;
  title: string;
  description: Record<Perspective, string>;
  icon: LucideIcon;
  /** Card when selected and when not, and the box of the example. */
  tones: string;
}

const CARDS: readonly CalculatorCard[] = [
  {
    type: 'popular',
    title: 'Calculadora popular',
    description: {
      lender: 'Dices en pesos cuánto quieres ganar de interés.',
      borrower: 'Dices en pesos cuánto interés vas a pagar.',
    },
    icon: HandCoins,
    tones: 'border-popular has-checked:bg-popular-soft *:data-example:bg-popular-tint',
  },
  {
    type: 'financial',
    title: 'Calculadora financiera',
    description: {
      lender: 'Usa una tasa por periodo, con interés simple o compuesto.',
      borrower: 'Usa una tasa por periodo, con interés simple o compuesto.',
    },
    icon: Calculator,
    tones: 'border-financial has-checked:bg-financial-soft *:data-example:bg-financial-tint',
  },
];

interface CalculatorCardsProps {
  selected: CalculatorType;
  perspective: Perspective;
  onSelect: (type: CalculatorType) => void;
}

/** Native radio buttons drawn as cards. The selected one also changes its icon and says so. */
export function CalculatorCards({ selected, perspective, onSelect }: CalculatorCardsProps) {
  const id = useId();
  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="mb-1.5 text-sm font-semibold">Elige tu calculadora</legend>
      {CARDS.map(({ type, title, description, icon: Icon, tones }) => {
        const isSelected = selected === type;
        const Mark = isSelected ? CircleCheck : Circle;
        return (
          <label
            key={type}
            className={classNames(
              'relative block cursor-pointer rounded-control border-2 p-[min(1rem,4.5vw)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary',
              tones,
            )}
          >
            <input
              type="radio"
              name="calculator"
              data-calculator={type}
              value={type}
              checked={isSelected}
              onChange={() => onSelect(type)}
              aria-labelledby={`${id}-${type}`}
              aria-describedby={`${id}-${type}-description ${id}-${type}-example`}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Icon aria-hidden className="size-5 shrink-0" />
              <span id={`${id}-${type}`} className="min-w-0 flex-1 basis-24 font-extrabold">
                {title}
              </span>
              <span aria-hidden className="flex items-center gap-1 text-xs font-semibold">
                <Mark className="size-4" />
                {isSelected ? 'Elegida' : 'Elegir'}
              </span>
            </span>
            <span id={`${id}-${type}-description`} className="mt-1 block text-sm">
              {description[perspective]}
            </span>
            <span
              id={`${id}-${type}-example`}
              data-example
              className="mt-2 block rounded-control p-[min(0.75rem,3vw)] text-sm leading-relaxed tabular-nums"
            >
              {calculatorExample(type, perspective)}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
