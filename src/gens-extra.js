/* ---------- More fresh-numbers generators (CCNA, Security+, Server+, Linux+, AFOQT) ---------- */
const fmtN = n => n.toLocaleString('en-US');
const money = n => '$' + Math.round(n).toLocaleString('en-US');

// CCNA: ACL wildcard masks
function genWildcard() {
  const p = rnd(19, 29), size = 2 ** (32 - p);
  const first = pickOne([[10, rnd(0, 255)], [172, rnd(16, 31)], [192, 168]]);
  const net = netOf(ip2n([...first, rnd(0, 255), rnd(0, 255)].join('.')), p), bc = net + size - 1;
  const wc = x => n2ip(2 ** (32 - x) - 1);
  if (Math.random() < .5) {
    const q = `An engineer must write a standard ACL entry that matches every address in ${n2ip(net)}/${p}. Which of the following entries is correct?`;
    const e = `A wildcard mask is the inverse of the subnet mask: 255.255.255.255 − ${maskStr(p)} = ${wc(p)}. Zero bits must match; one bits are ignored.`;
    return build('wildcard', {d: 5, obj: '5.6', t: 'acl', q, e}, `access-list 10 permit ${n2ip(net)} ${wc(p)}`,
      [{v: `access-list 10 permit ${n2ip(net)} ${maskStr(p)}`, w: 'That uses the subnet mask, but ACLs take a wildcard mask.'},
       {v: `access-list 10 permit ${n2ip(net)} ${wc(p + 1)}`, w: `That wildcard covers only a /${p + 1}, half the subnet.`},
       {v: `access-list 10 permit ${n2ip(net)} ${wc(p - 1)}`, w: `That wildcard covers a /${p - 1}, twice the subnet.`},
       {v: `access-list 10 permit ${n2ip(bc)} ${wc(p)}`, w: 'The address should be the network ID; this one is the broadcast.'}]);
  }
  const inside = net + rnd(1, size - 2);
  const q = `Given the ACL entry below, which of the following source addresses is permitted?`;
  const x = `access-list 20 permit ${n2ip(net)} ${wc(p)}\naccess-list 20 deny   any`;
  const e = `Wildcard ${wc(p)} ignores the last ${32 - p} bits, so the entry matches ${n2ip(net)} through ${n2ip(bc)}.`;
  return build('wildcard', {d: 5, obj: '5.6', t: 'acl', q, x, e}, n2ip(inside),
    [{v: n2ip(bc + 1 + rnd(0, size - 1)), w: 'That address is past the matched range.'}, {v: n2ip(net - 1 - rnd(0, size - 1)), w: 'That address is before the matched range.'},
     {v: n2ip(net + size * 2 + rnd(1, size - 2)), w: 'That address is outside the matched range.'}, {v: n2ip(net + size * 3 + rnd(1, size - 2)), w: 'That address is outside the matched range.'}]);
}

// Security+: quantitative risk
function genAle() {
  const av = pickOne([40000, 60000, 80000, 120000, 150000, 250000, 400000]);
  const ef = pickOne([10, 20, 25, 30, 40, 50, 75]), aro = pickOne([0.1, 0.2, 0.25, 0.5, 2, 3, 4]);
  const sle = av * ef / 100, ale = sle * aro;
  const asset = pickOne(['customer database server', 'warehouse inventory system', 'branch office', 'e-commerce web cluster', 'point-of-sale network']);
  const aroTxt = aro < 1 ? `once every ${Math.round(1 / aro)} years` : `${aro} times per year`;
  const ask = pickOne(['ALE', 'SLE']);
  const q = `A ${asset} is valued at ${money(av)}. A specific threat would destroy ${ef}% of its value each time it occurs, and is expected ${aroTxt}. What is the ${ask === 'ALE' ? 'annualized loss expectancy (ALE)' : 'single loss expectancy (SLE)'}?`;
  const e = `SLE = asset value × exposure factor = ${money(av)} × ${ef}% = ${money(sle)}. ALE = SLE × ARO = ${money(sle)} × ${aro} = ${money(ale)}.`;
  const correct = ask === 'ALE' ? money(ale) : money(sle);
  const cands = ask === 'ALE'
    ? [{v: money(sle), w: "That's the SLE; multiply by the ARO for the yearly figure."}, {v: money(av * aro), w: 'That skips the exposure factor.'}, {v: money(ale / aro / aro), w: 'That divides by the ARO instead of multiplying.'}, {v: money(av * ef), w: 'That treats the percentage as a whole number.'}]
    : [{v: money(ale), w: "That's the ALE (SLE × ARO), not a single event."}, {v: money(av), w: "That's the full asset value; only the exposure factor portion is lost."}, {v: money(av * (100 - ef) / 100), w: "That's the value that survives, not the loss."}, {v: money(sle * 2), w: 'That double-counts the loss.'}];
  return build('ale', {d: 5, obj: '5.2', t: 'risk', q, e}, correct, cands);
}

