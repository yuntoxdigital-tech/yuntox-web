# Loading and notices

How the interface says that something is in progress, that it worked or that it failed. Every screen uses these pieces, so
people always get the same answer in the same place.

## Which one to use

| Situation                                             | Use                                         |
| ----------------------------------------------------- | ------------------------------------------- |
| A mutation calls a service                            | `meta.loadingMessage`, nothing to render    |
| A service call that is not a mutation                 | `LoadingOverlay`                            |
| A page reads its data                                 | `QueryState`, which shows `PageLoader`      |
| An operation worked, or needs attention               | `notify`                                    |
| An operation failed                                   | `notifyError`                               |
| The operation ends by loading another page            | `toastAfterNavigation`                      |
| The result belongs to a dialog that has to stay open  | Text with `role="status"` inside the dialog |
| Work that happens in the browser and calls no service | No loader                                   |

## Loader

Declare the texts in the mutation. The overlay opens, closes and confirms on its own:

```ts
useMutation({
  mutationFn: save,
  meta: { loadingMessage: 'Guardando…', successMessage: 'Guardado correctamente.' },
});
```

Outside a mutation, render it with its state:

```tsx
<LoadingOverlay isOpen={isPending} message="Enviando…" />
```

- It is a native modal dialog: it covers the whole screen, other dialogs included, and Escape does not close it.
- It stays for at least 600 ms, so a fast answer does not look like a flash.
- With reduced motion it stays still.

## Notices

```ts
notify('success', 'Cambios guardados.');
notifyError(error, { 'some-code': 'Qué pasó y qué hacer ahora.' });
```

| Tone      | Title                | Stays for | Meaning                                          |
| --------- | -------------------- | --------- | ------------------------------------------------ |
| `success` | Listo                | 5 s       | It worked                                        |
| `neutral` | Listo                | 8 s       | It was closed, without it being a failure (grey) |
| `warning` | Atención             | 8 s       | Nothing is broken, but there is something to do  |
| `error`   | No se pudo completar | 10 s      | It did not work                                  |

`notifyError` picks the tone from the kind of error: a timeout, too many attempts or a conflict are warnings. A session that
ended is a warning too, stays until somebody closes it and offers the way back in.

### Order with the loader and the dialogs

A modal makes everything outside it inert: a notice shown at that moment could not be read aloud or closed. That is why
`notify`:

1. waits until the loader closes,
2. closes any open dialog,
3. shows the notice.

If a dialog has to stay open, answer inside it and do not call `notify`.

### Focus

When the answer replaces the button that had the focus, move the focus to the title of the section once the loader closes:

```ts
if (isLoaderOpen()) afterLoading(() => title.current?.focus());
```

## Accessibility

- The message keeps its width at 320 px and with text at 200 %. An action goes on its own line.
- The close button measures 44 × 44 px.
- Color is never the only signal: each tone has its own icon and title.

## Writing messages

- Say what happened and what to do next, in one or two short sentences.
- Never show codes, technical names or personal data.
- Name the operation in the loader (“Guardando…”), not a generic “Cargando…”.

## Files

| File                        | Job                                         |
| --------------------------- | ------------------------------------------- |
| `brand-loader.tsx`          | The drawing and its message                 |
| `loading-overlay.tsx`       | Full-screen overlay for services            |
| `page-loader.tsx`           | Loader of a page that reads its data        |
| `after-loading.ts`          | Runs something as soon as the loader closes |
| `notify.ts`                 | Shows a notice                              |
| `notify-error.ts`           | Turns an error into a notice                |
| `toast-after-navigation.ts` | Keeps a notice until the next page          |

The overlay for mutations and the position and style of the notices live in `src/app/service-loading.tsx` and
`src/app/toasts.tsx`.

## Before changing it

Run `pnpm check`, then `pnpm test:e2e`. The browser tests cover the order of loader, dialogs and notices, the focus, and the
notice with an action at 320 px and with large text.
