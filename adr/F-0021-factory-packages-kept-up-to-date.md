# F-0021: Products keep up with the factory packages

- **Status:** accepted
- **Date:** 9 December 2026

## Context

The factory packages are below 1.0, where every minor step may break, so a
range like `^0.2.0` never takes 0.3. Nothing told a product that a package had
moved on. Vanveldekebier stayed on `@merijnslegers/admin` 0.2.0 and
`analytics` 0.1.0 while the factory was at 0.9.0 and 0.3.0, and missed seven
versions of fixes and blocks. Frietwagen Someren only kept up because each step
was done by hand. A fix in a package only helps the products that take it. The
spec is issue #55.

## Decision

- **Dependabot keeps the factory packages up to date** in every product that
  uses one: `.github/dependabot.yml` with an `npm` entry that only allows
  `@merijnslegers/*`, weekly, in one group, so one pull request takes them all
  together. The template is in the skill `setup-product`. Other packages are
  not part of this decision.
- **`quality.yml` fails** when a product with a `@merijnslegers/*` package has
  no such entry (F-0007). It reads the npm entry for the root for a group
  whose patterns cover `@merijnslegers/*`, not for an exact copy of the template.
- **A version that can break a product** gets a line or heading starting with
  "Coming from X" in the package's README, saying what a product must change.
  `factory-review` reads every such line between the old and the new version
  when a pull request raises a package, and a step the product left out is
  blocking.
- **A new check in `quality.yml` stays on `v1`** when every product passes it
  before `v1` moves: first each product gets what the check asks, then `v1`
  moves. Such a check breaks no product, so F-0007 does not ask for `@v2`. A
  check that some product cannot pass yet still becomes a new major version.

## Consequences

- Each product gets at most one pull request a week for the factory packages.
  It goes through the loop like any other: CI, the review, the preview and the
  owner. A dependency update is a small fix (way of working), unless a "Coming
  from" line asks for a change in behaviour.
- A product without the file cannot merge anything until it has it. That is
  on purpose: a product that stands still is exactly the one that falls
  behind.
- A breaking release without a "Coming from" line is a mistake in that
  release; the review cannot catch what was never written. It is fixed with
  the line in a new version.
- Svelte, Kit, Tailwind and the other packages are not kept up to date by
  this; that would be a decision of its own.

## In the code

- `plugins/software-factory/skills/setup-product/templates/dependabot.yml`,
  copied in steps A2 and B1 of the skill `setup-product`.
- The step "Factory packages kept up to date" in
  `.github/workflows/quality.yml`, tried in `tests/workflows.test.mjs`.
- The rule for "Coming from" in `packages/README.md` under "Releasing"; the
  check in `plugins/software-factory/agents/factory-review.md`.
