/* ---------- Fresh-numbers generators ----------
   Each call builds a brand-new instance: new addresses, VLANs, priorities, times, and for the
   "flip" families (PoE, trunk) a different underlying cause, so the answer can't be remembered. */
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pickOne = arr => arr[Math.floor(Math.random() * arr.length)];
const ip2n = s => s.split('.').reduce((a, o) => a * 256 + Number(o), 0);
const n2ip = n => [16777216, 65536, 256, 1].map(d => Math.floor(n / d) % 256).join('.');
const maskStr = p => n2ip(2 ** 32 - 2 ** (32 - p));
const netOf = (h, p) => h - (h % 2 ** (32 - p));
const inCidr = (ip, cidr) => { const [n, p] = cidr.split('/'); return netOf(ip2n(ip), +p) === ip2n(n); };
const pid = fam => 'p-' + fam + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const dur = m => m < 60 ? `${m} minutes` : (m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} hour${m === 60 ? '' : 's'}`);
function build(fam, base, correct, cands, nOpts = 4) {
  const used = new Set([correct]), o = [correct], w = [''];
  for (const c of cands) { if (o.length >= nOpts) break; if (used.has(c.v)) continue; used.add(c.v); o.push(c.v); w.push(c.w); }
  if (o.length < nOpts) return null;
  return Object.assign({id: pid(fam), param: fam, x: '', a: 0, o, w}, base);
}

function genSubnet() {
  const p = rnd(19, 29), size = 2 ** (32 - p);
  const first = pickOne([[10, rnd(0, 255)], [172, rnd(16, 31)], [192, 168]]);
  const raw = ip2n([...first, rnd(0, 255), rnd(0, 255)].join('.'));
  const net = netOf(raw, p), bc = net + size - 1, host = net + rnd(1, size - 2), H = n2ip(host);
  const inOct3 = p < 24, block = inOct3 ? 2 ** (24 - p) : 2 ** (32 - p);
  const e = `/${p} = ${maskStr(p)}, a block size of ${block} in the ${inOct3 ? 'third' : 'fourth'} octet. ${H} falls in ${n2ip(net)} to ${n2ip(bc)}: network ID ${n2ip(net)}, broadcast ${n2ip(bc)}, usable hosts ${n2ip(net + 1)} to ${n2ip(bc - 1)}.`;
  const out = [{v: n2ip(bc + 1 + rnd(1, size - 1)), w: 'That address is in a later subnet.'}, {v: n2ip(net - 1 - rnd(1, size - 1)), w: 'That address is in an earlier subnet.'}];
  const base = {d: 1, obj: '1.7', t: 'subnetting', e};
  const type = pickOne(['host', 'bcast', 'net']);
  if (type === 'host') {
    let h2; do { h2 = net + rnd(1, size - 2); } while (h2 === host && size > 4);
    return build('subnet', {...base, q: `A workstation is configured as ${H}/${p}. Which of the following addresses can be assigned to another host on the same subnet?`}, n2ip(h2),
      [{v: n2ip(net), w: 'That is the network ID.'}, {v: n2ip(bc), w: 'That is the broadcast address.'}, {v: n2ip(bc + 1), w: 'That is the network ID of the next subnet.'}, ...out]);
  }
  if (type === 'bcast') {
    const a1 = netOf(host, p + 1) + size / 2 - 1, a2 = netOf(host, p - 1) + size * 2 - 1;
    return build('subnet', {...base, q: `A server is configured as ${H} with a subnet mask of ${maskStr(p)}. Which of the following is the broadcast address for the server's subnet?`}, n2ip(bc),
      [{v: n2ip(a1), w: `That would be the broadcast address with a /${p + 1} mask.`}, {v: n2ip(a2), w: `That would be the broadcast address with a /${p - 1} mask.`}, {v: n2ip(net), w: 'That is the network ID.'}, {v: n2ip(bc - 1), w: 'That is the last usable host address.'}, ...out]);
  }
  return build('subnet', {...base, q: `A host is assigned ${H}/${p}. Which of the following is the network ID of the host's subnet?`}, n2ip(net),
    [{v: n2ip(netOf(host, p + 1)), w: `That would be the network ID with a /${p + 1} mask.`}, {v: n2ip(netOf(host, p - 1)), w: `That would be the network ID with a /${p - 1} mask.`}, {v: n2ip(net + 1), w: 'That is the first usable host.'}, {v: n2ip(bc), w: 'That is the broadcast address.'}, ...out]);
}

