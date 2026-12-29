'use client';

import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { IconButton } from './icon-button';

export interface DialogProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  footer?: ReactNode;
  /** Notices that stay in view while they are short; long ones scroll with the content. */
  pinned?: ReactNode;
  children: ReactNode;
}

/**
 * A part that scrolls does not shrink below its content, up to a share of the screen: a short dialog gets no
 * empty space, and very large text is not cut in the middle of a line.
 */
const contentFloor = (share: string) => (node: HTMLDivElement | null) => {
  const content = node?.firstElementChild;
  if (!node || !content) return;
  const observer = new ResizeObserver(() => {
    node.style.minHeight = `min(${share}, ${content.scrollHeight}px)`;
  });
  observer.observe(content);
  return () => observer.disconnect();
};
const BODY_FLOOR = contentFloor('30dvh');

/** Notices keep to the bottom of the reading area only if they leave most of it free. */
const stickWhenShort = (node: HTMLDivElement | null) => {
  const content = node?.firstElementChild;
  if (!node || !content) return;
  const observer = new ResizeObserver(() => {
    node.style.position = content.scrollHeight <= window.innerHeight * 0.3 ? 'sticky' : 'static';
  });
  observer.observe(content);
  return () => observer.disconnect();
};

/** The native element provides the focus trap, Escape key and inert background. */
export function Dialog({ isOpen, title, onClose, footer, pinned, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (isOpen && !dialog?.open) dialog?.showModal();
    if (!isOpen) dialog?.close();
  }, [isOpen]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto max-h-[90dvh] w-[min(40rem,calc(100vw-2rem))] flex-col overflow-y-auto rounded-card bg-white shadow-raised open:flex"
    >
      {isOpen ? (
        <>
          {/* With large text the close button takes its own line instead of squeezing the title. */}
          <header className="flex shrink-0 flex-wrap-reverse items-center justify-end gap-x-4 px-[min(1.25rem,6vw)] pt-[min(1.25rem,6vw)] pb-2 sm:px-6 sm:pt-6 sm:pb-4">
            {/* The size gives way before a long word is cut, as in the card titles. */}
            <h2
              id={titleId}
              className="grow basis-48 text-[min(1.25rem,8vw)] leading-snug font-extrabold tracking-tight"
            >
              {title}
            </h2>
            <span className="-my-2 -mr-2">
              <IconButton label="Cerrar" icon={X} onClick={onClose} />
            </span>
          </header>
          {/* Focusable, so text that does not fit can be scrolled with the keyboard. */}
          <div
            tabIndex={0}
            data-dialog-body
            ref={BODY_FLOOR}
            className="flex-auto shrink-[999] overflow-y-auto px-[min(1.25rem,6vw)] sm:px-6"
          >
            <div className="flow-root">
              {children}
              {pinned ? (
                <div role="group" aria-label="Avisos" ref={stickWhenShort} className="bottom-0 bg-white pt-3">
                  <div className="flow-root">{pinned}</div>
                </div>
              ) : null}
            </div>
          </div>
          {footer ? (
            <footer className="flex shrink-0 flex-wrap justify-end gap-3 px-[min(1.25rem,6vw)] pt-4 sm:px-6">
              {footer}
            </footer>
          ) : null}
          <div aria-hidden className="h-[min(1.25rem,6vw)] shrink-0 sm:h-6" />
        </>
      ) : null}
    </dialog>
  );
}
