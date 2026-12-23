import { Check, Circle } from 'lucide-react';
import { classNames } from '@/shared/lib/class-names';
import { PASSWORD_RULES } from '../domain/password';

export const PasswordChecklist = ({ password }: { password: string }) => (
  <ul
    aria-label="Requisitos de la contraseña"
    className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-x-4 gap-y-1.5 text-sm"
  >
    {PASSWORD_RULES.map(({ id, label, test }) => {
      const isMet = test(password);
      const Icon = isMet ? Check : Circle;
      return (
        <li
          key={id}
          className={classNames(
            'flex items-center gap-2',
            isMet ? 'font-semibold text-success' : 'text-muted',
          )}
        >
          <Icon aria-hidden className="size-4 shrink-0" />
          {label}
          <span className="sr-only">{isMet ? '(cumplido)' : '(pendiente)'}</span>
        </li>
      );
    })}
  </ul>
);
