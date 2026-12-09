import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from './files.mjs';

// Every action from outside this repo is pinned to a full commit SHA, with its
// version as a comment, so a tag that is moved or taken over upstream never
// runs here. Dependabot keeps the SHA and the comment up to date.
const DIR = path.join(ROOT, '.github', 'workflows');
const PINNED = /^[\w.-]+\/[\w./-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/;

const uses = readdirSync(DIR)
	.filter((f) => /\.ya?ml$/.test(f))
	.flatMap((f) =>
		readFileSync(path.join(DIR, f), 'utf8')
			.split('\n')
			.map((line) => /^\s*-?\s*uses:\s*(.+?)\s*$/.exec(line))
			.filter(Boolean)
			.map((m) => ({ file: f, ref: m[1] }))
	);

test('the workflows use actions', () => {
	assert.ok(uses.length > 0);
});

test('every action is pinned to a commit SHA with its version', () => {
	const loose = uses
		.filter((u) => !u.ref.startsWith('./'))
		.filter((u) => !PINNED.test(u.ref))
		.map((u) => `${u.file}: ${u.ref}`);
	assert.deepEqual(loose, []);
});

// F-0021: the step in quality.yml that asks a product with a factory package
// for a Dependabot entry. The script is taken from the workflow as it is and
// run with bash in a folder that stands in for the product.
const STEP = 'Factory packages kept up to date';

function stepScript() {
	const lines = readFileSync(path.join(DIR, 'quality.yml'), 'utf8').split('\n');
	const start = lines.findIndex((l) => l.trim() === `- name: ${STEP}`);
	assert.ok(start >= 0, `no step "${STEP}" in quality.yml`);
	const run = lines.findIndex((l, i) => i > start && l.trim() === 'run: |');
	const indent = lines[run + 1].search(/\S/);
	const body = [];
	for (const line of lines.slice(run + 1)) {
		if (line.trim() && line.search(/\S/) < indent) break;
		body.push(line.slice(indent));
	}
	return body.join('\n');
}

function runCheck({ deps, dependabot }) {
	const dir = mkdtempSync(path.join(tmpdir(), 'factory-check-'));
	try {
		writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ devDependencies: deps }));
		if (dependabot !== undefined) {
			mkdirSync(path.join(dir, '.github'));
			writeFileSync(path.join(dir, '.github', 'dependabot.yml'), dependabot);
		}
		const result = spawnSync('bash', ['-e', '-c', stepScript()], { cwd: dir, encoding: 'utf8' });
		return { ok: result.status === 0, out: result.stdout + result.stderr };
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}

const TEMPLATE = readFileSync(
	path.join(ROOT, 'plugins/software-factory/skills/setup-product/templates/dependabot.yml'),
	'utf8'
);
const FACTORY = { '@merijnslegers/config': '^1.0.0' };

test('a product with a factory package and the template passes', () => {
	const { ok, out } = runCheck({ deps: FACTORY, dependabot: TEMPLATE });
	assert.ok(ok, out);
});

test('a product with a factory package and no dependabot.yml fails', () => {
	const { ok, out } = runCheck({ deps: FACTORY });
	assert.ok(!ok);
	assert.match(out, /::error::No \.github\/dependabot\.yml/);
});

test('a dependabot.yml without a group for the factory packages fails', () => {
	const actionsOnly = `version: 2
updates:
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
    groups:
      actions:
        patterns: ['*']
`;
	const npmWithoutGroup = `version: 2
updates:
  - package-ecosystem: "npm"
    directory: /
    schedule:
      interval: weekly
    allow:
      - dependency-name: '@merijnslegers/*'
`;
	const studioOnly = TEMPLATE.replace('directory: /', 'directory: /studio');
	const excluded = TEMPLATE.replace(
		"patterns: ['@merijnslegers/*']",
		"patterns: ['svelte*']\n        exclude-patterns: ['@merijnslegers/*']"
	);
	assert.notEqual(studioOnly, TEMPLATE);
	assert.notEqual(excluded, TEMPLATE);
	for (const dependabot of [actionsOnly, npmWithoutGroup, studioOnly, excluded]) {
		const { ok, out } = runCheck({ deps: FACTORY, dependabot });
		assert.ok(!ok, dependabot);
		assert.match(out, /No npm entry with a group for @merijnslegers/);
	}
});

test('the group may be a block list, cover everything, or sit next to other entries and comments', () => {
	const mixed = `version: 2
updates:
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
    groups:
      all:
        patterns:
          - "*"
`;
	const blockList = TEMPLATE.replace("patterns: ['@merijnslegers/*']", "patterns:\n          - '@merijnslegers/*'");
	assert.notEqual(blockList, TEMPLATE);
	// A studio entry before the root one (add-sanity), and comments on the lines.
	const studioFirst = TEMPLATE.replace(
		'updates:\n',
		"updates:\n  - package-ecosystem: npm\n    directory: /studio\n    schedule:\n      interval: weekly\n"
	).replace('package-ecosystem: npm\n    directory: /\n', "package-ecosystem: 'npm' # factory\n    directory: '/' # root\n");
	assert.equal(studioFirst.match(/package-ecosystem/g).length, 2);
	for (const dependabot of [mixed, blockList, studioFirst]) {
		const { ok, out } = runCheck({ deps: FACTORY, dependabot });
		assert.ok(ok, out);
	}
});

test('a product without factory packages skips the check', () => {
	const { ok, out } = runCheck({ deps: { svelte: '^5.0.0' } });
	assert.ok(ok, out);
	assert.match(out, /nothing to keep up to date/);
});
