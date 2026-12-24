# YUNTOX Web

Web application to simulate, document and follow up on personal loans. The interface is in Mexican Spanish and adapts to
phones, tablets and computers.

> Demonstration version with fictional data. It has no legal effect.

## Requirements

- [Node.js](https://nodejs.org) 22.14 or later
- [pnpm](https://pnpm.io/installation) 11

## Installation

```bash
git clone https://github.com/yuntoxdigital-tech/yuntox-web.git
cd yuntox-web
pnpm install
cp .env.example .env
pnpm dev
```

Open <http://localhost:3000>. The demonstration works with the default values of `.env`.

## Signing in

1. Open <http://localhost:3000/register> and create an account.
2. Type the verification code that the screen shows.
3. Complete the profile. It is needed to formalize agreements.

The session lasts until you sign out or close the browser. After that, register again: signing out deletes the
agreements and the profile.

Use fictional data only.

## Commands

| Command         | What it does                                                     |
| --------------- | ---------------------------------------------------------------- |
| `pnpm dev`      | Starts the development server                                    |
| `pnpm build`    | Creates the production build                                     |
| `pnpm start`    | Serves the production build                                      |
| `pnpm check`    | Checks format, lint, types and unit tests, and creates the build |
| `pnpm test`     | Runs the unit tests                                              |
| `pnpm test:e2e` | Runs the browser tests. Needs `pnpm build` first                 |
| `pnpm format`   | Formats the code                                                 |

Before the first browser tests, run `pnpm exec playwright install chromium`.

## Technology

Next.js, React, TypeScript and Tailwind CSS.

## Security

Never commit `.env`, credentials or personal data. `.gitignore` already excludes them.