// Server+: RAID capacity and fault tolerance
function genRaid() {
  const lvl = pickOne(['0', '1', '5', '6', '10']);
  const n = lvl === '1' ? 2 : lvl === '10' ? pickOne([4, 6, 8]) : pickOne([3, 4, 5, 6, 8]);
  const sz = pickOne([1, 2, 4, 8, 12]);
  if (lvl === '6' && n < 4) return null;
  const cap = {'0': n * sz, '1': sz, '5': (n - 1) * sz, '6': (n - 2) * sz, '10': n / 2 * sz}[lvl];
  const tol = {'0': 'no drive failures', '1': 'one drive failure', '5': 'one drive failure', '6': 'any two drive failures', '10': 'one drive failure per mirrored pair'}[lvl];
  const tb = v => `${v} TB usable`;
  const q = `A server has ${n} × ${sz} TB drives configured as RAID ${lvl}. Which of the following describes the array's usable capacity?`;
  const e = `RAID ${lvl} with ${n} drives of ${sz} TB: ${{'0': 'striping, no redundancy, all capacity usable', '1': 'mirroring, capacity of one drive', '5': 'one drive’s worth of parity', '6': 'two drives’ worth of parity', '10': 'mirrored pairs striped together, half the raw capacity'}[lvl]}, so ${cap} TB usable. It tolerates ${tol}.`;
  const alts = [n * sz, (n - 1) * sz, (n - 2) * sz, n / 2 * sz, sz].filter(v => v > 0 && v !== cap);
  const cands = [...new Set(alts)].map(v => ({v: tb(v), w: v === n * sz ? "That's the raw total; it ignores redundancy." : v === (n - 1) * sz ? 'That reserves one drive for parity, as RAID 5 does.' : v === (n - 2) * sz ? 'That reserves two drives for parity, as RAID 6 does.' : v === n / 2 * sz ? 'That halves the capacity, as mirroring does.' : "That's a single drive's capacity, as RAID 1 provides."}));
  return build('raid', {d: 1, obj: '1.2', t: 'storage', q, e}, tb(cap), cands);
}

