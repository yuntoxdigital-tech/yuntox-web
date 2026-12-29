'use client';

import { type LucideIcon } from 'lucide-react';
import { classNames } from '@/shared/lib/class-names';
import { appearance } from '@/shared/ui/button-appearance';
import { ACCEPTED_FILES } from '../domain/documents';

interface FileInputButtonProps {
  text: string;
  /** Says which requirement it is, so each control has its own name. */
  name: string;
  icon?: LucideIcon;
  /** Opens the camera of a phone. */
  isCamera?: boolean;
  isDisabled?: boolean;
  describedBy?: string;
  onPick: (file: File) => void;
}

/** A button over a native file input, which keeps keyboard and screen reader support. */
export function FileInputButton(props: FileInputButtonProps) {
  const { text, name, icon: Icon, isCamera, isDisabled, describedBy, onPick } = props;
  return (
    <span
      className={classNames(
        appearance({ variant: 'secondary' }),
        'relative has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary has-disabled:opacity-55',
      )}
    >
      {Icon ? <Icon aria-hidden className="size-4 shrink-0" /> : null}
      {text}
      <input
        type="file"
        accept={isCamera ? 'image/jpeg,image/png' : ACCEPTED_FILES}
        {...(isCamera ? { capture: 'environment' } : {})}
        disabled={isDisabled}
        aria-label={name}
        aria-describedby={describedBy}
        // Over the border too, so what is touched is as tall as the button.
        className="absolute -inset-px cursor-pointer opacity-0 disabled:cursor-not-allowed"
        onChange={(event) => {
          const [file] = event.target.files ?? [];
          // Cleared so that choosing the same file again is noticed.
          event.target.value = '';
          if (file) onPick(file);
        }}
      />
    </span>
  );
}
