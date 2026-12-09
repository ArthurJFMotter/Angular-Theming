# angular-theming-app

The demo and test bench for [`ng-material-preferences`](projects/ng-material-preferences/README.md), a headless preferences library for Angular Material 3 (theming, accessibility filters, typography, layout and notifications). In its own UI the app is called **Theming Lab**.

The app is private and never published; the library is the published package. Every control in the app is wired to the library's `PreferencesService`, so you can change a preference and watch the whole page react.

## What's inside

- **Elements view:** palettes, actions (buttons), inputs and forms, surfaces and containers, overlays (dialogs, snackbars, menus, tooltips, bottom sheets, loaders).
- **Layouts view:** analytics dashboard, data table, checkout wizard, documentation browser, kanban board and a mobile frame (hidden on small screens).
- **Preferences drawer** (the menu button in the navbar): a reference settings UI for every domain: color, typography, layout (corner radius, density, motion), notifications and the vision simulator. The library ships no UI, so copy from here.

## Requirements

- Node 22 (what CI uses). Angular 20 also supports Node 20.19+ and 24.
- Chrome or Chromium for the Karma tests.

## Getting started

```bash
npm ci
ng build ng-material-preferences   # the app consumes the built library
npm start                          # http://localhost:4200
```

The global stylesheet imports the library's SCSS straight from `projects/`, so SCSS edits show up live. The library's TypeScript is consumed as a built package, so rebuild it after changing library code (`ng build ng-material-preferences`, or add `--watch`).

## Scripts

| Command | What it does |
|---|---|
| `npm start` | `ng serve`, the dev server |
| `npm run build` | Production build of the app |
| `npm run watch` | Development build in watch mode |
| `npm test` | `ng test`: runs the tests of **every** project, app and library |
| `npm run audit:tokens` | Fails when the SCSS sets a Material token that Material no longer reads |
| `npm run check:scss` | Compiles the Sass guard cases for `setup-theming()` and `apply-scrollbars()` |
| `npm run check:scrollbars` | Fails when a component stylesheet sets its own scrollbar styles |
| `npm run verify` | Everything CI runs, in order. Run it before you push |

To test one project only:

```bash
ng test angular-theming-app --watch=false --browsers=ChromeHeadless
ng test ng-material-preferences --watch=false --browsers=ChromeHeadless
```

## Project structure

```
angular-theming-app/
├── projects/ng-material-preferences/   the library (own README, CHANGELOG, LICENSE)
├── scripts/                            repo tooling (check-app-scrollbars.mjs)
└── src/
    ├── styles.scss                     includes the library's setup-theming() once
    └── app/
        ├── core/                       app services (UI state, scroll, modals, notifications, ...) and models
        ├── features/home/              the Theming Lab shell
        │   ├── components/
        │   │   ├── navigation/         sandbox-nav (desktop list, mobile dropdown)
        │   │   ├── sandbox-view/       renders the sections, scroll spy
        │   │   ├── elements/           one component per Elements section
        │   │   └── layouts/            one component per Layouts section
        │   ├── data/sandbox.data.ts    the list of sections
        │   └── models/
        └── shared/components/          navbar, footer, preferences drawer, dynamic table / stepper /
                                        modal / bottom sheet / tree, slider, select, snackbar, ...
```

The repository root (one level up) also holds `.github/` (CI workflows, Dependabot), `.githooks/` and `CONTRIBUTING.md`.

## Adding a section

1. Create the component under `src/app/features/home/components/elements/` or `.../layouts/`.
2. Register it in `src/app/features/home/data/sandbox.data.ts`:

   ```ts
   {
     id: 'my-section',
     title: 'My Section',
     description: 'What this section tests.',  // optional
     component: MySectionComponent,
     actionTemplate: MySectionActionsComponent, // optional: actions shown in the section header
     hideOnMobile: true,                        // optional
   }
   ```

The nav (including the mobile dropdown), the view and the scroll spy are built from that list, so nothing else needs wiring.

## Conventions

- **Scrolling.** The page scrolls inside `mat-sidenav-content` (marked with `appScrollContainer`), not the window. Use `ScrollService` (`toTop()`, `toElement(id)`), never `window.scrollTo`. For scrolling you start from code, pass `prefs.scrollBehavior()`, so Motion Off and reduced-motion are respected.
- **Scrollbars.** `src/styles.scss` includes `setup-theming($scrollbars: 'shaped')` once, so scrollbar thumbs follow the corner-radius control. Component styles must not set `scrollbar-width`, `scrollbar-color` or `::-webkit-scrollbar`: in Chromium that switches the shaped scrollbar off on that element. `check:scrollbars` enforces it; add a `scrollbar-allow` comment on a line where hiding a scrollbar is intentional.
- **Domains.** UI that depends on a library domain is gated behind its flag (`prefs.hasNotifications`, ...), so the app degrades when a domain isn't registered.
- **Styles.** Shared demo styles live in `src/app/features/home/components/_sandbox-shared.scss`.

## Quality gates

`npm run verify` runs the same steps as CI: token audit, Sass guards, scrollbar guard, library build, library tests, app tests and the production build.

On GitHub, every pull request runs **Guards (tokens and SCSS)**, **build-and-test** and **PR title (conventional commits)**. `master` is protected: changes go through a pull request, squash-merged, with a title like `type(scope): description`. See [CONTRIBUTING.md](../CONTRIBUTING.md) for the workflow, and run this once per clone, from the repository root, to get the local guard against committing on `master`:

```bash
git config core.hooksPath .githooks
```

## Dependencies and versioning

- **Dependabot** opens weekly PRs for npm packages and GitHub Actions. Angular majors, TypeScript, `zone.js` and `@material/material-color-utilities` are held back on purpose; Angular majors go through `ng update`.
- **Versioning.** The app version follows the library release it demonstrates. Bump both together when releasing, then tag:

  ```bash
  v=1.5.0
  npm version $v --no-git-tag-version                                # app: package.json + lock
  npm pkg set version=$v --prefix projects/ng-material-preferences   # library: package.json
  git tag -a "v$v" -m "$v"
  ```

## More

- [Library README](projects/ng-material-preferences/README.md) and [CHANGELOG](projects/ng-material-preferences/CHANGELOG.md)
- [Angular CLI overview and command reference](https://angular.dev/tools/cli)
- License: MIT, see `projects/ng-material-preferences/LICENSE`.