// Linux+: permissions and umask
function genPerm() {
  const sym = d => (d & 4 ? 'r' : '-') + (d & 2 ? 'w' : '-') + (d & 1 ? 'x' : '-');
  const kind = pickOne(['octal', 'symbolic', 'umask']);
  if (kind === 'umask') {
    const um = pickOne(['022', '027', '077', '002', '007', '026']);
    const f = [6, 6, 6].map((b, i) => b & ~Number(um[i])), d = [7, 7, 7].map((b, i) => b & ~Number(um[i]));
    const isDir = Math.random() < .4, r = isDir ? d : f;
    const q = `A user's umask is ${um}. The user creates a new ${isDir ? 'directory' : 'regular file'}. Which permissions will it have?`;
    const e = `New files start from 666 and directories from 777; the umask bits are removed. ${isDir ? '777' : '666'} minus ${um} = ${r.join('')} (${r.map(sym).join('')}).`;
    const other = isDir ? f : d;
    return build('perm', {d: 3, obj: '3.1', t: 'permissions', q, e}, `${r.join('')} (${r.map(sym).join('')})`,
      [{v: `${other.join('')} (${other.map(sym).join('')})`, w: `That's what a new ${isDir ? 'file' : 'directory'} would get.`},
       {v: `${um} (${[...um].map(Number).map(sym).join('')})`, w: 'The umask lists bits to remove, not the resulting permissions.'},
       {v: `${[7, 7, 7].map((b, i) => b - Number(um[i]) + (isDir ? 0 : 1)).join('')} (${[7, 7, 7].map((b, i) => b - Number(um[i]) + (isDir ? 0 : 1)).map(v => sym(v & 7)).join('')})`, w: 'That subtraction mixes up the starting mode.'},
       {v: '644 (rw-r--r--)', w: 'That would come from umask 022 on a file.'}, {v: '755 (rwxr-xr-x)', w: 'That would come from umask 022 on a directory.'}]);
  }
  const digs = [pickOne([7, 6, 7, 5]), pickOne([5, 4, 0, 7, 6]), pickOne([0, 4, 5, 1])];
  const oct = digs.join(''), s = digs.map(sym).join('');
  const file = pickOne(['deploy.sh', 'backup.tar.gz', 'app.conf', 'report.csv', 'id_rsa']);
  if (kind === 'octal') {
    const q = `An administrator wants ${file} to have the permissions ${s}. Which command will set them?`;
    const e = `r=4, w=2, x=1 per triplet: ${digs.map((d, i) => `${['owner', 'group', 'others'][i]} ${sym(d)} = ${d}`).join(', ')}, so chmod ${oct}.`;
    const swap = [digs[1], digs[0], digs[2]].join(''), rev = [...digs].reverse().join('');
    return build('perm', {d: 3, obj: '3.1', t: 'permissions', q, e}, `chmod ${oct} ${file}`,
      [{v: `chmod ${swap} ${file}`, w: 'That swaps the owner and group triplets.'}, {v: `chmod ${rev} ${file}`, w: 'That reverses the order (owner comes first).'},
       {v: `chmod ${digs.map(d => (d & 4 ? 1 : 0) + (d & 2 ? 2 : 0) + (d & 1 ? 4 : 0)).join('')} ${file}`, w: 'That uses r=1 and x=4; it is r=4, w=2, x=1.'}, {v: `chmod ${digs.map(d => 7 - d).join('')} ${file}`, w: "That's the inverse, which is how a umask is written."}]);
  }
  const q = `Running ls -l shows ${file} as -${s}. Which octal mode does this represent?`;
  const e = `Owner ${sym(digs[0])} = ${digs[0]}, group ${sym(digs[1])} = ${digs[1]}, others ${sym(digs[2])} = ${digs[2]}: ${oct}.`;
  return build('perm', {d: 3, obj: '3.1', t: 'permissions', q, e}, oct,
    [{v: [digs[1], digs[0], digs[2]].join(''), w: 'That swaps owner and group.'}, {v: digs.map(d => 7 - d).join(''), w: "That's the inverse of the mode."},
     {v: digs.map(d => (d & 4 ? 1 : 0) + (d & 2 ? 2 : 0) + (d & 1 ? 4 : 0)).join(''), w: 'That uses r=1 and x=4.'}, {v: [...digs].reverse().join(''), w: 'That reverses the order.'}]);
}

/* ----- AFOQT: five options, exam-pace timing ----- */
const near = (v, spread, fmt = x => String(x)) => { const s = new Set([v]); const out = []; let k = 0; while (out.length < 6 && k < 60) { k++; const d = Math.max(1, Math.round(spread * (0.3 + Math.random()))) * (Math.random() < .5 ? -1 : 1); const c = v + d; if (c > 0 && !s.has(c)) { s.add(c); out.push({v: fmt(c), w: 'That number comes from a common slip in setup or arithmetic.'}); } } return out; };

