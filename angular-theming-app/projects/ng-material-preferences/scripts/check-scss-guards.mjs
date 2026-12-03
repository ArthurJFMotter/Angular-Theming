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