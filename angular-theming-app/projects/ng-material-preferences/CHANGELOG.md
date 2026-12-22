# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]
*(Any new features, fixes, or breaking changes currently in development will be logged here).*

## [1.5.0] - 2026-12-21

### Added
- Angular 21 and 22 support: the peer range for `@angular/cdk`, `@angular/common`, `@angular/core` and `@angular/material` is now `^20.0.0 || ^21.0.0 || ^22.0.0`.
- A compatibility matrix (repository tooling, not shipped): CI packs the library and builds and tests it in fresh Angular 20, 21 and 22 apps, on pull requests, weekly and before releases.

### Fixed
- `PreferencesService` threw when `window.matchMedia` was unavailable (jsdom before v29, the default test environment of Angular 21's `ng test`, and some webviews). Since 1.4.0 the facade always instantiated `MediaQueryService`, so any test that created it failed in those environments. The service now keeps its defaults (`false`).

### Notes for upgraders
- The package is compiled with Angular 20 and requires Angular 20 or later. It links in apps on Angular 20, 21 and 22.

## [1.4.1] - 2026-12-10

### Fixed
- The published manifest had no `license` field, so npm and license scanners showed no license even though the `LICENSE` file shipped. Added `license` (MIT), `repository`, `bugs`, `homepage`, `keywords` and an explicit `description`.
- `LICENSE`: removed the stray brackets around the copyright holder's name.

## [1.4.0] - 2026-12-07

### Added
- `setup-theming($scrollbars: false | true | 'shaped')`: opt-in themed scrollbars built from the
  Material tokens, so they follow palette, scheme and dark mode.
  - `true` uses the standard `scrollbar-color` / `scrollbar-width` properties (native shape).
  - `'shaped'` draws the thumb with `::-webkit-scrollbar`, so its radius follows the corner-radius
    control. This works in Chromium and Safari; Firefox falls back to the standard variant.
  - The default is `false`, so existing output is unchanged. The mixin is also forwarded as
    `apply-scrollbars($shaped: false)` for consumers who compose the modules themselves.
- Scrollbar CSS tokens, overridable anywhere: `--theme-scrollbar-thumb` (thumb color, default
  `--mat-sys-outline-variant`), `--theme-scrollbar-shape` (thumb radius, shaped only),
  `--theme-scrollbar-size` and `--theme-scrollbar-inset` (track width and thumb gap, shaped only),
  and `--theme-scrollbar-width` (`auto` | `thin`, standard variant).
- Scrollbar accessibility and density: the thumb switches to `--mat-sys-outline` when
  `data-theme-contrast="high"` is set or the OS asks for more contrast; density `-2` and tighter
  use the thin scrollbar; forced-colors mode is left to the OS.
- `PreferencesService.scrollBehavior`: a signal that is `'instant'` when Motion is Off or the OS
  requests reduced motion, and `'smooth'` otherwise. Pass it to `scrollTo` / `scrollIntoView`
  instead of reading the motion scale yourself.
- Sass guards: `setup-theming()` validates `$scrollbars` (anything but `false`, `true` or `'shaped'`
  is a compile error) and warns when it is included more than once in a stylesheet. Mixing the
  standard and shaped scrollbar variants in one stylesheet is a compile error, and repeating the
  same variant warns and is skipped.
- Dev-mode console warning when shaped scrollbars are enabled but `scrollbar-color` or
  `scrollbar-width` is set on `<html>` or `<body>`.
- `npm run check:scss` (repository tooling, not shipped): compiles the guard cases above, so they
  cannot regress.

### Changed
- `setup-theming()` now warns (Sass `@warn`) when it is included more than once in the same
  stylesheet. Every extra call re-emits the whole library CSS.

### Fixed
- Motion Off did not stop CSS smooth scrolling on inner scroll containers. `scroll-behavior: auto`
  was set only on `<html>`, and the property is not inherited, so it never reached an app shell or
  `mat-sidenav-content` that scrolls instead of the page. It is now part of `kill-motion()` and
  applies to every element under `html[data-theme-motion='off']` and
  `.cdk-overlay-container.theme-motion-off`.

### Notes for upgraders
- Scrollbar theming does nothing unless you pass `$scrollbars`. Include `setup-theming()` once, with
  a single value.
- In Chromium, any `scrollbar-color` or `scrollbar-width` on an element disables the shaped
  scrollbar on that element. Keep app styles from setting them on scrollers that should follow the
  corner-radius control. Hiding a scrollbar (`scrollbar-width: none`) on a specific element is fine.
- Shaped scrollbars replace the macOS overlay scrollbars (which fade out) with always-visible
  classic ones.
- With Motion Off, `scroll-behavior: auto !important` now applies to all elements. Smooth scrolling
  you drive from JavaScript should use `PreferencesService.scrollBehavior()`.

## [1.3.0] - 2026-11-05

### Added
- `input-variants()` / `apply-input-theme()`: `.theme-<role>` classes that re-color the
  primary-driven controls (checkbox, radio, slide toggle, slider, ripples), or a whole section.
- `toggle-variants()` / `apply-toggle-theme()`: `.toggle-<role>` for `mat-button-toggle`.
- `snackbar-variants()` / `apply-snackbar-theme()`: `.snackbar-<role>` classes built from role tokens.
- Custom-role snackbars: the library now keeps one managed stylesheet with a `.snackbar-<id>`
  rule for every extended color (constructable stylesheet, `<style>` fallback), so
  `panelClass: 'snackbar-<id>'` needs no consumer CSS.
- `.btn-*` variants now also color text buttons (`mat-button`): label, state layer and ripple.
- `panel-shapes()`: the select panel follows the corner-radius control.
- `npm run audit:tokens` (repository tooling, not shipped): fails when the SCSS sets a Material
  token that Material no longer reads, or reads one nothing defines.

### Changed
- Shape overrides are set through Material's shape tokens inside `:where(:root)` (zero
  specificity) instead of `border-radius !important`: buttons, chips, dialog, bottom sheet,
  snackbar. Consumer overrides now win without `!important`.
