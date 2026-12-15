# Learn Networking

An interactive computer networking course: 34 lessons in 9 worlds on a night-time level map, from bits and subnet masks to ARP, routing, TCP, DNS, DHCP, NAT, firewalls and IPv6.

- A simulated **office network** runs in the page: two LANs behind a Linux router, a lab network behind a second router, a DNS server, a web server, a printer, an ISP router and a server "on the Internet". Click any device to open its terminal.
- The packet engine follows the real steps: route lookup with longest prefix match, ARP, switch MAC learning and flooding, TTL and ICMP Time Exceeded, a stateful iptables-style firewall, NAT (masquerade), DNS over UDP 53, DHCP (Discover, Offer, Request, Ack), the TCP handshake, RST for closed ports, and timeouts when traffic is dropped.
- Linux-style commands on every device: `ip addr`, `ip route`, `ip route get`, `ip neigh`, `ping`, `traceroute`, `dig`, `nslookup`, `curl`, `nc -zv`, `ss -tuln`, `dhclient`, `/etc/resolv.conf`, and `iptables` (FORWARD filter rules and nat POSTROUTING) on the router.
- The canvas shows the topology with the path each packet took (and where it failed), the layers of the first frame on the wire, a step-by-step event log tagged L2 / L3 / L4 / L7, and switch MAC tables, ARP caches, routing tables and firewall rules.
- An **address explorer** shows every bit of an IPv4 address and mask; subnetting practice questions can be regenerated with new numbers.
- Break-and-fix labs: a wrong prefix, a missing or wrong gateway, a missing static route, a broken resolver, a missing NAT rule and a firewall that blocks HTTPS.
- XP, levels, streaks and badges; progress is saved in your browser.

Every lesson links to its sources: the IETF RFCs (rfc-editor.org), the IANA registries, IEEE 802.1Q and the Linux iproute2 and iptables manual pages. The office network, its devices and addresses are made up (the "Internet" uses the documentation ranges from RFC 5737 and the reserved `.example` domain). It's a learning tool, not a full network emulator.
