# YUNTOX Web

Web client for YUNTOX: simulate, document and follow up on loans between people who know each other.
YUNTOX does not lend money.

The interface is in Mexican Spanish. Code, comments and documentation are in English.

> **Status:** complete demo with fictional data. The API is not connected yet, and payments, identity checks and
> PDF documents are simulations. Signatures can use DIGID's sandbox. Nothing here has legal effect.

## Quick start

Requires Node.js 22.14 or later and pnpm 11.

```bash
pnpm install
cp .env.example .env
pnpm dev
```

Open <http://localhost:3000>.

| Demo data         | Value                      |
| ----------------- | -------------------------- |
| Existing account  | `5500000000` / `Demo2026!` |
| New account       | `5500000001` / `Demo2026!` |
| Registration code | `842915`                   |
| Recovery code     | `482610`                   |

Accounts created in the demo and changed passwords last until the page is reloaded. Profiles last until the tab is
closed. Agreements stay in the browser's local storage. Signing out deletes all of it, after asking.

## Commands

| Command              | What it does                                                                             |
| -------------------- | ---------------------------------------------------------------------------------------- |
| `pnpm dev`           | Development server                                                                       |
| `pnpm check`         | Format, lint, types, unit tests and production build                                     |
| `pnpm test`          | Unit tests (Vitest)                                                                      |
| `pnpm test:digid`    | DIGID sandbox, with credentials in `.env`                                                |
| `pnpm test:e2e`      | Browser tests (Playwright). Run `pnpm build` first                                       |
| `pnpm test:e2e:http` | Builds in `http` mode and tests it against a fake API. Run `pnpm build` again afterwards |
| `pnpm format`        | Format every file                                                                        |

The first browser run needs `pnpm exec playwright install chromium`.

## Environment

| Variable               | Purpose                                                                          |
| ---------------------- | -------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_MODE` | `demo` (default) or `http`. Read at build time                                   |
| `API_BASE_URL`         | Base URL of the API, for example `https://host/api/v1`. Server only              |
| `DIGID_*`              | Electronic signature, see [Signing with DIGID](#signing-with-digid). Server only |
| `NEXT_PUBLIC_SITE_URL` | Public origin, used for metadata and the sitemap. Read at build time             |

## Connecting the API

1. Set `NEXT_PUBLIC_API_MODE=http` and `API_BASE_URL`.
2. Compare the paths in [`src/server/endpoints.ts`](src/server/endpoints.ts) with the OpenAPI contract. Only login and
   registration are confirmed; the rest are marked as assumptions.
3. Adjust the `http-*` adapters in each feature's `data` folder. If the names differ from ours, add a response schema and
   a mapper there, as `src/server/digid` does.
4. Ask for a summary list with totals. Today `list()` brings every agreement whole, and the search, the counts, the
   next payment and the notices are computed in the browser. With pages, the port and those screens have to change.
5. Run `pnpm test:e2e:http`, which opens the screens against a fake API with the assumed contract.

Payment, evidence, signatures and the other person's answer are simulated only in `demo` mode; `http` mode hides
them until their providers are connected.

## Signing with DIGID

Works in `demo` mode, on any domain, when the three `DIGID_*` variables point to DIGID's sandbox. Without them, the screen offers
simulated signatures only. On a published demo
anybody who opens the site can prepare test documents, because it has no real accounts. Production addresses are refused on purpose: real signatures need accounts, permissions per
person and a database, which belong to the YUNTOX API.

| Our route                                   | DIGID service                                                              |
| ------------------------------------------- | -------------------------------------------------------------------------- |
| `POST /api/signing`                         | `save_signatory`, `create_doc`, `add_assigned_doc`, `sdk/signature/send`   |
| `GET /api/signing/{reference}`              | `document/info_document`, asked every 5 seconds while somebody has to sign |
| `POST /api/signing/{reference}/invitations` | `document/request_sign`, which emails the personal link                    |
| `DELETE /api/signing/{reference}`           | `document/cancel`                                                          |
| `GET /api/signing/{reference}/package`      | `signature/download`, a ZIP that exists once everybody has signed          |

Inside `src/server/digid`, our objects are in `models.ts`, the documented bodies in `requests.ts`, the validated answers
in `responses.ts`, and the two `*-mapper.ts` files translate between them. A change in DIGID stays in that folder.

Know before going to production:

- DIGID identifies people by name alone, so we add a suffix made from the email to each registered name.
- Uploaded PDF files open without credentials, even after cancelling. Never upload real data to the sandbox.
- Webhooks are not used: they are unsigned, never retried, and there is a single address per distributor.
- NOM-151 certificates are paid and stay off.

## Errors and empty screens

Every adapter fails with an `AppError`, and `describeError` turns it into text for people. `QueryState` covers loading
and failed reads, `notify` shows every toast (success, warning or error), `notifyError` reports failed operations, `EmptyState` covers lists without content, and the
`error.tsx` files catch what nobody expected.

The full-screen loader and the notices have their own guide: [Loading and notices](src/shared/ui/README.md).

## Pending

1. Connect the YUNTOX API: it needs the address and the OpenAPI contract.
2. Move signing to that API, with production credentials, webhooks and NOM-151.
3. Replace the simulated payment and identity checks with their providers.
4. Have the legal texts and the document reviewed by a lawyer.

## Structure

```
src/
  app/         Routes, layouts and screens that combine features
  features/    agreements · auth · profile · signing · simulator
    <name>/domain       Rules and types. No React, no network
    <name>/data         Demo and HTTP adapters, queries, PDF
    <name>/components   Screens and forms
  server/      Session cookies, calls to the API and signing with DIGID. Never sent to the browser
  shared/      UI kit, loan calculation, HTTP client and helpers
e2e/           Browser tests
```

Dependencies point one way, `app → features → shared`, and features do not import each other. ESLint enforces it.
Each file has one job: one component per file, and rules, requests and screens never share a file.

## What is never versioned

`.gitignore` keeps these out, and CI fails if an ignored file is committed:

- **Secrets:** `.env` files, keys and certificates. Only `.env.example`, without values, is versioned.
- **Personal data:** documents, signed packages, database copies, network captures, and screen captures and recordings.
- **Generated files:** dependencies, builds, caches, logs and test results.
- **Local files:** settings of the editor, the operating system and personal tools.

Ignoring a file does not remove it from the history. If a secret is ever committed, revoke it first.

## Stack

| Need           | Choice                                                       |
| -------------- | ------------------------------------------------------------ |
| Framework      | Next.js 16 (App Router), React 19, TypeScript in strict mode |
| Styles         | Tailwind CSS 4 with design tokens in `src/app/globals.css`   |
| Font and icons | Plus Jakarta Sans (self-hosted by `next/font`), Lucide       |
| Forms          | React Hook Form with Zod                                     |
| Server state   | TanStack Query                                               |
| PDF            | jsPDF, downloaded only when someone exports                  |
| Tests          | Vitest, Playwright and axe                                   |

Dialogs, popovers, selects and date pickers are native HTML elements, so they add no JavaScript library.
