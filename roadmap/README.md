# Networking, end to end: a Rust mastery roadmap

An interactive roadmap for learning how the existing Internet works, layer by layer, before designing NutNetwork.

- **Concepts (topics 00–23):** every section of Kurose & Ross, *Computer Networking: A Top-Down Approach*, 9th ed., chapters 1–8, cited as printed page + PDF page (`§3.5.3 · p.203 (pdf 227)`). Also covers RFCs, Linux stack internals, epoll/io_uring, eBPF/XDP and QUIC internals.
- **Rust builds (topics 30–48):** each reimplements an existing protocol (HTTP/1.1, HTTP/2 + HPACK, QUIC, DNS, SMTP, BitTorrent, reliable transport, TCP over TUN, congestion control, ping/traceroute, NAT, routing/BGP, SDN, Ethernet/ARP, TLS 1.3, firewall/VPN). Each is judged by interop with real implementations, RFC test vectors, pcap diffs or `tc netem` fault injection.
- **Your own protocols** come last in each topic and in the capstones, once the existing design is understood.

Numbers: 43 topics, 1,007 exercises (drills first), 129 checkpoints, 460 further-reading links, 35 capstones. All 229 book sections are mapped. A coverage audit checked 383 expert concepts.

## Open it

Open `index.html` in a browser. To serve it locally instead, run `node server.mjs` (port 4317). Progress is saved in your browser; use **Save → Export** to back it up.

## Change it

Content lives in `src/data/*.mjs`. Rebuild with `node src/build-stack.mjs`, which validates the data. To re-run the coverage audit: `node audit/run-audit.mjs src/data audit/checklist.txt`.
