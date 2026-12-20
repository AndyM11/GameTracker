---
description: Project conventions for GameTracker (English for Git commits and code comments)
---

# GameTracker Project Rules

## Language Conventions
- **Git Commit Messages:** Always write commit messages in **English** using Conventional Commits format (e.g., `chore:`, `feat:`, `fix:`, `test:`, `refactor:`).
- **Code Comments:** Always write all code comments (TypeScript/JavaScript, JSX, CSS, Prisma schema, Dockerfiles, and config files) in **English**.

## Workflow & Testing Conventions
- **Micro-commits:** Make small, logical, self-contained commits per feature or layer rather than large monolithic commits.
- **Minimum Testing Requirement:** Every code change must include at least unit tests (Jest + Testing Library) covering the added or modified behavior, and all tests must pass before committing.