function genTable() {
  const N = 6, xs = [], ys = [];
  for (let i = -N; i <= N; i += 2) xs.push(i);
  for (let i = N; i >= -N; i -= 2) ys.push(i);
  const base = rnd(18, 40), cell = {};
  ys.forEach((y, r) => xs.forEach((x, c) => { cell[x + ',' + y] = base + c * rnd(2, 3) + r * rnd(1, 3) + rnd(0, 2); }));
  const X = pickOne(xs), Y = pickOne(ys), v = cell[X + ',' + Y];
  const head = 'Y\\X  ' + xs.map(x => String(x).padStart(4)).join('');
  const rows = ys.map(y => String(y).padStart(3) + '  ' + xs.map(x => String(cell[x + ',' + y]).padStart(4)).join('')).join('\n');
  const traps = [[Y, X, 'That swaps X and Y.'], [X + 2, Y, 'That is one column off.'], [X - 2, Y, 'That is one column off.'], [X, Y + 2, 'That is one row off.'], [X, Y - 2, 'That is one row off.'], [-X, Y, 'That flips the sign of X.'], [X, -Y, 'That flips the sign of Y.']];
  const cands = traps.filter(([a, b]) => cell[a + ',' + b] != null).map(([a, b, w]) => ({v: String(cell[a + ',' + b]), w}));
  return build('table', {d: 8, obj: 'TR', t: 'tr', q: `Using the table, find the value at X = ${X}, Y = ${Y}.`, x: head + '\n' + rows, e: `Go across the top to X = ${X}, then down to the row for Y = ${Y}: ${v}. Columns are X, rows are Y; check both signs.`}, String(v), shuffle(cands), 5);
}

function genArith() {
  const t = pickOne(['rate', 'percent', 'avg', 'work', 'ratio', 'fuel']);
  if (t === 'rate') {
    const sp = pickOne([180, 240, 300, 360, 420, 480]), mins = pickOne([20, 40, 45, 50, 75, 90, 100]);
    const v = sp * mins / 60;
    if (!Number.isInteger(v)) return null;
    return build('arith', {d: 2, obj: 'AR', t: 'ar', q: `An aircraft cruises at ${sp} miles per hour. How many miles does it cover in ${mins} minutes?`, e: `${mins} minutes = ${mins}/60 hours. ${sp} × ${mins}/60 = ${v} miles.`}, `${v} miles`,
      [{v: `${sp * mins / 100} miles`, w: 'That treats minutes as hundredths of an hour.'}, ...near(v, v * .2, x => `${x} miles`)], 5);
  }
  if (t === 'percent') {
    const p = pickOne([1200, 1500, 2400, 3600, 4800]), d = pickOne([10, 15, 20, 25, 30]), d2 = pickOne([5, 10, 20]);
    const v = p * (1 - d / 100) * (1 - d2 / 100);
    if (!Number.isInteger(v)) return null;
    return build('arith', {d: 2, obj: 'AR', t: 'ar', q: `A radio set lists for ${money(p)}. It is discounted ${d}%, and the sale price is then discounted another ${d2}%. What is the final price?`, e: `${money(p)} × ${(1 - d / 100).toFixed(2)} × ${(1 - d2 / 100).toFixed(2)} = ${money(v)}. Successive discounts multiply; they don't add.`}, money(v),
      [{v: money(p * (1 - (d + d2) / 100)), w: `That adds the discounts to ${d + d2}%; the second applies to the reduced price.`}, ...near(v, v * .08, money)], 5);
  }
  if (t === 'avg') {
    const n = rnd(3, 5), target = pickOne([80, 85, 88, 90]), sc = Array.from({length: n}, () => rnd(target - 12, target + 6));
    const need = target * (n + 1) - sc.reduce((a, b) => a + b, 0);
    if (need < 50 || need > 100) return null;
    return build('arith', {d: 2, obj: 'AR', t: 'ar', q: `A cadet scored ${sc.join(', ')} on ${n} exams. What score is needed on the next exam to average exactly ${target}?`, e: `Total needed = ${target} × ${n + 1} = ${target * (n + 1)}. Current total = ${sc.reduce((a, b) => a + b, 0)}. Needed: ${need}.`}, String(need),
      [{v: String(target), w: 'That ignores the earlier scores.'}, ...near(need, 6)], 5);
  }
  if (t === 'work') {
    const a = pickOne([3, 4, 6, 12]), b = pickOne([4, 6, 12, 8]);
    if (a === b) return null;
    const hrs = a * b / (a + b), f = x => Number.isInteger(x) ? `${x} hours` : `${Math.round(x * 100) / 100} hours`;
    return build('arith', {d: 2, obj: 'AR', t: 'ar', q: `One crew can refuel a jet in ${a} hours; a second crew needs ${b} hours. Working together, how long will it take?`, e: `Rates add: 1/${a} + 1/${b} = ${a + b}/${a * b} per hour, so time = ${a * b}/${a + b} = ${Math.round(hrs * 100) / 100} hours.`}, f(hrs),
      [{v: f((a + b) / 2), w: 'Averaging the times ignores that the crews work at once.'}, {v: f(a + b), w: 'Adding the times is for working one after the other.'}, {v: f(Math.abs(a - b)), w: 'Subtracting times has no meaning here.'}, {v: f(Math.min(a, b) / 2), w: 'That assumes two copies of the faster crew.'}, {v: f(Math.round(hrs * 1.5 * 100) / 100), w: 'Check the combined rate.'}], 5);
  }
  if (t === 'ratio') {
    const a = rnd(2, 5), b = rnd(3, 7), tot = (a + b) * rnd(4, 12);
    if (a === b) return null;
    const v = tot * a / (a + b);
    return build('arith', {d: 2, obj: 'AR', t: 'ar', q: `A squadron of ${tot} airmen has a ratio of ${a} officers to ${b} enlisted. How many officers are there?`, e: `${a} + ${b} = ${a + b} parts; each part is ${tot / (a + b)} people, so officers = ${a} × ${tot / (a + b)} = ${v}.`}, String(v),
      [{v: String(tot * b / (a + b)), w: "That's the enlisted count."}, {v: String(Math.round(tot * a / b)), w: 'That treats the ratio as officers to total.'}, ...near(v, 4)], 5);
  }
  const gph = pickOne([30, 40, 45, 60, 80]), hrs = pickOne([2.5, 3, 3.5, 4.5]), res = pickOne([20, 30, 45]);
  const v = Math.round(gph * hrs + gph * res / 60);
  return build('arith', {d: 2, obj: 'AR', t: 'ar', q: `A plane burns ${gph} gallons of fuel per hour. A ${hrs}-hour flight must also carry a ${res}-minute reserve. How many gallons are required?`, e: `${gph} × ${hrs} = ${gph * hrs}; reserve ${gph} × ${res}/60 = ${gph * res / 60}; total ${v} gallons.`}, `${v} gal`,
    [{v: `${gph * hrs} gal`, w: 'That forgets the reserve.'}, {v: `${Math.round(gph * hrs + res)} gal`, w: 'That adds minutes as gallons.'}, ...near(v, 15, x => `${x} gal`)], 5);
}