function genPrefix() {
  const H = pickOne([rnd(13, 28), rnd(33, 60), rnd(65, 120), rnd(130, 250), rnd(260, 500), rnd(520, 1000)]);
  const g = pickOne([0, 0, 10, 20, 25, 50]);
  const grown = Math.ceil(H * (1 + g / 100)), needU = grown + 1;
  let p = 30; while (2 ** (32 - p) - 2 < needU) p--;
  const u = x => 2 ** (32 - x) - 2, label = x => `/${x} (${maskStr(x)})`;
  const q = `A new department needs a subnet for ${H} hosts${g ? `, with ${g}% growth expected` : ''}, plus one address for the router interface. The administrator wants the smallest subnet that meets the requirement. Which of the following should be used?`;
  const e = `Required usable addresses: ${g ? `${H} × ${1 + g / 100} rounds up to ${grown}, ` : `${H} hosts `}plus 1 router = ${needU}. /${p} gives ${u(p)} usable; /${p + 1} gives only ${u(p + 1)}. Usable = 2^(host bits) − 2.`;
  const cands = [p + 1, p - 1, p + 2, p - 2].map(x => ({v: label(x), w: `/${x} provides ${u(x)} usable addresses, ${u(x) < needU ? 'too few' : 'more than needed'}.`}));
  return build('prefix', {d: 1, obj: '1.7', t: 'subnetting', q, e}, label(p), cands);
}

function genLpm() {
  const A = rnd(1, 200), C = rnd(1, 250), net = `10.${A}.${C}`;
  const eHalf = pickOne([0, 128]), sHalf = 128 - eHalf;
  const sLen = pickOne([26, 27]), sBlock = 2 ** (32 - sLen), sStart = sHalf + sBlock * rnd(0, 128 / sBlock - 1);
  const hop = n => `172.31.${A}.${n}`;
  const R = {
    def: {cidr: '0.0.0.0/0', nh: '203.0.113.1', line: `S*    0.0.0.0/0 [1/0] via 203.0.113.1`},
    o16: {cidr: `10.${A}.0.0/16`, nh: hop(2), line: `O     10.${A}.0.0/16 [110/30] via ${hop(2)}`},
    o24: {cidr: `${net}.0/24`, nh: hop(3), line: `O     ${net}.0/24 [110/20] via ${hop(3)}`},
    d25: {cidr: `${net}.${eHalf}/25`, nh: hop(5), line: `D     ${net}.${eHalf}/25 [90/3072] via ${hop(5)}`},
    s:   {cidr: `${net}.${sStart}/${sLen}`, nh: hop(4), line: `S     ${net}.${sStart}/${sLen} [1/0] via ${hop(4)}`}
  };
  const kase = pickOne(['s', 's', 'd25', 'd25', 'o24', 'o24', 'o16', 'def']);
  let dest;
  if (kase === 's') dest = `${net}.${sStart + rnd(1, sBlock - 2)}`;
  else if (kase === 'd25') dest = `${net}.${eHalf + rnd(1, 126)}`;
  else if (kase === 'o24') { let x; do { x = sHalf + rnd(1, 126); } while (x >= sStart && x < sStart + sBlock); dest = `${net}.${x}`; }
  else if (kase === 'o16') { let c; do { c = rnd(0, 255); } while (c === C); dest = `10.${A}.${c}.${rnd(1, 254)}`; }
  else { let a; do { a = rnd(1, 254); } while (a === A); dest = `10.${a}.${rnd(0, 255)}.${rnd(1, 254)}`; }
  const win = R[kase], len = c => +c.split('/')[1];
  const matches = Object.values(R).filter(r => inCidr(dest, r.cidr)).sort((a, b) => len(b.cidr) - len(a.cidr));
  const others = Object.keys(R).filter(k => k !== kase);
  const order = [...(others.includes('s') ? ['s'] : []), ...shuffle(others.filter(k => k !== 's'))];
  const cands = order.map(k => {
    const r = R[k];
    const w = k === 'def' ? 'The default route is used only when nothing more specific matches.'
      : inCidr(dest, r.cidr) ? `${r.cidr} matches, but /${len(r.cidr)} is shorter than /${len(win.cidr)}.`
      : `${r.cidr} doesn't contain ${dest}${k === 's' ? ', and its low administrative distance only matters against the same prefix' : ''}.`;
    return {v: r.nh, w};
  });
  const x = `R1# show ip route\nGateway of last resort is 203.0.113.1 to network 0.0.0.0\n` + ['def', 'o16', 'o24', 'd25', 's'].map(k => R[k].line).join('\n');
  const q = pickOne([`R1 receives a packet destined for ${dest}. Given the routing table, which next hop will R1 use?`,
    `A user reports that traffic to ${dest} is taking an unexpected path. Based on R1's routing table, which next hop is R1 using for this destination?`]);
  const e = `${dest} matches ${matches.map(r => r.cidr).join(', ')}. The longest match, ${win.cidr}, wins, so R1 forwards to ${win.nh}. Administrative distance only compares routes to the exact same prefix.`;
  return build('lpm', {d: 2, obj: '2.1', t: 'routing', q, x, e}, win.nh, cands);
}

