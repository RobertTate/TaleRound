/* ===== strict mode, a file at a time =====
   TypeScript can't turn strict on for some files and not others, so this checks the whole
   project with tsconfig.strict.json and fails only on errors in files that have moved over.
   Every file in src/ is strict except the ones listed in NOT_YET. Fix a file, take it off
   the list. When the list is empty, set "strict": true in tsconfig.json and delete this
   script and tsconfig.strict.json. */
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const NOT_YET = [
  'src/input-bar.ts',
  'src/input-map.ts',
  'src/input-panel.ts',
  'src/panel.ts',
  'src/peek.ts',
  'src/render.ts',
  'src/sample.ts',
  'src/timeline.ts',
];

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tsc = join(dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'bin', 'tsc');
const run = spawnSync(process.execPath, [tsc, '-p', 'tsconfig.strict.json', '--pretty', 'false'], { cwd: root, encoding: 'utf8' });
if (run.error) throw run.error;

// an error starts a line ("src/x.ts(1,2): error TS…"); the lines after it, indented, belong to it
const errors = [];
for (const line of (run.stdout + run.stderr).split(/\r?\n/)) {
  const m = /^(.+?)\(\d+,\d+\): error /.exec(line);
  if (m) errors.push({ file: m[1].replace(/\\/g, '/'), text: [line] });
  else if (line.trim() && errors.length) errors[errors.length - 1].text.push(line);
}
const pending = new Set(NOT_YET);
const bad = errors.filter(e => !pending.has(e.file));
const left = errors.length - bad.length;

if (bad.length) {
  for (const e of bad) console.error(e.text.join('\n'));
  console.error(`\n${bad.length} strict-mode error(s) in files that are meant to be strict.`);
  process.exit(1);
}
if (errors.length === 0 && run.status !== 0) {
  // tsc failed without reporting anything we could read
  console.error(run.stdout + run.stderr);
  process.exit(run.status ?? 1);
}
console.log(`Strict: ${NOT_YET.length} file(s) still to move over (${left} error(s) there).`);
