#!/usr/bin/env bash
# Consumer smoke test for ng-material-preferences.
#
# Scaffolds a FRESH Angular app of the given major, installs Angular Material + the library
# (a packed tarball or a registry spec), wires it the way the README says, then:
#   1. builds the app for production (AOT, linker, Sass), and
#   2. runs one runtime spec (the theme is applied and reacts to a preference change).
#
# usage:  consumer-smoke.sh <angular-major> <tarball-path | registry-spec>
# env:    LEGACY_PEERS=1  install with --legacy-peer-deps (to see what works regardless of the
#                         declared peer range; leave unset to test what a normal consumer gets)
#         NPM="..."       npm command (default: npm; needs npm >= 11 for Angular 21+ scaffolds on some setups)
#         WORK=dir        keep the fixture in this directory (default: a temp dir)
set -euo pipefail

MAJOR="${1:?angular major, e.g. 21}"
LIB="${2:?tarball path or registry spec, e.g. ./ng-material-preferences-1.5.0.tgz}"
[ -f "$LIB" ] && LIB="$(cd "$(dirname "$LIB")" && pwd)/$(basename "$LIB")"
WORK="${WORK:-$(mktemp -d)}"
NPM="${NPM:-npm}"
PEER_FLAG=""
[ "${LEGACY_PEERS:-0}" = "1" ] && PEER_FLAG="--legacy-peer-deps"

log() { printf '\n==> %s\n' "$*"; }

log "Angular $MAJOR | library: $LIB | peers: ${PEER_FLAG:-strict} | dir: $WORK"
cd "$WORK"
npx -y "@angular/cli@$MAJOR" new smoke --defaults --skip-git --skip-install \
  --style=scss --interactive=false --package-manager=npm >/dev/null
cd smoke

log "Install the app's own dependencies"
$NPM install --no-audit --no-fund --loglevel=error

log "Install Material $MAJOR + the library"
$NPM install --no-audit --no-fund --loglevel=error $PEER_FLAG \
  "@angular/material@$MAJOR" "@angular/cdk@$MAJOR" "@material/material-color-utilities@^0.3.0" "$LIB"
# --legacy-peer-deps prunes the peers npm auto-installed (vite, Vitest's peer): put it back.
if [ -n "$PEER_FLAG" ] && [ "$MAJOR" -ge 21 ]; then
  $NPM install -D --no-audit --no-fund --loglevel=error $PEER_FLAG vite
fi
echo "core $(node -p "require('@angular/core/package.json').version")" \
     "| material $(node -p "require('@angular/material/package.json').version")" \
     "| typescript $(node -p "require('typescript/package.json').version")" \
     "| lib $(node -p "require('ng-material-preferences/package.json').version")"

log "Wire the library (providers, a component that reads the facade, styles)"
python3 - <<'PY'
import pathlib, re
app_dir = pathlib.Path('src/app')

cfg = app_dir / 'app.config.ts'
t = "import { providePreferences } from 'ng-material-preferences';\n" + cfg.read_text()
cfg.write_text(t.replace('providers: [', 'providers: [\n    providePreferences(),', 1))

(app_dir / 'smoke.ts').write_text("""import { Component, inject } from '@angular/core';
import { PreferencesService } from 'ng-material-preferences';

@Component({
  selector: 'app-smoke',
  template: '<p>{{ prefs.mode() }} / {{ prefs.scrollBehavior() }}</p>',
})
export class Smoke {
  readonly prefs = inject(PreferencesService);
}
""")

app = app_dir / 'app.ts'
a = "import { Smoke } from './smoke';\n" + app.read_text()
a = re.sub(r'imports:\s*\[([^\]]*)\]',
           lambda m: 'imports: [' + m.group(1).strip() + (', ' if m.group(1).strip() else '') + 'Smoke]',
           a, count=1)
app.write_text(a)
html = app_dir / 'app.html'
html.write_text(html.read_text() + '\n<app-smoke />\n')

pathlib.Path('src/styles.scss').write_text("""@use '@angular/material' as mat;
@use 'ng-material-preferences/styles/theming' as prefs;

html { @include mat.theme((color: mat.$azure-palette, typography: Roboto, density: 0)); }
@include prefs.setup-theming($scrollbars: 'shaped');
""")

(app_dir / 'smoke.spec.ts').write_text("""import { TestBed } from '@angular/core/testing';
import { providePreferences, PreferencesService } from 'ng-material-preferences';

describe('ng-material-preferences consumer smoke', () => {
  beforeAll(() => {
    // jsdom (the default runner from Angular 21) has no matchMedia; real browsers do.
    if (!window.matchMedia) {
      (window as any).matchMedia = (query: string) => ({
        matches: false, media: query,
        addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
      });
    }
  });

  it('applies the theme to <html> and reacts to a preference change', () => {
    TestBed.configureTestingModule({ providers: [providePreferences()] });
    const prefs = TestBed.inject(PreferencesService);
    TestBed.tick();

    const root = document.documentElement;
    expect(root.getAttribute('data-theme-mode')).toBeTruthy();
    expect(root.style.cssText).toContain('--mat-sys-primary');

    prefs.setMotionScale(0);
    TestBed.tick();
    expect(root.getAttribute('data-theme-motion')).toBe('off');
    expect(prefs.scrollBehavior()).toBe('instant');
  });
});
""")
PY

log "Production build"
npx ng build 2>&1 | grep -vE '^\s*$' | tail -12
css="$(ls dist/smoke/browser/styles*.css | head -1)"
echo "styles: $(wc -c < "$css") bytes" \
     "| ::-webkit-scrollbar: $(grep -o '::-webkit-scrollbar' "$css" | wc -l)" \
     "| .btn-*: $(grep -o '\.btn-[a-z-]*' "$css" | sort -u | wc -l)" \
     "| .snackbar-*: $(grep -o '\.snackbar-[a-z-]*' "$css" | sort -u | wc -l)"

log "Runtime spec"
if [ "$MAJOR" -ge 21 ]; then
  npx ng test --watch=false 2>&1 | tail -15
else
  npx ng test --watch=false --browsers=ChromeHeadless 2>&1 | tail -15
fi
log "OK: Angular $MAJOR"