function genStp() {
  const vlan = rnd(2, 199);
  const names = shuffle(['CORE-1', 'CORE-2', 'DIST-A', 'DIST-B', 'ACC-2F', 'ACC-3F', 'IDF-4', 'IDF-7']).slice(0, 4);
  const used = new Set();
  const mac = () => { let m; do { m = [rnd(0, 0xff), rnd(0, 0xffff), rnd(0, 0xffff)].map(v => v.toString(16).padStart(4, '0')).join('.'); } while (used.has(m)); used.add(m); return m; };
  const sw = names.map(n => ({n, pr: 32768, mac: mac(), plat: pickOne(['C9500', 'C9300', 'C9200L', 'C2960X'])}));
  const byMac = [...sw].sort((a, b) => a.mac < b.mac ? -1 : 1);
  const mode = pickOne(['tie', 'prio', 'prio', 'prio2']);
  if (mode === 'prio') pickOne(byMac.slice(1)).pr = pickOne([4096, 8192, 24576, 28672]);
  if (mode === 'prio2') { const v = pickOne([8192, 16384, 24576]); shuffle(byMac.slice(1)).slice(0, 2).forEach(s => { s.pr = v; }); }
  const win = [...sw].sort((a, b) => a.pr - b.pr || (a.mac < b.mac ? -1 : 1))[0];
  const tied = sw.filter(s => s.pr === win.pr).length > 1;
  const x = `Switch    Platform  Bridge priority  MAC address\n` + sw.map(s => `${s.n.padEnd(10)}${s.plat.padEnd(10)}${String(s.pr + vlan).padEnd(17)}${s.mac}`).join('\n');
  const q = `All four switches run Rapid PVST+ and carry VLAN ${vlan}. Based on the bridge information below, which switch is the root bridge for VLAN ${vlan}?`;
  const e = `Root election compares bridge IDs: priority first (shown here with the VLAN ${vlan} sys-id-ext added), then MAC only to break a tie. ${win.n} has ${tied ? `the lowest priority (${win.pr + vlan}), tied with another switch, and the lower MAC of the tied switches` : `the lowest priority (${win.pr + vlan})`}. Platform and role don't factor in.`;
  const cands = sw.filter(s => s !== win).map(s => ({v: s.n, w: s.pr > win.pr ? `Priority ${s.pr + vlan} is higher than ${win.pr + vlan}${s.mac < win.mac ? ', and MAC is only a tiebreaker' : ''}.` : `Same priority, but its MAC ${s.mac} is higher than ${win.mac}.`}));
  return build('stp', {d: 5, obj: '5.3', t: 'stp', q, x, e}, win.n, cands);
}

