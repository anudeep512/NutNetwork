// Parses src/lessons/NN.md: one lesson per study section, in the seven-part format described in ../README.md.
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { bookDocs, PDF_OFFSET } from './data/docs-book.mjs';

const KEYS = ['Q', 'WHY', 'IDEA', 'DIAGRAM', 'CODE', 'BUILD', 'IN', 'OUT', 'HINT', 'SEE', 'ASK', 'GO'];
const isKey = new RegExp(`^(${KEYS.join('|')}):\\s?(.*)$`);
const load = f => existsSync(new URL(f, import.meta.url)) ? JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')) : {};
const TOC = load('./data/toc.json');            // section titles, copied from the documents themselves
export const outputs = load('./lessons/outputs.json'); // real output of every example

// Source shorthand -> URL at the exact version the function names were checked against.
const crate = (name, ver) => p => `https://docs.rs/crate/${name}/${ver}/source/${p}`;
const gh = (repo, tag) => p => `https://github.com/${repo}/blob/${tag}/${p}`;
export const SRC = {
  linux: ['Linux 6.8', gh('torvalds/linux', 'v6.8')], bird: ['BIRD 2.14', gh('CZ-NIC/bird', 'v2.14')], frr: ['FRR 8.4.4', gh('FRRouting/frr', 'frr-8.4.4')],
  gobgp: ['GoBGP 3.23', gh('osrg/gobgp', 'v3.23.0')], ovs: ['Open vSwitch 3.3', gh('openvswitch/ovs', 'v3.3.0')], redis: ['Redis 7.0.15', gh('redis/redis', '7.0.15')],
  dashjs: ['dash.js 5.3', gh('Dash-Industry-Forum/dash.js', '5694d9dc2c538b3296390c248a4b55506ac2fab6')],
  postfix: ['Postfix 3.8', p => gh('vdukhovni/postfix', 'd0b8ee48c32a5cacd9d91654bb21d2e245ed2766')('postfix/' + p)],
};
for (const c of ['smoltcp-0.14.0', 'quinn-proto-0.11.19', 'quinn-udp-0.6.3', 'h2-0.4.21', 'hyper-1.13.1', 'httparse-1.10.1', 'tokio-1.55.1', 'tokio-util-0.7.20', 'rustls-0.23.49', 'mio-1.2.6', 'quiche-0.30.2', 'h3-0.0.9', 'hickory-proto-0.26.4', 'hickory-recursor-0.25.2', 'hickory-resolver-0.26.4', 'hickory-server-0.26.4', 'boringtun-0.7.1', 'lettre-0.11.27', 'imap-codec-1.0.0', 'crc32fast-1.5.6', 'aya-0.16.0', 'io-uring-0.7.17', 'trippy-core-0.13.0', 'snmp-parser-0.11.0', 'tun-rs-2.8.21', 'ring-0.17.14', 'surge-ping-0.9.1', 'sequoia-openpgp-2.6.0', 'librqbit-9.1.0', 'librqbit-bencode-9.1.0', 'librqbit-peer-protocol-9.1.0', 'rust_ofp-0.2.1', 'smtp-proto-0.2.5', 'cookie_store-0.22.1', 'http-cache-semantics-3.0.0', 'mqttbytes-0.6.0', 'subtle-2.6.1', 'hmac-0.13.0', 'hkdf-0.13.0', 'rustls-webpki-0.103.17', 'etherparse-0.21.2', 'pcap-file-3.0.0', 'hdrhistogram-7.6.0', 'trippy-packet-0.13.0']) {
  const [, name, ver] = c.match(/^(.*)-(\d.*)$/); SRC[name] = [`${name} ${ver}`, crate(name, ver)];
}

export const hashCode = code => createHash('sha256').update(code).digest('hex').slice(0, 12);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = s => esc(s.trim()).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const kr = Object.fromEntries(bookDocs.map(d => [d[0], d]));

export function resolveRef(ref) {
  const [doc, sec] = ref.split('#');
  if (doc === 'kr') {
    const d = kr['kr:' + sec]; if (!d) throw new Error(`no Kurose & Ross section ${sec}`);
    return { ty: 'BOOK', label: d[1], url: null, kr: 'kr:' + sec };
  }
  const t = TOC[doc]; if (!t) throw new Error(`unknown document ${doc}`);
  if (sec && !t.sections[sec]) throw new Error(`${doc} has no section ${sec} in toc.json`);
  if (doc.startsWith('rfc')) return { ty: 'RFC', label: `RFC ${doc.slice(3)}${sec ? ` §${sec}: ${t.sections[sec]}` : `: ${t.title}`}`, url: `https://www.rfc-editor.org/rfc/${doc}.html${sec ? (/^\d/.test(sec) ? `#section-${sec}` : `#appendix-${sec}`) : ''}` };
  const s = t.sections[sec];
  return { ty: t.type || 'BOOK', label: `${t.title}, ${s}`, url: (t.urls || {})[sec] || t.url || null, unverified: !!t.unverified };
}

export function parseLessons(num) {
  const u = new URL(`./lessons/${num}.md`, import.meta.url);
  if (!existsSync(u)) return [];
  const out = []; let cur = null, key = null;
  for (const line of readFileSync(u, 'utf8').split('\n')) {
    if (line.startsWith('## ')) { cur = { t: line.slice(3).trim(), f: [] }; out.push(cur); key = null; continue; }
    if (!cur) continue;
    const m = line.match(isKey);
    if (m) { key = [m[1], m[2] ? [m[2]] : []]; cur.f.push(key); } else if (key) key[1].push(line);
  }
  return out.map(({ t, f }) => {
    const all = k => f.filter(x => x[0] === k).map(x => x[1].join('\n').replace(/^\n+|\s+$/g, ''));
    const one = k => { const a = all(k); if (a.length !== 1 || !a[0]) throw new Error(`${num} "${t}": needs exactly one ${k}`); return a[0]; };
    const cut = (s, sep, n) => { const a = s.split(sep).map(x => x.trim()); if (a.length !== n) throw new Error(`${num} "${t}": bad line "${s.slice(0, 70)}"`); return a; };
    const [src, fn, ask] = cut(one('SEE'), ' | ', 3), i = src.indexOf(':'), S = SRC[src.slice(0, i)];
    if (!S) throw new Error(`${num} "${t}": unknown source ${src}`);
    const checks = all('ASK').map(a => cut(a, ' || ', 2).map(inline)), hints = all('HINT').map(inline);
    if (checks.length !== 3) throw new Error(`${num} "${t}": needs 3 ASK, has ${checks.length}`);
    if (!hints.length) throw new Error(`${num} "${t}": needs a HINT`);
    if (!all('GO').length) throw new Error(`${num} "${t}": needs a GO`);
    return {
      t, q: inline(one('Q')), why: inline(one('WHY')), idea: one('IDEA').split(/\n\s*\n/).map(inline), dia: one('DIAGRAM'), code: one('CODE'),
      build: inline(one('BUILD')), input: inline(one('IN')), output: inline(one('OUT')), hints,
      see: { raw: src, fn, label: `${S[0]} · ${src.slice(i + 1)}`, url: S[1](src.slice(i + 1)), ask: inline(ask) }, checks,
      go: all('GO').map(g => { const [r, get] = cut(g, ' | ', 2); return { ...resolveRef(r), ref: r, get: inline(get) }; }),
    };
  });
}
export { PDF_OFFSET };
