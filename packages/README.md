# Packages

Shared code for every product, published on npm under `@merijnslegers`. A
project installs them like any other dependency instead of keeping its own
copy, and Dependabot opens one pull request a week with the new versions
(F-0021).

| Package                     | What it holds                                                          |
| --------------------------- | ---------------------------------------------------------------------- |
| `@merijnslegers/migrations` | The migration runner for `vercel-build` (F-0003) and the grant and RLS check (F-0004) |
| `@merijnslegers/config`     | The shared prettier, eslint and TypeScript settings (F-0010), and the em dash check   |
| `@merijnslegers/admin`      | The admin login, Supabase Auth or HTTP Basic per person, and the admin building blocks with the form block (F-0020); content through a pull request (F-0018), and image resizing in the browser (F-0008); see its [README](admin/README.md) |
| `@merijnslegers/analytics`  | The visitor numbers from Vercel Web Analytics for the admin (F-0015); see its [README](analytics/README.md) |
| `@merijnslegers/seo`        | The head with canonical URL and share tags, sitemap, robots.txt and structured data on one fixed domain (F-0019); see its [README](seo/README.md) and the skill `seo` |

Plain JavaScript with hand-written type files, so there is no build step.
Tests run with Node's own test runner: `npm test` at the repo root.

## Using them in a project

```bash
pnpm add -D @merijnslegers/migrations @merijnslegers/config
```

**Migrations.** In `package.json`:

```json
"vercel-build": "run-migrations && vite build"
```

A project that may go live without a database (a project decision that
deviates from F-0003) adds `--allow-without-database`. The folder is
`supabase/migrations`; `--dir` changes it.

The check in a test:

```ts
// F-0004
import { checkMigrations } from '@merijnslegers/migrations/checks';

it('gives every new table a grant and RLS', () => {
	expect(checkMigrations('supabase/migrations', { grantsAfter: '...', rlsAfter: '...' })).toEqual([]);
});
```

`grantsAfter` and `rlsAfter` are for projects that existed before the rule:
only migrations after the named file are checked.

**Prettier.** `prettier.config.js`:

```js
import config from '@merijnslegers/config/prettier';

export default { ...config, tailwindStylesheet: './src/app.css' };
```

**Eslint.** `eslint.config.js`:

```js
import path from 'node:path';
import factory from '@merijnslegers/config/eslint';

export default factory({
	gitignorePath: path.resolve(import.meta.dirname, '.gitignore')
});
```

The Svelte settings are loaded from `vite.config.ts` with
`@sveltejs/load-config`, which the project installs as a dev dependency. Pass
`svelteConfig` to give them yourself.

The project keeps its own eslint and prettier plugins installed; the package
lists them as peer dependencies.

**TypeScript.** `tsconfig.json`:

```json
{
	"extends": ["$app/tsconfig", "@merijnslegers/config/tsconfig.json"],
	"include": ["src", "vite.config.ts"]
}
```

The shared tsconfig names the types of Node and of SvelteKit (`$app/types`),
because TypeScript 6 no longer loads them by default, and turns on `strict`
and source maps. The other options it held in 0.x (`allowJs`, `checkJs`,
`skipLibCheck` and the like) now come from `$app/tsconfig`.

**Which version.** `@merijnslegers/config` 1.x is for SvelteKit 3 (F-0010).
A project still on SvelteKit 2 stays on 0.x until it moves over, with its
eslint config passing `svelteConfig` from `svelte.config.js` and its tsconfig
extending `./.svelte-kit/tsconfig.json`.

**The em dash check** (way of working), in a test:

```ts
import { findEmDashes } from '@merijnslegers/config/writing';

it('has no em dashes', () => {
	expect(findEmDashes({ root, dirs: ['src', 'docs'], allow: [], skip: [] })).toEqual([]);
});
```

`allow` holds patterns for dashes the project keeps on purpose, such as a
separator in page titles; `skip` holds names or paths to leave out.

## Releasing

A release is a pull request that raises the version in the package's
`package.json`. After the merge, `.github/workflows/release.yml` publishes
every package whose version is not on npm yet. It uses npm's trusted
publishing, so there is no npm token in GitHub.

A change that can break a project raises the major version, or below 1.0 the
minor version. It also gets a line or heading starting with **Coming from X**
in the package's README, next to what it changes, saying what a project must do: `admin` has
one for 0.6. Projects take new versions through Dependabot (F-0021), and
`factory-review` reads every such line between the old and the new version,
so a step that is not written there is a step nobody takes.

If npm answers `409 Conflict - Cannot publish over previously staged
version`, that version is waiting on npmjs.com as a staged publish, and
another run of the workflow will not get past it. Check that its provenance
names this repo, `release.yml` and a commit on `main` (the workflow can also
be started by hand from another branch), then approve it there.

### The first version of a new package

Trusted publishing can only be set up on a package that exists, so the first
version is published by hand, once:

1. `npm login` with the account that owns the `@merijnslegers` scope.
2. In the package folder: `npm publish --access public`.
3. On npmjs.com, in the package's settings under Trusted Publisher, add
   GitHub Actions with organization or user `Merijnslegers90`, repository
   `software-factory` and workflow filename `release.yml`. Leave the
   environment name empty, because `release.yml` uses no GitHub Actions
   environment, and keep "Allow npm publish" ticked, because the workflow
   runs `npm publish`. These values cannot be changed later; a wrong one
   means deleting the connection and making a new one.

From then on the workflow publishes every new version. Without step 3 the
publish fails with `404 Not Found - PUT`, as it did for seo 0.1.1.
