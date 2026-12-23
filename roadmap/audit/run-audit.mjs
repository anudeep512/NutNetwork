// Same as the roadmap skill's coverage-audit.mjs, but splits only on the first two " | " so regex alternation works.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const [dir, list] = process.argv.slice(2);
const text = readdirSync(dir).filter(f => f.endsWith('.mjs')).map(f => readFileSync(join(dir, f), 'utf8')).join('\n');
const lines = readFileSync(list, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
const miss = {}; let n = 0;
for (const l of lines) {
  const a = l.indexOf(' | '), b = l.indexOf(' | ', a + 3);
  const group = l.slice(0, a), label = l.slice(a + 3, b), re = l.slice(b + 3); n++;
  if (!new RegExp(re, 'i').test(text)) (miss[group] ||= []).push(label);
}
const m = Object.values(miss).reduce((x, y) => x + y.length, 0);
console.log(`Concepts: ${n} checked, ${n - m} found, ${m} missing`);
for (const [g, l] of Object.entries(miss)) console.log(`  ${g}: ${l.join(', ')}`);
