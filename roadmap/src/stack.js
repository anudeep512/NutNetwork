// Protocol Stack poster client. Renders everything from the JSON payload; progress lives in localStorage.
(() => {
  const D = JSON.parse(document.getElementById('data').textContent);
  const { meta, sectors, phases, docs, projects } = D;
  const KEY = meta.storageKey;
  let ticks = {};
  try { ticks = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { ticks = {}; }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  const save = () => localStorage.setItem(KEY, JSON.stringify(ticks));
  const byNum = Object.fromEntries(phases.map(p => [p.num, p]));
  const secOf = {}; for (const s of sectors) for (const n of s.phases) secOf[n] = s;
  const order = sectors.flatMap(s => [...s.phases.filter(n => byNum[n].track === 'concept'), ...s.phases.filter(n => byNum[n].track === 'rust')]);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const app = document.getElementById('app');

  // ---------- progress ----------
  // Counted: per section the build, the three checks and the book reading; per topic the exercises and checkpoints.
  // Optional links keep their ticks (r:, c:) but do not count.
  const isBook = k => k.startsWith('kr:');
  const keysOf = p => [...p.sub.flatMap((_, j) => [`b:${p.num}:${j}`, `s:${p.num}:${j}`]), ...p.read.filter(r => isBook(r[0])).map(r => `r:${p.num}:${r[0]}`), ...p.ex.map((_, i) => `x:${p.num}:${i}`), ...p.check.map((_, i) => `q:${p.num}:${i}`)];
  const pctKeys = ks => ks.length ? Math.round(100 * ks.filter(k => ticks[k]).length / ks.length) : 0;
  const pctOf = p => pctKeys(keysOf(p));
  const pctNums = ns => pctKeys(ns.flatMap(n => keysOf(byNum[n])));
  const capKeys = () => projects.flatMap(c => c.milestones.map((_, i) => `m:${c.id}:${i}`));

  // ---------- links ----------
  const ext = (u, label) => `<a href="${esc(u)}" target="_blank" rel="noopener">${label}</a>`;
  const ghLabel = u => { const m = u.match(/github\.com\/([^/]+\/[^/]+)\/(?:blob|tree)\/[^/]+\/(.+)$/); return m ? `${m[1]} · <code>${esc(m[2])}</code>` : esc(u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 70)); };
  const docLine = (k, note) => {
    const title = docs[k] || k;
    const t = /^https?:/.test(k) ? ext(k, esc(title)) : `<span class="bk">${isBook(k) ? 'Kurose &amp; Ross ' : ''}${esc(title)}</span>`;
    return t + (note ? ` <span class="note">— ${note}</span>` : '');
  };
  const codeLine = ([path, what]) => {
    const p = String(path);
    const m = p.match(/^(https?:\/\/\S+)(.*)$/);
    const head = m ? ext(m[1], ghLabel(m[1])) + esc(m[2] || '') : `<code>${esc(p)}</code>`;
    return head + (what ? ` <span class="note">— ${what}</span>` : '');
  };
  const tick = (k, label) => `<input type="checkbox" class="tick" data-k="${esc(k)}" ${ticks[k] ? 'checked' : ''} aria-label="${esc(label)}">`;

  // ---------- top bar ----------
  function top(route) {
    const all = pctNums(phases.map(p => p.num));
    const cur = r => route === r ? ' aria-current="page"' : '';
    return `<header class="top"><a class="brand" href="#/"><span class="logo">${['#7B3FE4', '#2563EB', '#0E9F6E', '#D98E04'].map(c => `<i style="background:${c}"></i>`).join('')}</span><span><b>${esc(meta.short)}</b><small>${esc(meta.sub)}</small></span></a>
      <nav><a href="#/"${cur('stack')}>Stack</a><a href="#/capstones"${cur('caps')}>Capstones</a><a href="#/sources"${cur('src')}>Sources</a><a href="#/save"${cur('save')}>Save</a></nav>
      <span class="overall" title="overall progress">${all}%</span></header>`;
  }

  // ---------- stack (home) ----------
  const HDR = { found: [], app: ['H'], transport: ['T', 'H'], netdata: ['N', 'T', 'H'], netctrl: ['N', 'T', 'H'], link: ['L', 'N', 'T', 'H'], sec: [], sys: [] };
  function card(n, s) {
    const p = byNum[n], pc = pctOf(p);
    return `<a class="card ${p.track === 'rust' ? 'rust' : ''} ${pc === 100 ? 'done' : ''}" href="#/t/${n}"><span class="n">${n}</span><span class="t">${esc(p.title.replace(/ — .*/, ''))}</span><span class="p">${pc}%</span><span class="mini"><i style="width:${pc}%"></i></span></a>`;
  }
  function stack() {
    const C = phases.filter(p => p.track === 'concept').map(p => p.num), R = phases.filter(p => p.track === 'rust').map(p => p.num);
    const enc = (s, next) => {
      const h = HDR[next.id] || [];
      if (!h.length) return '';
      const colors = { H: '#7B3FE4', T: '#2563EB', N: '#0E9F6E', L: '#D98E04' };
      return `<div class="encap"><span class="arrow">▼</span> ${esc(next.pdu)} =<span class="hdrs">${h.map(x => `<i style="background:${colors[x]}">${x === 'H' ? 'data' : x + '-hdr'}</i>`).reverse().join('')}<i>payload</i></span><span>${next.id === 'app' ? '' : 'wraps the layer above'}</span></div>`;
    };
    let html = `<section class="hero"><div><h1>The Internet,<br>layer by layer</h1><p>${esc(meta.book)} Concepts first in each layer: learn how the existing protocol works, then rebuild it in Rust and judge it against the real thing. Every study section has the same seven parts: a question, why it matters, the idea with a runnable example, a build, one function of real code, three checks, and exact chapters to read.</p></div>
      <div class="meters">${[['All', phases.map(p => p.num), '#141414'], ['Concepts', C, '#2563EB'], ['Rust', R, '#DC2626'], ['Capstones', null, '#0E9F6E']].map(([l, ns, c]) => { const v = ns ? pctNums(ns) : pctKeys(capKeys()); return `<div class="meter"><span>${l}</span><span class="bar"><i style="width:${v}%;background:${c}"></i></span><span>${v}%</span></div>`; }).join('')}</div></section>
      <div class="legend"><span><i class="chip-c"></i>Concept: how the existing protocol works</span><span><i class="chip-r"></i>Rust build: reimplement it, judged by interop / vectors / netem</span></div><div class="stack">`;
    sectors.forEach((s, i) => {
      const cs = s.phases.filter(n => byNum[n].track === 'concept'), rs = s.phases.filter(n => byNum[n].track === 'rust');
      html += `<section class="band" style="--c:${s.color}" aria-label="${esc(s.name)}"><div class="tab"><span class="lyr">${esc(s.layer)}</span><h2>${esc(s.name)}</h2><span class="pdu">${esc(s.pdu)}</span><span class="role">${esc(s.role)}</span><span class="pct">${pctNums(s.phases)}%</span></div>
        <div class="lanes"><div class="lane"><h3>Concepts</h3>${cs.map(n => card(n, s)).join('') || '<span class="empty">—</span>'}</div><div class="lane"><h3>Rust builds</h3>${rs.map(n => card(n, s)).join('') || '<span class="empty">—</span>'}</div></div></section>`;
      const next = sectors[i + 1];
      html += next ? (enc(s, next) || '<div class="encap"></div>') : '';
    });
    return html + '</div>';
  }

  // ---------- dossier ----------
  const TIERS = [['drill', 'Drills'], ['warm', 'Warm'], ['deep', 'Deep'], ['brutal', 'Brutal']];
  function dossier(n) {
    const p = byNum[n]; if (!p) return '<p>Unknown topic.</p>';
    const s = secOf[n], pc = pctOf(p);
    const i = order.indexOf(n), prev = order[i - 1], next = order[i + 1];
    const pair = (p.pair || []).filter(x => byNum[x]).map(x => `<a href="#/t/${x}">${byNum[x].track === 'rust' ? 'Build' : 'Concept'} ${x} · ${esc(byNum[x].title.replace(/ — .*/, ''))}</a>`).join('');
    const subs = p.sub.map((x, j) => {
      const L = x.lesson, reads = (x.r || []).map(k => p.read[k]), codes = (x.c || []).map(k => [k, p.code[k]]), fur = (x.f || []).map(k => p.further[k]);
      const book = reads.filter(r => isBook(r[0])), web = reads.filter(r => !isBook(r[0])), listed = new Set(book.map(r => r[0]));
      const readLi = ([k, note]) => `<li>${tick(`r:${n}:${k}`, 'read ' + (docs[k] || k))}<span>${docLine(k, note)}</span></li>`;
      const goLi = g => `<li><span class="dot">▸</span><span>${g.url ? ext(g.url, esc(g.label)) : `<span class="bk">${g.kr ? 'Kurose &amp; Ross ' : ''}${esc(g.label)}</span>`}${g.unverified ? ' <span class="warn">chapter number not checked against the book</span>' : ''} <span class="note">— ${g.get}</span></span></li>`;
      const part = (no, name, html, cls = '') => `<section class="part ${cls}"><h4><i>${no}</i>${name}</h4>${html}</section>`;
      const extra = [
        x.how.length ? `<p class="lbl">More practice</p><ul class="how">${x.how.map(h => `<li>${h}</li>`).join('')}</ul>` : '',
        codes.length ? `<p class="lbl">More source code</p><ul class="items">${codes.map(([ci, c]) => /^\(/.test(c[0]) ? `<li><span></span><span>${codeLine(c)}</span></li>` : `<li>${tick(`c:${n}:${ci}`, 'source ' + ci)}<span>${codeLine(c)}</span></li>`).join('')}</ul>` : '',
        web.length ? `<p class="lbl">Whole documents, to look things up</p><ul class="items">${web.map(readLi).join('')}</ul>` : '',
        fur.length ? `<p class="lbl">Links</p><ul class="items">${fur.map(f => `<li><span></span><span><span class="ty">${esc(f[0])}</span>${ext(f[2], esc(f[1]))}${f[3] ? ` <span class="note">— ${esc(f[3])}</span>` : ''}</span></li>`).join('')}</ul>` : '',
      ].join('');
      return `<article class="subt" id="s${j}"><header><b>${String(j + 1).padStart(2, '0')}</b><h3>${esc(x.t)}</h3></header><div class="body">
        ${part(1, 'The question', `<p class="q">${L.q}</p>`)}
        ${part(2, 'Why it matters', `<p>${L.why}</p>`)}
        ${part(3, 'The idea', `${L.idea.map(t => `<p>${t}</p>`).join('')}<pre class="dia" tabindex="0" role="img" aria-label="Diagram: ${esc(x.t)}">${esc(L.dia)}</pre>
          <div class="runbar"><span class="lbl">Try it: a complete program</span><button class="copy" type="button">Copy</button></div><pre class="src" tabindex="0"><code>${esc(L.code)}</code></pre>
          <p class="lbl">It prints</p><pre class="out" tabindex="0">${esc(L.printed)}</pre><p class="tiny">Save it as <code>main.rs</code>, then <code>rustc --edition 2021 main.rs &amp;&amp; ./main</code>. No crates needed.</p>`)}
        ${part(4, 'Build it', `<div class="todo">${tick(`b:${n}:${j}`, 'built: ' + x.t)}<p>${L.build}</p></div><dl class="io"><dt>Input</dt><dd>${L.input}</dd><dt>Expected</dt><dd>${L.output}</dd></dl>${L.hints.map((h, i) => `<details class="hint"><summary>Hint ${i + 1}</summary><p>${h}</p></details>`).join('')}`)}
        ${part(5, 'Compare with the real code', `<p>Open one function: ${ext(L.see.url, `<code>${esc(L.see.fn)}</code>`)} <span class="note">in ${esc(L.see.label)}</span></p><p class="ask">${L.see.ask}</p>`)}
        ${part(6, 'Check yourself', `<ol class="qa">${L.checks.map(([q, a]) => `<li><details><summary>${q}</summary><p>${a}</p></details></li>`).join('')}</ol><label class="todo">${tick(`s:${n}:${j}`, 'answered: ' + x.t)}<span>I could answer all three without looking</span></label>`)}
        ${part(7, 'Go deeper', `<ul class="items">${book.map(readLi).join('')}${L.go.filter(g => !(g.kr && listed.has(g.kr))).map(goLi).join('')}</ul>`)}
        ${extra ? `<details class="more"><summary>Optional: more practice, code and links</summary><div>${extra}</div></details>` : ''}
      </div></article>`;
    }).join('');
    let exHtml = '';
    for (const [tier, label] of TIERS) {
      const list = p.ex.map((e, k) => [e, k]).filter(([e]) => e[0] === tier);
      if (!list.length) continue;
      const done = list.filter(([, k]) => ticks[`x:${n}:${k}`]).length;
      exHtml += `<div class="tierh ${tier}">${label} · ${done}/${list.length}<i></i></div><div class="ex">` + list.map(([e, k]) => `<details class="x ${ticks[`x:${n}:${k}`] ? 'done' : ''}"><summary>${tick(`x:${n}:${k}`, 'exercise ' + (k + 1))}<span class="no">X${String(k + 1).padStart(2, '0')}</span><span class="tt">${e[1]}</span></summary><div class="xb">${e[2]}</div></details>`).join('') + '</div>';
    }
    const spec = p.specimen && p.specimen.type === 'commands' ? `<section class="sec spec"><h2>${esc(p.specimen.title || 'Commands')}</h2>${p.specimen.items.map(([t, c]) => `<p class="lbl">${esc(t)}</p><pre><code>${esc(c)}</code></pre>`).join('')}</section>` : p.specimen && p.specimen.type === 'html' ? `<section class="sec"><h2>${esc(p.specimen.title || '')}</h2>${p.specimen.html}</section>` : '';
    const skim = p.skim && p.skim.length ? `<details class="skim"><summary>+ ${p.skim.length} more to skim</summary><ul>${p.skim.map(k => `<li>${docLine(k)}</li>`).join('')}</ul></details>` : '';
    return `<div class="dossier" style="--c:${s.color}"><a class="back" href="#/">◀ Stack</a>
      <header class="dhead"><div><div class="kick"><span>${esc(s.layer)}</span><span>${p.track === 'rust' ? 'Rust build' : 'Concept'} ${n}</span><span>${p.sub.length} sections</span><span>${p.ex.length} extra exercises</span></div><h1>${esc(p.title)}</h1><p>${p.objective}</p>${pair ? `<div class="pair">${pair}</div>` : ''}</div><div class="big">${pc}%<small>done</small></div></header>
      <div class="grid2"><nav class="outline" aria-label="In this topic"><h2>In this topic</h2><ol>${p.sub.map((x, j) => `<li><a href="#/t/${n}/s${j}">${esc(x.t)}</a></li>`).join('')}</ol><div class="jump">${spec ? `<a href="#/t/${n}/spec">Commands</a>` : ''}<a href="#/t/${n}/ex">More exercises</a><a href="#/t/${n}/check">Checkpoints</a></div></nav>
      <div>${subs}${skim}${spec ? spec.replace('<section class="sec spec">', '<section class="sec spec" id="spec">') : ''}
        <section class="sec" id="ex"><h2>More exercises</h2><p class="lead2">Extra practice for the whole topic. Do the sections above first.</p>${exHtml}</section>
        <section class="sec check" id="check"><h2>Checkpoints</h2><ol>${p.check.map((q, k) => `<li>${tick(`q:${n}:${k}`, 'checkpoint ' + (k + 1))}<span>${q}</span></li>`).join('')}</ol></section>
        <div class="navpn">${prev ? `<a href="#/t/${prev}"><small>◀ previous</small>${prev} · ${esc(byNum[prev].title.replace(/ — .*/, ''))}</a>` : '<span></span>'}${next ? `<a href="#/t/${next}" style="text-align:right"><small>next ▶</small>${next} · ${esc(byNum[next].title.replace(/ — .*/, ''))}</a>` : ''}</div>
      </div></div></div>`;
  }

  // ---------- capstones ----------
  function caps() {
    return `<div class="sheet"><h1>Capstones</h1><p class="lead">${projects.length} cross-layer builds · ${pctKeys(capKeys())}% of milestones done</p><div class="caps">${projects.map(c => `<article class="cap"><div class="hd"><span class="id">${esc(c.id)}</span>${c.src === 'yours' ? '<span class="yours">your idea</span>' : ''}<span class="dif" title="difficulty">${'■'.repeat(c.difficulty || 3)}${'□'.repeat(5 - (c.difficulty || 3))}</span></div>
      <h3>${esc(c.name)}</h3><p>${c.pitch}</p><p class="hard"><b>Hard part:</b> ${c.hard}</p>
      <ul class="items">${c.milestones.map((m, i) => `<li>${tick(`m:${c.id}:${i}`, 'milestone ' + (i + 1))}<span>${m}</span></li>`).join('')}</ul>
      <div class="tp">${(c.phases || []).filter(x => byNum[x]).map(x => `<a href="#/t/${x}">${x}</a>`).join('')}</div>
      ${c.refs && c.refs.length ? `<ul class="refs">${c.refs.map(([t, u]) => `<li>${ext(u, esc(t))}</li>`).join('')}</ul>` : ''}</article>`).join('')}</div></div>`;
  }

  // ---------- sources ----------
  function sources() {
    const groups = {};
    for (const p of phases) for (const f of p.further) (groups[f[0]] ||= []).push([f, p.num]);
    const names = { DOCS: 'Docs & RFCs', SOURCE: 'Source code', REPO: 'Repositories', ISSUE: 'Issues & PRs', COURSE: 'Courses', VIDEO: 'Videos', TALK: 'Talks', HN: 'Hacker News', REDDIT: 'Reddit', X: 'X', BLOG: 'Blogs', POST: 'Posts', PAPER: 'Papers', BOOK: 'Books', FORUM: 'Forums', TOOL: 'Tools' };
    const total = phases.reduce((a, p) => a + p.further.length, 0);
    return `<div class="sheet"><h1>Sources</h1><p class="lead">${Object.keys(docs).length} book sections & specs mapped · ${total} go-deeper links · researched ${esc(meta.researched)}</p>
      <table class="src"><thead><tr><th>Channel</th><th>What was searched</th></tr></thead><tbody>${meta.searched.map(([c, w]) => `<tr><td><b>${esc(c)}</b></td><td>${esc(w)}</td></tr>`).join('')}</tbody></table>
      ${Object.entries(groups).map(([t, l]) => `<div class="fgroup"><h2>${names[t] || t} · ${l.length}</h2><ul>${l.map(([f, n]) => `<li>${ext(f[2], esc(f[1]))} <small>· <a href="#/t/${n}">${n}</a></small></li>`).join('')}</ul></div>`).join('')}</div>`;
  }

  // ---------- save ----------
  function saveSheet() {
    const n = Object.keys(ticks).filter(k => ticks[k]).length;
    return `<div class="sheet"><h1>Save</h1><p class="lead">${n} items ticked · stored in this browser under “${esc(KEY)}”</p>
      <div class="save"><button id="exp">Export progress</button><label>Import progress<input id="imp" type="file" accept="application/json" hidden></label><button id="clr">Clear all</button></div></div>`;
  }
  function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.append(el); setTimeout(() => el.remove(), 1800); }

  // ---------- router ----------
  function render() {
    const h = location.hash.replace(/^#\/?/, '');
    const parts = h.split('/');
    let route = 'stack', body;
    if (parts[0] === 't' && byNum[parts[1]]) { body = dossier(parts[1]); route = 'topic'; }
    else if (parts[0] === 'capstones') { body = caps(); route = 'caps'; }
    else if (parts[0] === 'sources') { body = sources(); route = 'src'; }
    else if (parts[0] === 'save') { body = saveSheet(); route = 'save'; }
    else body = stack();
    app.innerHTML = top(route) + `<main>${body}</main>`;
    document.title = route === 'topic' ? `${parts[1]} · ${byNum[parts[1]].title.replace(/ — .*/, '')} — ${meta.short}` : meta.title;
    const anchor = route === 'topic' && parts[2] && document.getElementById(parts[2]);
    if (anchor) anchor.scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0);
    if (route === 'save') {
      document.getElementById('exp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ key: KEY, ticks }, null, 1)], { type: 'application/json' })); a.download = `${meta.slug}-progress.json`; a.click(); };
      document.getElementById('imp').onchange = async e => { try { const j = JSON.parse(await e.target.files[0].text()); ticks = j.ticks || j; save(); toast('Imported'); render(); } catch { toast('Not a progress file'); } };
      document.getElementById('clr').onclick = () => { if (confirm('Clear all ticks?')) { ticks = {}; save(); render(); } };
    }
  }
  app.addEventListener('change', e => {
    const t = e.target; if (!t.classList || !t.classList.contains('tick')) return;
    if (t.checked) ticks[t.dataset.k] = 1; else delete ticks[t.dataset.k];
    save();
    const d = t.closest('details.x'); if (d) d.classList.toggle('done', t.checked);
    const ov = app.querySelector('.overall'); if (ov) ov.textContent = pctNums(phases.map(p => p.num)) + '%';
    const big = app.querySelector('.dhead .big'); const m = location.hash.match(/#\/t\/(\d\d)/);
    if (big && m) big.innerHTML = pctOf(byNum[m[1]]) + '%<small>done</small>';
  });
  app.addEventListener('click', e => { const s = e.target.closest && e.target.closest('summary'); if (s && e.target.classList.contains('tick')) { e.preventDefault(); const t = e.target, want = !ticks[t.dataset.k]; setTimeout(() => { t.checked = want; t.dispatchEvent(new Event('change', { bubbles: true })); }); } });
  app.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('button.copy'); if (!b) return;
    const pre = b.closest('.part').querySelector('pre.src');
    try { await navigator.clipboard.writeText(pre.textContent); }
    catch { const r = document.createRange(); r.selectNodeContents(pre); const g = getSelection(); g.removeAllRanges(); g.addRange(r); if (!document.execCommand('copy')) { toast('Selected, press Ctrl+C'); return; } }
    b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1500);
  });
  addEventListener('hashchange', render);
  render();
})();
