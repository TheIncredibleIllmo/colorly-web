// Checks the Markdown links in this repository (a Node twin of colorlyb-api/scripts/check-docs.py).
//   1. A relative link must point at a file or folder that exists.
//   2. A relative link must stay inside this repository. A document in colorlyb-api is linked with its full
//      https://github.com/... address: a path out of the repo works on one machine and breaks on GitHub.
// Run: npm run docs:check   (exit code 1 when something is wrong)
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const skip = new Set(['node_modules', '.git', '.next', 'coverage', 'test-results']);
const inline = /\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const refDef = /^\[[^\]]+\]:\s*(\S+)/;

function* markdownFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!skip.has(entry.name)) yield* markdownFiles(join(dir, entry.name));
    } else if (entry.name.endsWith('.md')) {
      yield join(dir, entry.name);
    }
  }
}

function* targets(file) {
  let inFence = false;
  const lines = readFileSync(file, 'utf8').split('\n');
  for (const [index, line] of lines.entries()) {
    if (line.trimStart().startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const found = [...line.matchAll(inline)].map((m) => m[1]);
    const ref = refDef.exec(line);
    if (ref) found.push(ref[1]);
    for (const target of found) yield [index + 1, target];
  }
}

const problems = [];
let checked = 0;
for (const file of markdownFiles(root)) {
  for (const [number, target] of targets(file)) {
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(target) || target.startsWith('#')) continue;
    checked += 1;
    const path = decodeURIComponent(target.split(/[?#]/)[0]);
    if (!path) continue;
    const resolved = normalize(join(dirname(file), path));
    const shown = `${relative(root, file)}:${number}`;
    if (resolved !== root && !resolved.startsWith(root + sep)) {
      problems.push(`${shown}: link leaves the repository: ${target} (use the https://github.com/... address)`);
    } else if (!existsSync(resolved)) {
      problems.push(`${shown}: broken link: ${target}`);
    }
  }
}
for (const problem of problems) console.log(problem);
console.log(`${checked} relative links checked, ${problems.length} problem(s)`);
process.exit(problems.length ? 1 : 0);
