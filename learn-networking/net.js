/* Learn Networking: a small network simulator for teaching.
   IPv4 maths, an office network of hosts, switches and Linux routers, and a packet engine that follows the real steps:
   route lookup (longest prefix match), ARP, switch MAC learning, TTL, a stateful iptables-style firewall, NAT (masquerade),
   DNS over UDP 53, DHCP (DISCOVER, OFFER, REQUEST, ACK), TCP handshakes, RST for closed ports and ICMP errors.
   Each host has a shell with iproute2-style commands (ip addr, ip route, ip neigh), ping, traceroute, dig, curl, nc, ss and iptables. */
(function (root) {
  'use strict';
  /* ---------- IPv4 maths ---------- */
  const IP = {
    ok: s => /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.test(String(s).trim()) && String(s).trim().split('.').every(o => +o <= 255 && String(+o) === o),
    n: s => String(s).trim().split('.').reduce((a, o) => a * 256 + +o, 0),
    s: n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255].join('.'),
    mask: p => p === 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0,
    maskS: p => IP.s(IP.mask(p)),
    pfxOf: maskS => { const m = IP.n(maskS); let p = 0; while (p < 32 && (m & (1 << (31 - p))) !== 0) p++; return IP.mask(p) === m >>> 0 ? p : null; },
    net: (ip, p) => (IP.n(ip) & IP.mask(p)) >>> 0,
    netS: (ip, p) => IP.s(IP.net(ip, p)),
    bcast: (ip, p) => (IP.net(ip, p) | (~IP.mask(p) >>> 0)) >>> 0,
    bcastS: (ip, p) => IP.s(IP.bcast(ip, p)),
    hosts: p => p >= 31 ? (p === 31 ? 2 : 1) : 2 ** (32 - p) - 2,
    first: (ip, p) => IP.s(p >= 31 ? IP.net(ip, p) : IP.net(ip, p) + 1),
    last: (ip, p) => IP.s(p >= 31 ? IP.bcast(ip, p) : IP.bcast(ip, p) - 1),
    inNet: (ip, net, p) => IP.net(ip, p) === IP.net(net, p),
    bin: n => (n >>> 0).toString(2).padStart(32, '0').replace(/(.{8})(?!$)/g, '$1.'),
    octBin: o => (+o).toString(2).padStart(8, '0'),
    wild: p => IP.s(~IP.mask(p) >>> 0),
    kind(ip) {
      const R = [['127.0.0.0', 8, 'loopback', 'RFC 1122'], ['10.0.0.0', 8, 'private', 'RFC 1918'], ['172.16.0.0', 12, 'private', 'RFC 1918'], ['192.168.0.0', 16, 'private', 'RFC 1918'], ['169.254.0.0', 16, 'link-local', 'RFC 3927'], ['100.64.0.0', 10, 'shared (carrier-grade NAT)', 'RFC 6598'], ['192.0.2.0', 24, 'documentation', 'RFC 5737'], ['198.51.100.0', 24, 'documentation', 'RFC 5737'], ['203.0.113.0', 24, 'documentation', 'RFC 5737'], ['224.0.0.0', 4, 'multicast', 'RFC 5771'], ['0.0.0.0', 8, '"this network"', 'RFC 791'], ['255.255.255.255', 32, 'limited broadcast', 'RFC 919']];
      for (const [n, p, k, r] of R) if (IP.inNet(ip, n, p)) return { kind: k, rfc: r, block: `${n}/${p}` };
      return { kind: 'public', rfc: '', block: '' };
    },
    priv: ip => ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'].some(b => IP.inNet(ip, b.split('/')[0], +b.split('/')[1]))
  };
  /* ---------- IPv6 text forms (RFC 4291, RFC 5952) ---------- */
  const V6 = {
    expand(a) {
      a = a.trim().toLowerCase(); const [h, t] = a.includes('::') ? a.split('::') : [a, null];
      const hs = h ? h.split(':') : [], ts = t ? t.split(':') : [];
      const groups = t === null ? hs : [...hs, ...Array(8 - hs.length - ts.length).fill('0'), ...ts];
      return groups.map(g => g.padStart(4, '0')).join(':');
    },
    compress(a) {
      const gs = V6.expand(a).split(':').map(g => g.replace(/^0+(?=.)/, ''));
      let best = [-1, 0], cur = [-1, 0];
      gs.forEach((g, i) => { if (g === '0') { if (cur[0] < 0) cur = [i, 0]; cur[1]++; if (cur[1] > best[1]) best = cur.slice(); } else cur = [-1, 0]; });
      if (best[1] < 2) return gs.join(':');
      const l = gs.slice(0, best[0]).join(':'), r = gs.slice(best[0] + best[1]).join(':');
      return l + '::' + r;
    },
    valid: a => { try { const e = V6.expand(a); return /^([0-9a-f]{4}:){7}[0-9a-f]{4}$/.test(e) && (a.match(/::/g) || []).length <= 1; } catch (e) { return false; } }
  };

  /* ---------- the office network ---------- */
  let macSeq = 0;
  const mac = () => { macSeq++; return `52:54:00:${(0x10 + macSeq).toString(16).padStart(2, '0')}:${(macSeq * 37 % 256).toString(16).padStart(2, '0')}:${(macSeq * 91 % 256).toString(16).padStart(2, '0')}`; };
  function defaultNet() {
    macSeq = 0;
    const H = (name, kind, ip, pfx, seg, gw, x, y, extra = {}) => ({ name, kind, x, y, ifs: [{ name: 'eth0', mac: mac(), ip, pfx, seg }], routes: gw ? [{ dst: '0.0.0.0', pfx: 0, via: gw }] : [], dns: extra.dns === undefined ? '192.168.2.53' : extra.dns, listen: extra.listen || { tcp: [], udp: [] }, arp: {}, ...extra });
    const N = {
      pc1: H('pc1', 'host', '192.168.1.10', 24, 'lan1', '192.168.1.1', 60, 120, { label: 'laptop' }),
      pc2: H('pc2', 'host', '192.168.1.11', 24, 'lan1', '192.168.1.1', 60, 230, { label: 'desktop' }),
      pc3: H('pc3', 'host', null, null, 'lan1', null, 60, 340, { label: 'new laptop', dns: null }),
      printer: H('printer', 'host', '192.168.1.50', 24, 'lan1', '192.168.1.1', 190, 400, { label: 'printer', listen: { tcp: [9100], udp: [] } }),
      sw1: { name: 'sw1', kind: 'switch', seg: 'lan1', x: 200, y: 230, macs: {} },
      r1: { name: 'r1', kind: 'router', x: 380, y: 230, label: 'office router', forward: true, ifs: [
        { name: 'eth0', mac: mac(), ip: '192.168.1.1', pfx: 24, seg: 'lan1' },
        { name: 'eth1', mac: mac(), ip: '192.168.2.1', pfx: 24, seg: 'lan2' },
        { name: 'eth2', mac: mac(), ip: '203.0.113.2', pfx: 30, seg: 'wan' },
        { name: 'eth3', mac: mac(), ip: '10.0.0.1', pfx: 30, seg: 'transit' }],
        routes: [{ dst: '0.0.0.0', pfx: 0, via: '203.0.113.1' }, { dst: '10.20.0.0', pfx: 24, via: '10.0.0.2' }], arp: {}, dns: '192.168.2.53', listen: { tcp: [22], udp: [67] },
        fw: { policy: 'DROP', rules: [{ target: 'ACCEPT', proto: 'all', state: true }, { target: 'ACCEPT', proto: 'all', in: 'eth0' }, { target: 'ACCEPT', proto: 'all', in: 'eth1' }, { target: 'ACCEPT', proto: 'all', in: 'eth3' }] },
        nat: [{ out: 'eth2' }], natMap: {},
        dhcp: { seg: 'lan1', from: '192.168.1.100', to: '192.168.1.199', pfx: 24, gw: '192.168.1.1', dns: '192.168.2.53', lease: 86400, leases: {} } },
      sw2: { name: 'sw2', kind: 'switch', seg: 'lan2', x: 530, y: 330, macs: {} },
      web: H('web', 'host', '192.168.2.10', 24, 'lan2', '192.168.2.1', 470, 430, { label: 'web server', listen: { tcp: [22, 80, 443], udp: [] }, http: '<h1>Office intranet</h1>' }),
      dns: H('dns', 'host', '192.168.2.53', 24, 'lan2', '192.168.2.1', 610, 430, { label: 'DNS server', listen: { tcp: [53], udp: [53] }, zone: { 'web.office.lan': '192.168.2.10', 'dns.office.lan': '192.168.2.53', 'printer.office.lan': '192.168.1.50', 'lab1.office.lan': '10.20.0.5', 'news.example': '198.51.100.80' } }),
      isp: { name: 'isp', kind: 'router', x: 560, y: 120, label: 'ISP router', forward: true, ifs: [
        { name: 'eth0', mac: mac(), ip: '203.0.113.1', pfx: 30, seg: 'wan' },
        { name: 'eth1', mac: mac(), ip: '198.51.100.1', pfx: 24, seg: 'inet' }], routes: [], arp: {}, listen: { tcp: [], udp: [] } },
      news: H('news', 'host', '198.51.100.80', 24, 'inet', '198.51.100.1', 720, 60, { label: 'news.example (internet)', listen: { tcp: [80, 443], udp: [] }, http: '<h1>news.example: today\'s headlines</h1>' }),
      r2: { name: 'r2', kind: 'router', x: 330, y: 380, label: 'lab router', forward: true, ifs: [
        { name: 'eth0', mac: mac(), ip: '10.0.0.2', pfx: 30, seg: 'transit' },
        { name: 'eth1', mac: mac(), ip: '10.20.0.1', pfx: 24, seg: 'lab' }], routes: [{ dst: '0.0.0.0', pfx: 0, via: '10.0.0.1' }], arp: {}, listen: { tcp: [], udp: [] } },
      lab1: H('lab1', 'host', '10.20.0.5', 24, 'lab', '10.20.0.1', 320, 470, { label: 'lab PC', listen: { tcp: [22], udp: [] } })
    };
    for (const n of Object.values(N)) if (n.ifs) n.ifs.forEach(f => { f.up = true; });
    return N;
  }

  class Err extends Error { constructor(m, code = 1) { super(m); this.code = code; } }

  class Net {
    constructor(mods) { this.N = defaultNet(); this.events = []; this.trail = []; (mods || []).forEach(m => typeof m === 'function' ? m(this) : this.cmd(m[0], m[1], true)); this.events = []; this.trail = []; }
    node(n) { const x = this.N[n]; if (!x) throw new Err(`unknown device ${n}`); return x; }
    hostOf(ip) { for (const n of Object.values(this.N)) for (const f of n.ifs || []) if (f.ip === ip && f.up) return [n, f]; return [null, null]; }
    ev(layer, text, at) { this.events.push({ layer, text, at }); }
    /* route lookup: connected networks plus static routes, longest prefix wins (RFC 1812 §5.2.4.3) */
    lookup(n, dst) {
      const c = [];
      for (const f of n.ifs) if (f.ip && f.up) c.push({ dst: IP.netS(f.ip, f.pfx), pfx: f.pfx, dev: f.name, conn: true, src: f.ip });
      for (const r of n.routes) { const f = n.ifs.find(i => i.ip && i.up && (r.dev ? i.name === r.dev : IP.inNet(r.via, i.ip, i.pfx))); if (f) c.push({ ...r, dev: f.name, src: f.ip }); }
      const m = c.filter(r => IP.inNet(dst, r.dst, r.pfx)).sort((a, b) => b.pfx - a.pfx || (b.conn ? 1 : 0) - (a.conn ? 1 : 0));
      return m[0] || null;
    }
    segNodes(seg) { const out = []; for (const n of Object.values(this.N)) for (const f of n.ifs || []) if (f.seg === seg && f.up) out.push([n, f]); return out; }
    swOf(seg) { return Object.values(this.N).find(n => n.kind === 'switch' && n.seg === seg); }
    frame(seg, from, fromIf, toNode, toIf, what) {
      const sw = this.swOf(seg); if (!sw) return;
      const known = sw.macs[toIf ? toIf.mac : ''];
      sw.macs[fromIf.mac] = from.name;
      if (!toIf) this.ev('L2', `${sw.name} floods the broadcast frame out of every port`, sw.name);
      else if (!known) this.ev('L2', `${sw.name} learns ${fromIf.mac} is on the port to ${from.name}; it has not seen ${toIf.mac} yet, so it floods the frame`, sw.name);
      else this.ev('L2', `${sw.name} learns ${fromIf.mac} → ${from.name}, and forwards the frame only to ${toNode.name} (${toIf.mac} is in its MAC table)`, sw.name);
    }
    arp(n, f, target) {
      const cached = n.arp[target];
      const peer = this.segNodes(f.seg).find(([m, g]) => g.ip === target && m !== n);
      if (cached && peer) return peer;
      this.ev('L2', `${n.name}: ARP who-has ${target}? tell ${f.ip} (broadcast to ff:ff:ff:ff:ff:ff)`, n.name);
      this.frame(f.seg, n, f, null, null);
      if (!peer) { this.ev('L2', `no ARP reply: no device on ${f.seg} has ${target}`, n.name); return null; }
      const [m, g] = peer;
      if (!g.ip || !IP.inNet(f.ip, g.ip, g.pfx)) { /* the target replies anyway: ARP only needs the address to match */ }
      this.ev('L2', `${m.name}: ARP reply: ${target} is-at ${g.mac}`, m.name);
      this.frame(f.seg, m, g, n, f);
      n.arp[target] = g.mac; if (m.arp) m.arp[f.ip] = f.mac;
      return peer;
    }
    /* carry one packet as far as it goes */
    carry(start, pkt) {
      let cur = start, inIf = null; const hops = []; const path = [start.name];
      for (let guard = 0; guard < 40; guard++) {
        const own = cur.ifs.find(f => f.ip === pkt.dst && f.up);
        if (own) {
          const key = `${pkt.proto}|${pkt.src}`;
          if (cur.natMap && cur.natMap[key] && pkt.reply) { const o = cur.natMap[key]; this.ev('NAT', `${cur.name} un-NATs the reply: destination ${pkt.dst} → ${o}`, cur.name); pkt.dst = o; }
          else return { ok: true, at: cur, hops, path };
        }
        if (inIf) {
          if (!cur.forward) { this.ev('L3', `${cur.name} is not a router, so it drops a packet that is not addressed to it`, cur.name); return { ok: false, why: 'drop', at: cur, hops, path }; }
          pkt.ttl--;
          hops.push({ node: cur, ip: inIf.ip });
          if (pkt.ttl <= 0) { this.ev('L3', `${cur.name}: TTL reached 0, packet discarded; it sends ICMP Time Exceeded to ${pkt.src}`, cur.name); return { ok: false, why: 'ttl', at: cur, inIf, hops, path }; }
        }
        const r = this.lookup(cur, pkt.dst);
        if (!r) { this.ev('L3', `${cur.name}: no route to ${pkt.dst}`, cur.name); return { ok: false, why: inIf ? 'noroute' : 'unreach', at: cur, hops, path }; }
        const out = cur.ifs.find(f => f.name === r.dev);
        this.ev('L3', `${cur.name}: route lookup for ${pkt.dst} matches ${r.dst}/${r.pfx}${r.via ? ` via ${r.via}` : ' (directly connected)'} dev ${r.dev}${inIf ? `, TTL now ${pkt.ttl}` : ''}`, cur.name);
        if (inIf && cur.fw) {
          const v = this.filter(cur, pkt, inIf, out);
          if (v === 'DROP') { this.ev('FW', `${cur.name} firewall: FORWARD chain drops the packet (${pkt.proto}${pkt.dport ? ' port ' + pkt.dport : ''} from ${inIf.name} to ${out.name})`, cur.name); return { ok: false, why: 'fw', at: cur, hops, path }; }
        }
        if (inIf && cur.nat && cur.nat.some(x => x.out === out.name) && !pkt.reply && pkt.src !== out.ip) {
          cur.natMap[`${pkt.proto}|${pkt.dst}`] = pkt.src;
          this.ev('NAT', `${cur.name} masquerades: source ${pkt.src} → ${out.ip} (its ${out.name} address)`, cur.name); pkt.src = out.ip;
        }
        if (!inIf && !pkt.srcSet) { pkt.src = pkt.src || r.src; pkt.srcSet = true; }
        const nh = r.via || pkt.dst;
        const peer = this.arp(cur, out, nh);
        if (!peer) return { ok: false, why: 'arp', at: cur, hops, path, nh };
        const [m, g] = peer;
        this.ev('L2', `${cur.name} sends an Ethernet frame ${out.mac} → ${g.mac} carrying ${pkt.proto.toUpperCase()} ${pkt.src} → ${pkt.dst}`, cur.name);
        this.frame(out.seg, cur, out, m, g);
        const sw = this.swOf(out.seg); if (sw) path.push(sw.name);
        path.push(m.name); cur = m; inIf = g;
        if (!pkt.first) pkt.first = { srcMac: out.mac, dstMac: g.mac, src: pkt.src, dst: pkt.dst, ttl: pkt.ttl, proto: pkt.proto, sport: pkt.sport, dport: pkt.dport, via: m.name };
      }
      return { ok: false, why: 'loop', at: cur, hops, path };
    }
    filter(n, pkt, inIf, out) {
      for (const r of n.fw.rules) {
        if (r.state) { if (pkt.reply) return r.target; continue; }
        if (r.proto !== 'all' && r.proto !== pkt.proto) continue;
        if (r.in && r.in !== inIf.name) continue; if (r.out && r.out !== out.name) continue;
        if (r.src && !IP.inNet(pkt.src, r.src.split('/')[0], +(r.src.split('/')[1] || 32))) continue;
        if (r.dst && !IP.inNet(pkt.dst, r.dst.split('/')[0], +(r.dst.split('/')[1] || 32))) continue;
        if (r.dport && +r.dport !== +pkt.dport) continue;
        return r.target;
      }
      return n.fw.policy;
    }
    /* a full exchange: request, the destination's answer, and the reply's journey back */
    exchange(src, dst, proto, dport, ttl = 64) {
      if (IP.inNet(dst, '127.0.0.0', 8) || src.ifs.some(f => f.ip === dst)) { this.ev('L3', `${dst} is ${src.name} itself: the packet never leaves the machine (loopback)`, src.name); return { ok: true, state: 'open', ttl: 64, rtt: '0.04', path: [src.name], hops: [], dst: src, pkt: { src: dst, dst, proto, dport, ttl } }; }
      const sIf = src.ifs.find(f => f.ip && f.up);
      const pkt = { src: null, dst, proto, dport, sport: proto === 'icmp' ? null : 40000 + Math.floor(dst.length * 97 % 9000), ttl };
      this.ev(proto === 'icmp' ? 'L3' : 'L4', proto === 'icmp' ? `${src.name} builds an ICMP echo request to ${dst} (TTL ${ttl})` : proto === 'tcp' ? `${src.name} opens a TCP connection: SYN to ${dst} port ${dport}` : `${src.name} sends a UDP datagram to ${dst} port ${dport}`, src.name);
      if (!sIf) { this.ev('L3', `${src.name} has no IPv4 address`, src.name); return { ok: false, why: 'unreach', path: [src.name] }; }
      const go = this.carry(src, pkt);
      const res = { ok: false, path: go.path, hops: go.hops, req: go, first: pkt.first, pkt: { ...pkt } };
      if (!go.ok) { res.why = go.why; res.at = go.at; res.inIf = go.inIf; this.trail = go.path; return res; }
      const d = go.at; let state = 'open', back = null;
      if (proto === 'tcp' && !(d.listen.tcp || []).includes(+dport)) state = 'refused';
      if (proto === 'udp' && !(d.listen.udp || []).includes(+dport)) state = 'closed';
      if (proto === 'icmp') this.ev('L3', `${d.name} answers with an ICMP echo reply`, d.name);
      else if (state === 'open') this.ev('L4', proto === 'tcp' ? `${d.name} is listening on ${dport}: it answers SYN-ACK` : `${d.name} is listening on UDP ${dport} and answers`, d.name);
      else this.ev('L4', proto === 'tcp' ? `nothing listens on TCP ${dport} at ${d.name}: it answers RST (connection refused)` : `nothing listens on UDP ${dport}: ${d.name} answers ICMP port unreachable`, d.name);
      const rp = { src: dst, dst: pkt.src, proto: proto === 'udp' && state !== 'open' ? 'icmp' : proto, sport: dport, dport: pkt.sport, ttl: 64, reply: true, srcSet: true };
      if (rp.proto !== proto) rp.proto = proto; /* the conntrack entry covers related ICMP errors */
      back = this.carry(d, rp);
      res.path = go.path.concat(back.path.slice(1)); this.trail = res.path; res.back = back;
      if (!back.ok) { res.why = 'noreply'; res.at = back.at; return res; }
      if (proto === 'tcp' && state === 'open') this.ev('L4', `${src.name} completes the handshake with ACK: the connection is ESTABLISHED`, src.name);
      res.ok = state === 'open'; res.state = state; res.ttl = rp.ttl; res.dst = d; res.why = state === 'open' ? null : state;
      res.rtt = (0.3 + go.hops.length * 0.9 + back.hops.length * 0.9 + (go.hops.some(h => h.node.name === 'isp') ? 9 : 0)).toFixed(1);
      return res;
    }
    resolve(n, name) {
      if (IP.ok(name)) return { ip: name };
      if (name === 'localhost') return { ip: '127.0.0.1' };
      if (!n.dns) return { err: 'temp', msg: 'no nameserver configured in /etc/resolv.conf' };
      this.ev('L7', `${n.name} asks its DNS server ${n.dns} (UDP 53): what is the A record of ${name}?`, n.name);
      const x = this.exchange(n, n.dns, 'udp', 53);
      if (!x.ok) return { err: 'temp', msg: `DNS server ${n.dns} did not answer`, x };
      const z = x.dst.zone; if (!z) return { err: 'temp', msg: `${n.dns} is not a DNS server`, x };
      const ip = z[name.replace(/\.$/, '')];
      this.ev('L7', ip ? `${x.dst.name} answers: ${name} has address ${ip}` : `${x.dst.name} answers NXDOMAIN: ${name} does not exist`, x.dst.name);
      return ip ? { ip, server: n.dns, x } : { err: 'nx', server: n.dns, x };
    }
    /* ---------- shell commands ---------- */
    cmd(host, line, quiet) {
      const n = this.node(host);
      const words = (line.match(/"[^"]*"|'[^']*'|\S+/g) || []).map(w => w.replace(/^["']|["']$/g, ''));
      if (words[0] === 'sudo') words.shift();
      let redirect = null; const ri = words.indexOf('>'); if (ri >= 0) { redirect = words[ri + 1]; words.splice(ri); }
      const [c, ...a] = words;
      this.trail = []; if (!quiet) this.events = [];
      if (!c) return { out: '', code: 0 };
      const f = CMD[c];
      if (!f || (n.kind === 'switch')) return { out: `bash: ${c}: command not found\n`, code: 127 };
      try {
        const r = f.call(this, n, a, redirect);
        return typeof r === 'string' ? { out: r, code: 0 } : r;
      } catch (e) { if (e instanceof Err) return { out: e.message + '\n', code: e.code }; throw e; }
    }
  }
  const ifLine = (f, i) => `${i + 2}: ${f.name}: <BROADCAST,MULTICAST${f.up ? ',UP,LOWER_UP' : ''}> mtu 1500 qdisc fq_codel state ${f.up ? 'UP' : 'DOWN'} group default qlen 1000\n    link/ether ${f.mac} brd ff:ff:ff:ff:ff:ff\n` + (f.ip ? `    inet ${f.ip}/${f.pfx} brd ${IP.bcastS(f.ip, f.pfx)} scope global ${f.name}\n` : '');
  const parseCidr = s => { const m = /^(\d+\.\d+\.\d+\.\d+)(?:\/(\d+))?$/.exec(s || ''); if (!m || !IP.ok(m[1]) || (m[2] && +m[2] > 32)) return null; return { ip: m[1], pfx: m[2] === undefined ? 32 : +m[2] }; };
  const fwDesc = r => { const pr = r.proto === 'all' ? 'all' : r.proto; let x = `${r.target.padEnd(10)} ${pr.padEnd(4)} --  ${(r.in || '*').padEnd(5)} ${(r.out || '*').padEnd(5)} ${(r.src || 'anywhere').padEnd(18)} ${(r.dst || 'anywhere').padEnd(18)}`; if (r.state) x += ' ctstate RELATED,ESTABLISHED'; if (r.dport) x += ` ${r.proto} dpt:${r.dport}`; return x.trimEnd(); };
  const SVC = { 22: 'ssh', 53: 'domain', 80: 'http', 443: 'https', 9100: 'jetdirect', 67: 'bootps' };
  const CMD = {
    help() { return 'Commands: ip addr | ip route | ip neigh | ip route get IP | ping [-c N] HOST | traceroute HOST | dig NAME | nslookup NAME | curl URL | nc -zv HOST PORT | ss -tuln | dhclient eth0 | cat /etc/resolv.conf | hostname\nConfiguration: ip addr add|del IP/PFX dev eth0 | ip addr flush dev eth0 | ip route add|del NET/PFX via IP | ip route add default via IP | echo "nameserver IP" > /etc/resolv.conf\nRouters: iptables -L [-t nat] [--line-numbers] | iptables -A|-I|-D|-P ... | sysctl net.ipv4.ip_forward\n'; },
    hostname(n) { return n.name + '\n'; },
    ip(n, a) {
      const obj = a[0] || ''; const sub = a[1] || 'show';
      if ('address'.startsWith(obj) && obj) {
        if (sub === 'show' || sub === 'list' || sub === 's') return `1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000\n    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00\n    inet 127.0.0.1/8 scope host lo\n` + n.ifs.map(ifLine).join('');
        const dev = a[a.indexOf('dev') + 1]; const f = n.ifs.find(i => i.name === dev); if (a.includes('dev') && !f) throw new Err(`Cannot find device "${dev}"`);
        if (sub === 'add') { const c = parseCidr(a[2]); if (!c) throw new Err(`Error: any valid prefix is expected rather than "${a[2] || ''}".`); if (!f) throw new Err('Not enough information: "dev" argument is required.'); if (f.ip === c.ip && f.pfx === c.pfx) throw new Err('RTNETLINK answers: File exists', 2); f.ip = c.ip; f.pfx = c.pfx; n.arp = {}; return ''; }
        if (sub === 'del') { const c = parseCidr(a[2]); if (!c || !f || f.ip !== c.ip) throw new Err('RTNETLINK answers: Cannot assign requested address', 2); f.ip = null; f.pfx = null; n.routes = n.routes.filter(r => !r.via || n.ifs.some(i => i.ip && IP.inNet(r.via, i.ip, i.pfx))); return ''; }
        if (sub === 'flush') { if (!f) throw new Err('Not enough information: "dev" argument is required.'); f.ip = null; f.pfx = null; n.routes = []; return ''; }
        throw new Err(`Command "${sub}" is unknown, try "ip address help".`);
      }
      if ('route'.startsWith(obj) && obj) {
        if (sub === 'show' || sub === 'list') return n.routes.map(r => `${r.pfx === 0 ? 'default' : r.dst + '/' + r.pfx} via ${r.via} dev ${(n.ifs.find(i => i.ip && IP.inNet(r.via, i.ip, i.pfx)) || {}).name || '?'}`).join('\n') + (n.routes.length ? '\n' : '') + n.ifs.filter(f => f.ip).map(f => `${IP.netS(f.ip, f.pfx)}/${f.pfx} dev ${f.name} proto kernel scope link src ${f.ip}`).join('\n') + '\n';
        if (sub === 'get') { const ip = a[2]; if (!IP.ok(ip)) throw new Err(`Error: any valid prefix is expected rather than "${ip || ''}".`); const r = this.lookup(n, ip); if (!r) throw new Err('RTNETLINK answers: Network is unreachable', 2); return `${ip} ${r.via ? 'via ' + r.via + ' ' : ''}dev ${r.dev} src ${r.src}\n    cache\n`; }
        if (sub === 'add' || sub === 'replace' || sub === 'del' || sub === 'delete') {
          const tgt = a[2]; const vi = a.indexOf('via'); const via = vi >= 0 ? a[vi + 1] : null;
          const c = tgt === 'default' ? { ip: '0.0.0.0', pfx: 0 } : parseCidr(tgt); if (!c) throw new Err(`Error: any valid prefix is expected rather than "${tgt || ''}".`);
          if (c.ip !== IP.netS(c.ip, c.pfx)) throw new Err('Error: Invalid prefix for given prefix length.', 2);
          const ex = n.routes.findIndex(r => r.dst === c.ip && r.pfx === c.pfx);
          if (sub.startsWith('del')) { if (ex < 0) throw new Err('RTNETLINK answers: No such process', 2); n.routes.splice(ex, 1); return ''; }
          if (!via || !IP.ok(via)) throw new Err('Error: this course adds routes with "via GATEWAY".');
          if (!n.ifs.some(i => i.ip && IP.inNet(via, i.ip, i.pfx))) throw new Err('Error: Nexthop has invalid gateway.', 2);
          if (ex >= 0 && sub === 'add') throw new Err('RTNETLINK answers: File exists', 2);
          if (ex >= 0) n.routes.splice(ex, 1);
          n.routes.push({ dst: c.ip, pfx: c.pfx, via }); return '';
        }
        throw new Err(`Command "${sub}" is unknown, try "ip route help".`);
      }
      if ('neighbour'.startsWith(obj) || obj === 'neighbor') { if (sub === 'flush') { n.arp = {}; return ''; } const e = Object.entries(n.arp); return e.map(([ip, m]) => `${ip} dev ${(n.ifs.find(f => f.ip && IP.inNet(ip, f.ip, f.pfx)) || n.ifs[0]).name} lladdr ${m} REACHABLE`).join('\n') + (e.length ? '\n' : ''); }
      if ('link'.startsWith(obj) && obj) { if (sub === 'set') { const f = n.ifs.find(i => i.name === a[2]); if (!f) throw new Err(`Cannot find device "${a[2]}"`); f.up = a[3] === 'up'; return ''; } return n.ifs.map((f, i) => ifLine(f, i).split('\n').slice(0, 2).join('\n')).join('\n') + '\n'; }
      throw new Err(`Object "${obj}" is unknown, try "ip help".`);
    },
    ping(n, a) {
      const ci = a.indexOf('-c'); const cnt = ci >= 0 ? Math.min(10, +a[ci + 1] || 1) : 4; const host = a.filter((x, i) => !x.startsWith('-') && (ci < 0 || i !== ci + 1))[0];
      if (!host) throw new Err('ping: usage error: Destination address required', 1);
      const rs = this.resolve(n, host);
      if (rs.err) throw new Err(rs.err === 'nx' ? `ping: ${host}: Name or service not known` : `ping: ${host}: Temporary failure in name resolution`, 2);
      const x = this.exchange(n, rs.ip, 'icmp');
      if (x.why === 'unreach') throw new Err('ping: connect: Network is unreachable', 2);
      let s = `PING ${host} (${rs.ip}) 56(84) bytes of data.\n`; const me = (n.ifs.find(f => f.ip) || {}).ip;
      for (let i = 1; i <= cnt; i++) {
        if (x.ok) s += `64 bytes from ${host === rs.ip ? rs.ip : host + ' (' + rs.ip + ')'}: icmp_seq=${i} ttl=${x.ttl} time=${(+x.rtt + (i % 3) * 0.1).toFixed(1)} ms\n`;
        else if (x.why === 'arp') s += `From ${x.at === n ? me : x.at.ifs.find(f => f.ip).ip} icmp_seq=${i} Destination Host Unreachable\n`;
        else if (x.why === 'ttl') s += `From ${x.inIf.ip} icmp_seq=${i} Time to live exceeded\n`;
        else if (x.why === 'noroute') s += `From ${x.hops.length ? x.hops[x.hops.length - 1].ip : me} icmp_seq=${i} Destination Net Unreachable\n`;
      }
      const rec = x.ok ? cnt : 0; const errs = x.ok ? 0 : ['arp', 'ttl', 'noroute'].includes(x.why) ? cnt : 0;
      s += `\n--- ${host} ping statistics ---\n${cnt} packets transmitted, ${rec} received, ${errs ? `+${errs} errors, ` : ''}${rec ? 0 : 100}% packet loss, time ${(cnt - 1) * 1001}ms\n`;
      if (x.ok) s += `rtt min/avg/max/mdev = ${x.rtt}/${(+x.rtt + 0.1).toFixed(1)}/${(+x.rtt + 0.2).toFixed(1)}/0.1 ms\n`;
      return { out: s, code: x.ok ? 0 : 1, x };
    },
    traceroute(n, a) {
      const host = a.filter(x => !x.startsWith('-'))[0]; if (!host) throw new Err('Usage: traceroute host');
      const rs = this.resolve(n, host); if (rs.err) throw new Err(`${host}: Name or service not known\nCannot handle "host" cmdline arg \`${host}' on position 1 (argc 1)`, 2);
      let s = `traceroute to ${host} (${rs.ip}), 30 hops max, 60 byte packets\n`; let stars = 0;
      for (let t = 1; t <= 30; t++) {
        const x = this.exchange(n, rs.ip, 'udp', 33433 + t, t);
        if (x.why === 'unreach' && t === 1) throw new Err('connect: Network is unreachable', 2);
        const ms = k => (0.4 + t * 1.3 + k * 0.1 + (t > 2 && rs.ip.startsWith('198.51') ? 8 : 0)).toFixed(3) + ' ms';
        if (x.why === 'ttl') { const back = this.carry(x.at, { src: x.inIf.ip, dst: x.pkt.src || (n.ifs.find(f => f.ip) || {}).ip, proto: 'icmp', ttl: 64, reply: true, srcSet: true }); if (back.ok) { s += ` ${String(t).padStart(2)}  ${x.inIf.ip} (${x.inIf.ip})  ${ms(0)}  ${ms(1)}  ${ms(2)}\n`; stars = 0; continue; } }
        if (x.state === 'closed' || x.ok) { s += ` ${String(t).padStart(2)}  ${rs.ip} (${rs.ip})  ${ms(0)}  ${ms(1)}  ${ms(2)}\n`; break; }
        if (x.why === 'arp') { s += ` ${String(t).padStart(2)}  ${(n.ifs.find(f => f.ip) || {}).ip} (${(n.ifs.find(f => f.ip) || {}).ip})  ${ms(0)} !H  ${ms(1)} !H  ${ms(2)} !H\n`; break; }
        if (x.why === 'noroute') { const h = x.hops[x.hops.length - 1]; s += ` ${String(t).padStart(2)}  ${h.ip} (${h.ip})  ${ms(0)} !N  ${ms(1)} !N  ${ms(2)} !N\n`; break; }
        s += ` ${String(t).padStart(2)}  * * *\n`; if (++stars >= 4) { s += '    (no answers from here on: the simulator stops at four silent hops; real traceroute keeps trying up to 30)\n'; break; }
      }
      return s;
    },
    dig(n, a) {
      const name = a.filter(x => !x.startsWith('+') && !x.startsWith('@'))[0]; if (!name) throw new Err('usage: dig NAME');
      const at = a.find(x => x.startsWith('@')); const saved = n.dns; if (at) n.dns = at.slice(1);
      let rs; try { rs = this.resolve(n, name); } finally { n.dns = saved; }
      const srv = at ? at.slice(1) : n.dns;
      if (rs.err === 'temp') return { out: `;; communications error to ${srv || '(none)'}#53: timed out\n;; communications error to ${srv || '(none)'}#53: timed out\n;; no servers could be reached\n`, code: 9 };
      const head = `; <<>> DiG 9.18 <<>> ${name}\n;; ->>HEADER<<- opcode: QUERY, status: ${rs.err === 'nx' ? 'NXDOMAIN' : 'NOERROR'}\n\n;; QUESTION SECTION:\n;${name}.\t\t\tIN\tA\n\n`;
      return head + (rs.ip ? `;; ANSWER SECTION:\n${name}.\t\t300\tIN\tA\t${rs.ip}\n\n` : '') + `;; SERVER: ${srv}#53(${srv}) (UDP)\n`;
    },
    nslookup(n, a) { const name = a[0]; if (!name) throw new Err('usage: nslookup NAME'); const rs = this.resolve(n, name); if (rs.err === 'temp') return { out: ';; connection timed out; no servers could be reached\n', code: 1 }; return `Server:\t\t${n.dns}\nAddress:\t${n.dns}#53\n\n` + (rs.ip ? `Name:\t${name}\nAddress: ${rs.ip}\n` : `** server can't find ${name}: NXDOMAIN\n`); },
    curl(n, a) {
      const url = a.filter(x => !x.startsWith('-'))[0]; const m = /^(?:(https?):\/\/)?([^/:]+)(?::(\d+))?/.exec(url || '');
      if (!m) throw new Err('curl: try \'curl --help\' for more information', 2);
      const scheme = m[1] || 'http', host = m[2], port = +(m[3] || (scheme === 'https' ? 443 : 80));
      const rs = this.resolve(n, host); if (rs.err) return { out: `curl: (6) Could not resolve host: ${host}\n`, code: 6 };
      const x = this.exchange(n, rs.ip, 'tcp', port);
      if (x.ok) { if (scheme === 'https') this.ev('L7', `TLS handshake with ${host}: the server proves its identity with a certificate, then the keys are agreed and HTTP travels encrypted`, x.dst.name); this.ev('L7', `${n.name} sends "GET / HTTP/1.1, Host: ${host}"; ${x.dst.name} answers "HTTP/1.1 200 OK"`, x.dst.name); return { out: (x.dst.http || '<h1>It works!</h1>') + '\n', code: 0, x }; }
      if (x.why === 'refused') return { out: `curl: (7) Failed to connect to ${host} port ${port} after 2 ms: Couldn't connect to server\n`, code: 7, x };
      if (x.why === 'unreach') return { out: `curl: (7) Failed to connect to ${host} port ${port} after 0 ms: Couldn't connect to server\n`, code: 7, x };
      return { out: `curl: (28) Failed to connect to ${host} port ${port} after 10000 ms: Timeout was reached\n`, code: 28, x };
    },
    nc(n, a) {
      const rest = a.filter(x => !x.startsWith('-')); const [host, port] = rest; const udp = a.some(x => x.startsWith('-') && x.includes('u'));
      if (!host || !port) throw new Err('usage: nc -zv HOST PORT');
      const rs = this.resolve(n, host); if (rs.err) throw new Err(`nc: getaddrinfo for host "${host}" port ${port}: Name or service not known`);
      const x = this.exchange(n, rs.ip, udp ? 'udp' : 'tcp', +port);
      const nm = SVC[port] ? `${udp ? 'udp' : 'tcp'}/${SVC[port]}` : `${udp ? 'udp' : 'tcp'}/*`;
      if (x.ok) return { out: `Connection to ${host} (${rs.ip}) ${port} port [${nm}] succeeded!\n`, code: 0, x };
      if (x.why === 'refused') return { out: `nc: connect to ${host} (${rs.ip}) port ${port} (tcp) failed: Connection refused\n`, code: 1, x };
      return { out: `nc: connect to ${host} (${rs.ip}) port ${port} (tcp) timed out: Operation now in progress\n`, code: 1, x };
    },
    ss(n) { const L = n.listen || { tcp: [], udp: [] }; return 'Netid State  Local Address:Port  Peer Address:Port\n' + L.tcp.map(p => `tcp   LISTEN 0.0.0.0:${p}`.padEnd(36) + '0.0.0.0:*').join('\n') + (L.tcp.length ? '\n' : '') + L.udp.map(p => `udp   UNCONN 0.0.0.0:${p}`.padEnd(36) + '0.0.0.0:*').join('\n') + (L.udp.length ? '\n' : ''); },
    cat(n, a) { if (a[0] === '/etc/resolv.conf') return n.dns ? `# Generated for this lab\nnameserver ${n.dns}\nsearch office.lan\n` : '# no nameserver configured\n'; if (a[0] === '/etc/hostname') return n.name + '\n'; throw new Err(`cat: ${a[0] || ''}: No such file or directory`); },
    echo(n, a, redirect) { const text = a.join(' '); if (redirect === '/etc/resolv.conf') { const m = /^nameserver\s+(\S+)/.exec(text); if (!m || !IP.ok(m[1])) throw new Err('this lab understands: echo "nameserver IP" > /etc/resolv.conf'); n.dns = m[1]; return ''; } if (redirect) throw new Err(`bash: ${redirect}: read-only in this lab`); return text + '\n'; },
    dhclient(n, a) {
      const f = n.ifs.find(i => i.name === (a.filter(x => !x.startsWith('-'))[0] || 'eth0')) || n.ifs[0];
      this.events = [];
      this.ev('L7', `${n.name}: DHCPDISCOVER on ${f.name} to 255.255.255.255 port 67 (from 0.0.0.0, UDP 68)`, n.name);
      this.frame(f.seg, n, f, null, null);
      const srv = this.segNodes(f.seg).map(([m]) => m).find(m => m.dhcp && m.dhcp.seg === f.seg);
      if (!srv) { this.ev('L7', 'no DHCP server answers on this network', n.name); return { out: `DHCPDISCOVER on ${f.name} to 255.255.255.255 port 67 interval 3\nDHCPDISCOVER on ${f.name} to 255.255.255.255 port 67 interval 7\nNo DHCPOFFERS received.\n`, code: 2 }; }
      const D = srv.dhcp; let ip = D.leases[f.mac];
      if (!ip) { const used = new Set(Object.values(this.N).flatMap(m => (m.ifs || []).map(i => i.ip))); for (let k = IP.n(D.from); k <= IP.n(D.to); k++) if (!used.has(IP.s(k))) { ip = IP.s(k); break; } }
      if (!ip) return { out: 'No DHCPOFFERS received.\n', code: 2 };
      D.leases[f.mac] = ip; const sIp = srv.ifs.find(i => i.seg === f.seg).ip;
      this.ev('L7', `${srv.name}: DHCPOFFER ${ip} (mask /${D.pfx}, router ${D.gw}, DNS ${D.dns})`, srv.name);
      this.ev('L7', `${n.name}: DHCPREQUEST for ${ip} (broadcast, so other servers know which offer was taken)`, n.name);
      this.ev('L7', `${srv.name}: DHCPACK: ${ip} is leased to ${f.mac} for ${D.lease / 3600} hours`, srv.name);
      f.ip = ip; f.pfx = D.pfx; n.routes = [{ dst: '0.0.0.0', pfx: 0, via: D.gw }]; n.dns = D.dns; n.arp = {};
      this.trail = [n.name, 'sw1', srv.name, 'sw1', n.name];
      return `DHCPDISCOVER on ${f.name} to 255.255.255.255 port 67 interval 3\nDHCPOFFER of ${ip} from ${sIp}\nDHCPREQUEST for ${ip} on ${f.name} to 255.255.255.255 port 67\nDHCPACK of ${ip} from ${sIp}\nbound to ${ip} -- renewal in ${D.lease / 2} seconds.\n`;
    },
    sysctl(n, a) { if (!n.forward && n.kind !== 'router') return 'net.ipv4.ip_forward = 0\n'; const set = a.find(x => x.includes('=')); if (a.includes('-w') && set) { n.forward = set.endsWith('=1'); return `net.ipv4.ip_forward = ${n.forward ? 1 : 0}\n`; } return `net.ipv4.ip_forward = ${n.forward ? 1 : 0}\n`; },
    iptables(n, a) {
      if (!n.fw) throw new Err('iptables: this device has no firewall in this lab (try r1)');
      const ti = a.indexOf('-t'); const table = ti >= 0 ? a[ti + 1] : 'filter'; if (ti >= 0) a = a.filter((x, i) => i !== ti && i !== ti + 1);
      const ln = a.includes('--line-numbers'); a = a.filter(x => x !== '--line-numbers' && x !== '-n' && x !== '-v');
      const op = a[0];
      if (table === 'nat') {
        if (op === '-L' || op === '-S') return `Chain POSTROUTING (policy ACCEPT)\ntarget     prot opt in    out   source             destination\n` + n.nat.map((r, i) => `${ln ? (i + 1 + '').padEnd(4) : ''}MASQUERADE all  --  *     ${r.out.padEnd(5)} anywhere           anywhere`).join('\n') + (n.nat.length ? '\n' : '');
        const oi = a.indexOf('-o'); const out = oi >= 0 ? a[oi + 1] : null; const j = a[a.indexOf('-j') + 1];
        if (a[1] !== 'POSTROUTING') throw new Err(`iptables: this lab only has the nat POSTROUTING chain.`);
        if (op === '-A' || op === '-I') { if (j !== 'MASQUERADE' || !out) throw new Err('iptables: in this lab use: iptables -t nat -A POSTROUTING -o IFACE -j MASQUERADE'); if (!n.ifs.some(f => f.name === out)) throw new Err(`iptables: interface ${out} does not exist`); if (!n.nat.some(x => x.out === out)) n.nat.push({ out }); return ''; }
        if (op === '-D') { if (/^\d+$/.test(a[2] || '')) { if (!n.nat[+a[2] - 1]) throw new Err('iptables: Index of deletion too big.'); n.nat.splice(+a[2] - 1, 1); return ''; } const k = n.nat.findIndex(x => x.out === out); if (k < 0) throw new Err('iptables: Bad rule (does a matching rule exist in that chain?).'); n.nat.splice(k, 1); return ''; }
        if (op === '-F') { n.nat = []; return ''; }
        throw new Err(`iptables v1.8.10 (nf_tables): unknown option "${op}"`, 2);
      }
      const chain = a[1];
      if (op === '-L' || op === '-S') { if (chain && chain !== 'FORWARD') return `Chain ${chain} (policy ACCEPT)\ntarget     prot opt in    out   source             destination\n`; return `Chain FORWARD (policy ${n.fw.policy})\n${ln ? 'num ' : ''}target     prot opt in    out   source             destination\n` + n.fw.rules.map((r, i) => (ln ? String(i + 1).padEnd(4) : '') + fwDesc(r)).join('\n') + (n.fw.rules.length ? '\n' : ''); }
      if (chain !== 'FORWARD') throw new Err(`iptables: in this lab the router's rules are in the FORWARD chain${chain ? ` (not ${chain})` : ''}.`);
      if (op === '-P') { const t = a[2]; if (!['ACCEPT', 'DROP'].includes(t)) throw new Err('iptables: Bad policy name.'); n.fw.policy = t; return ''; }
      if (op === '-F') { n.fw.rules = []; return ''; }
      const rule = { proto: 'all' }; let pos = null;
      let i = 2; if (op === '-I' && /^\d+$/.test(a[2] || '')) { pos = +a[2]; i = 3; }
      if (op === '-D' && /^\d+$/.test(a[2] || '')) { const k = +a[2]; if (!n.fw.rules[k - 1]) throw new Err('iptables: Index of deletion too big.'); n.fw.rules.splice(k - 1, 1); return ''; }
      for (; i < a.length; i++) {
        const x = a[i], v = a[i + 1];
        if (x === '-p') { if (!['tcp', 'udp', 'icmp', 'all'].includes(v)) throw new Err(`iptables v1.8.10 (nf_tables): unknown protocol "${v}" specified`, 2); rule.proto = v; i++; }
        else if (x === '-s') { rule.src = v; i++; } else if (x === '-d') { rule.dst = v; i++; }
        else if (x === '-i') { rule.in = v; i++; } else if (x === '-o') { rule.out = v; i++; }
        else if (x === '--dport') { if (rule.proto !== 'tcp' && rule.proto !== 'udp') throw new Err('iptables v1.8.10 (nf_tables): unknown option "--dport"\nTry `iptables -h\' or \'iptables --help\' for more information.', 2); rule.dport = +v; i++; }
        else if (x === '-m') { i++; } else if (x === '--ctstate' || x === '--state') { rule.state = true; i++; }
        else if (x === '-j') { if (!['ACCEPT', 'DROP', 'REJECT'].includes(v)) throw new Err(`iptables: Couldn't load target \`${v}'`, 2); rule.target = v === 'REJECT' ? 'DROP' : v; i++; }
        else throw new Err(`iptables v1.8.10 (nf_tables): unknown option "${x}"`, 2);
      }
      if (!rule.target) throw new Err('iptables: a rule needs a target, such as -j ACCEPT');
      const same = (p, q) => ['proto', 'src', 'dst', 'in', 'out', 'dport', 'target', 'state'].every(k => (p[k] || '') === (q[k] || ''));
      if (op === '-A') { n.fw.rules.push(rule); return ''; }
      if (op === '-I') { n.fw.rules.splice(pos ? pos - 1 : 0, 0, rule); return ''; }
      if (op === '-D') { const k = n.fw.rules.findIndex(r => same(r, rule)); if (k < 0) throw new Err('iptables: Bad rule (does a matching rule exist in that chain?).'); n.fw.rules.splice(k, 1); return ''; }
      throw new Err(`iptables v1.8.10 (nf_tables): unknown option "${op || ''}"`, 2);
    }
  };
  CMD.traceroute.slow = true;
  const API = { IP, V6, Net, CMD, Err };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.NET = API;
})(this);
