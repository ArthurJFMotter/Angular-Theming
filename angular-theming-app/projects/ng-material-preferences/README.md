# ng-material-preferences

Headless, tree-shakeable user-preference state management for Angular Material 3 apps — theming, accessibility (CVD/screen filters), typography, layout, and notification positioning, all reactive via Signals and fully independent of any UI.

The library owns **state, math, persistence, and DOM/CSS-variable injection**. It renders zero markup and zero user-facing strings — you build your own settings UI (or copy the one in this repo's demo app) and bind it to the library's facade.

---

## Table of contents

1. [Installation](#1-installation)
2. [Quick start](#2-quick-start)
3. [Choosing your domains](#3-choosing-your-domains)
4. [SCSS setup](#4-scss-setup)
5. [Binding the facade to your UI](#5-binding-the-facade-to-your-ui)
6. [Accessibility features (CVD & screen filters)](#6-accessibility-features-cvd--screen-filters)
7. [The CSS custom properties contract](#7-the-css-custom-properties-contract)
8. [The motion engine](#8-the-motion-engine)
9. [Storage, custom keys & migrations](#9-storage-custom-keys--migrations)
10. [Font loading](#10-font-loading)
11. [Convenience constants, scale definitions & i18n](#11-convenience-constants-scale-definitions--i18n)
12. [Architectural constraints](#12-architectural-constraints)
13. [Troubleshooting](#13-troubleshooting)
14. [API reference](#14-api-reference)
15. [License](#15-license)

---

## 1. Installation

```bash
npm install ng-material-preferences
```

### Peer dependencies

| Package | Why |
|---|---|
| `@angular/core` | Signals, DI, `DOCUMENT`, `ENVIRONMENT_INITIALIZER` |
| `@angular/common` | `isPlatformBrowser` (SSR guard) and `DOCUMENT` injection |
| `@angular/material` | Snackbar position types, `mat.theme()` SCSS mixin |
| `@angular/cdk` | `OverlayContainer`, used to scope the motion kill-switch to overlay-attached components |
| `@material/material-color-utilities` | M3 color science (HCT, tonal palettes, dynamic schemes) |

npm 7+ installs peer dependencies automatically. Yarn, and npm with `--legacy-peer-deps`, do not: install them yourself, in particular `@material/material-color-utilities`, which the color domain imports at runtime.

### Compatibility

| `ng-material-preferences` | Angular, Angular Material and the CDK | Notes |
|---|---|---|
| 1.5.x | `^20.0.0 \|\| ^21.0.0 \|\| ^22.0.0` | Checked in CI with fresh apps on each major |
| 1.4.x and earlier | `^20.0.0` | |

Use Angular, Angular Material and the CDK from the same major. The library targets Material 3 (the `mat.theme()` mixin and the `--mat-sys-*` tokens).

The package is compiled with Angular 20, which is the lowest version it supports. Angular supports a library only in apps on the same or a newer version than the one that built it, so Angular 20 is the floor.

The compatibility check packs the library and builds and tests it in fresh Angular 20, 21 and 22 apps, on pull requests, every week and before releases. The SCSS is also checked against Material's own component tokens (see [Verifying the SCSS against Material](#verifying-the-scss-against-material)) for the Material version this repository builds with, so a Material release that renames a token is caught in CI instead of by a user.

No Angular Material **components** are required by the library itself — it never imports `MatButtonModule`, `MatSelectModule`, etc. You only need those in your own UI, if you build one.

---

## 2. Quick start

**`app.config.ts`**

```ts
import { ApplicationConfig } from '@angular/core';
import { providePreferences } from 'ng-material-preferences';

export const appConfig: ApplicationConfig = {
  providers: [
    // ...your other providers (router, animations, etc.)

    providePreferences(), // registers all five domains, persists to localStorage by default
  ],
};
```

That's genuinely it. `providePreferences()` registers a default `localStorage`-backed storage implementation automatically, and internally wires an `ENVIRONMENT_INITIALIZER` that wakes up the library's sync engine as soon as your app starts. You do **not** need to provide a storage token or inject anything in `AppComponent` for state persistence or DOM/CSS effects to start working. (See [§9](#9-storage-custom-keys--migrations) if you want to override the default storage backend.)

**`app.component.ts`** — recommended, covers the small set of Material components still driven by Angular's animation engine rather than plain CSS (see [§8](#8-the-motion-engine)):

```ts
import { Component, HostBinding, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PreferencesService } from 'ng-material-preferences';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
})
export class AppComponent {
  private prefs = inject(PreferencesService);

  @HostBinding('@.disabled')
  get animationsDisabled() {
    return this.prefs.motionScale() === 0;
  }
}
```

**`styles.scss`**

```scss
@use 'ng-material-preferences/styles/theming' as prefs;

@include prefs.setup-theming();
```

Themed scrollbars are opt-in: pass `$scrollbars: 'shaped'` (or `true`) to `setup-theming()`. See [Themed scrollbars](#themed-scrollbars).

**Any component**

```ts
import { Component, inject } from '@angular/core';
import { PreferencesService } from 'ng-material-preferences';

@Component({ /* ... */ })
export class MySettingsComponent {
  readonly prefs = inject(PreferencesService);

  toggleDarkMode() {
    this.prefs.setMode(this.prefs.mode() === 'dark' ? 'light' : 'dark');
  }
}
```

Preferences are now persisted, reactive across your whole app via Signals, and automatically reflected as CSS custom properties and data attributes on `<html>`.

---

## 3. Choosing your domains

State is split into five independent **domains**. You can register all of them, a subset, or none — anything you don't register is safely absent everywhere (no runtime errors, no leftover code in your bundle).

| Domain | Governs | Provider function |
|---|---|---|
| `color` | Theme mode, contrast, M3 scheme variant, custom color profiles | `provideColorPreferences()` |
| `accessibility` | Color-vision-deficiency simulation/compensation, screen filters (blur, glare, night shift, astigmatism, macular, glaucoma) | `provideAccessibilityPreferences()` |
| `typography` | Heading/body font family, font scale | `provideTypographyPreferences()` |
| `layout` | Corner radius scale, density scale, motion scale | `provideLayoutPreferences()` |
| `notifications` | Snackbar horizontal/vertical spawn position | `provideNotificationPreferences()` |

**Everything, via the convenience wrapper:**

```ts
providePreferences()
```

**A subset, via the same wrapper:**

```ts
providePreferences({
  accessibility: false,
  notifications: false,
})
```

**Fully granular, composing only what you need (best for bundle size):**

```ts
providers: [
  ...provideColorPreferences(),
  ...provideTypographyPreferences(),
]
```

> Note: granular composition still requires you to separately wire a storage provider (`providePreferences()` is the one that auto-registers the default). See [§9](#9-storage-custom-keys--migrations).

Check what's actually active at runtime with the facade's capability flags — useful for gating your own UI:

```ts
prefs.hasColor          // boolean
prefs.hasAccessibility
prefs.hasTypography
prefs.hasLayout
prefs.hasNotifications
```

> **Building your own settings UI?** Always gate each section behind its matching `hasX` flag. A component that reads `prefs.snackbarHPosition()` without checking `prefs.hasNotifications` first will silently work off a harmless fallback value instead of failing — which feels safe, but means your UI can end up showing controls for a domain that was never actually registered.

---

## 4. SCSS setup

Angular Material's density system, a handful of CDK-rendered overlays (snackbars, dialogs, bottom sheets), and the motion engine's forced-duration overrides can't be wired up with runtime JS/CSS-variable injection alone — they require SCSS-time mixin generation and class-targeted selectors. The library ships an optional SCSS module that handles this. It is a single entry point (`styles/theming`) backed by a handful of internal partials, so you import one path and pick the mixins you need.

```scss
@use 'ng-material-preferences/styles/theming' as prefs;

@include prefs.setup-theming(); // convenience: includes everything below
// or, with themed scrollbars (opt-in, see "Themed scrollbars" below):
// @include prefs.setup-theming($scrollbars: 'shaped');
```

Or compose only what you need:

```scss
@use 'ng-material-preferences/styles/theming' as prefs;

@include prefs.fallback-tokens();  // safe defaults for tokens the color engine or Material's own mixin might not supply
@include prefs.cdk-overrides();    // wires snackbars/dialogs/bottom sheets to your tokens
@include prefs.button-variants();  // .btn-* color-role classes for Material buttons and FABs
@include prefs.input-variants();   // .theme-* role classes for checkboxes, radios, slide toggles and sliders (or whole sections)
@include prefs.toggle-variants();  // .toggle-* role classes for mat-button-toggle
@include prefs.apply-density();    // only needed if you use the layout domain's density feature
@include prefs.apply-motion();     // only needed if you use the layout domain's motion feature
@include prefs.apply-scrollbars(); // opt-in: themed scrollbars (include once, see "Themed scrollbars")
```

> **Import path.** As of `1.2.0` the entry point is `ng-material-preferences/styles/theming`. The previous path, `ng-material-preferences/src/styles/theming`, still resolves through a compatibility alias but is **deprecated** and will be removed in `2.0.0`. Switch it in your global styles when convenient; nothing else about the API changed.

| Mixin | What it does | When you need it |
|---|---|---|
| `fallback-tokens()` | Defines semantic color tokens (`--mat-sys-success`/`-warning`/`-info` and their `on-`/`-container` variants) plus the M3 state-layer opacity tokens (`--mat-sys-hover-state-layer-opacity` and friends) at safe default values | Always — even with the color domain active, this covers the moment before the first sync and guards against Angular Material builds that scope these tokens narrowly instead of emitting them at `:root` |
| `cdk-overrides()` | Overlay, control and panel shapes driven by your corner-radius tokens (dialogs, bottom sheets, snackbars, buttons, chips, the select panel), snackbar role colors (`snackbar-success` / `-warning` / `-info` / `-error`, plus the classes for custom roles — see [Snackbar roles](#snackbar-roles)), and list rows that follow density. Shapes go through Material's own tokens, not `!important` | Almost always |
| `button-variants()` | Generates `.btn-secondary`, `.btn-tertiary`, `.btn-error`, `.btn-success`, `.btn-warning`, `.btn-info` and their `-container` variants, which recolor Material filled, outlined and **text** buttons and FABs from a role's tokens (see [Button color variants](#button-color-variants)) | If you want role-colored buttons |
| `input-variants()` | Generates `.theme-secondary`, `.theme-tertiary`, `.theme-error`, `.theme-success`, `.theme-warning`, `.theme-info`, which re-color the primary-driven controls (checkbox, radio, slide toggle, slider, ripples) inside an element or a whole section (see [Control color variants](#control-color-variants)) | If you want role-colored controls |
| `toggle-variants()` | Generates `.toggle-<role>` classes for the selected state of `mat-button-toggle` (see [Button toggle variants](#button-toggle-variants)) | If you use button toggles |
| `apply-density()` | Generates the SCSS-time density variants (`-1` to `-3`) keyed to the `data-theme-density` attribute the library writes on `<html>`. **The range this generates must stay in sync with `DENSITY_SCALE.min` — see [§11](#11-convenience-constants-scale-definitions--i18n).** | Only if you use `layout` domain's `densityScale` |
| `apply-motion()` | Blanket motion reset for the whole page and the CDK overlay container: near-zero transition/animation durations, a single animation iteration (so spinners and progress bars stop instead of looping), and `scroll-behavior: auto` on every element, inner scroll containers included. Keyed to `data-theme-motion` / `.theme-motion-off` | Only if you use `layout` domain's `motionScale` |
| `apply-scrollbars($shaped)` | Themed scrollbars built from the Material tokens (see [Themed scrollbars](#themed-scrollbars)). Opt-in: `setup-theming()` includes it only when you pass `$scrollbars`. Include it once | If you want scrollbars that follow the theme |

You'll also need your own base Material theme declaration (a starting palette, typography, and density of `0`) — the library **overrides** this at runtime via CSS custom properties, it doesn't replace the need for Angular Material's own `@include mat.theme(...)` bootstrap:

```scss
@use '@angular/material' as mat;

html {
  @include mat.theme((
    color: (theme-type: light, primary: mat.$blue-palette, tertiary: mat.$azure-palette),
    typography: Roboto,
    density: 0,
  ));
}
```

### Button color variants

`button-variants()` (included by `setup-theming()`) generates utility classes that recolor Material buttons and FABs from a role's tokens. Add the class next to the Material directive:

```html
<button mat-flat-button class="btn-success">Save</button>
<button mat-stroked-button class="btn-error">Delete</button>
<button mat-fab class="btn-tertiary"><mat-icon>add</mat-icon></button>
<button mat-flat-button class="btn-warning-container">Needs review</button>
```

| Classes | Roles |
|---|---|
| `.btn-secondary`, `.btn-tertiary`, `.btn-error` | Core M3 roles (primary is Material's default and needs no class) |
| `.btn-success`, `.btn-warning`, `.btn-info` | Semantic roles — see [§7](#7-the-css-custom-properties-contract) |
| `.btn-success-container`, `.btn-warning-container`, `.btn-info-container`, `.btn-error-container` | Soft variants using the role's container / on-container pair |

Base variants fill filled buttons with the role color (and `on-` text), color the label, state layer and ripple of text buttons (`mat-button`), color outlined buttons' outline and label, and give FABs (large, mini and extended) the role's container colors. The `-container` variants are designed for filled buttons and FABs — for outlined buttons prefer the base variants, since the container tone is intentionally light.

Classes are generated for the roles above only. For an extended color (or any role with a full token set), build your own class with the same helpers:

```scss
@use 'ng-material-preferences/styles/theming' as prefs;

.btn-brand      { @include prefs.apply-button-theme('brand'); }
.btn-brand-soft { @include prefs.apply-container-button-theme('brand'); }
```

Pass the **base** role name to both helpers; `-container` is appended internally.

### Control color variants

`input-variants()` (included by `setup-theming()`) generates `.theme-<role>` classes: `.theme-secondary`, `.theme-tertiary`, `.theme-error`, `.theme-success`, `.theme-warning`, `.theme-info`.

```html
<mat-checkbox class="theme-secondary">Secondary</mat-checkbox>
<mat-slide-toggle class="theme-error" checked>Error</mat-slide-toggle>
<mat-radio-button class="theme-tertiary" value="1">Tertiary</mat-radio-button>
<mat-slider class="theme-success">…</mat-slider>
```

**How it works.** Material's controls read `--mat-sys-primary` (and its `on-` / container siblings) lazily, so re-declaring those system tokens on an element re-colors every primary-driven control inside it, ripples and state layers included. It is plain CSS inheritance, so it also themes a whole section:

```html
<section class="theme-tertiary"> …every control in here is tertiary… </section>
```

The classes also set the element's text `color` to the role color. For a large section, build the class yourself without it:

```scss
@use 'ng-material-preferences/styles/theming' as prefs;

.section-tertiary { @include prefs.apply-input-theme('tertiary', $colorize-text: false); }
.theme-brand      { @include prefs.apply-input-theme('brand'); }   // any role with a full token set
// or generate several at once:
@include prefs.input-variants((brand, accent));
```

`apply-input-theme('primary')` is a build error (it would map `--mat-sys-primary` to itself); primary is the default, so just omit the class.

**Limitation.** It cannot reach component tokens your app has already resolved on `:root`, for example `mat.checkbox-overrides((selected-icon-color: var(--mat-sys-primary)))` included at the root. Those values are fixed before the class applies.

### Button toggle variants

Material paints a selected `mat-button-toggle` with the secondary container, not primary, so `.theme-*` cannot reach it. `toggle-variants()` generates `.toggle-primary`, `.toggle-secondary`, `.toggle-tertiary`, `.toggle-error`, `.toggle-success`, `.toggle-warning` and `.toggle-info`, which set the selected background and text to the role's container pair:

```html
<mat-button-toggle-group class="toggle-tertiary"> … </mat-button-toggle-group>
```

`.toggle-secondary` resets a toggle inside a themed section. For a custom role use `apply-toggle-theme('brand')` or `toggle-variants((brand))`. The legacy appearance (`appearance="legacy"`) is not themed by Material 3 and is not supported here.

### Snackbar roles

Built-in roles are SCSS classes: `panelClass: 'snackbar-success'` (also `-warning`, `-info`, `-error`). For custom roles, the library also writes a `.snackbar-<id>` rule for **every extended color** (the id is the color's lower-case slug, `Custom Role 1` → `custom-role-1`), so a snackbar for a custom role only needs:

```ts
snackBar.open('Saved', 'Undo', { panelClass: 'snackbar-custom-role-1' });
```

No consumer CSS. The colors use the role's container pair, matching the built-in roles, and follow edits to the role while the snackbar is open. A panel class that no rule defines keeps the default snackbar look. See [§7](#7-the-css-custom-properties-contract) for how the runtime stylesheet is managed. In SCSS, `snackbar-variants((brand))` / `apply-snackbar-theme('brand')` generate a build-time class for a role instead.

### How shape defaults work

Shape overrides are set through Material's shape tokens (`--mat-button-*-container-shape`, `--mat-chip-container-shape-radius`, `--mat-dialog-container-shape`, `--mat-bottom-sheet-container-shape`, `--mat-snack-bar-container-shape`) inside `:where(:root)`. That selector has zero specificity, so anything you write wins, wherever you write it, with no `!important`:

```scss
html       { --mat-button-filled-container-shape: 8px; }   // all filled buttons
.my-dialog { --mat-dialog-container-shape: 0; }            // one dialog (via panelClass)
```

The defaults point at the `--mat-sys-corner-*` scale the corner-radius control writes, so they follow it live. Button toggles keep Material's own pill curve (the same token family as buttons). `fab-shapes()` is empty: Material's FAB defaults already follow the scale. The select panel has no shape token in Material, so `panel-shapes()` handles it with a plain rule. One caveat: the tokens resolve at `:root`, so scoping `--mat-sys-corner-*` to a subtree does not re-shape controls inside it.

### Themed scrollbars

*Added in `1.4.0`.* Scrollbars are themed from the same Material tokens as everything else, so they follow palette, scheme and dark mode. It is **opt-in**, because restyling every scrollbar in an app is an opinionated default, and it is chosen through `setup-theming()`:

```scss
@include prefs.setup-theming($scrollbars: 'shaped');
```

| `$scrollbars` | Result |
|---|---|
| `false` (default) | Nothing is emitted. Existing output is unchanged. |
| `true` | Standard `scrollbar-color` / `scrollbar-width`. Native shape and native behavior (overlay bars on macOS and mobile, touch dragging, OS settings). |
| `'shaped'` | The thumb is drawn with `::-webkit-scrollbar`, so its radius follows the corner-radius control. Chromium and Safari; Firefox gets the `true` variant. |

Any other value is a compile error. If you compose the modules yourself, `@include prefs.apply-scrollbars($shaped: true)` is the same as `'shaped'`.

**Tokens.** Override these on `:root`, a class or the element itself:

| Token | Default | Applies to |
|---|---|---|
| `--theme-scrollbar-thumb` | `--mat-sys-outline-variant` (`--mat-sys-outline` at high contrast) | Thumb color, both variants |
| `--theme-scrollbar-shape` | Derived from `--mat-sys-corner-extra-large`, so it follows the corner-radius control | Thumb radius, shaped only |
| `--theme-scrollbar-size` | `12px` (`8px` at compact density) | Track width and height, shaped only |
| `--theme-scrollbar-inset` | `3px` (`2px` at compact density) | Gap around the thumb, shaped only |
| `--theme-scrollbar-width` | `auto` (`thin` at compact density) | `scrollbar-width`, standard variant (and the Firefox fallback) |

The high-contrast rule (`:root[data-theme-contrast="high"]`) is more specific than a plain `:root` override of `--theme-scrollbar-thumb`; to keep your own color at high contrast, override it there too. In the standard variant `scrollbar-color` is resolved on `:root`, so to recolor a single scroller set `scrollbar-color` on that element instead of the token.

**Accessibility and density.** The thumb switches to `--mat-sys-outline` when `data-theme-contrast="high"` is set (see [§7](#7-the-css-custom-properties-contract)) or the OS reports `prefers-contrast: more`. In forced-colors mode the OS draws the scrollbar. At density `-2` and tighter the scrollbar goes thin; this is keyed to `data-theme-density`, so it needs no extra setup.

**One variant, included once.** In Chromium, an element that has `scrollbar-color` or `scrollbar-width` set ignores `::-webkit-scrollbar` styling. The standard variant sets both, so combining the two variants, or setting either property on a scroller in your own CSS, turns the shaped scrollbar off for that element. The library guards against this:

- **Sass:** an invalid `$scrollbars` value, or mixing the two variants in one stylesheet, is a compile error. Including `setup-theming()` more than once, or the same variant twice, warns (every call re-emits the whole library CSS); the repeated scrollbar variant is skipped.
- **Dev mode:** a console warning when shaped scrollbars are enabled and `scrollbar-color` or `scrollbar-width` is set on `<html>` or `<body>`. It does not inspect inner elements, so check scrollers in your own component styles yourself.

Hiding the scrollbar on a specific element is fine (`scrollbar-width: none` plus `::-webkit-scrollbar { display: none }`, for example on a horizontally scrolling chip row with a fade mask). That element is simply not shaped.

**Trade-offs of `'shaped'`.** Styling `::-webkit-scrollbar` replaces the OS overlay scrollbars (which fade out on macOS) with always-visible classic ones. Firefox keeps its native thumb shape, so the corner-radius control does not affect it (color and density still apply). `::-webkit-scrollbar` is non-standard, though Chromium and Safari have supported it for years. Check it on a touch device before shipping it.

### Granular mixins

`cdk-overrides()` is composed of smaller mixins you can include individually if you only want part of the set:

| Mixin | Covers |
|---|---|
| `snackbar-overrides()` | Snackbar shape (through its token) and the role classes: `snackbar-variants()` plus the wiring that makes custom content (icon, text, buttons) follow the role colors |
| `snackbar-variants($roles)` / `apply-snackbar-theme($role)` | Generate / build `.snackbar-<role>` classes for built-in or custom roles (see [Snackbar roles](#snackbar-roles)) |
| `overlay-overrides()` | Dialog and bottom-sheet corner radius, through `--mat-dialog-container-shape` / `--mat-bottom-sheet-container-shape` |
| `shape-overrides()` | Corner-radius curve for buttons and chips; toggles follow Material's pill; composed of `button-shapes()`, `fab-shapes()` (deprecated, empty), `chip-shapes()`, `toggle-group-shapes()` and `panel-shapes()` |
| `panel-shapes()` | Makes the select panel follow the corner-radius control (Material hard-codes its radius) |
| `list-overrides()` | List rows keep Material's per-line height token as a floor and grow with their content: density is respected and text never clips |
| `kill-motion()` | Emits the motion-reset declarations used by `apply-motion()` (including `scroll-behavior: auto`). Advanced: include it inside your own selector to scope the motion-off behavior to a custom container |

### How the SCSS is organized

Relevant if you fork the library or want to know where to look:

```
styles/
├── _theming.scss              ← public entry point: forwards everything, defines setup-theming()
└── theming/
    ├── _fallback-tokens.scss
    ├── _button-variants.scss
    ├── _input-variants.scss
    ├── _toggle-variants.scss
    ├── _density.scss          ← @for range must match DENSITY_SCALE.min
    ├── _motion.scss
    ├── _scrollbar.scss        ← opt-in, see "Themed scrollbars"
    └── cdk/
        ├── _index.scss        ← composes cdk-overrides()
        ├── _snackbar.scss
        ├── _overlays.scss
        ├── _shapes.scss
        └── _lists.scss
```

Everything is re-exported from `_theming.scss`, so you only ever import the one path shown above.

### Verifying the SCSS against Material

Most overrides are Material component tokens (`--mat-*`). A token that Material renames silently becomes a no-op, so the repo ships an audit:

```bash
npm run audit:tokens
```

It compiles `setup-theming()` and fails when (a) the library sets a `--mat-*` / `--mdc-*` token that the installed Material never reads, or (b) the library's own CSS reads a token that nothing defines. Intentional exceptions (the library's own variables) are listed with a reason in `scripts/material-token-allowlist.json`. In CI, run it against the minimum supported Material as well as the one you develop on:

```bash
npm i --no-save @angular/material@20.0.0 @angular/cdk@20.0.0 && npm run audit:tokens
```

The audit checks token **names**, not values or class names; the demo app's Elements view is where values get checked by eye.

### Verifying the Sass guards

```bash
npm run check:scss
```

Compiles the guard cases for `setup-theming()` and `apply-scrollbars()` so they cannot regress: valid setups compile, an invalid `$scrollbars` value fails, mixing the two scrollbar variants fails, and repeating a variant is emitted once. Run it next to `audit:tokens` in CI. Like the audit, it is repository tooling and is not shipped in the package.

---

## 5. Binding the facade to your UI

`PreferencesService` is the single injectable facade for every registered domain. Every readable property is a Signal; every mutation is a plain method.

```ts
readonly prefs = inject(PreferencesService);

// Read (in a template or computed):
prefs.mode()              // 'light' | 'dark' | 'auto'
prefs.scheme()            // active color scheme id
prefs.cvd()                // current CVD simulation mode
prefs.fontScale()         // current type scale multiplier
prefs.scrollBehavior()    // 'smooth' | 'instant': motion preference for scrolling you start from code (see §8)

// Write:
prefs.setMode('dark');
prefs.setCvdMode('deuteranopia');
prefs.setFontScale(1.15);
```

If a domain isn't registered, its getters return safe, constant fallback Signals (e.g. `prefs.mode()` returns `'auto'`) and its setters are silent no-ops — nothing throws, nothing crashes. This lets a shared settings component degrade gracefully across apps with different domain configurations, though as noted above, gating with `hasX` is still the right call for anything the user should only see when it's actually meaningful.

A full-featured settings drawer/panel (color scheme picker, contrast slider, CVD selector, font pickers, density/motion sliders, notification position selects) is included as reference UI in this repo's demo app — not published as part of the library, since the library is intentionally headless. Feel free to copy it as a starting point.

---

## 6. Accessibility features (CVD & screen filters)

The `accessibility` domain drives two independent visual simulation systems, both applied globally via SVG filters and CSS `filter` on `<html>`:

**Color Vision Deficiency (CVD)** — `cvd`, `cvdSeverity` (0–100), `cvdIntent`:
- `simulate`: shows you what a person with the selected deficiency (protanopia, deuteranopia, tritanopia, achromatopsia) sees
- `compensate`: applies a "daltonization" color shift intended to make distinctions clearer *for* someone with that deficiency

**Screen/environmental filters** — `screenFilter`, `screenFilterIntensity` (0–100):
- `blur`, `glare`, `nightshift`: applied via CSS `filter` functions
- `astigmatism`: applied via an injected SVG filter (directional blur + screen blend)
- `macular`, `glaucoma`: render a mouse-tracked field-of-vision overlay simulating central or peripheral vision loss

All of this is handled internally — you only need to call `prefs.setCvdMode(...)` / `prefs.setScreenFilter(...)` and the corresponding intensity setters. No SCSS or manual filter wiring is required for these.

`cvdSeverity` and `screenFilterIntensity` both accept the full `0`–`100` range — including `0`, which is what a "hold to compare with the original" UI pattern would set transiently. If your own UI restricts the *visible* range further (e.g. a slider that starts at `10`), that's a presentation choice layered on top of the full range; see `CVD_SEVERITY_SCALE` and `SCREEN_FILTER_INTENSITY_SCALE` in [§11](#11-convenience-constants-scale-definitions--i18n).

---

## 7. The CSS custom properties contract

This is the most important thing to understand if your UI doesn't visibly change after wiring the library up correctly.

The library **never touches your component templates or styles directly.** It writes CSS custom properties onto `document.documentElement` (and a couple of `data-*` attributes), and your own SCSS/CSS — plus the library's own `setup-theming()` partial — is what actually consumes them. If your components don't reference these variables, nothing will visibly change; the library isn't broken, it's just not wired to anything your styles read from.

### Color tokens (`color` domain)
Full Material 3 role set: `--mat-sys-primary`, `--mat-sys-on-primary`, `--mat-sys-primary-container`, `--mat-sys-surface`, `--mat-sys-outline`, etc. — plus semantic extras: `--mat-sys-success`, `--mat-sys-warning`, `--mat-sys-info` (and their `on-`/`-container` pairs), and one four-token set per custom **extended color** you define (e.g. `--mat-sys-brand`, `--mat-sys-on-brand`, ...).

**Semantic and extended tokens are variant-independent by design.** `primary`, `secondary`, and `tertiary` are derived through whatever `SchemeVariant` is currently selected (`tonal-spot`, `vibrant`, `monochrome`, etc.), so their hue and saturation shift with the chosen aesthetic. `success`, `warning`, `info`, and every extended color you define do **not** — they always preserve their own configured hue and chroma, regardless of variant, the same way Material Color Utilities' own `error` token is generated independent of variant. This is intentional: a color that exists to carry meaning (a red error state, a green success state) shouldn't become indistinguishable from its neighbors just because the user picked `Monochrome` for their primary brand color. If you build a UI that lets users preview semantic alerts, this is why Success/Warning/Info/Error stay visually distinct under every variant, including Monochrome.

**`-channel` variants.** Every color token above also gets a matching `-channel` counterpart (e.g. `--mat-sys-primary-channel: 59, 111, 214`) — a bare `R, G, B` triplet with no `#` or `rgba()` wrapper. Angular Material's hover/focus/pressed state layers compose these with an opacity value at the point of use (`rgba(var(--mat-sys-primary-channel), 0.08)`), so this is what makes interactive states (button hover tints, ripple color) follow your dynamic theme instead of the SCSS-compiled fallback palette.

**State-layer opacity tokens.** `--mat-sys-hover-state-layer-opacity`, `-focus-`, `-pressed-`, `-dragged-state-layer-opacity` — these are not colors, so `ColorEngine` doesn't generate them; they're supplied by `fallback-tokens()` in the SCSS partial (see [§4](#4-scss-setup)) as a defensive default, since Angular Material's own `mat.theme()` mixin can scope them narrowly (e.g. to `.mat-app-background`) rather than emitting them globally at `:root`, which is what this library's dynamic, page-wide theme swapping needs.

**High-contrast tone shift.** Once `contrastLevel` reaches `HIGH_CONTRAST_THRESHOLD` (0.5), container tones shift aggressively across every color token, and `data-theme-contrast="high"` is set on `<html>`. This threshold is exported so nothing in your own app needs to hardcode `0.5` independently — see [§11](#11-convenience-constants-scale-definitions--i18n).

### Typography tokens (`typography` domain)
Per role (`display-large`, `headline-medium`, `body-small`, etc.): `--mat-sys-{role}-font`, `--mat-sys-{role}-size`, `--mat-sys-{role}-line-height`.

### Shape tokens (`layout` domain — shape)
`--mat-sys-corner-extra-small` through `--mat-sys-corner-full`.

### Motion token (`layout` domain — motion)
`--theme-motion-scale` — a plain multiplier (`0`, `0.5`, `1`) exposed for your own CSS transitions. See [§8](#8-the-motion-engine) for the full motion picture; this variable is only *part* of how motion preference is enforced.

### Snackbar role classes (`color` domain)
For each extended color the library keeps **one managed stylesheet** with a `.snackbar-<id>` rule (the id is the color's slug), rewritten whenever the extended-color list changes and removed when it empties. Each rule maps the role's container pair onto Material's snackbar tokens, so it follows live edits to `--mat-sys-<id>-container`. It uses a constructable stylesheet (`adoptedStyleSheets`), which works under a strict CSP `style-src`, and falls back to a single `<style data-ngmp="snackbar-roles">` on older browsers. Only active while the `color` domain is registered. See [Snackbar roles](#snackbar-roles).

### Scrollbar tokens (opt-in SCSS)
`--theme-scrollbar-thumb`, `--theme-scrollbar-shape`, `--theme-scrollbar-size`, `--theme-scrollbar-inset` and `--theme-scrollbar-width`, defined by `apply-scrollbars()` and read by its own rules. The library does not write them at runtime. `--theme-scrollbar-mode` (`standard` or `shaped`) is a marker the dev-mode check reads; treat it as read-only. Present only when you opted in. See [Themed scrollbars](#themed-scrollbars).

### Data attributes
`data-theme-mode` (`light`/`dark`), `data-theme-scheme`, `data-theme-contrast` (`high`, or absent), `data-theme-density` (`0` to `-3`), `data-theme-motion` (`off`, or absent).

### `color-scheme` CSS property
Set directly on `<html>` to match the resolved mode, so native form controls/scrollbars follow suit automatically.

---

## 8. The motion engine

Motion preference (`prefs.motionScale()` — `0` = off, `0.5` = fast, `1` = normal) is enforced through **three separate mechanisms**, because Angular Material's components don't all use the same animation system. Understanding this split matters if you're debugging why something isn't responding to the slider.

### Why three mechanisms

Most current Angular Material components (menus, selects, sidenav, chips, tabs, button-toggle, form field notches) animate via plain **CSS transitions** defined in Material's own stylesheets — not Angular's animation engine. A smaller set of components, along with your own app code, may still use Angular's `@angular/animations` triggers. And a third category — CDK-overlay-attached components (dialogs, menus, snackbars, tooltips) — sit outside your app's component view tree entirely, so mechanisms that rely on view-tree propagation can't reach them. One mechanism can't cover all three cases, so the library and its SCSS partial cover each explicitly:

1. **`data-theme-motion="off"` on `<html>`** (set by `ThemeSyncService`, consumed by the `apply-motion()` SCSS mixin) — a blanket reset. Every element under `<html>`, including `::before`/`::after`, gets near-zero `transition-duration`/`animation-duration` and a single animation iteration, so indeterminate spinners and progress bars stop instead of looping; `scroll-behavior` is forced to `auto` on every element, not just `<html>` (the property is not inherited, so an app shell or `mat-sidenav-content` that scrolls instead of the page needs it too; before `1.4.0` only `<html>` got it). It deliberately doesn't enumerate Material's internal class names, so it keeps working across Material upgrades. *(As of `1.2.0`. Earlier versions used a fixed list of Material classes and did not stop `mat-spinner`.)*
2. **`.theme-motion-off` class on the CDK overlay container** (also set by `ThemeSyncService`, also consumed by `apply-motion()`) — the same reset applied to the overlay container and all of its descendants, so it reaches dialogs/menus/snackbars/tooltips without needing view-tree propagation.
3. **`[@.disabled]`**, bound in your own `AppComponent` (recommended in [§2](#2-quick-start)) — Angular's built-in mechanism for disabling any remaining components that genuinely use `@angular/animations` triggers rather than CSS transitions.

Ripples are handled independently of all three, via `MAT_RIPPLE_GLOBAL_OPTIONS`, which the library provides automatically — ripple duration scales proportionally with `motionScale` (not just on/off), and continues to render correctly at every motion setting, including inside dialogs and menus.

**What "Off" looks like.** Each animation jumps to its final keyframe and stops, so indeterminate spinners and progress bars render as a static frame instead of flickering or looping. The reset covers all CSS transitions and animations under `<html>` — including your own — so custom keyframes and transitions in your app stop too.

### Scrolling

CSS-driven smooth scrolling (a `scroll-behavior: smooth` rule, anchor links) is covered by the reset above. Scrolling you start from code is not: `element.scrollIntoView({ behavior: 'smooth' })` asks for smooth explicitly and bypasses the preference. Read it from the facade instead:

```ts
readonly prefs = inject(PreferencesService);

scrollToTop(scroller: HTMLElement) {
  scroller.scrollTo({ top: 0, behavior: this.prefs.scrollBehavior() });
}
```

`prefs.scrollBehavior()` is `'instant'` when Motion is Off (`motionScale() === 0`) or the OS asks for reduced motion (`prefers-reduced-motion: reduce`), and `'smooth'` otherwise. It is a live Signal, it works without the `layout` domain (then only the OS preference counts), and it is derived, so it is never persisted.

The library does not know which element scrolls in your app (the page, or an inner container such as `mat-sidenav-content`); that stays with you. Passing `behavior` explicitly works for any scroller, whereas an `html { scroll-behavior: smooth }` rule does not reach inner containers.

### Off vs. Fast — an important asymmetry

- **`motionScale = 0` (Off)** — genuinely stops nearly all Material component animations, via the two CSS class/attribute switches above, plus `[@.disabled]` as a safety net for anything else. This is the setting that matters for motion-sensitive users and should be considered reliable.
- **`motionScale = 0.5` (Fast)** — only affects **your own app's CSS** that explicitly reads `--theme-motion-scale`:
  ```scss
  .my-component {
    transition: all calc(0.2s * var(--theme-motion-scale, 1)) ease;
  }
  ```
  Angular Material's own built-in component animation *durations* are not proportionally adjustable at runtime — there's no supported API to multiply a third-party component's hardcoded transition duration. Ripple duration is the one exception (handled via the ripple provider). If you need "Fast" to visibly affect *your* UI, you must opt each custom transition in via the pattern above; it will never be automatic for you the way "Off" is.

---

## 9. Storage, custom keys & migrations

`providePreferences()` registers a `localStorage`-backed default automatically, under the key `ng-material-theming.prefs`. Override the key:

```ts
providePreferences({ storageKey: 'my-app.preferences' })
```

Or override the storage backend entirely — implement `IPreferencesStorage` (`load()` / `save()`) and provide it via `PREFERENCES_STORAGE_TOKEN` *after* `providePreferences()` in your `providers` array (Angular resolves the last provider for a token, so this cleanly overrides the default):

```ts
providers: [
  providePreferences(),
  { provide: PREFERENCES_STORAGE_TOKEN, useClass: MyDatabaseBackedStorageService },
]
```

> If you're composing domains granularly instead of using `providePreferences()`, you must provide `PREFERENCES_STORAGE_TOKEN` yourself — the default is only auto-registered by the convenience wrapper.

### Upgrading from a pre-library flat storage schema

If your app previously stored preferences in a different (e.g. flat, non-domain-nested) shape, provide a `migrationStrategy` to translate old data into the current shape. The library doesn't assume anything about your history — this is entirely your function:

```ts
providePreferences({
  migrationStrategy: (raw: any) => {
    if (raw._v === 2) return raw; // already current
    return {
      _v: 2,
      color: { mode: raw.mode, scheme: raw.scheme /* ...map the rest */ },
      // ...other domains
    };
  },
})
```

If you omit `migrationStrategy` and your stored data doesn't match any registered domain's shape, the library logs a `console.warn` in dev mode rather than silently discarding your users' saved preferences without a trace — but it will still fall back to defaults, so don't skip this step if you have legacy data.

If your migration function throws, the library catches it, logs the error, and falls back to defaults rather than crashing your app at bootstrap.

---

## 10. Font loading

By default, the `typography` domain fetches non-system fonts from Google Fonts on demand. If you self-host fonts, use a different provider, or run under a CSP that blocks `fonts.googleapis.com`, disable this:

```ts
providePreferences({ disableRemoteFonts: true })
```

Or implement your own loading strategy entirely:

```ts
import { FontLoaderStrategy, FONT_LOADER_STRATEGY } from 'ng-material-preferences';

class MyFontLoader implements FontLoaderStrategy {
  loadFont(family: string, document: Document): void {
    // your own font-loading logic
  }
}

providers: [
  ...provideTypographyPreferences(),
  { provide: FONT_LOADER_STRATEGY, useClass: MyFontLoader },
]
```

---

## 11. Convenience constants, scale definitions & i18n

### Enum-style constants

The library exports label constants for building your own UI quickly:

```ts
import { CVD_MODES, SCHEME_VARIANTS, SCREEN_FILTERS, FONT_OPTIONS } from 'ng-material-preferences';

CVD_MODES // [{ value: 'protanopia', label: 'Protanomaly/Protanopia', desc: 'Red-blindness spectrum' }, ...]
```

**Important:** the `value` field on each of these is the real, language-neutral contract — it's the exact string the typed setters (`setCvdMode`, `setVariant`, `setScreenFilter`) expect, and it's what gets persisted to storage. The `label` and `desc` fields are **English convenience defaults only**, provided so an English-language app can wire up a settings UI without writing its own copy.

### Scale definitions

Every *numeric* preference (font scale, corner radius, density, motion, contrast, CVD severity, screen filter intensity) has a corresponding `ScaleDefinition` export, following the same idea as the enum constants above but for continuous or stepped values instead of discrete options:

```ts
export interface ScaleOption<T = number> {
  value: T;
  label: string;
}

export interface ScaleDefinition<T = number> {
  min: number;
  max: number;
  step: number;
  default: T;
  presets: readonly ScaleOption<T>[];
}
```

| Export | Governs | Range | Presets |
|---|---|---|---|
| `FONT_SCALE` | `fontScale` | `0.85`–`1.3`, step `0.05` | Small / Medium / Large / X-Large |
| `CONTRAST_SCALE` | `contrastLevel` | `-1`–`1`, step `0.5` | Reduced / Low / Standard / Medium / High |
| `SHAPE_SCALE` | `shapeScale` | `0`–`3`, step `0.25` | Sharp / Rounded / Extra Round / Pill |
| `DENSITY_SCALE` | `densityScale` | `-3`–`0`, step `1` | Compact / Comfort |
| `MOTION_SCALE` | `motionScale` | `0`–`1`, step `0.5` | Off / Fast / Normal |
| `CVD_SEVERITY_SCALE` | `cvdSeverity` | `0`–`100`, step `10` | *(none — see [§6](#6-accessibility-features-cvd--screen-filters))* |
| `SCREEN_FILTER_INTENSITY_SCALE` | `screenFilterIntensity` | `0`–`100`, step `10` | *(none)* |

Use these instead of hardcoding your own ranges or step sizes: every slider, cycle button, or preset chip in your UI should read `min`/`max`/`step`/`presets` from the relevant export rather than redeclaring them, so a font-scale slider on one page and a quick-toggle button on another can never quietly drift out of sync with each other or with the setter's actual accepted range.

`presets` is a curated subset of meaningful stops, not every value the range allows — `DENSITY_SCALE`, for instance, only labels its two endpoints (`Compact` at `-3`, `Comfort` at `0`), even though `-1` and `-2` are valid intermediate values. If you're building a "cycle through presets" control, look up the nearest preset by value rather than assuming every step has a label.

> **The `DENSITY_SCALE.min` value (`-3`) must stay in sync with the SCSS `@for` loop in `apply-density()`** (`styles/theming/_density.scss`; see [§4](#4-scss-setup)) — the density system requires Angular Material's SCSS mixin to pre-generate each level at build time, so this one range can't be fully derived from a single source across both the TS and SCSS layers. Both locations carry a comment pointing at the other; if you fork the library to widen this range, update both.

### Threshold & limit constants

```ts
HIGH_CONTRAST_THRESHOLD  // 0.5 — the contrastLevel at which container tones shift aggressively (see §7)
MAX_COLOR_PROFILES       // 12 — saved color profiles allowed per user
MAX_EXTENDED_COLORS      // 5 — custom semantic roles allowed per color configuration
```

### i18n

If you're building a UI in another language, don't bind `label`/`desc` directly — write your own translated strings, keyed off the same `value`:

```ts
const CVD_LABELS_FR: Record<string, string> = {
  protanopia: 'Protanomalie/Protanopie',
  deuteranopia: 'Deutéranomalie/Deutéranopie',
  // ...
};
```

Because the library is headless — it renders no markup and no strings of its own — this is the *only* place English text appears in the package at all. Nothing the library actually renders (CSS variables, DOM attributes, SVG filter math) is language-dependent.

---

## 12. Architectural constraints

- **One instance per page.** `DomService` writes to `document.documentElement` and `document.body` globally (CSS variables, SVG filters). Multiple independent instances on one page (e.g. theming two unrelated widgets differently) isn't supported in this version.
- **Storage schema stability is a documentation contract, not an enforced one.** A future major version of this library may change `PreferencesState`'s shape; if you provide a `migrationStrategy`, revisit it when upgrading across major versions.
- **Motion "Fast" only accelerates opted-in CSS.** See [§8](#8-the-motion-engine) — this is a deliberate limitation of what's possible with third-party component animations, not an oversight.
- **Semantic and extended color tokens ignore `SchemeVariant` by design.** See [§7](#7-the-css-custom-properties-contract) — only `primary`/`secondary`/`tertiary` shift with the selected variant.
- **`ContrastMode` and `CONTRAST_MODES` are deprecated** as of `1.1.0` and will be removed in `2.0.0`. They describe the old flat `'normal' | 'auto' | 'high'` contrast model; the live state uses the independent `autoContrast` boolean plus numeric `contrastLevel`, matched by `CONTRAST_SCALE` (see [§11](#11-convenience-constants-scale-definitions--i18n)). If you're on `1.x`, migrate off these before the next major version.
- **The SCSS import path `ng-material-preferences/src/styles/theming` is deprecated** as of `1.2.0` and will be removed in `2.0.0`. It still resolves through a compatibility alias on `1.x`. Use `ng-material-preferences/styles/theming` (see [§4](#4-scss-setup)).
- **Custom-role snackbar styles are one managed stylesheet per page**, like the other global DOM writes. It exists only while the `color` domain has extended colors.
- **`fab-shapes()` is deprecated** and empty (Material's FAB defaults already follow the corner scale). It will be removed in `2.0.0`.
- **Themed scrollbars are opt-in and one variant per stylesheet.** Include `setup-theming()` once. The standard (`true`) and shaped (`'shaped'`) variants cannot be combined, because in Chromium `scrollbar-color` / `scrollbar-width` disable `::-webkit-scrollbar` styling on the same element. The shaped thumb radius is Chromium and Safari only. See [Themed scrollbars](#themed-scrollbars).
- **The library does not own your scroll container.** `prefs.scrollBehavior()` says whether scrolling should animate; which element scrolls, and the scroll call itself, stay with your app. See [§8](#8-the-motion-engine).
- **This package ships pure state/logic + one optional SCSS entry point (`styles/theming`, backed by internal partials) — no Angular Material UI components.** You (or the demo app in this repo) own the actual settings interface.

---

## 13. Troubleshooting

**Blank white screen at app bootstrap, `NG0201: No provider found for InjectionToken PREFERENCES_STORAGE_TOKEN`**
You're using granular domain providers (`provideColorPreferences()`, etc.) without also providing storage — only `providePreferences()` auto-registers a default. Either switch to `providePreferences()`, or add `{ provide: PREFERENCES_STORAGE_TOKEN, useClass: LocalPreferencesStorageService }` yourself. See [§9](#9-storage-custom-keys--migrations).

**Sass error `Can't find stylesheet to import` for `ng-material-preferences/styles/theming`**
That path exists as of `1.2.0`. On `1.0.x`/`1.1.x` the entry point is `ng-material-preferences/src/styles/theming`. Upgrade, or keep using the old path (it still works on `1.2.x`, deprecated until `2.0.0`).

**Buttons/chips/menus show a solid opaque color block on hover instead of a subtle tint**
The M3 state-layer opacity tokens (`--mat-sys-hover-state-layer-opacity`, etc.) aren't defined anywhere in your cascade, so the browser falls back to `opacity: 1`. Make sure `@include prefs.fallback-tokens()` (or `setup-theming()`) is included in your global styles — see [§4](#4-scss-setup) and [§7](#7-the-css-custom-properties-contract).

**Motion slider doesn't visibly affect dialogs, menus, sidenav, chips, or tabs**
Confirm `@include prefs.apply-motion()` (or `setup-theming()`) is included in your global styles. If it is and specific components still aren't responding, they may be using Angular's `@angular/animations` triggers rather than CSS transitions — make sure `[@.disabled]` is bound in your root component as shown in [§2](#2-quick-start).

**Motion "Fast" doesn't make my own custom transitions faster**
You need to explicitly opt each transition in via `calc(... * var(--theme-motion-scale, 1))` — this is not automatic. See [§8](#8-the-motion-engine).

**Motion is Off and a spinner or progress bar looks frozen**
Expected. With motion off every animation jumps to its final keyframe and stops, so indeterminate loaders show a static frame. See [§8](#8-the-motion-engine).

**A custom-role snackbar looks like the default one**
The `.snackbar-<id>` rule exists for each extended color while the `color` domain is registered. Check that `panelClass` uses the color's **id**, the lower-case hyphenated slug of its label (`Custom Role 1` → `snackbar-custom-role-1`), and that the color domain is provided. A class that no rule defines keeps the default look by design.

**A control ignores `.theme-<role>`**
The component's own tokens were probably already resolved on `:root`, for example through `mat.checkbox-overrides((selected-icon-color: var(--mat-sys-primary)))`. A local class cannot reach values that are fixed at the root; remove the root-level override or set the token on the element itself. See [Control color variants](#control-color-variants).

**Success/Warning/Info look identical (or all gray) when Theme Variant is set to Monochrome**
Fixed as of `1.0.1`. If you're still seeing this, confirm you're on `1.0.1` or later — earlier versions derived semantic tokens through the selected `SchemeVariant`, which flattened them under Monochrome. See [§7](#7-the-css-custom-properties-contract) for why semantic tokens are now variant-independent by design.

**A snackbar's action button (e.g. "UNDO", "RETRY") renders in your primary color instead of matching the toast's severity color**
Make sure `@include prefs.cdk-overrides()` (or `setup-theming()`) is included in your global styles and that your snackbar applies one of the `snackbar-success`/`-warning`/`-info`/`-error` panel classes. If it's still mismatched, check for a `color="primary"` (or similar) attribute on the action button in your own snackbar component template — an explicit color input on the button itself can outrank the library's styling depending on your Angular Material version and load order.

**The scrollbar ignores the corner-radius control on one element (shaped scrollbars)**
That element, or a rule matching it, sets `scrollbar-color` or `scrollbar-width`, and Chromium then ignores `::-webkit-scrollbar` styling there. In DevTools → Computed, both properties should be `auto` on that element. Remove them from your stylesheets (global or component) so it inherits the themed scrollbar. Hiding the scrollbar (`scrollbar-width: none`) is fine; that element is just not shaped. See [Themed scrollbars](#themed-scrollbars).

**Sass error: `Scrollbar styles were already emitted as 'standard' and 'shaped' was requested`**
Both variants were included in one stylesheet, usually by calling `setup-theming()` twice with different `$scrollbars` values. Include it once, with the value you want.

**Sass warning: `setup-theming() was already included in this stylesheet`**
Every call re-emits the whole library CSS. Remove the duplicate include.

**Console warning: `Shaped scrollbars are enabled, but scrollbar-color or scrollbar-width is set on <html>/<body>`**
A global rule sets one of those properties on the root, so the shaped styles are ignored. Find it in DevTools (Styles on `<html>`) and remove it, or use `$scrollbars: true` instead. The check runs in dev mode only.

**Smooth scrolling still happens with Motion Off**
Scrolling started from code with an explicit `behavior: 'smooth'` is not affected by the CSS reset; pass `prefs.scrollBehavior()` instead (see [§8](#8-the-motion-engine)). CSS `scroll-behavior` rules are overridden on every element from `1.4.0`; before that only `<html>` was.

**Two parts of my UI show different ranges or step sizes for the same preference (e.g. a slider allows a value a "quick toggle" button can't reach)**
This is almost always a hand-authored range that's drifted from another one, rather than a library bug — see the new **Scale definitions** section in [§11](#11-convenience-constants-scale-definitions--i18n). Import the relevant `ScaleDefinition` (`FONT_SCALE`, `SHAPE_SCALE`, etc.) in both places instead of hardcoding `min`/`max`/`step` independently.

---

## 14. API reference

### Setup

| Export | Purpose |
|---|---|
| `providePreferences(config?)` | Convenience provider covering domain selection, default storage, storage key, migration strategy, and remote font toggling |
| `provideColorPreferences()` | Register only the `color` domain |
| `provideAccessibilityPreferences()` | Register only the `accessibility` domain |
| `provideTypographyPreferences()` | Register only the `typography` domain |
| `provideLayoutPreferences()` | Register only the `layout` domain |
| `provideNotificationPreferences()` | Register only the `notifications` domain |
| `provideAllThemingPreferences()` | Register all five, without the config object |

### Facade

| Export | Purpose |
|---|---|
| `PreferencesService` | Inject this. Exposes every domain's signals/setters, `hasX` capability flags, `resetToDefaults()`, `patchState()`, and the derived `scrollBehavior` signal (see [§8](#8-the-motion-engine)) |

### Storage

| Export | Purpose |
|---|---|
| `IPreferencesStorage` | Interface to implement for custom persistence |
| `PREFERENCES_STORAGE_TOKEN` | DI token to override the default storage implementation |
| `LocalPreferencesStorageService` | Default `localStorage`-backed implementation, auto-registered by `providePreferences()` |
| `PREFERENCES_STORAGE_KEY_TOKEN` | DI token to override the default storage key |
| `PreferencesMigrationFn` / `PREFERENCES_MIGRATION_TOKEN` | Type and token for legacy-data migration |

### Fonts

| Export | Purpose |
|---|---|
| `FontLoaderStrategy` | Interface to implement a custom font loader |
| `FONT_LOADER_STRATEGY` | DI token to provide it |
| `GoogleFontLoaderStrategy` | Default implementation |
| `NoopFontLoaderStrategy` | Opt-out implementation (no remote font loading) |

### Types & constants

| Export | Purpose |
|---|---|
| `PreferencesState` and per-domain interfaces (`ColorPreferences`, `AccessibilityPreferences`, etc.) | For type-safety in your own code |
| `ThemeMode`, `CvdMode`, `ScreenFilter`, `SchemeVariant`, etc. | Union types matching each setter's parameter |
| `ScaleOption<T>` / `ScaleDefinition<T>` | Generic shape backing every numeric scale export below |
| `CVD_MODES`, `SCHEME_VARIANTS`, `SCREEN_FILTERS`, `FONT_OPTIONS` | English-labeled convenience lists for enum-style preferences — see [§11](#11-convenience-constants-scale-definitions--i18n) |
| `SNACKBAR_V_POSITIONS`, `SNACKBAR_H_POSITIONS` | English-labeled convenience lists for `snackbarVPosition`/`snackbarHPosition` |
| `FONT_SCALE`, `CONTRAST_SCALE`, `SHAPE_SCALE`, `DENSITY_SCALE`, `MOTION_SCALE`, `CVD_SEVERITY_SCALE`, `SCREEN_FILTER_INTENSITY_SCALE` | `ScaleDefinition` objects for every numeric preference — see [§11](#11-convenience-constants-scale-definitions--i18n) |
| `HIGH_CONTRAST_THRESHOLD`, `MAX_COLOR_PROFILES`, `MAX_EXTENDED_COLORS` | Threshold/limit constants used internally and safe to reuse in your own UI |
| `DEFAULT_PREFERENCES_STATE` | The full default state tree — every numeric default is sourced from its matching `ScaleDefinition.default` |
| `isValidHexColor` | Hex color validator used internally, exported for reuse |
| `ContrastMode`, `CONTRAST_MODES` | **Deprecated as of `1.1.0`**, removal planned for `2.0.0` — use `CONTRAST_SCALE` and the independent `autoContrast`/`contrastLevel` fields instead |

### SCSS (`ng-material-preferences/styles/theming`)

| Mixin | Purpose |
|---|---|
| `setup-theming($scrollbars: false)` | Convenience: includes everything below (`fallback-tokens`, `cdk-overrides`, `button-variants`, `input-variants`, `toggle-variants`, `apply-density`, `apply-motion`). `$scrollbars` (`false`, `true` or `'shaped'`) opts in to themed scrollbars; any other value is a compile error. Include it once |
| `fallback-tokens()` | Semantic color + state-layer opacity token defaults |
| `cdk-overrides()` | Overlay, control and panel shapes, snackbar role colors, and list rows that follow density |
| `snackbar-overrides()`, `overlay-overrides()`, `shape-overrides()`, `list-overrides()` | The parts `cdk-overrides()` is composed of, includable individually (`shape-overrides()` is itself `button-shapes()`, `fab-shapes()` (deprecated, empty), `chip-shapes()`, `toggle-group-shapes()` and `panel-shapes()`) |
| `button-variants()` | Generates `.btn-*` role color classes for Material filled, outlined and text buttons and FABs — see [§4](#button-color-variants) |
| `apply-button-theme($role)` / `apply-container-button-theme($role)` | Helpers for building your own `.btn-*` class for any role with a full token set (e.g. an extended color). Pass the base role name |
| `input-variants($roles)` / `apply-input-theme($role, $colorize-text)` | Generate / build `.theme-<role>` classes that re-color primary-driven controls — see [§4](#control-color-variants) |
| `toggle-variants($roles)` / `apply-toggle-theme($role)` | Generate / build `.toggle-<role>` classes for `mat-button-toggle` — see [§4](#button-toggle-variants) |
| `snackbar-variants($roles)` / `apply-snackbar-theme($role)` | Generate / build `.snackbar-<role>` classes — see [§4](#snackbar-roles) |
| `panel-shapes()` | Makes the select panel follow the corner-radius control |
| `apply-density()` | SCSS-time density variant generation. Range must stay in sync with `DENSITY_SCALE.min` |
| `apply-motion()` | Blanket motion reset (near-zero durations, single iteration, `scroll-behavior: auto` on every element) for the page and the CDK overlay container |
| `apply-scrollbars($shaped: false)` | Opt-in themed scrollbars, with CSS tokens `--theme-scrollbar-thumb`, `-shape`, `-size`, `-inset` and `-width`. `$shaped: true` makes the thumb follow the corner radius (Chromium and Safari). Include once. See [§4](#themed-scrollbars) |
| `kill-motion()` | Emits the reset declarations used by `apply-motion()` (including `scroll-behavior: auto`); include inside your own selector to scope motion-off to a custom container |

> The legacy path `ng-material-preferences/src/styles/theming` exposes the same API through a compatibility alias. It is deprecated as of `1.2.0` and will be removed in `2.0.0`.

## 15. License
MIT © 2026 Arthur Motter