- **Visible:** button toggles use Material's own pill curve; the mini-FAB radius is Material's
  default (12px, was 16px). `fab-shapes()` is now empty.
- **Visible:** list rows keep Material's per-line height token as a floor and grow with their
  content. Default row heights now match Material (48 / 64 / 88px; they were 32 / 62 / 84px) and
  rows follow the density control.
- Snackbar color wiring uses Material's snackbar tokens; `!important` remains only on `min-width`.
- Removed pre-v20 Material token names (the peer range is already `^20.0.0`).

### Fixed
- Mini-FABs, and the icon and ripple of all FABs, did not follow `.btn-*`.
- Tonal buttons ignored the corner-radius control.
- Snackbar action buttons kept the default hover color instead of the role color.
- List rows ignored the density control.
- The select panel ignored the corner-radius control.
- A snackbar panel class that defines no role colors no longer renders transparent.

### Deprecated
- `fab-shapes()` (empty, removal in `2.0.0`). The `src/styles/theming` import path and
  `ContrastMode` deprecations are unchanged.

## [1.2.1] - 2026-10-13

### Fixed
- `_theming.scss` foward path wont point to legacy path, breaking old integration.

## [1.2.0] - 2026-10-13

### Changed
- Restructured the monolithic `_theming.scss` into focused partials under
  `styles/theming/`. `_theming.scss` is now a barrel that `@forward`s every
  module and provides `setup-theming()`. The public API is unchanged: all
  previously available mixins (`fallback-tokens`, `cdk-overrides`,
  `button-variants`, `apply-button-theme`, `apply-container-button-theme`,
  `apply-density`, `apply-motion`, `setup-theming`) remain reachable via
  `@use '.../styles/theming'`.