function genMath() {
  const t = pickOne(['linear', 'exp', 'circle', 'pyth', 'quad', 'slope']);
  if (t === 'linear') {
    const x = rnd(-9, 12), a = rnd(2, 9), c = rnd(1, a - 1) || 1, b = rnd(-20, 20), d = (a - c) * x + b;
    return build('math', {d: 4, obj: 'MK', t: 'mk', q: `Solve for x: ${a}x ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${c}x ${d < 0 ? '−' : '+'} ${Math.abs(d)}`, e: `Move terms: ${a}x − ${c}x = ${d} − (${b}), so ${a - c}x = ${d - b} and x = ${x}.`}, `x = ${x}`, near(x + 50, 4, v => `x = ${v - 50}`), 5);
  }
  if (t === 'exp') {
    const b = pickOne([2, 3, 5, 10]), m = rnd(2, 6), n = rnd(2, 5), k = rnd(1, 3);
    return build('math', {d: 4, obj: 'MK', t: 'mk', q: `Simplify: (${b}^${m} × ${b}^${n}) ÷ ${b}^${k}`, e: `Same base: add exponents when multiplying, subtract when dividing. ${m} + ${n} − ${k} = ${m + n - k}, so ${b}^${m + n - k}.`}, `${b}^${m + n - k}`,
      [{v: `${b}^${m * n - k}`, w: 'Exponents multiply only for a power of a power.'}, {v: `${b}^${m + n + k}`, w: 'Division subtracts exponents.'}, {v: `${b * b}^${m + n - k}`, w: "The base doesn't change."}, {v: `${b}^${Math.max(1, m * n / k | 0) + 1}`, w: 'Check the exponent rules.'}, {v: `${b}^${m + n}`, w: 'That ignores the division.'}], 5);
  }
  if (t === 'circle') {
    const r = rnd(2, 12), area = Math.random() < .5;
    const v = area ? `${r * r}π` : `${2 * r}π`;
    return build('math', {d: 4, obj: 'MK', t: 'mk', q: `A circle has a ${Math.random() < .5 ? `radius of ${r}` : `diameter of ${2 * r}`}. What is its ${area ? 'area' : 'circumference'}?`, e: area ? `A = πr² = π × ${r}² = ${r * r}π.` : `C = 2πr = 2π × ${r} = ${2 * r}π.`}, v,
      [{v: area ? `${2 * r}π` : `${r * r}π`, w: area ? "That's the circumference." : "That's the area."}, {v: area ? `${4 * r * r}π` : `${r}π`, w: 'That mixes up radius and diameter.'}, {v: area ? `${r * r * 2}π` : `${4 * r}π`, w: 'Check the formula.'}, {v: area ? `${r}π` : `${2 * r * r}π`, w: 'Check the formula.'}], 5);
  }
  if (t === 'pyth') {
    const [a, b, c] = pickOne([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]]), k = rnd(1, 4);
    const findHyp = Math.random() < .5;
    const q = findHyp ? `A right triangle has legs of ${a * k} and ${b * k}. How long is the hypotenuse?` : `A right triangle has a hypotenuse of ${c * k} and one leg of ${a * k}. How long is the other leg?`;
    const v = findHyp ? c * k : b * k;
    return build('math', {d: 4, obj: 'MK', t: 'mk', q, e: `a² + b² = c². ${findHyp ? `${a * k}² + ${b * k}² = ${(c * k) ** 2}, so c = ${c * k}` : `${(c * k) ** 2} − ${(a * k) ** 2} = ${(b * k) ** 2}, so b = ${b * k}`}.`}, String(v),
      [{v: String(findHyp ? (a + b) * k : (c - a) * k), w: 'Sides add as squares, not directly.'}, ...near(v, Math.max(2, k * 2))], 5);
  }
  if (t === 'quad') {
    const r1 = rnd(-6, 6), r2 = rnd(-6, 6); if (r1 === r2 || !r1 || !r2) return null;
    const B = -(r1 + r2), C = r1 * r2, s = v => v < 0 ? `− ${-v}` : `+ ${v}`;
    const sol = [r1, r2].sort((a, b) => a - b);
    return build('math', {d: 4, obj: 'MK', t: 'mk', q: `What are the solutions of x² ${s(B)}x ${s(C)} = 0?`, e: `Find two numbers that multiply to ${C} and add to ${B}: ${-r1} and ${-r2}. (x ${s(-r1)})(x ${s(-r2)}) = 0, so x = ${sol.join(' or x = ')}.`}, `x = ${sol[0]}, ${sol[1]}`,
      [{v: `x = ${-sol[1]}, ${-sol[0]}`, w: 'The signs are flipped: x − r = 0 means x = r.'}, {v: `x = ${sol[0]}, ${-sol[1]}`, w: 'One sign is flipped.'}, {v: `x = ${-sol[0]}, ${sol[1]}`, w: 'One sign is flipped.'}, {v: `x = ${B}, ${C}`, w: 'Those are the coefficients, not the roots.'}], 5);
  }
  const x1 = rnd(-6, 6), y1 = rnd(-6, 6), dx = pickOne([1, 2, 3, 4]) * (Math.random() < .5 ? 1 : -1), m = rnd(-4, 4) || 2;
  const x2 = x1 + dx, y2 = y1 + m * dx;
  return build('math', {d: 4, obj: 'MK', t: 'mk', q: `What is the slope of the line through (${x1}, ${y1}) and (${x2}, ${y2})?`, e: `Slope = (y₂ − y₁)/(x₂ − x₁) = (${y2} − ${y1})/(${x2} − ${x1}) = ${m * dx}/${dx} = ${m}.`}, String(m),
    [{v: String(-m), w: 'The sign flipped; keep the same point order on top and bottom.'}, {v: m !== 0 ? `1/${m}` : '1', w: "That's run over rise."}, {v: String(m * dx), w: "That's only the rise."}, {v: String(dx), w: "That's only the run."}, {v: String(m + 1), w: 'Recheck the subtraction.'}], 5);
}
