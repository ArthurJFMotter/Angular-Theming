# Contributing

1. Branch from `master` (`git switch -c feat/my-change`). `master` is protected.
2. Enable the local guard once per clone: `git config core.hooksPath .githooks`
3. Run `npm run verify` inside `angular-theming-app` before pushing.
4. Open a PR. The title becomes the commit message, so it must look like
   `type(scope): description`. The two required checks must pass before you merge.

| Type | Use for |
|---|---|
| `feat` | A user-visible feature (library or demo) |
| `fix` | A bug fix |
| `docs` | README, CHANGELOG, comments |
| `refactor` / `perf` | Code change with no behavior change / faster |
| `test` | Tests only |
| `ci` / `build` | Workflows, scripts, tooling, build config |
| `chore` | Everything else (dependency bumps come from Dependabot) |

Scope is the area you touched (`lib`, `app`, `repo`, `home`, ...). Breaking change:
add `!` after the scope (`feat(lib)!: ...`) and explain it in the PR.