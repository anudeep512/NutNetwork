// Builds ../index.html (the "Protocol Stack poster" roadmap) from ./data/index.mjs.
// Run: node src/build-stack.mjs     Data contract: references/data-contract.md in the roadmap skill.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { parseLessons, outputs, hashCode } from './lessons.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const data = (await import(pathToFileURL(join(HERE, 'data', 'index.mjs')).href)).default;
const { meta, sectors, docs = [], projects = [] } = data;
const phases = data.phases.map(p => ({ method: [], read: [], code: [], ex: [], check: [], further: [], sub: [], ...p }));

// ---------- validation (same rules as the template's build.mjs, minus the 3D-only ones) ----------
const errors = [], warns = [];
const need = (c, m) => { if (!c) errors.push(m); };
for (const k of ['title', 'short', 'slug']) need(meta && meta[k], `meta.${k} is required`);
const nums = new Set();
const TYPES = 'DOCS SOURCE REPO ISSUE COURSE VIDEO TALK HN REDDIT X BLOG POST PAPER BOOK FORUM TOOL'.split(' ');
for (const p of phases) {
  need(/^\d\d$/.test(p.num), `phase num "${p.num}" must be two digits`);
  need(!nums.has(p.num), `duplicate phase num ${p.num}`); nums.add(p.num);
  need(p.title && p.objective, `phase ${p.num} needs title and objective`);
  need(['concept', 'rust'].includes(p.track), `phase ${p.num}: track must be concept|rust`);
  for (const e of p.ex) need(['drill', 'warm', 'deep', 'brutal'].includes(e[0]) && e[1] && e[2], `phase ${p.num}: bad exercise ${JSON.stringify(e).slice(0, 60)}`);
  need(p.sub.length >= 1, `phase ${p.num}: needs sub[]`);
  for (const [k, list] of [['r', p.read], ['c', p.code], ['f', p.further]]) {
    const used = p.sub.flatMap(x => x[k] || []);
    for (let i = 0; i < list.length; i++) need(used.filter(j => j === i).length === 1, `phase ${p.num}: ${k}[${i}] must appear in exactly one subtopic`);
    need(used.every(j => j >= 0 && j < list.length), `phase ${p.num}: sub ${k} index out of range`);
  }
  for (const x of p.sub) need(x.t && Array.isArray(x.pts) && x.pts.length && Array.isArray(x.how), `phase ${p.num}: subtopic needs t, pts[], how[]`);
  for (const f of p.further) { need(f.length >= 3 && /^https?:\/\//.test(f[2]), `phase ${p.num}: further entry needs [TYPE,title,url]: ${JSON.stringify(f).slice(0, 80)}`); need(TYPES.includes(f[0]), `phase ${p.num}: further TYPE "${f[0]}"`); }
  for (const c of p.code) need(Array.isArray(c) && c.length >= 2, `phase ${p.num}: code entry must be [path, what]`);
  const drills = p.ex.filter(e => e[0] === 'drill').length, brutal = p.ex.filter(e => e[0] === 'brutal').length;
  if (p.ex.length < 20 || p.ex.length > 32) warns.push(`phase ${p.num}: ${p.ex.length} exercises (want 20–30)`);
  if (drills < 10) warns.push(`phase ${p.num}: ${drills} drills (want 10–14)`);
  if (brutal < 2) warns.push(`phase ${p.num}: ${brutal} brutal (want ≥2)`);
  if (p.check.length < 3) warns.push(`phase ${p.num}: ${p.check.length} checkpoints`);
  if (p.further.length < 5) warns.push(`phase ${p.num}: ${p.further.length} further`);
  if (p.sub.length < 3 || p.sub.length > 7) warns.push(`phase ${p.num}: ${p.sub.length} subtopics (want 3–7)`);
  const firstNonDrill = p.ex.findIndex(e => e[0] !== 'drill');
  if (firstNonDrill >= 0 && p.ex.slice(firstNonDrill).some(e => e[0] === 'drill') && !p.exAppended) warns.push(`phase ${p.num}: drills are not all first`);
}
const sec = {};
for (const s of sectors) { need(/^[a-z]+$/.test(s.id), `sector id ${s.id}`); for (const n of s.phases) { need(nums.has(n), `sector ${s.id}: unknown phase ${n}`); need(!sec[n], `phase ${n} in two sectors`); sec[n] = s.id; } }
for (const p of phases) need(sec[p.num], `phase ${p.num} is in no sector`);
for (const d of docs) need(nums.has(d[2]), `doc ${d[0]} points at unknown phase ${d[2]}`);
const docKeys = new Set(docs.map(d => d[0]));
for (const p of phases) for (const [k] of p.read) need(docKeys.has(k), `phase ${p.num}: read key ${k} is not a doc`);
for (const c of projects) need(c.id && c.name && c.pitch && c.hard && c.milestones?.length === 4, `capstone ${c.id || '?'} needs id, name, pitch, hard, 4 milestones`);
// ---------- lessons: every study section needs one, in the seven-part format ----------
for (const p of phases) {
  try {
    const L = parseLessons(p.num);
    need(L.length === p.sub.length, `phase ${p.num}: ${p.sub.length} sections but ${L.length} lessons`);
    p.sub.forEach((x, j) => {
      const l = L[j]; if (!l) return;
      need(l.t === x.t, `phase ${p.num}: lesson ${j + 1} is "${l.t}", section is "${x.t}"`);
      const out = outputs[`${p.num}-${j}`];
      need(out && out.o && out.h === hashCode(l.code), `phase ${p.num}: the example in "${x.t}" is new or has changed, run node audit/check-lessons.mjs --write ${p.num}`);
      x.lesson = { ...l, printed: out && out.o, t: undefined };
    });
  } catch (e) { errors.push(e.message); }
}
if (errors.length) { console.error('Data has problems:\n  - ' + errors.join('\n  - ')); process.exit(1); }
if (warns.length) console.warn('Depth warnings:\n  - ' + warns.join('\n  - '));

// ---------- derived ----------
const listed = new Set(phases.flatMap(p => p.read.map(r => r[0])));
for (const p of phases) p.skim = docs.filter(d => d[2] === p.num && !listed.has(d[0])).map(d => d[0]);
const normUrl = u => u.replace(/[#?].*$/, '').replace(/\/+$/, '').replace(/^https?:\/\/(www\.)?/, '').toLowerCase();
const DOCT = Object.fromEntries(docs.map(d => [d[0], d[1]]));
const payload = { meta, sectors, phases, docs: DOCT, projects };

const css = readFileSync(join(HERE, 'fonts.css'), 'utf8') + readFileSync(join(HERE, 'stack.css'), 'utf8');
const js = readFileSync(join(HERE, 'stack.js'), 'utf8');
const fav = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='6' fill='%23141414'/><rect x='5' y='6' width='22' height='4' fill='%237B3FE4'/><rect x='5' y='12' width='22' height='4' fill='%232563EB'/><rect x='5' y='18' width='22' height='4' fill='%230E9F6E'/><rect x='5' y='24' width='22' height='3' fill='%23D98E04'/></svg>`;
writeFileSync(join(ROOT, 'favicon.svg'), decodeURIComponent(fav));
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${meta.title}</title><link rel="icon" href="favicon.svg" type="image/svg+xml">
<style>${css}</style></head>
<body><div id="app"></div>
<script id="data" type="application/json">${JSON.stringify(payload).replace(/</g, '\\u003c')}</script>
<script>${js}</script></body></html>`;
writeFileSync(join(ROOT, 'index.html'), html);
const n = k => phases.reduce((a, p) => a + p[k].length, 0);
console.log(`index.html: ${phases.length} topics, ${phases.reduce((a, p) => a + p.sub.length, 0)} study sections, ${docs.length} docs, ${n('ex')} exercises, ${n('check')} checkpoints, ${n('further')} further, ${projects.length} capstones, ${(html.length / 1024).toFixed(0)} KB`);
