#!/usr/bin/env node
/**
 * Conventional Commits checker (see CONTRIBUTING.md › Git › Commits). No dependencies.
 *
 * Usage:
 *   node scripts/commitlint.mjs --file .git/COMMIT_EDITMSG   # commit-msg hook
 *   node scripts/commitlint.mjs --message "feat: add x"      # PR titles in CI
 *   node scripts/commitlint.mjs --range origin/main..HEAD    # every commit in a PR
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const TYPES = [
  'feat',
  'fix',
  'docs',
  'content',
  'style',
  'refactor',
  'test',
  'perf',
  'chore',
  'ci',
  'build',
  'revert',
];

export const MAX_HEADER = 72;

const HEADER = new RegExp(`^(${TYPES.join('|')})(\\([a-z0-9][a-z0-9-]*\\))?(!)?: (\\S.*)$`);

/**
 * Validates the first line of a commit message (or a PR title).
 * @param {string} message
 * @returns {string[]} problems; empty when valid
 */
export function lint(message) {
  const header = message.split('\n')[0].trim();
  const problems = [];

  // Commits git creates itself are allowed through.
  if (/^(Merge|Revert ")/.test(header) || /^(fixup|squash|amend)! /.test(header)) return problems;

  const m = HEADER.exec(header);
  if (!m) {
    problems.push(
      `"${header}" is not "<type>(<scope>): <summary>". Types: ${TYPES.join(', ')}. Scope is optional, lowercase.`,
    );
    return problems;
  }
  const summary = m[4];
  if (header.length > MAX_HEADER) problems.push(`header is ${header.length} chars; max ${MAX_HEADER}.`);
  if (/[.]$/.test(summary)) problems.push('summary must not end with a period.');
  if (/^[A-Z][a-z]/.test(summary) && !/^[A-Z]{2}/.test(summary))
    problems.push('summary starts lowercase ("add x", not "Add x").');
  if (/^(added|adds|fixed|fixes|updated|updates|removed|removes)\b/i.test(summary))
    problems.push('use the imperative mood ("add", not "added"/"adds").');
  const second = message.split('\n')[1];
  if (second !== undefined && second.trim() !== '' && !second.startsWith('#'))
    problems.push('leave a blank line between the header and the body.');
  return problems;
}

function commitsIn(range) {
  const out = execFileSync('git', ['log', '--no-merges', '--format=%H%x00%B%x01', range], {
    encoding: 'utf8',
  });
  return out
    .split('\x01')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const [sha, body] = s.split('\x00');
      return { label: sha.slice(0, 7), message: body };
    });
}

function main(argv) {
  const [flag, value] = argv;
  let items;
  if (flag === '--file' && value) {
    // Drop git's comment lines from the editor template.
    const text = readFileSync(value, 'utf8')
      .split('\n')
      .filter((l) => !l.startsWith('#'))
      .join('\n');
    items = [{ label: 'commit message', message: text }];
  } else if (flag === '--message' && value !== undefined) {
    items = [{ label: 'title', message: value }];
  } else if (flag === '--range' && value) {
    items = commitsIn(value);
  } else {
    console.error('usage: commitlint.mjs (--file <path> | --message <text> | --range <a..b>)');
    return 2;
  }

  let failed = 0;
  for (const { label, message } of items) {
    const problems = lint(message);
    if (problems.length) {
      failed++;
      console.error(`✖ ${label}: ${message.split('\n')[0]}`);
      for (const p of problems) console.error(`    ${p}`);
    }
  }
  if (failed) {
    console.error('\nSee CONTRIBUTING.md › Git › Commits for the format.');
    return 1;
  }
  console.log(`✓ ${items.length} message(s) follow Conventional Commits.`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
