# YUNTOX Web

Web client for YUNTOX: simulate, document and follow up on loans between people who know each other.
YUNTOX does not lend money.

The interface is in Mexican Spanish. Code, comments and documentation are in English.

> **Status:** complete demo with fictional data. The API is not connected yet, and signatures, payments, identity
> checks and PDF documents are simulations without legal effect. See the [roadmap](docs/roadmap.md).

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
closed. Agreements stay in the browser's local storage.

## Commands

| Command           | What it does                                         |
| ----------------- | ---------------------------------------------------- |
| `pnpm dev`        | Development server                                   |
| `pnpm check`      | Format, lint, types, unit tests and production build |
| `pnpm test`       | Unit tests (Vitest)                                  |
| `pnpm test:digid` | DIGID sandbox, with credentials in `.env`            |
| `pnpm test:e2e`   | Browser tests (Playwright). Run `pnpm build` first   |
| `pnpm format`     | Format every file                                    |

The first browser run needs `pnpm exec playwright install chromium`.

## Environment

| Variable               | Purpose                                                               |
| ---------------------- | --------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_MODE` | `demo` (default) or `http`. Read at build time                        |
| `API_BASE_URL`         | Base URL of the API, for example `https://host/api/v1`. Server only   |
| `DIGID_*`              | Electronic signature, see [docs/digid.md](docs/digid.md). Server only |
| `NEXT_PUBLIC_SITE_URL` | Public origin, used for metadata and the sitemap. Read at build time  |

## Connecting the API

1. Set `NEXT_PUBLIC_API_MODE=http` and `API_BASE_URL`.
2. Compare the paths in [`src/server/endpoints.ts`](src/server/endpoints.ts) with the OpenAPI contract. Only login and
   registration are confirmed; the rest are marked as assumptions.
3. Adjust the `http-*` adapters in each feature's `data` folder. Screens and domain rules do not change.

Payment, evidence, signatures and the other person's answer are simulated only in `demo` mode; `http` mode hides
them until their providers are connected.

## Structure

```
src/
  app/         Routes, layouts and screens that combine features
  features/    agreements · auth · profile · simulator
    <name>/domain       Rules and types. No React, no network
    <name>/data         Demo and HTTP adapters, queries, PDF
    <name>/components   Screens and forms
  server/      Session cookies and calls to the API. Never sent to the browser
  shared/      UI kit, loan calculation, HTTP client and helpers
e2e/           Browser tests
docs/          Architecture, decisions and roadmap
```

Dependencies point one way, `app → features → shared`, and features do not import each other. ESLint enforces it.
Details in [docs/architecture.md](docs/architecture.md).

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
