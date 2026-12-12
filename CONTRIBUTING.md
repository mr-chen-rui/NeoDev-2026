# Contributing to NEOLEARN

This guide describes the current student workspace, how to run it, where its behavior lives, and how to extend it. It also outlines a backend integration path. The current app is frontend-only: it has no API, database, or authentication configured, and stores workspace data in the browser's `localStorage`.

## Run and validate

Requirements: Node.js and npm.

```sh
npm install
npm run dev
```

Useful checks:

```sh
npm run check
npm run build
npm run preview
```

`npm run check` runs Svelte and TypeScript diagnostics. `npm run build` makes a production build; `npm run preview` serves that build locally.


The UI components receive data and callbacks through props. `+page.svelte` owns the course collection and passes updates to those components. Keep that boundary when adding features: presentation and local form state belong in components; cross-course changes and persistence belong in the page or, after backend integration, in a data-access layer.

## Current data and grade behavior

The shared types and helpers are in `src/lib/workspace.ts`:

- A `Course` has a name, color, target grade, syllabus `weights`, `assignments`, notes, and pinned links.
- An `Assignment` has a due date, category, category share (`weight`), and a nullable score from 0 to 100.
- The category's syllabus weight is divided among its assignments in proportion to each assignment's category share. `effectiveWeight` normalizes syllabus weights to 100, so category weights do not have to total exactly 100 while being edited.
- `gradeSummary` calculates the current average using graded assessment weight, earned course points, remaining course weight, and the average needed on remaining work to reach the target.
- The term average is currently the simple mean of courses that have at least one graded item. It is not credit-weighted.

`seedCourses` provides the sample courses shown on a fresh browser profile. The `neolearn-student-workspace` localStorage key stores the course collection. `+page.svelte` loads it after mount and saves changes as they happen. Clearing that browser storage restores the sample data.

## Add a feature

1. Update or add the relevant types in `src/lib/workspace.ts` if the feature introduces persisted data. Keep grade calculations as pure helpers there when practical.
2. Add or update a focused component in `src/lib/` for the feature's controls and display. Use typed props and callbacks to report changes.
3. Connect the component in `src/routes/+page.svelte`. Update state immutably so Svelte 5 runes observe changes, and ensure the new data is included in persistence.
4. Check empty, initial, and edited states. For grade-related changes, verify both the course average and target-grade calculation.
5. Run `npm run check` and `npm run build` before submitting.

For example, adding a new course-level setting means extending `Course`, setting a default in both `seedCourses` and `addCourse` in `+page.svelte`, then rendering and editing it through a component callback. If the setting changes grade math, update the helper and verify how it interacts with ungraded assessments.

## Backend integration

No backend connection is active yet. There is no configured service URL, API contract, database, or authentication provider in this repository. Once those are selected, use a small data-access layer rather than placing raw network requests throughout the UI.

A suitable first API contract is:

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/courses` | Load the current user's courses and related workspace data |
| `POST` | `/api/courses` | Create a course |
| `PATCH` | `/api/courses/:courseId` | Update course metadata, target, weights, notes, or links |
| `POST` | `/api/courses/:courseId/assignments` | Add an assessment |
| `PATCH` | `/api/courses/:courseId/assignments/:assignmentId` | Update an assessment or score |
| `DELETE` | `/api/courses/:courseId/links/:linkId` | Remove a pinned link |

A practical SvelteKit integration sequence:

1. Define and document the backend's request/response schema, error format, and user ownership rules. Keep IDs stable and validate all input on the server.
2. Add a typed client module such as `src/lib/api/courses.ts` with functions for these operations. Have it call same-origin `/api/...` endpoints and return typed data; components should continue using callbacks rather than knowing URL details.
3. Add SvelteKit server routes under `src/routes/api/` to proxy requests to the selected backend, or implement the API directly there if that is the chosen backend. Keep private service credentials in server-only environment variables; never expose secrets through `PUBLIC_` variables or browser code.
4. Replace the `localStorage` load/save effect in `+page.svelte` with an initial load and explicit create/update calls through the client module. Add loading and error states, and avoid overwriting newer edits when requests finish out of order.
5. Decide how sample data should work after the migration: keep it as an empty-account demo seed, or provide a deliberate reset/demo action. Do not silently upload sample data as a user's real courses.
6. Add tests for authorization, validation, persistence, and concurrent updates. Continue running `npm run check` and `npm run build`.

For a hosted backend, choose whether browser requests go directly to it or through SvelteKit server routes. A server-side proxy is generally preferable when it needs private credentials, session cookies, or protection from exposing internal service details. Authentication is not currently implemented; before storing student data remotely, the backend must enforce per-user authorization on every read and write. The frontend alone is not a security boundary.

Until an API endpoint and provider are chosen, `localStorage` remains the only persistence mechanism. The code is structured so that the UI can stay largely unchanged when those persistence calls move behind a data-access module.
