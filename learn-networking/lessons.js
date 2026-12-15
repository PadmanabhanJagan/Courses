/* Learn Networking: lessons. Facts follow the IETF RFCs (rfc-editor.org), the IANA registries, IEEE 802 and the Linux
   iproute2 / iptables manual pages. Each lesson links its sources. */
(function (root) {
  const R = n => [`RFC ${n} · RFC Editor`, `https://www.rfc-editor.org/rfc/rfc${n}`];
  const M = (sec, n) => `https://man7.org/linux/man-pages/man${sec}/${n}.${sec}.html`;
  const SRC = {
    r791: ['RFC 791: Internet Protocol (IPv4)', 'https://www.rfc-editor.org/rfc/rfc791'],
    r1122: ['RFC 1122: Requirements for Internet Hosts', 'https://www.rfc-editor.org/rfc/rfc1122'],
    r1812: ['RFC 1812: Requirements for IP Version 4 Routers', 'https://www.rfc-editor.org/rfc/rfc1812'],
    r4632: ['RFC 4632: Classless Inter-domain Routing (CIDR)', 'https://www.rfc-editor.org/rfc/rfc4632'],
    r950: ['RFC 950: Internet Standard Subnetting Procedure', 'https://www.rfc-editor.org/rfc/rfc950'],
    r1918: ['RFC 1918: Address Allocation for Private Internets', 'https://www.rfc-editor.org/rfc/rfc1918'],
    r3927: ['RFC 3927: IPv4 Link-Local Addresses', 'https://www.rfc-editor.org/rfc/rfc3927'],
    r5737: ['RFC 5737: IPv4 Address Blocks Reserved for Documentation', 'https://www.rfc-editor.org/rfc/rfc5737'],
    special: ['IANA IPv4 Special-Purpose Address Registry', 'https://www.iana.org/assignments/iana-ipv4-special-registry/'],
    r826: ['RFC 826: An Ethernet Address Resolution Protocol (ARP)', 'https://www.rfc-editor.org/rfc/rfc826'],
    ieee8021q: ['IEEE 802.1Q: Bridges and Bridged Networks (VLANs)', 'https://standards.ieee.org/ieee/802.1Q/10323/'],
    ieee802: ['ISO/IEC/IEEE 8802-A (IEEE 802): Overview and Architecture, MAC address structure', 'https://standards.ieee.org/ieee/8802-A/6282/'],
    r3021: ['RFC 3021: Using 31-Bit Prefixes on IPv4 Point-to-Point Links', 'https://www.rfc-editor.org/rfc/rfc3021'],
    r792: ['RFC 792: Internet Control Message Protocol (ICMP)', 'https://www.rfc-editor.org/rfc/rfc792'],
    r9293: ['RFC 9293: Transmission Control Protocol (TCP)', 'https://www.rfc-editor.org/rfc/rfc9293'],
    r768: ['RFC 768: User Datagram Protocol (UDP)', 'https://www.rfc-editor.org/rfc/rfc768'],
    r6335: ['RFC 6335: IANA procedures for port numbers', 'https://www.rfc-editor.org/rfc/rfc6335'],
    ports: ['IANA Service Name and Transport Protocol Port Number Registry', 'https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml'],
    r2131: ['RFC 2131: Dynamic Host Configuration Protocol (DHCP)', 'https://www.rfc-editor.org/rfc/rfc2131'],
    r1034: ['RFC 1034: Domain Names, Concepts and Facilities', 'https://www.rfc-editor.org/rfc/rfc1034'],
    r1035: ['RFC 1035: Domain Names, Implementation and Specification', 'https://www.rfc-editor.org/rfc/rfc1035'],
    r2606: ['RFC 2606: Reserved Top Level DNS Names (.example)', 'https://www.rfc-editor.org/rfc/rfc2606'],
    r9110: ['RFC 9110: HTTP Semantics', 'https://www.rfc-editor.org/rfc/rfc9110'],
    r8446: ['RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3', 'https://www.rfc-editor.org/rfc/rfc8446'],
    r3022: ['RFC 3022: Traditional IP Network Address Translator (NAT)', 'https://www.rfc-editor.org/rfc/rfc3022'],
    r4253: ['RFC 4253: The Secure Shell (SSH) Transport Layer Protocol', 'https://www.rfc-editor.org/rfc/rfc4253'],
    r854: ['RFC 854: Telnet Protocol Specification', 'https://www.rfc-editor.org/rfc/rfc854'],
    r8200: ['RFC 8200: Internet Protocol, Version 6 (IPv6)', 'https://www.rfc-editor.org/rfc/rfc8200'],
    r4291: ['RFC 4291: IP Version 6 Addressing Architecture', 'https://www.rfc-editor.org/rfc/rfc4291'],
    r5952: ['RFC 5952: A Recommendation for IPv6 Address Text Representation', 'https://www.rfc-editor.org/rfc/rfc5952'],
    r3849: ['RFC 3849: IPv6 Address Prefix Reserved for Documentation', 'https://www.rfc-editor.org/rfc/rfc3849'],
    r1180: ['RFC 1180: A TCP/IP Tutorial', 'https://www.rfc-editor.org/rfc/rfc1180'],
    osi: ['ISO/IEC 7498-1: the OSI Basic Reference Model', 'https://www.iso.org/standard/20269.html'],
    ip8: ['ip(8) · Linux manual page', M(8, 'ip')],
    iproute: ['ip-route(8) · Linux manual page', M(8, 'ip-route')],
    ipaddr: ['ip-address(8) · Linux manual page', M(8, 'ip-address')],
    ipneigh: ['ip-neighbour(8) · Linux manual page', M(8, 'ip-neighbour')],
    ping: ['ping(8) · Linux manual page', M(8, 'ping')],
    traceroute: ['traceroute(8) · Linux manual page', M(8, 'traceroute')],
    iptables: ['iptables(8) · Linux manual page', M(8, 'iptables')],
    iptext: ['iptables-extensions(8): conntrack, MASQUERADE', M(8, 'iptables-extensions')],
    ss: ['ss(8) · Linux manual page', M(8, 'ss')],
    resolv: ['resolv.conf(5) · Linux manual page', M(5, 'resolv.conf')],
    dig: ['dig manual · BIND 9 documentation', 'https://bind9.readthedocs.io/en/latest/manpages.html#dig-dns-lookup-utility'],
    curl: ['curl man page · curl.se', 'https://curl.se/docs/manpage.html']
  };
  const CHAPTERS = ['How networks work', 'IPv4 addresses', 'Subnetting', 'Ethernet & switching', 'Routing', 'TCP, UDP & ports', 'Network services', 'NAT & firewalls', 'IPv6 & troubleshooting'];
  const C = (t, b, x = {}) => ({ k: 'concept', t, b, ...x });
  const G = (t, b, x = {}) => ({ k: 'change', t, b, ...x });
  const T = (t, b, goal, hint, sol, chk, x = {}) => ({ k: 'try', t, b, goal, hint, sol: [].concat(sol), chk, ...x });
  const K = (t, b, calc, x = {}) => ({ k: 'try', t, b, goal: 'Work out the answers and press Check. Press New numbers for more practice.', hint: x.hint || 'Use the address explorer on the canvas.', calc, ...x });
  const Q = (t, b, q, opts, ans, why, x = {}) => ({ k: 'try', t, b, goal: 'Answer the question below.', hint: x.hint || 'Read the explanation above again.', tool: { q, opts, ans, why }, ...x });
  const L = (c, t, src, steps) => ({ c, t, src: src.map(k => SRC[k]), steps });
  const p = s => `<p>${s}</p>`;
  /* scenarios: broken networks to fix */
  const BAD_GW = [['pc1', 'ip route del default'], ['pc1', 'ip route add default via 192.168.1.254']];
  const NO_GW = [['pc1', 'ip route del default']];
  const NO_R2ROUTE = [['r1', 'ip route del 10.20.0.0/24']];
  const NO_NAT = [['r1', 'iptables -t nat -D POSTROUTING -o eth2 -j MASQUERADE']];
  const BAD_DNS = [['pc1', 'echo "nameserver 192.168.2.99" > /etc/resolv.conf']];
  const FW443 = [net => { net.N.r1.fw.rules = [{ target: 'ACCEPT', proto: 'all', state: true }, { target: 'ACCEPT', proto: 'tcp', in: 'eth0', dport: 80 }, { target: 'ACCEPT', proto: 'udp', in: 'eth0', dport: 53 }, { target: 'ACCEPT', proto: 'icmp', in: 'eth0' }, { target: 'ACCEPT', proto: 'all', in: 'eth1' }, { target: 'ACCEPT', proto: 'all', in: 'eth3' }]; }];
  const BAD_MASK = [['pc2', 'ip addr flush dev eth0'], ['pc2', 'ip addr add 192.168.1.11/30 dev eth0']];
  const OFFICE_DOWN = [['pc2', 'ip addr flush dev eth0'], ['pc2', 'ip addr add 192.168.1.11/30 dev eth0'], ['pc2', 'echo "nameserver 192.168.1.53" > /etc/resolv.conf']];

  const LESSONS = [
    /* ---------- 1. How networks work ---------- */
    L(0, 'What a network is', ['r1180', 'r1122'], [
      C('Devices and links', p('A <b>network</b> is devices connected so they can exchange data. <b>Hosts</b> (laptops, servers, printers) send and receive it. A <b>switch</b> connects the hosts of one local network (a <b>LAN</b>). A <b>router</b> connects different networks and moves traffic between them; the Internet is a huge collection of networks joined by routers.') + p('The canvas shows a small office: two LANs (192.168.1.0/24 for people, 192.168.2.0/24 for servers), the office router <code>r1</code>, a lab network behind a second router <code>r2</code>, and an ISP router leading to a server on the Internet. Click a device to open its terminal.')),
      T('Say hello', p('Every device here runs a Linux-style shell. <code>ping</code> sends small test packets and reports the replies.'), 'From pc1, ping the web server at 192.168.2.10.', 'ping 192.168.2.10', 'ping 192.168.2.10', { ran: /^ping\b/, has: /bytes from/ }),
      Q('Who connects networks?', '', 'Which device moves packets between two different IP networks, such as 192.168.1.0/24 and 192.168.2.0/24?', ['A switch', 'A router', 'A host', 'A cable'], 1, 'Routers forward packets between networks; switches only connect devices within one local network.')
    ]),
    L(0, 'Layers', ['osi', 'r1122'], [
      C('Each layer has one job', p('Networking is split into <b>layers</b>. The OSI model has seven; the Internet\'s own model (RFC 1122) groups them into four: <b>link</b> (Ethernet, Wi-Fi: moving frames on one network), <b>internet</b> (IP: addresses and routing across networks), <b>transport</b> (TCP and UDP: ports, and for TCP reliable delivery), and <b>application</b> (HTTP, DNS, SSH and so on).') + p('People often name protocols by OSI number: Ethernet is layer 2, IP layer 3, TCP and UDP layer 4, and applications layer 7. The event log on the canvas tags every step with its layer.')),
      Q('Match the layer', '', 'At which layer does a router make its decision about where to send a packet?', ['Layer 2, using MAC addresses', 'Layer 3, using IP addresses', 'Layer 4, using ports', 'Layer 7, using URLs'], 1, 'Routers look at the destination IP address (layer 3) and their routing table.'),
      Q('Where does TCP live?', '', 'Which pair are both transport-layer protocols?', ['IP and ICMP', 'TCP and UDP', 'HTTP and DNS', 'Ethernet and ARP'], 1, 'TCP and UDP sit on top of IP and add port numbers; TCP also adds reliable, ordered delivery.')
    ]),
    L(0, 'Packets and encapsulation', ['r1180', 'r791'], [
      C('Envelopes inside envelopes', p('When an application sends data, each layer wraps it with its own <b>header</b>: TCP or UDP adds ports, IP adds source and destination addresses and a TTL, and Ethernet adds source and destination MAC addresses. This is <b>encapsulation</b>. Each router removes the old Ethernet frame and builds a new one for the next link, while the IP packet inside travels end to end.') + p('After you run a command, the <b>packet</b> card on the canvas shows the layers of the first frame.')),
      T('Look inside a packet', '', 'From pc1, fetch the intranet page with curl http://web.office.lan, then look at the packet card and the event log.', 'curl http://web.office.lan', 'curl http://web.office.lan', { ran: /^curl\b/, has: /Office intranet/ }),
      Q('What changes at each hop?', p('A packet goes from pc1 through r1 to the web server.'), 'What does r1 replace when it forwards the packet?', ['The source and destination IP addresses', 'The Ethernet frame (MAC addresses)', 'The TCP port numbers', 'Nothing at all'], 1, 'Without NAT, the IP addresses stay the same end to end; each link gets a new Ethernet frame with new MAC addresses (and the TTL drops by one).')
    ]),
    /* ---------- 2. IPv4 addresses ---------- */
    L(1, 'Binary for networking', ['r791'], [
      C('32 bits in four octets', p('An IPv4 address is a <b>32-bit</b> number, written as four <b>octets</b> (8 bits each) in decimal: <code>192.168.1.10</code>. Each octet is 0 to 255.') + p('The bits of an octet are worth 128, 64, 32, 16, 8, 4, 2 and 1. So 192 = 128 + 64 = <code>11000000</code>, and 10 = 8 + 2 = <code>00001010</code>. The <b>address explorer</b> on the canvas shows every bit.'), { viz: true }),
      K('Decimal to binary', '', ['toBin', 'toBin']),
      K('Binary to decimal', '', ['toDec', 'toDec'], { seed: 11 })
    ]),
    L(1, 'Prefixes and masks', ['r4632', 'r950'], [
      C('Network part and host part', p('An address is split into a <b>network part</b> and a <b>host part</b>. The <b>prefix length</b> says how many leading bits are the network: in <code>192.168.1.10/24</code> the first 24 bits (192.168.1) name the network and the last 8 bits the host.') + p('The same split written as a <b>subnet mask</b> has 1s for network bits: /24 is <code>255.255.255.0</code>, /16 is <code>255.255.0.0</code>, /26 is <code>255.255.255.192</code>. Writing addresses with a /prefix is <b>CIDR</b> notation (RFC 4632). Drag the slider in the address explorer to see the split move.'), { viz: true }),
      K('Prefix to mask', '', ['mask', 'mask']),
      K('Mask to prefix', '', ['pfx', 'pfx'], { seed: 5 })
    ]),
    L(1, 'Network, broadcast and hosts', ['r950', 'r791', 'r4632', 'r3021'], [
      C('The ends of the range', p('Set every host bit to 0 and you get the <b>network address</b>; set them all to 1 and you get the <b>broadcast address</b>. Neither can be given to a host, so a subnet with <i>h</i> host bits has 2<sup>h</sup> − 2 usable addresses: a /24 has 254, a /26 has 62, and a /30 has 2.') + p('Point-to-point links can use /31, where both addresses are usable (RFC 3021).'), { viz: true }),
      K('Work out a subnet', '', ['netb', 'netb']),
      K('First and last host', '', ['range', 'range'], { seed: 23 })
    ]),
    L(1, 'Special address ranges', ['r1918', 'special', 'r3927', 'r5737'], [
      C('Private, loopback and more', p('Some blocks have special meanings. <b>Private</b> addresses (RFC 1918) are for use inside organisations and are not routed on the Internet: <code>10.0.0.0/8</code>, <code>172.16.0.0/12</code> and <code>192.168.0.0/16</code>.') + p('<code>127.0.0.0/8</code> is <b>loopback</b>, the machine itself. <code>169.254.0.0/16</code> is <b>link-local</b> (RFC 3927): hosts may pick one when no DHCP server answers. <code>192.0.2.0/24</code>, <code>198.51.100.0/24</code> and <code>203.0.113.0/24</code> are reserved for <b>documentation</b> (RFC 5737), which is why this course\'s "Internet" uses them. Everything else unicast is generally <b>public</b>.'), { viz: true }),
      K('Name the kind', '', ['kind', 'kind', 'kind'], { seed: 31 }),
      G('172.32 is not private', p('The private block is 172.16.0.0/12, which runs from 172.16.0.0 to 172.31.255.255. 172.15.x.x and 172.32.x.x are outside it.'))
    ]),
    /* ---------- 3. Subnetting ---------- */
    L(2, 'Same subnet or not?', ['r950', 'r1122'], [
      C('The decision every host makes', p('Before sending, a host compares the destination with its own network: if the network parts match (same subnet), it delivers directly on the LAN; if not, it sends the packet to its <b>default gateway</b>, the router.') + p('Two addresses are on the same subnet when they have the same network address under the same prefix.'), { viz: true }),
      K('Compare two addresses', '', ['same', 'same', 'same']),
      T('A wrong mask in action', p('Someone typed the wrong prefix on pc2: <code>192.168.1.11/30</code>. Its "subnet" is now just 192.168.1.8–11. pc1 (.10) still happens to be inside it, but the printer (.50) is not, and neither is the gateway 192.168.1.1, so pc2 has no way off its tiny subnet.'), 'On pc2, replace the address with 192.168.1.11/24, add the default route via 192.168.1.1, and ping the printer (192.168.1.50).', 'ip addr del 192.168.1.11/30 dev eth0; ip addr add 192.168.1.11/24 dev eth0; ip route add default via 192.168.1.1', ['ip addr del 192.168.1.11/30 dev eth0', 'ip addr add 192.168.1.11/24 dev eth0', 'ip route add default via 192.168.1.1', 'ping -c 2 192.168.1.50'], { reach: [['pc2', '192.168.1.50'], ['pc2', '192.168.2.10']], reachMsg: 'pc2 cannot reach both the printer and the server network yet.' }, { host: 'pc2', mods: BAD_MASK, demo: [['pc2', 'ip addr'], ['pc2', 'ping -c 1 192.168.1.10'], ['pc2', 'ping -c 1 192.168.1.50']] })
    ]),
    L(2, 'Splitting a network', ['r950', 'r4632'], [
      C('Borrow host bits', p('To split a network into equal subnets, move the prefix to the right. Each extra bit doubles the number of subnets and halves their size: a /24 split in 2 gives two /25s of 128 addresses, in 4 gives /26s of 64, in 8 gives /27s of 32.') + p('The subnets start at multiples of their size: the /26s of 10.1.1.0/24 are 10.1.1.0, .64, .128 and .192.'), { viz: true }),
      K('Split it', '', ['split', 'split'])
    ]),
    L(2, 'Sizing a subnet', ['r950'], [
      C('Enough room for the hosts', p('To fit <i>n</i> hosts, find the smallest number of host bits <i>h</i> with 2<sup>h</sup> − 2 ≥ <i>n</i>. The prefix is 32 − <i>h</i>. For 50 hosts: 2<sup>6</sup> − 2 = 62 is enough, so a /26. For 100 hosts: 2<sup>7</sup> − 2 = 126, so a /25. Remember the router needs an address too.'), { viz: true }),
      K('Pick the prefix', '', ['fit', 'fit', 'fit'])
    ]),
    L(2, 'Subnetting practice', ['r950', 'r4632'], [
      K('Mixed practice 1', '', ['netb', 'same'], { seed: 101 }),
      K('Mixed practice 2', '', ['split', 'fit'], { seed: 202 }),
      K('Mixed practice 3', '', ['range', 'mask', 'kind'], { seed: 303 })
    ]),
    /* ---------- 4. Ethernet & switching ---------- */
    L(3, 'MAC addresses', ['ieee802', 'ipaddr'], [
      C('Hardware addresses', p('On Ethernet and Wi-Fi every interface has a 48-bit <b>MAC address</b>, written as six hex bytes like <code>52:54:00:11:25:5b</code>. The first 3 bytes usually identify the manufacturer (an OUI assigned by the IEEE). <code>ff:ff:ff:ff:ff:ff</code> is the broadcast address: every device on the LAN receives it.') + p('MAC addresses only matter on the local link; IP addresses get a packet across networks.'), { demo: [['pc1', 'ip addr']] }),
      T('Find your MAC', '', 'Show pc1\'s interfaces and find its MAC address (link/ether).', 'ip addr', 'ip addr', { ran: /^ip\s+a/, has: /link\/ether/ })
    ]),
    L(3, 'ARP: from IP to MAC', ['r826', 'ipneigh'], [
      C('Who has this address?', p('To send to an IP address on its LAN, a host needs that device\'s MAC. <b>ARP</b> (RFC 826) asks the whole LAN with a broadcast, "who has 192.168.1.1? tell 192.168.1.10", and the owner answers with its MAC. Answers are cached; <code>ip neigh</code> shows the cache.') + p('For destinations on other networks, the host ARPs for its <b>gateway</b>, never for the far destination.')),
      T('Watch ARP fill the cache', p('pc1\'s ARP cache starts empty.'), 'On pc1, check the cache with ip neigh, ping the gateway 192.168.1.1, then check the cache again.', 'ip neigh, ping -c 1 192.168.1.1, ip neigh', ['ip neigh', 'ping -c 1 192.168.1.1', 'ip neigh'], { ran: /^ip\s+n/, has: /192\.168\.1\.1 dev eth0 lladdr/, hasMsg: 'Ping the gateway, then run ip neigh again.' }),
      Q('Remote destinations', '', 'pc1 pings 198.51.100.80 on the Internet. Whose MAC address does it ARP for?', ['198.51.100.80\'s', 'Its default gateway\'s (192.168.1.1)', 'The DNS server\'s', 'Nobody: it uses the broadcast MAC'], 1, 'The destination is not on pc1\'s subnet, so the frame goes to the gateway\'s MAC; the IP destination stays 198.51.100.80.')
    ]),
    L(3, 'How switches learn', ['ieee8021q'], [
      C('A table of MAC addresses', p('A switch learns from the <b>source</b> MAC of every frame it receives: "this MAC lives on that port". When a frame arrives for a MAC it knows, it sends it out of that one port. For an unknown MAC, or a broadcast, it <b>floods</b> the frame out of every other port.') + p('Run some pings and watch the switch tables on the canvas fill up.')),
      T('Teach the switch', '', 'From pc1, ping pc2 (192.168.1.11) and watch sw1\'s MAC table.', 'ping -c 1 192.168.1.11', 'ping -c 1 192.168.1.11', { fn: net => Object.keys(net.N.sw1.macs).length >= 2 ? null : 'sw1 has not learned both MAC addresses yet: ping pc2.' }),
      Q('Flooding', '', 'When does a switch flood a frame out of all its ports?', ['Always', 'When the destination MAC is broadcast or not yet in its table', 'When the TTL reaches 0', 'Only for TCP traffic'], 1, 'Known destinations get one port; unknown and broadcast destinations are flooded.')
    ]),
    L(3, 'VLANs', ['ieee8021q'], [
      C('Several LANs on one switch', p('A <b>VLAN</b> (IEEE 802.1Q) splits one physical switch into separate broadcast domains: ports in VLAN 10 and VLAN 20 cannot talk directly and need a router between them, just like separate switches.') + p('Between switches, a <b>trunk</b> link carries many VLANs by adding a 4-byte 802.1Q tag to each frame. The tag holds a 12-bit VLAN ID, so IDs 1 to 4094 are usable (0 and 4095 are reserved).')),
      Q('Talking across VLANs', '', 'A PC in VLAN 10 wants to reach a server in VLAN 20 on the same switch. What is needed?', ['Nothing: they share the switch', 'A router (or layer-3 switch) between the VLANs', 'A bigger subnet mask', 'A second cable'], 1, 'Each VLAN is its own layer-2 network and usually its own IP subnet, so traffic between them must be routed.'),
      Q('Tag size', '', 'How many bits is the VLAN ID in an 802.1Q tag?', ['8', '12', '16', '32'], 1, '12 bits give 4096 values; 0 and 4095 are reserved, leaving 1–4094.')
    ]),
    /* ---------- 5. Routing ---------- */
    L(4, 'The default gateway', ['r1122', 'iproute'], [
      C('The way out', p('A host only knows its own subnet. Everything else goes to its <b>default gateway</b>: the route <code>default via 192.168.1.1</code> (0.0.0.0/0) in <code>ip route</code>. The gateway must be on the host\'s own subnet.'), { demo: [['pc1', 'ip route']] }),
      T('No way out', p('pc1 has lost its default route, so it cannot reach the server network.'), 'On pc1, add a default route via 192.168.1.1, then ping 192.168.2.10.', 'ip route add default via 192.168.1.1', ['ip route add default via 192.168.1.1', 'ping -c 2 192.168.2.10'], { reach: [['pc1', '192.168.2.10']] }, { mods: NO_GW, demo: [['pc1', 'ip route'], ['pc1', 'ping -c 1 192.168.2.10']] }),
      T('A gateway that is not there', p('Now pc1\'s default route points at 192.168.1.254, but no device has that address: ARP gets no answer, and ping says <i>Destination Host Unreachable</i>.'), 'Replace pc1\'s default route so it uses 192.168.1.1, and check that web.office.lan answers.', 'ip route replace default via 192.168.1.1', ['ip route replace default via 192.168.1.1', 'ping -c 1 web.office.lan'], { reach: [['pc1', 'web.office.lan']] }, { mods: BAD_GW, demo: [['pc1', 'ping -c 1 192.168.2.10']] })
    ]),
    L(4, 'Routing tables', ['r1812', 'r4632', 'iproute'], [
      C('Longest prefix wins', p('A routing table lists destinations and where to send them. When several routes match, the router uses the <b>most specific</b> one, the longest prefix (RFC 1812). A /24 beats a /16, which beats the default route /0.') + p('<code>ip route get ADDRESS</code> asks the kernel which route it would use.'), { demo: [['r1', 'ip route'], ['r1', 'ip route get 10.20.0.5']] }),
      K('Pick the route', '', ['lpm', 'lpm', 'lpm']),
      T('Ask the router', '', 'On r1, ask which route it uses for 198.51.100.80.', 'ip route get 198.51.100.80', 'ip route get 198.51.100.80', { ran: /ip\s+r\S*\s+get\s+198\.51\.100\.80/, has: /via 203\.0\.113\.1/ }, { host: 'r1' })
    ]),
    L(4, 'Static routes', ['iproute', 'r1812'], [
      C('Telling a router about a network', p('Routers know their directly connected networks. To reach networks behind <i>another</i> router you add a <b>static route</b> (or run a routing protocol such as OSPF or BGP, which this course does not cover). r1 reaches the lab network 10.20.0.0/24 via r2 at 10.0.0.2.')),
      T('Rebuild the lab route', p('r1\'s route to the lab network was deleted, so nobody in the office can reach lab1.'), 'On r1, add a route to 10.20.0.0/24 via 10.0.0.2, so pc1 can reach lab1 (10.20.0.5).', 'ip route add 10.20.0.0/24 via 10.0.0.2', 'ip route add 10.20.0.0/24 via 10.0.0.2', { reach: [['pc1', '10.20.0.5']] }, { host: 'r1', mods: NO_R2ROUTE, demo: [['pc1', 'ping -c 1 10.20.0.5']] })
    ]),
    L(4, 'TTL and traceroute', ['r791', 'r792', 'traceroute'], [
      C('Packets have a lifetime', p('Every IP packet carries a <b>TTL</b> (time to live). Each router lowers it by 1, and a router that brings it to 0 drops the packet and sends back an ICMP <i>Time Exceeded</i> message. This stops packets looping forever. Linux sends with TTL 64, so a reply that arrives with ttl=62 crossed two routers.') + p('<code>traceroute</code> uses this on purpose: it sends probes with TTL 1, 2, 3… and lists the router that answers each one, revealing the path.')),
      T('Trace the path to the Internet', '', 'From pc1, trace the route to news.example.', 'traceroute news.example', 'traceroute news.example', { ran: /^traceroute\b/, has: /198\.51\.100\.80 \(/ }),
      Q('Count the routers', p('<code>64 bytes from 10.20.0.5: icmp_seq=1 ttl=62</code>'), 'The sender started at TTL 64. How many routers did the reply cross?', ['0', '1', '2', '62'], 2, '64 − 62 = 2 routers (r2 and r1).')
    ]),
    /* ---------- 6. TCP, UDP & ports ---------- */
    L(5, 'Ports', ['r6335', 'ports', 'ss'], [
      C('Which program gets the data?', p('An IP address finds the machine; a <b>port number</b> (0–65535) finds the program on it. IANA keeps the registry: <b>system ports</b> 0–1023 (for example 22 SSH, 53 DNS, 80 HTTP, 443 HTTPS), <b>user ports</b> 1024–49151, and <b>dynamic</b> ports 49152–65535, which clients use for their own side of a connection.') + p('<code>ss -tuln</code> lists the ports a machine is listening on.'), { demo: [['web', 'ss -tuln']] }),
      T('What is listening?', '', 'On the dns server, list the listening TCP and UDP ports.', 'ss -tuln', 'ss -tuln', { ran: /^ss\b/, has: /udp\s+UNCONN 0\.0\.0\.0:53/ }, { host: 'dns' }),
      Q('Well-known ports', '', 'Which port does HTTPS use by default?', ['21', '22', '80', '443'], 3, 'HTTPS is HTTP over TLS on TCP port 443; plain HTTP is port 80.')
    ]),
    L(5, 'The TCP handshake', ['r9293'], [
      C('SYN, SYN-ACK, ACK', p('<b>TCP</b> gives a reliable, ordered byte stream. Before data flows, the two sides do a <b>three-way handshake</b>: the client sends SYN, the server answers SYN-ACK, and the client confirms with ACK. Then every byte is numbered and acknowledged, and lost segments are sent again. FIN closes a connection politely; RST aborts it.')),
      T('Open a connection', '', 'From pc1, test TCP port 443 on web.office.lan with nc -zv, and read the handshake in the event log.', 'nc -zv web.office.lan 443', 'nc -zv web.office.lan 443', { ran: /^nc\b/, has: /succeeded/ }),
      Q('Handshake order', '', 'What is the correct order of the TCP handshake?', ['ACK, SYN, SYN-ACK', 'SYN, SYN-ACK, ACK', 'SYN, ACK, FIN', 'HELLO, OK, DATA'], 1, 'Client SYN, server SYN-ACK, client ACK (RFC 9293).')
    ]),
    L(5, 'UDP', ['r768', 'r1035'], [
      C('Fast and simple', p('<b>UDP</b> just adds ports and a checksum to IP: no handshake, no retransmission, no ordering. That suits short request–reply exchanges and real-time traffic, where waiting for a lost packet is worse than skipping it. DNS queries, DHCP and many games and voice calls use UDP.')),
      Q('Pick the protocol', '', 'Which statement about UDP is true?', ['It retransmits lost datagrams', 'It needs a three-way handshake first', 'It does not guarantee delivery or order', 'It only works on the LAN'], 2, 'UDP leaves reliability to the application, if it needs it at all.')
    ]),
    L(5, 'Refused or timed out?', ['r9293', 'curl', 'iptables'], [
      C('Two kinds of failure', p('If a host is reachable but nothing listens on the port, it answers with RST and you see <b>Connection refused</b> at once. If a firewall silently drops the packet, nothing comes back and the client waits until it gives up: <b>timed out</b>. The difference tells you where to look.'), { demo: [['pc1', 'nc -zv web.office.lan 3306']] }),
      T('Find a refusal', '', 'From pc1, test TCP port 25 on web.office.lan and see how it fails.', 'nc -zv web.office.lan 25', 'nc -zv web.office.lan 25', { ran: /^nc\b.*\b25\b/, has: /refused/ }),
      Q('Diagnose', p('<code>curl: (28) Failed to connect to shop port 443 after 10000 ms: Timeout was reached</code>'), 'What is the most likely cause?', ['The web server is not running', 'A firewall is dropping the traffic, or the host is unreachable', 'The DNS name is wrong', 'The page does not exist (404)'], 1, 'A refusal would be immediate; a timeout means no answer at all, typically a firewall drop or a routing problem.')
    ]),
    /* ---------- 7. Network services ---------- */
    L(6, 'DHCP', ['r2131'], [
      C('Automatic configuration', p('Typing addresses by hand does not scale. A <b>DHCP</b> server leases addresses (RFC 2131) in four messages, DORA: the client broadcasts <b>Discover</b>, the server sends an <b>Offer</b>, the client broadcasts a <b>Request</b> for it, and the server confirms with an <b>Ack</b>. The lease also gives the mask, default gateway and DNS servers. DHCP runs over UDP ports 67 (server) and 68 (client).')),
      T('Connect the new laptop', p('pc3 was just plugged in and has no address. r1 runs a DHCP server for 192.168.1.0/24.'), 'On pc3, get an address with dhclient eth0, then fetch http://web.office.lan.', 'dhclient eth0', ['dhclient eth0', 'curl http://web.office.lan'], { reach: [['pc3', 'web.office.lan', 'tcp', 80]] }, { host: 'pc3', demo: [['pc3', 'ip addr']] })
    ]),
    L(6, 'DNS', ['r1034', 'r1035', 'dig', 'r2606'], [
      C('Names to addresses', p('People use names; packets need addresses. <b>DNS</b> maps names to records: <b>A</b> records hold IPv4 addresses, <b>AAAA</b> IPv6, <b>MX</b> mail servers, <b>CNAME</b> aliases. A host asks the server listed in <code>/etc/resolv.conf</code>, normally over UDP port 53. <code>dig</code> shows the full answer.') + p('The <code>.example</code> top-level domain is reserved for examples (RFC 2606).'), { demo: [['pc1', 'cat /etc/resolv.conf']] }),
      T('Look up a name', '', 'From pc1, look up the A record of printer.office.lan with dig.', 'dig printer.office.lan', 'dig printer.office.lan', { ran: /^dig\b/, has: /printer\.office\.lan\.\s+\d+\s+IN\s+A\s+192\.168\.1\.50/ }),
      G('Does not exist', p('A name that is not in DNS returns <b>NXDOMAIN</b>, which is different from the server not answering.'), { demo: [['pc1', 'dig wiki.office.lan']] })
    ]),
    L(6, 'When DNS breaks', ['resolv', 'dig'], [
      C('The address works, the name does not', p('A classic symptom: <code>ping 192.168.2.10</code> works but <code>ping web.office.lan</code> says <i>Temporary failure in name resolution</i>. The network is fine; the resolver is not reachable or wrong.')),
      T('Fix the resolver', p('pc1\'s /etc/resolv.conf points at 192.168.2.99, where no DNS server exists. The real one is 192.168.2.53.'), 'Point pc1 at the DNS server 192.168.2.53, then ping web.office.lan.', 'echo "nameserver 192.168.2.53" > /etc/resolv.conf', ['echo "nameserver 192.168.2.53" > /etc/resolv.conf', 'ping -c 1 web.office.lan'], { reach: [['pc1', 'web.office.lan']] }, { mods: BAD_DNS, demo: [['pc1', 'ping -c 1 web.office.lan'], ['pc1', 'ping -c 1 192.168.2.10']] })
    ]),
    L(6, 'HTTP and HTTPS', ['r9110', 'r8446', 'curl'], [
      C('The web\'s protocol', p('<b>HTTP</b> is a request–response protocol: the client sends a method and path (<code>GET /</code>) with headers such as <code>Host</code>; the server answers with a status code (200 OK, 404 Not Found, 500 Internal Server Error) and the content (RFC 9110). <b>HTTPS</b> is HTTP inside <b>TLS</b>, which encrypts the connection and uses the server\'s certificate to prove its identity; TLS 1.3 is RFC 8446.')),
      T('Fetch over HTTPS', '', 'From pc1, fetch https://news.example.', 'curl https://news.example', 'curl https://news.example', { ran: /^curl\b.*https:/, has: /headlines/ }),
      Q('Status codes', '', 'What does HTTP status 404 mean?', ['The server crashed', 'The requested resource was not found', 'You must log in', 'Success'], 1, '4xx codes are client errors; 404 Not Found means the server has nothing at that path.')
    ]),
    /* ---------- 8. NAT & firewalls ---------- */
    L(7, 'NAT', ['r3022', 'r1918', 'iptext'], [
      C('Many private hosts, one public address', p('Private addresses are not routed on the Internet, so the office router rewrites outgoing packets: the source 192.168.1.10 becomes the router\'s public address 203.0.113.2, and replies are translated back. This is <b>NAT</b> (RFC 3022), and on Linux the rule is <code>iptables -t nat -A POSTROUTING -o eth2 -j MASQUERADE</code>.') + p('Watch the NAT events in the log when pc1 visits news.example.'), { demo: [['r1', 'iptables -t nat -L']] }),
      T('Restore Internet access', p('The NAT rule on r1 was deleted. Requests still leave, but the replies are addressed to 192.168.1.10, and the ISP drops them because private addresses are not routed on the Internet.'), 'On r1, add the MASQUERADE rule for eth2 so pc1 can reach news.example.', 'iptables -t nat -A POSTROUTING -o eth2 -j MASQUERADE', 'iptables -t nat -A POSTROUTING -o eth2 -j MASQUERADE', { reach: [['pc1', 'news.example']] }, { host: 'r1', mods: NO_NAT, demo: [['pc1', 'ping -c 1 news.example']] })
    ]),
    L(7, 'Firewalls', ['iptables', 'iptext'], [
      C('Rules, in order', p('A firewall decides which packets pass. In Linux iptables, packets routed <i>through</i> a router meet the <b>FORWARD</b> chain. Rules are checked top to bottom and the <b>first match wins</b>; if nothing matches, the chain\'s <b>policy</b> applies. r1\'s policy is DROP, so anything not explicitly allowed is blocked.') + p('Rule 1 is <b>stateful</b>: <code>ctstate RELATED,ESTABLISHED</code> lets replies to allowed connections back in.'), { host: 'r1', demo: [['r1', 'iptables -L --line-numbers']] }),
      T('Allow HTTPS', p('The office only allows web traffic on port 80 from the LAN, so HTTPS to the server times out.'), 'On r1, add a FORWARD rule accepting TCP port 443 from interface eth0, so pc1 can open https://web.office.lan.', 'iptables -A FORWARD -i eth0 -p tcp --dport 443 -j ACCEPT', 'iptables -A FORWARD -i eth0 -p tcp --dport 443 -j ACCEPT', { reach: [['pc1', 'web.office.lan', 'tcp', 443]] }, { host: 'r1', mods: FW443, demo: [['r1', 'iptables -L --line-numbers'], ['pc1', 'curl https://web.office.lan']] }),
      Q('First match wins', p('<code>1 DROP tcp -- eth0 * anywhere anywhere tcp dpt:22</code><br><code>2 ACCEPT all -- eth0 * anywhere anywhere</code>'), 'An SSH connection (TCP 22) arrives on eth0. What happens?', ['Accepted by rule 2', 'Dropped by rule 1', 'Both rules apply', 'The policy decides'], 1, 'Rule 1 matches first, so the packet is dropped and rule 2 is never consulted.')
    ]),
    L(7, 'Secure protocols', ['r4253', 'r854', 'r8446'], [
      C('Encrypt what crosses the network', p('Old protocols such as Telnet (port 23), FTP (21) and plain HTTP send everything, passwords included, as readable text. Their replacements encrypt: <b>SSH</b> (port 22) for remote shells and file copies, and <b>TLS</b> for HTTPS and secure mail. A firewall that only allows what is needed, plus encrypted protocols, is the baseline.')),
      Q('Replace Telnet', '', 'Which protocol should replace Telnet for remote administration?', ['FTP', 'SSH', 'HTTP', 'DNS'], 1, 'SSH gives an encrypted, authenticated remote shell (RFC 4253).')
    ]),
    /* ---------- 9. IPv6 & troubleshooting ---------- */
    L(8, 'IPv6 addresses', ['r8200', 'r4291', 'r5952', 'r3849'], [
      C('128 bits', p('IPv4 has about 4.3 billion addresses, not enough for today\'s Internet. <b>IPv6</b> (RFC 8200) uses 128-bit addresses written as eight groups of four hex digits: <code>2001:0db8:0000:0000:0000:ff00:0042:8329</code>.') + p('Shortening rules (RFC 5952): drop leading zeros in each group, and replace the longest run of all-zero groups with <code>::</code> once: <code>2001:db8::ff00:42:8329</code>. <code>::1</code> is loopback, <code>fe80::/10</code> is link-local, and <code>2001:db8::/32</code> is for documentation. A LAN subnet is normally a <b>/64</b>.')),
      K('Compress', '', ['v6c', 'v6c']),
      K('Expand', '', ['v6e', 'v6e'], { seed: 17 }),
      Q('Loopback', '', 'What is the IPv6 loopback address?', ['fe80::1', '::1', '127.0.0.1', '2001:db8::1'], 1, '::1 is the IPv6 loopback, like 127.0.0.1 in IPv4 (RFC 4291).')
    ]),
    L(8, 'A troubleshooting method', ['ping', 'iproute', 'r1122'], [
      C('Work up the layers', p('When "the network is down", test in order and stop at the first failure: <b>1.</b> does the interface have the right address? (<code>ip addr</code>) <b>2.</b> is there a default route? (<code>ip route</code>) <b>3.</b> can you ping the gateway? <b>4.</b> can you ping a remote IP address? <b>5.</b> does the name resolve? (<code>dig</code>) <b>6.</b> does the service port answer? (<code>nc</code>, <code>curl</code>).')),
      Q('Where is the fault?', p('ip addr looks right, ping 192.168.1.1 works, ping 192.168.2.10 works, but <code>ping web.office.lan</code> fails with "Temporary failure in name resolution".'), 'Which layer is broken?', ['The cable', 'The default gateway', 'DNS resolution', 'The web server\'s port 80'], 2, 'Everything up to IP works; only turning the name into an address fails.')
    ]),
    L(8, 'Fix it: the broken desk', ['ipaddr', 'iproute', 'resolv'], [
      T('Everything is wrong', p('pc2\'s user says "nothing works". Its address has the wrong prefix, it has no default route, and its DNS server is wrong. Use the method from the previous lesson.'), 'Make pc2 able to fetch http://web.office.lan: correct prefix /24, default route via 192.168.1.1, DNS 192.168.2.53.', 'ip addr del 192.168.1.11/30 dev eth0; ip addr add 192.168.1.11/24 dev eth0; ip route add default via 192.168.1.1; echo "nameserver 192.168.2.53" > /etc/resolv.conf', ['ip addr del 192.168.1.11/30 dev eth0', 'ip addr add 192.168.1.11/24 dev eth0', 'ip route add default via 192.168.1.1', 'echo "nameserver 192.168.2.53" > /etc/resolv.conf', 'curl http://web.office.lan'], { reach: [['pc2', 'web.office.lan', 'tcp', 80]] }, { host: 'pc2', mods: OFFICE_DOWN })
    ]),
    L(8, 'Fix it: no Internet', ['r3022', 'iptables', 'resolv'], [
      T('Two faults at once', p('pc1 cannot open https://news.example. Two things are wrong: one on pc1 and one on r1. Use ping, dig and traceroute to find them.'), 'Make https://news.example work from pc1.', 'pc1\'s resolver is wrong (it should be 192.168.2.53), and r1 is missing its NAT rule on eth2.', ['echo "nameserver 192.168.2.53" > /etc/resolv.conf', 'r1> iptables -t nat -A POSTROUTING -o eth2 -j MASQUERADE', 'curl https://news.example'], { reach: [['pc1', 'news.example', 'tcp', 443]] }, { mods: [...BAD_DNS, ...NO_NAT] })
    ])
  ];
  const API = { CHAPTERS, LESSONS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.COURSE = API;
})(this);
