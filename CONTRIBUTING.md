# Contributing

Thank you for your interest in contributing to Adaptive Dark Mode. This document covers how to set up the project, the standards expected of all contributions, and how the review process works.

---

## Setup

Requirements: Node.js 20+, npm 10+

```bash
git clone https://github.com/your-org/adaptive-dark-mode
cd adaptive-dark-mode
npm install
npm run dev
```

To load the extension locally in Chrome:
1. Navigate to `chrome://extensions`
2. Enable Developer Mode
3. Click "Load unpacked" and select the `dist/` folder after running `npm run build`

---

## Code Standards

This project targets a high standard of code quality. All contributions must comply with the following.

**Design Principles**

- SOLID throughout. Single responsibility is enforced strictly.
- Repository pattern for all storage access. No direct `chrome.storage` calls outside of repository classes.
- CQRS: commands mutate state, queries read it. These are never mixed in the same operation.
- Command and factory patterns where object creation or operation dispatch is involved.
- DRY: duplication is treated as a defect.

**Code Style**

- TypeScript everywhere. No `any`. No suppressed type errors.
- Self-documenting names. A comment should explain why, not what.
- Positive/affirmative condition checks. Prefer early exits for guard clauses.
- Null guarding on all data, where appropriate. i.e., if the code path involves 5 functions, then function at the top of the call stack is the one performing the checks. To be clear, this be the LAST of the 5 functions called, NOT the first.
- Internal consistency. i.e., When we null-guard a string, we do it the same way everywhere.
- Consistent formatting enforced by the project's ESLint and Prettier config. Run `npm run lint` before committing.

**Logging**

Extensive structured logging is expected throughout the codebase. Use the project's `Logger` service. Do not use `console.log` directly.

**Error Handling**

Errors should be typed and propagated intentionally. Do not swallow exceptions silently. Use the exception control flow patterns already established in the codebase.

---

## Testing

This project is test-first. All logic must have corresponding unit tests before a pull request will be reviewed.

- Test files live alongside source files: `foo.ts` is tested by `foo.test.ts`
- Use the project's existing test utilities and factories
- The `VariableMapper` and `DOMAnalyzer` have strict preservation contracts — see [Architecture](./docs/ARCHITECTURE.md) for details
- No pull request may introduce failing tests or reduce coverage below the project threshold
- Run the full suite with `npm test` before opening a PR

---

## Documentation

When updating documentation, keep it human. Specifically:

- No emojis
- No em-dashes
- Avoid rhetorical patterns like "X, not just Y"
- Write plainly and directly

---

## Pull Requests

- Keep PRs small and focused. One concern per PR.
- Write a clear description of what changed and why
- Reference any related issues
- All CI checks must pass before review begins
- At least one maintainer approval is required to merge

---

## Reporting Issues

Please search existing issues before opening a new one. Include browser version, extension version, and the URL of the affected site where relevant.
