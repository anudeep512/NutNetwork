// Capstones: the learner's own ideas first (word for word), then the research agents' capIdeas from g1–g8.
// Refs for the learner's ideas reuse prior art the agents verified for the closest capIdea.
import { existsSync } from 'node:fs';
const ideas = [];
for (const g of ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8']) {
  const u = new URL(`./${g}.mjs`, import.meta.url);
  if (existsSync(u)) ideas.push(...((await import(u.href)).capIdeas || []));
}
const refsOf = (...names) => ideas.filter(c => names.includes(c.name)).flatMap(c => c.refs || []);

const yours = [
  { name: 'Define a new transport protocol', src: 'yours', difficulty: 5, phases: ['08', '09', '10', '11', '38', '39', '40'],
    pitch: 'Your own transport protocol for NutNetwork, designed only after TCP, QUIC and SCTP have been reproduced faithfully: reliability, flow control, congestion control and connection setup of your own choosing.',
    hard: 'Every design choice must be argued against what TCP/QUIC already do, and proven under loss, reordering and delay rather than asserted.',
    milestones: ['Written spec (header, state machine, timers) with a section per existing protocol you borrowed from or rejected', 'Reference implementation over UDP with stop-and-wait → windowed reliability', 'Congestion control plugged in (Reno first, then your own), fair against Linux CUBIC on a shared bottleneck', 'Second independent implementation interoperates; netem loss/reorder/delay matrix and a fuzzer pass'],
    refs: refsOf('Own transport with two implementations', 'File sync over a hostile WAN') },
  { name: 'Define a new application-layer protocol', src: 'yours', difficulty: 4, phases: ['02', '03', '04', '05', '06', '37'],
    pitch: 'Your own application protocol for NutNetwork, after studying how HTTP, SMTP, DNS, RESP and MQTT solve framing, versioning and errors.',
    hard: 'Framing, extensibility and error handling have to survive a second implementation written from the spec alone.',
    milestones: ['Spec with framing, versioning, error model and a comparison table against HTTP/1.1, RESP and MQTT', 'Server and client in Rust on tokio with a codec and property tests', 'Wireshark dissector (Lua) and a captured session that decodes cleanly', 'Independent second implementation interoperates; cargo-fuzz finds no panics'],
    refs: refsOf('Redis-compatible proxy over QUIC', 'Smuggling-proof edge cache') },
  { name: 'Do such a task for every layer, so I become a goat at networking', src: 'yours', difficulty: 5, phases: ['37', '40', '42', '43', '45', '46', '47'],
    pitch: 'NutNetwork end to end: your own protocol at the application, transport, network (addressing + routing) and link layers, each designed after the existing layer is understood and rebuilt.',
    hard: 'Each layer must encapsulate cleanly in the one below and still carry a real application across a multi-hop emulated topology with faults.',
    milestones: ['Layer-by-layer spec: for each layer, what the existing Internet protocol does and what NutNetwork changes', 'Link + network layers over TAP/TUN with your addressing and a routing protocol across namespaces', 'Your transport and application protocol running over them; a file transfer and a chat work end to end', 'Fault-injected topology (netem, link flaps, partitions) with measurements against the TCP/IP equivalent'],
    refs: refsOf('Userspace router on TAP with OSPF-lite', 'Encrypted overlay router') },
];

const pad = n => String(n).padStart(2, '0');
export const projects = [...yours, ...ideas.map(c => ({ ...c, src: 'new' }))].map((c, i) => ({ id: 'C' + pad(i + 1), ...c }));
