# Networking, end to end: a Rust mastery roadmap

An interactive roadmap for learning how the existing Internet works, layer by layer, before designing NutNetwork.

- **Concepts (topics 00–23):** every section of Kurose & Ross, *Computer Networking: A Top-Down Approach*, 9th ed., chapters 1–8, cited as printed page + PDF page (`§3.5.3 · p.203 (pdf 227)`). Also covers RFCs, Linux stack internals, epoll/io_uring, eBPF/XDP and QUIC internals.
- **Rust builds (topics 30–48):** each reimplements an existing protocol (HTTP/1.1, HTTP/2 + HPACK, QUIC, DNS, SMTP, BitTorrent, reliable transport, TCP over TUN, congestion control, ping/traceroute, NAT, routing/BGP, SDN, Ethernet/ARP, TLS 1.3, firewall/VPN). Each is judged by interop with real implementations, RFC test vectors, pcap diffs or `tc netem` fault injection.
- **Your own protocols** come last in each topic and in the capstones, once the existing design is understood.

## How a study section works

Every one of the 201 study sections has the same seven parts, in this order:

1. **The question** it answers.
2. **Why it matters.**
3. **The idea**, explained on the page with a diagram and a small complete Rust program and its output.
4. **Build it**: a task with its input, expected output and hints.
5. **Compare with the real code**: one function and one question.
6. **Check yourself**: three questions with hidden answers.
7. **Go deeper**: exact chapters and sections, and what to get from each.

Extra links, source files and the older exercises are still there, but optional.

Numbers: 43 topics, 201 study sections, 1,007 extra exercises (drills first), 129 checkpoints, 460 further-reading links, 35 capstones. All 229 book sections are mapped. A coverage audit checked 383 expert concepts.

## Open it

Open `index.html` in a browser. To serve it locally instead, run `node server.mjs` (port 4317). Progress is saved in your browser; use **Save → Export** to back it up.

## Change it

- `src/lessons/NN.md` holds the seven-part text of topic NN. One `## Title` per section, in the same order and with the same titles as `sub[]` in `src/data/`. Each has `Q:`, `WHY:`, `IDEA:`, `DIAGRAM:`, `CODE:`, `BUILD:`, `IN:`, `OUT:`, one or more `HINT:`, `SEE: source:path | function | question`, three `ASK: question || answer`, and one or more `GO: rfc9000#12.3 | what to get from it`.
- `src/data/*.mjs` holds topics, exercises, checkpoints and links. `src/data/toc.json` holds the section titles a `GO:` line may cite. Add the title there when you cite a new section.
- After changing an example, run `node audit/check-lessons.mjs --write NN` (needs `rustc`). It compiles and runs the example and records its output.
- Rebuild with `node src/build-stack.mjs`. It fails if a section has no lesson, a reference is unknown or an example's output is out of date.

Checks: `node audit/check-lessons.mjs` for all examples, `node audit/run-audit.mjs src/data audit/checklist.txt` for concept coverage.

## What the references were checked against

- Kurose & Ross: the section list already in this repo. RFC sections: the headings of the RFC texts (archive of January 2023, so newer RFCs such as 9438 are not cited by section).
- *The Rust Programming Language*: its official text. *The Linux Programming Interface* and *TCP/IP Illustrated*: chapter numbers could not be checked and are marked so on the page.
- Functions under "Compare with the real code" exist in the linked version. Open vSwitch was checked in 3.3.9, while the link shows 3.3.0. Postfix was checked in 3.8.6, and the link shows a mirror commit.
