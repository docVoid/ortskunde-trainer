<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project rules

### Code

- Clean Code, SOLID, KISS, DRY.
- No comments in code (no JSDoc, no CSS comments either). If something needs explaining, name the variable, function or constant so the intent is visible, or extract that part into a small, well-named function.
- Exceptions only where a tool requires the comment (e.g. `@ts-expect-error`, `eslint-disable`), with a short reason on the same line.
- Small functions and components with exactly one responsibility. Move repeated logic or markup into a shared function or component.
- No magic numbers or strings: use named constants.
- All code in English: identifiers, file names, scripts, CSS variables and classes, values in code, test descriptions, log messages. Only text users see in the app is German (UI, error messages shown in the app, route folders like `/lernen`, because they are visible as URLs).
- Field names of the catalog format (`src/lib/schema.ts`) stay stable.
- Tests use Jest (`next/jest`), imports from `@jest/globals`.
- Before finishing: `npm test`, `npx tsc --noEmit`, `npm run build`.
