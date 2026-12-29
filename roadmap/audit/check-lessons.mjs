// Compiles and runs every Rust example in src/lessons/ and compares its output with src/lessons/outputs.json.
// Run: node audit/check-lessons.mjs [topic ...]           needs rustc
//      node audit/check-lessons.mjs --write [topic ...]   record new or changed outputs, then rebuild the page
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseLessons, hashCode, outputs } from '../src/lessons.mjs';
import data from '../src/data/index.mjs';

const args = process.argv.slice(2), write = args.includes('--write'), only = args.filter(a => /^\d\d$/.test(a));
const run = (cmd, a, timeout) => new Promise(r => execFile(cmd, a, { timeout }, (err, so, se) => r({ err, so, se })));
const dir = mkdtempSync(join(tmpdir(), 'lessons-')), jobs = [], problems = [];
for (const p of data.phases) if (!only.length || only.includes(p.num)) parseLessons(p.num).forEach((l, j) => jobs.push([`${p.num}-${j}`, l]));
let next = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  while (next < jobs.length) {
    const [id, l] = jobs[next++], src = join(dir, `${id}.rs`), bin = join(dir, `${id}.bin`);
    writeFileSync(src, l.code + '\n');
    const c = await run('rustc', ['--edition', '2021', '-A', 'warnings', '--crate-name', `e${id.replace('-', '_')}`, '-o', bin, src], 120000);
    if (c.err) { problems.push(`${id} "${l.t}" does not compile:\n${c.se.slice(0, 800)}`); continue; }
    const r = await run(bin, [], 20000), o = r.so.trimEnd();
    if (r.err) { problems.push(`${id} "${l.t}" failed: ${r.se.slice(0, 300)}`); continue; }
    if (write) outputs[id] = { h: hashCode(l.code), o };
    else if (!outputs[id] || outputs[id].o !== o) problems.push(`${id} "${l.t}": output differs from outputs.json`);
  }
}));
rmSync(dir, { recursive: true, force: true });
if (write) writeFileSync(new URL('../src/lessons/outputs.json', import.meta.url), JSON.stringify(Object.fromEntries(Object.entries(outputs).sort(([a], [b]) => a < b ? -1 : 1)), null, 1) + '\n');
for (const p of problems) console.error(p);
console.log(`${jobs.length} examples checked, ${problems.length} problems`);
process.exit(problems.length ? 1 : 0);
