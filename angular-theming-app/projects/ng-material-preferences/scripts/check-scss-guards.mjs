import * as sass from 'sass';
import assert from 'node:assert/strict';

const compile = (body) =>
    sass.compileString(
        `@use 'projects/ng-material-preferences/src/styles/theming' as prefs;\n${body}`,
        { loadPaths: ['.', 'node_modules'], logger: sass.Logger.silent },
    ).css;

// valid setups compile
compile(`@include prefs.setup-theming($scrollbars: 'shaped');`);
compile(`@include prefs.setup-theming($scrollbars: true);`);

// mixing variants fails (the bug we hit)
assert.throws(
    () => compile(`
    @include prefs.setup-theming($scrollbars: true);
    @include prefs.setup-theming($scrollbars: 'shaped');`),
    /already emitted/,
);

// a typo fails instead of silently picking a variant
assert.throws(
    () => compile(`@include prefs.setup-theming($scrollbars: 'shapped');`),
    /must be false, true or 'shaped'/,
);

// the same variant twice is emitted once
const css = compile(`@include prefs.apply-scrollbars(); @include prefs.apply-scrollbars();`);
assert.equal(css.match(/--theme-scrollbar-mode/g).length, 1);

console.log('scss guards OK');

// The app's real stylesheet must compile without tripping our own guard warnings.
// (Filtered, so unrelated third-party deprecation warnings don't fail the build.)
const ours = [];
sass.compile('src/styles.scss', {
  loadPaths: ['.', 'node_modules'],
  logger: { warn: (message) => ours.push(message) },
});
const mine = ours.filter((m) => /setup-theming|apply-scrollbars/.test(m));
assert.deepEqual(mine, [], `src/styles.scss triggers library guard warnings:\n${mine.join('\n')}`);