- Grouped component overrides in `styles/theming/cdk/` (`snackbar`, `overlays`,
  `shapes`, `lists`), composed by `cdk-overrides()`.
- `apply-density` now lives in `_density.scss`, which owns the
  `@angular/material` import.
- `apply-motion` now applies a blanket reset (near-zero durations, a single
  animation iteration, `scroll-behavior: auto`) under
  `html[data-theme-motion='off']` and `.cdk-overlay-container.theme-motion-off`,
  replacing the hand-maintained list of Material class names.
- Packaging: SCSS assets are copied with their full folder tree and published
  under `styles/`; added a `sass` export for `./styles/theming`.

### Added
- Granular, individually includable mixins: `snackbar-overrides`,
  `overlay-overrides`, `shape-overrides`, `button-shapes`, `fab-shapes`,
  `chip-shapes`, `toggle-group-shapes`, `list-overrides`, and `kill-motion`.
- MIT `LICENSE` file, and `license` field in `package.json`.

### Fixed
- `mat-spinner` (and other indeterminate loaders) kept animating when motion was
  set to off. The previous selectors referenced MDC classes that do not exist in
  the spinner DOM, and a 0.001ms duration on infinite animations looped and
  flickered instead of stopping.

### Notes for upgraders
- With motion off, all CSS transitions and animations inside the app are now
  suppressed, including custom ones, not only Material components.
- Indeterminate loaders render in their final keyframe state while motion is off.

## [1.1.2] - 2026-10-12
### Fixed
- **Density Text Clipping**: Applied `height: auto` and `min-height` overrides to `.mat-mdc-list-item`. This prevents Angular Material from aggressively clipping descenders (like 'g' or 'p') on multi-line lists when the density scale is set to high compactness (`-3`).

## [1.1.1] - 2026-10-08
### Changed
- **Snackbar Default Position**: `DEFAULT_PREFERENCES_STATE.notifications.snackbarVPosition` now defaults to `'top'` (previously `'bottom'`). Consumers who relied on the old default and have no persisted preference will see snackbars appear at the top of the viewport; set `snackbarVPosition: 'bottom'` explicitly to retain the previous behavior.

### Fixed
- **Shape Scale Corner Radius**: `cdk-overrides()` now applies the correct shape-scale corner curves to `mat-button`, `mat-button-toggle`, and `mat-chip` components and all of their variants (text, raised, unelevated, outlined, FAB / mini-FAB, chip option / row / basic chip and the underlying `mdc-evolution-chip` elements). Previously, these components only responded to two shape states and did not follow the full `SHAPE_SCALE` range, so intermediate settings (e.g., "Extra Round" and "Pill") did not render with the expected curvature.

## [1.1.0] - 2026-09-29
### Added
- **Single Source of Truth Metrics**: Exported new heavily-typed `ScaleDefinition` objects (`FONT_SCALE`, `SHAPE_SCALE`, `CONTRAST_SCALE`, `DENSITY_SCALE`, `MOTION_SCALE`, `CVD_SEVERITY_SCALE`, `SCREEN_FILTER_INTENSITY_SCALE`). UI components should consume these directly to build sliders and cycle buttons.
- **Threshold Constants**: Exported `HIGH_CONTRAST_THRESHOLD`, `MAX_COLOR_PROFILES`, and `MAX_EXTENDED_COLORS` to standardize UI warnings and state-layer shifts.
- **Snackbar Option Arrays**: Exported `SNACKBAR_V_POSITIONS` and `SNACKBAR_H_POSITIONS`.

### Deprecated
- `ContrastMode` and `CONTRAST_MODES`: These flat-state legacy typings are no longer valid under the v2 auto-contrast/level paradigm and will be removed in v2.0.0. Use `CONTRAST_SCALE` instead.

