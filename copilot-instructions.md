# Copilot instructions

## Project type

This repository is a React + Vite + TypeScript application. The app is intentionally lightweight and uses functional components with React hooks.

## Commands

Install dependencies:

```bash
npm install
```

Run the app locally:

```bash
npm run dev
```

Create a production build:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

Run linting:

```bash
npm run lint
```

Run the test suite:

```bash
npm run test -- --run
```

Run a single test file:

```bash
npm run test -- --run App.test.tsx
```

## Architecture

- `main.tsx` mounts the app into the root DOM node.
- `App.tsx` contains the main UI and uses React hooks for local state.
- `index.css` contains the shared styling for the project.
- `vite.config.ts` configures Vite, the React plugin, and the Vitest test environment.
- `tsconfig.json` enforces the TypeScript rules used across the app.

## Conventions

- Use function components and hooks rather than class-based React patterns.
- Prefer typed state and props over untyped values.
- Keep UI logic simple and local before extracting reusable UI pieces.
- Keep CSS in the existing global stylesheet unless a component becomes large enough to justify a dedicated file.
- Use small, composable updates for state transitions.

## Notes

The application is intentionally structured as a straightforward Vite starter so it remains easy to extend without introducing unnecessary framework complexity.
