// Networking roadmap: Kurose & Ross 9th ed. as the spine, two tracks (Concepts 00–23, Rust builds 30–48).
// Topic modules g1–g8 were researched 2026-12-24; gaps.mjs holds coverage-audit additions (append-only).
import { existsSync } from 'node:fs';
import { bookDocs } from './docs-book.mjs';
import { projects } from './projects.mjs';

const load = async f => { const u = new URL(f, import.meta.url); return existsSync(u) ? import(u.href) : {}; };
const mods = [];
for (const g of ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8']) mods.push(await load(`./${g}.mjs`));
const phases = mods.flatMap(m => m.phases || []).sort((a, b) => +a.num - +b.num);

// append-only gap fills from the coverage audit: { '10': { pts: {subIndex: [...]}, sub: [...], read, code, further, ex, check } }
const { gaps = {} } = await load('./gaps.mjs');
for (const p of phases) {
  const g = gaps[p.num]; if (!g) continue;
  const base = { r: p.read.length, c: p.code.length, f: p.further.length };
  for (const k of ['read', 'code', 'further', 'ex', 'check']) if (g[k]) p[k].push(...g[k]);
  if (g.ex) p.exAppended = true;
  for (const [i, extra] of Object.entries(g.pts || {})) p.sub[+i].pts.push(...extra);
  for (const s of g.sub || []) p.sub.push({ ...s, r: (s.r || []).map(i => i + base.r), c: (s.c || []).map(i => i + base.c), f: (s.f || []).map(i => i + base.f) });
}

// every URL in a read list that is not a book section becomes a doc of that topic
const seen = new Set(bookDocs.map(d => d[0]));
const specDocs = [];
for (const p of phases) for (const [k, note] of p.read) if (/^https?:/.test(k) && !seen.has(k)) { seen.add(k); specDocs.push([k, (note || k).replace(/ — .*/, ''), p.num]); }
const have = new Set(phases.map(p => p.num));
const docs = [...bookDocs.filter(d => have.has(d[2])), ...specDocs];

const sectors = [
  { id: 'found', name: 'Foundations', layer: 'The Internet', pdu: 'bits → packets', color: '#3D4A5C', kind: 'orbit', role: 'What the Internet is, how delay and loss arise, how layers stack.', phases: ['00', '01', '30'] },
  { id: 'app', name: 'Application', layer: 'L7 · Application', pdu: 'message', color: '#7B3FE4', kind: 'core', motif: 'spokes', role: 'Sockets, HTTP/1.1–3, QUIC, DNS, mail, streaming and P2P.', phases: ['02', '03', '04', '05', '06', '07', '31', '32', '33', '34', '35', '36', '37'] },
  { id: 'transport', name: 'Transport', layer: 'L4 · Transport', pdu: 'segment', color: '#2563EB', kind: 'core', motif: 'tokens', role: 'Multiplexing, UDP, reliable transfer, TCP and congestion control.', phases: ['08', '09', '10', '11', '38', '39', '40'] },
  { id: 'netdata', name: 'Network · data plane', layer: 'L3 · Network (data)', pdu: 'datagram', color: '#0E9F6E', kind: 'core', motif: 'grid', role: 'Routers, IPv4/IPv6, NAT, generalized forwarding and SDN.', phases: ['12', '13', '14', '41', '42', '44'] },
  { id: 'netctrl', name: 'Network · control plane', layer: 'L3 · Network (control)', pdu: 'routes', color: '#0F766E', kind: 'core', motif: 'tree', role: 'Link state, distance vector, OSPF, BGP, ICMP and management.', phases: ['15', '16', '17', '43'] },
  { id: 'link', name: 'Link & wireless', layer: 'L2 · Link (must-know)', pdu: 'frame', color: '#D98E04', kind: 'core', motif: 'rings', role: 'Ethernet, ARP, switches, VLANs, Wi-Fi and cellular at a software level.', phases: ['18', '19', '45'] },
  { id: 'sec', name: 'Security', layer: 'Across every layer', pdu: 'ciphertext', color: '#DC2626', kind: 'orbit', role: 'Crypto, TLS 1.3, IPsec/VPNs, firewalls and IDS.', phases: ['20', '21', '22', '46', '47'] },
  { id: 'sys', name: 'Systems & kernel', layer: 'Below the socket', pdu: 'sk_buff', color: '#EA580C', kind: 'orbit', role: 'The Linux stack, epoll/io_uring, eBPF/XDP and kernel bypass.', phases: ['23', '48'] },
].map(s => ({ ...s, phases: s.phases.filter(n => have.has(n)) }));

const canon = s => {
  const k = String(s).toLowerCase();
  if (/youtube|video|talk/.test(k)) return 'YouTube & talks';
  if (/hacker|\bhn\b/.test(k)) return 'Hacker News';
  if (/reddit/.test(k)) return 'Reddit';
  if (/^x\b|twitter|\bx\.com/.test(k)) return 'X';
  if (/course|universit|cs144|lecture/.test(k)) return 'University courses';
  if (/paper|arxiv|usenix|sigcomm/.test(k)) return 'Papers';
  if (/issue|\bprs?\b|pull/.test(k)) return 'GitHub issues & PRs';
  if (/github|source|repo|code/.test(k)) return 'Source & GitHub';
  if (/rfc|spec|ietf|official|docs/.test(k)) return 'RFCs & official docs';
  if (/blog|practitioner/.test(k)) return 'Blogs';
  if (/book/.test(k)) return 'Books';
  if (/forum|mailing|lwn/.test(k)) return 'Forums & LWN';
  return s;
};
const searchedMap = new Map();
for (const m of mods) for (const [ch, what] of m.searched || []) { const c = canon(ch); searchedMap.set(c, [...(searchedMap.get(c) || []), what]); }
const searched = [...searchedMap].map(([c, w]) => [c, w.join('; ')]);

export default {
  meta: {
    title: 'Networking, end to end — a Rust mastery roadmap',
    short: 'NETSTACK',
    sub: 'Kurose & Ross 9e · Concepts + Rust builds',
    slug: 'networking-roadmap',
    storageKey: 'networking-roadmap:v1',
    axis: ['', ''],
    book: 'Kurose & Ross, Computer Networking: A Top-Down Approach, 9th ed. PDF page = printed page + 24.',
    searched,
    researched: '2026-12-24',
  },
  sectors, phases, docs, projects,
};