function genRpo() {
  const sch = pickOne([{t: 'every 4 hours starting at 00:00', I: 240, A: 0}, {t: 'every 6 hours starting at 00:00', I: 360, A: 0}, {t: 'every 12 hours, at 06:00 and 18:00', I: 720, A: 360}, {t: 'nightly at 23:00', I: 1440, A: 1380}, {t: 'nightly at 01:30', I: 1440, A: 90}]);
  const logs = Math.random() < .25 ? pickOne([15, 30]) : 0;
  const f = rnd(0, 23) * 60 + pickOne([10, 20, 35, 40, 50]);
  const since = (((f - sch.A) % sch.I) + sch.I) % sch.I, loss = logs ? f % logs : since;
  const restore = pickOne([1, 1.5, 2, 3, 4, 5, 6, 8]) * 60, rpo = pickOne([1, 2, 4, 8, 12, 24]) * 60, rto = pickOne([1, 2, 4, 6, 8]) * 60;
  if (loss === rpo || restore === rto) return null;
  const rpoOk = loss <= rpo, rtoOk = restore <= rto;
  const hhmm = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const L4 = ['The RPO and RTO were both met', 'The RPO was met, but the RTO was missed', 'The RPO was missed, but the RTO was met', 'The RPO and RTO were both missed'];
  const ok4 = [[1, 1], [1, 0], [0, 1], [0, 0]], ci = ok4.findIndex(([a, b]) => !!a === rpoOk && !!b === rtoOk);
  const why = i => { const [a, b] = ok4[i]; const bad = []; if (!!a !== rpoOk) bad.push(`the RPO was ${rpoOk ? 'met' : 'missed'}`); if (!!b !== rtoOk) bad.push(`the RTO was ${rtoOk ? 'met' : 'missed'}`); return `Actually ${bad.join(' and ')}.`; };
  const q = `A company backs up a database server ${sch.t}${logs ? `, with transaction log backups every ${logs} minutes` : ''}. The server fails at ${hhmm(f)}, and service is restored ${dur(restore)} later. The business requires an RPO of ${dur(rpo)} and an RTO of ${dur(rto)}. Which of the following BEST describes the recovery?`;
  const e = `Data loss runs from the last ${logs ? 'log ' : ''}backup${logs ? '' : ` (${hhmm(f - since)})`} to the failure: ${dur(loss)}, which ${rpoOk ? 'is within' : 'exceeds'} the RPO of ${dur(rpo)}. Downtime was ${dur(restore)}, which ${rtoOk ? 'is within' : 'exceeds'} the RTO of ${dur(rto)}. RPO = data you can lose; RTO = time to restore service.`;
  const cands = [0, 1, 2, 3].filter(i => i !== ci).map(i => ({v: L4[i], w: why(i)}));
  return build('rpo', {d: 3, obj: '3.3', t: 'dr', q, e}, L4[ci], cands);
}

function genMt() {
  const n = rnd(3, 6), reps = Array.from({length: n}, () => pickOne([0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6]));
  const tot = reps.reduce((a, b) => a + b, 0), r1 = v => Math.round(v * 10) / 10, h = v => `${r1(v).toLocaleString()} hours`;
  const per = pickOne([{n: 'the past year', h: 8760}, {n: 'the past six months', h: 4380}, {n: 'the past quarter', h: 2190}]);
  const ask = pickOne(['MTTR', 'MTBF']), mttr = tot / n, mtbf = (per.h - tot) / n;
  const dev = pickOne(['firewall cluster', 'core router', 'storage array', 'WAN edge router']);
  const x = 'Incident    Opened              Time to restore\n' + reps.map((r, i) => `INC-${rnd(1000, 9999)}    day ${String(Math.round((i + 1) * per.h / 24 / (n + 1)) + rnd(-5, 5)).padStart(3)}           ${r} h`).join('\n');
  const q = `A ${dev}'s incident log for ${per.n} (${per.h.toLocaleString()} hours of operation) is shown below. Which of the following is the ${ask}?`;
  const e = `MTTR = total repair time ÷ failures = ${tot} ÷ ${n} = ${r1(mttr)} h. MTBF = operating time ÷ failures = (${per.h.toLocaleString()} − ${tot}) ÷ ${n} = ${r1(mtbf).toLocaleString()} h.`;
  const cands = ask === 'MTTR'
    ? [{v: h(tot), w: 'That is total downtime, not the mean per failure.'}, {v: h(mtbf), w: 'That is the MTBF, the time between failures.'}, {v: h(per.h / n), w: 'That divides the whole period by failures, which approximates MTBF.'}, {v: h(tot / (n + 1)), w: 'That divides by the wrong number of failures.'}]
    : [{v: h(per.h / n), w: "That doesn't subtract downtime. MTBF counts operating time only."}, {v: h(mttr), w: 'That is the MTTR.'}, {v: h(per.h - tot), w: "That is total uptime, not divided by the number of failures."}, {v: h((per.h - tot) / (n - 1)), w: 'That divides by the wrong number of failures.'}];
  return build('mt', {d: 3, obj: '3.3', t: 'dr', q, x, e}, h(ask === 'MTTR' ? mttr : mtbf), cands);
}

