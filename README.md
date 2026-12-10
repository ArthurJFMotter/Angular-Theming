# Angular-Theming

[![npm](https://img.shields.io/npm/v/ng-material-preferences.svg)](https://www.npmjs.com/package/ng-material-preferences)
[![CI](https://github.com/ArthurJFMotter/Angular-Theming/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/ArthurJFMotter/Angular-Theming/actions/workflows/ci.yml)

Home of **`ng-material-preferences`**, a headless, tree-shakeable preferences library for Angular Material 3, and of the demo app that exercises it.

The library keeps user preferences as Signals and applies them to the page: theming (Material 3 palettes), accessibility (color-vision and screen filters), typography, layout (corner radius, density, motion) and notification positioning. It ships no UI; you bring your own settings screen.

## What's in this repository

| Path | What it is |
|---|---|
| [`angular-theming-app/projects/ng-material-preferences`](angular-theming-app/projects/ng-material-preferences) | The library, published on [npm](https://www.npmjs.com/package/ng-material-preferences). Start with its [README](angular-theming-app/projects/ng-material-preferences/README.md); release notes are in the [CHANGELOG](angular-theming-app/projects/ng-material-preferences/CHANGELOG.md). |
| [`angular-theming-app`](angular-theming-app) | The demo and test bench ("Theming Lab"). Private, never published. See its [README](angular-theming-app/README.md). |
| [`.github`](.github) | CI workflows, the local setup action and the Dependabot configuration. |
| [`.githooks`](.githooks) | A local pre-commit guard that blocks commits on `master`. |

## Use the library

```bash
npm install ng-material-preferences
```

It targets Angular and Angular Material 20 and needs `@angular/cdk`, `@angular/common`, `@angular/core`, `@angular/material` and `@material/material-color-utilities` as peer dependencies. Setup, the SCSS entry point and the API reference are in the [library README](angular-theming-app/projects/ng-material-preferences/README.md).

## Run the demo locally

```bash
cd angular-theming-app
npm ci
npx ng build ng-material-preferences   # the app consumes the built library
npm start                              # http://localhost:4200
```

`npm run verify` runs everything CI runs: token audit, Sass guards, library and app tests, and both production builds.

## Contributing

`master` is protected: changes go through a pull request with two required checks, and the PR title must follow `type(scope): description`. See [CONTRIBUTING.md](CONTRIBUTING.md), and enable the local guard once per clone:

```bash
git config core.hooksPath .githooks
```

## License

MIT, see [LICENSE](LICENSE).