## [1.0.2] - 2026-09-18
### Fixed
- **Snackbar Width**: `cdk-overrides()` now sets `min-width: fit-content` on the snackbar surface. Short messages (e.g. "Action completed.") render at their natural width instead of stretching to Material's default fixed minimum.
- **Snackbar Action & Dismiss Button Color**: `cdk-overrides()` now targets any snackbar with a class name containing `snackbar-` (`[class*="snackbar-"]`) and applies the semantic `on-*-container` color to its action button (e.g. "UNDO", "RETRY") and dismiss icon, via both the relevant Material CSS custom properties and a direct `color` override — the custom-property mapping alone was not sufficient to win Material's own cascade in testing. Previously, these buttons always rendered in the theme's primary color regardless of the snackbar's severity, so an error toast's action button could read in the same color as a success toast's.

## [1.0.1] - 2026-09-09
### Fixed
- **Monochrome Semantic Colors**: Refactored `ColorEngine.buildSemanticTokens` to generate tones directly from the source HEX. Semantic colors (Success, Warning, Info) now correctly preserve their hue and chroma under all Scheme Variants (e.g., Monochrome), matching the native MCU Error palette behavior.

## [1.0.0] - 2026-08-07
### Added
- **Granular DI Architecture**: Introduced `providePreferences()` and individual domain providers (`provideColorPreferences()`, etc.) to enable strict tree-shaking of unused features.
- **Pluggable Migrations**: Added `PreferencesMigrationFn` and `PREFERENCES_MIGRATION_TOKEN` to allow consumers to safely upgrade legacy `localStorage` schemas.
- **Side-Effect Boundaries**: Added opt-out mechanisms for remote font loading (`disableRemoteFonts`) and configurable `localStorage` keys.
- **State-Layer Opacity**: Added `fallback-tokens()` SCSS mixin to globally inject M3 interaction opacities (`--mat-sys-hover-state-layer-opacity`, etc.), ensuring proper button/ripple shading across custom palettes.
- **RGB Channel Tokens**: `ColorEngine` now automatically generates comma-separated RGB variants (e.g., `--mat-sys-primary-channel`) required by Angular Material for `rgba()` composition.
- **`@angular/cdk` Peer Dependency**: Formally added to `package.json` to support strictly-hoisted package managers (like `pnpm`).
- **Comprehensive Test Suite**: Achieved full coverage across DOM mutations, Facade routing, safe-fallbacks, and Color Engine math generation.

### Changed
- **Facade Pattern**: Refactored the monolithic `PreferencesService` into a type-safe, null-safe facade proxying 5 independent domain services.
- **Motion Engine Overhaul**: Replaced the blunt "CSS Hammer" with a targeted, dual-pronged approach (`data-theme-motion` for in-page elements, `.theme-motion-off` for CDK Overlays).

### Fixed
- **Stuck Ripple Bug**: Fixed an issue where setting Motion to 0 caused Material ripples to permanently stick to the DOM. Ripples are now properly scaled/disabled natively via `MAT_RIPPLE_GLOBAL_OPTIONS`.
- **Silent Data Loss**: Fixed a bug where `patchState` would silently swallow legacy storage formats. Added `try/catch` wrappers and dev-mode heuristic console warnings to guide developers.
- **State Restoration Overwrite**: Fixed a bug in `ColorPreferencesService` where restoring the scratchpad color during boot-time `patchState` inadvertently routed through the same "smart" logic used for user-driven color changes — which writes into whichever profile is currently active — silently overwriting a saved profile's colors with default scratchpad values on every page reload. `patchState` now sets the underlying signal directly, bypassing that logic entirely.
- **Component Domain Guards**: Ensured UI components strictly check capability flags (e.g., `prefs.hasColor`) before attempting to render domain-specific controls, preventing silent proxy failures.

## [0.0.1] - 2026-07-16
### Added
- Initial proof-of-concept release. 
- Basic Material 3 tonal palette generation and global CSS injection.
- Initial Vision Simulator (CVD matrices and environmental CSS filters).