function genPoe() {
  const dev = pickOne([{n: 'PTZ camera', w: 25.5, std: 'IEEE 802.3at (PoE+), 25.5 W max', alloc: 30.0, cls: 4, low: 15.4, lcls: 3},
    {n: 'Wi-Fi 6 access point', w: 25.5, std: 'IEEE 802.3at (PoE+), 25.5 W max', alloc: 30.0, cls: 4, low: 15.4, lcls: 3},
    {n: 'video conferencing bar', w: 51, std: 'IEEE 802.3bt Type 3, 51 W max', alloc: 60.0, cls: 6, low: 30.0, lcls: 4}]);
  const port = `Gi1/0/${rnd(2, 46)}`, vlan = rnd(20, 90), sw = `SW-${rnd(1, 9)}`;
  const kase = pickOne(['class', 'budget', 'length', 'vlan']);
  const O = ['Per-port power class is too low', 'Switch PoE budget is exhausted', 'Cable run exceeds 100 meters', 'Port is in the wrong VLAN'];
  const ci = {class: 0, budget: 1, length: 2, vlan: 3}[kase];
  const sym = {class: 'powers on, but reboots whenever it is under heavy load', budget: 'shows no power or link lights at all', length: 'powers on, but its connection drops repeatedly and the port logs CRC errors', vlan: `powers on but receives a 169.254.x.x address, while identical devices in VLAN ${vlan} work normally`}[kase];
  const total = pickOne([370, 740, 1100]), used = kase === 'budget' ? total - pickOne([2.5, 6.8, 9.1]) : Math.round(total * (0.4 + Math.random() * 0.3) * 10) / 10;
  const oper = kase === 'budget' ? 'power-deny' : 'on', cls = kase === 'class' ? dev.lcls : dev.cls, alloc = kase === 'budget' ? 0 : kase === 'class' ? dev.low : dev.alloc;
  const len = kase === 'length' ? rnd(112, 131) : rnd(18, 84), acc = kase === 'vlan' ? 1 : vlan;
  const x = `${sw}# show power inline ${port} detail
 Operational status: ${oper}
 IEEE Class: ${kase === 'budget' ? 'n/a' : cls}
 Power allocated: ${alloc.toFixed(1)} Watts
${sw}# show power inline | include Available
Available:${total.toFixed(1)}(w)  Used:${used.toFixed(1)}(w)  Remaining:${(total - used).toFixed(1)}(w)
${sw}# show interfaces ${port} switchport | include Access Mode
Access Mode VLAN: ${acc}${acc === 1 ? ' (default)' : ''}
${sw}# test cable-diagnostics tdr interface ${port}  (summary)
Pair A-D  Length ${len} +/- 3 m  Status Normal`;
  const q = `A newly installed ${dev.n} on ${port} ${sym}. The datasheet lists ${dev.std}. Given the output, which of the following is the MOST likely cause?`;
  const E = {
    class: `The port allocated ${dev.low.toFixed(1)} W (Class ${dev.lcls}), but the device needs up to ${dev.w} W. It runs at idle and browns out under load. The budget still has ${(total - used).toFixed(1)} W, so the per-port class is the limit. Enable the higher PoE standard on the port or use an injector.`,
    budget: `The port shows power-deny and only ${(total - used).toFixed(1)} W of the switch budget remains, less than the device needs, so the switch refuses power. Free up budget, add a power supply, or use an injector.`,
    length: `The TDR shows ${len} m, past the 100 m twisted-pair channel limit. Power still arrives, but the data signal degrades into CRC errors and drops. Shorten the run or add a switch or fiber.`,
    vlan: `Power is fine (Class ${dev.cls}, ${dev.alloc.toFixed(1)} W allocated), but the port is in access VLAN 1 instead of VLAN ${vlan}, so the device never reaches its DHCP scope and falls back to APIPA.`
  }[kase];
  const W = [`The port allocated ${alloc.toFixed(1)} W, enough for this device.`, `${(total - used).toFixed(1)} W remains in the budget.`, `The TDR length is ${len} m, within 100 m.`, `The port is in VLAN ${acc}, the correct VLAN.`];
  if (kase === 'budget') W[0] = 'The port never got an allocation; the denial comes from the switch-wide budget.';
  const cands = [0, 1, 2, 3].filter(i => i !== ci).map(i => ({v: O[i], w: W[i]}));
  return build('poe', {d: 5, obj: '5.2', t: 'physical', q, x, e: E}, O[ci], cands);
}

function genTrunk() {
  const V = pickOne([30, 40, 50, 60, 70, 80, 90, 110, 120]);
  const others = shuffle([10, 20, 25, 35, 45, 100].filter(v => v !== V)).slice(0, 2).sort((a, b) => a - b);
  const kase = pickOne(['allowed', 'vlandb', 'native', 'helper']);
  const dhcp = `10.1.1.${rnd(5, 60)}`;
  const all = [1, ...others, V].sort((a, b) => a - b).join(','), noV = [1, ...others].join(',');
  const s1Allowed = kase === 'allowed' ? noV : pickOne(['1-4094', all]), s1Active = kase === 'allowed' ? noV : all;
  const s2Active = kase === 'vlandb' ? noV : all, s2Native = kase === 'native' ? V : 1;
  const tr = (sw, p, nat, al, ac) => `${sw}# show interfaces ${p} trunk
Port       Mode  Encapsulation  Status    Native vlan
${p.padEnd(11)}on    802.1q         trunking  ${nat}
Port       Vlans allowed on trunk
${p.padEnd(11)}${al}
Port       Vlans allowed and active in management domain
${p.padEnd(11)}${ac}`;
  const x = tr('SW1', 'Gi1/0/48', 1, s1Allowed, s1Active) + '\n\n' + tr('SW2', 'Gi1/0/1', s2Native, '1-4094', s2Active) +
    `\n\nSW1# show running-config interface vlan ${V}\ninterface Vlan${V}\n ip address 10.${V}.0.1 255.255.255.0${kase === 'helper' ? '' : `\n ip helper-address ${dhcp}`}`;
  const q = `Clients in VLAN ${V} on access switch SW2 have no network connectivity. Clients in VLANs ${others.join(' and ')} on SW2 are unaffected. SW1 is the core switch and hosts all SVIs; the DHCP server is ${dhcp}. Given the output, which of the following is the MOST likely cause?`;
  const O = [`VLAN ${V} is not allowed on the trunk`, `VLAN ${V} does not exist on SW2`, 'Native VLAN mismatch on the trunk', `No IP helper on the VLAN ${V} SVI`];
  const ci = {allowed: 0, vlandb: 1, native: 2, helper: 3}[kase];
  const E = {
    allowed: `SW1's trunk allows only ${noV}, so VLAN ${V} frames from SW2 are dropped at the core. Add VLAN ${V} to SW1's allowed list.`,
    vlandb: `SW2 allows 1-4094 but VLAN ${V} isn't active in its management domain, meaning the VLAN isn't in SW2's VLAN database. Its access ports go inactive. Create VLAN ${V} on SW2.`,
    native: `SW2 uses VLAN ${V} as its native VLAN, so VLAN ${V} traffic crosses the trunk untagged and SW1 places it in its own native VLAN 1. The clients land in the wrong VLAN. Match the native VLAN on both ends.`,
    helper: `The trunk carries VLAN ${V} end to end, but the VLAN ${V} SVI has no ip helper-address, so DHCP broadcasts never reach ${dhcp} and clients fall back to APIPA. Add the helper.`
  }[kase];
  const W = [`SW1 allows ${s1Allowed}, which includes VLAN ${V}.`, `VLAN ${V} is active in SW2's management domain, so it exists there.`, `Both ends use native VLAN 1.`, `The SVI has ip helper-address ${dhcp}.`];
  const cands = [0, 1, 2, 3].filter(i => i !== ci).map(i => ({v: O[i], w: W[i]}));
  return build('trunk', {d: 5, obj: '5.3', t: 'switching', q, x, e: E}, O[ci], cands);
}

