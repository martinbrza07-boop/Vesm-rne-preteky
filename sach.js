/* Šachový stroj: pravidlá a súper. Pole 0 = a8, 63 = h1. Biele figúrky sú kladné: 1 pešiak, 2 jazdec, 3 strelec, 4 veža, 5 dáma, 6 kráľ. */
window.SACH = (() => {
  const KON = [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
  const SIK = [[1,1],[1,-1],[-1,1],[-1,-1]], ROV = [[1,0],[-1,0],[0,1],[0,-1]], VSE = [...ROV, ...SIK];
  const SMER = { 3: SIK, 4: ROV, 5: VSE };
  const start = () => ({ b: [-4,-2,-3,-5,-6,-3,-2,-4, ...Array(8).fill(-1), ...Array(32).fill(0), ...Array(8).fill(1), 4,2,3,5,6,3,2,4], t: 1, c: 15, e: -1, h: 0 });

  /* Je pole i napadnuté stranou t? */
  const utok = (b, i, t) => {
    const x = i & 7, y = i >> 3;
    for (const d of [-1, 1]) { const X = x + d, Y = y + t; if (X >= 0 && X < 8 && Y >= 0 && Y < 8 && b[Y * 8 + X] === t) return true; }
    for (const [dx, dy] of KON) { const X = x + dx, Y = y + dy; if (X >= 0 && X < 8 && Y >= 0 && Y < 8 && b[Y * 8 + X] === 2 * t) return true; }
    for (let k = 0; k < 8; k++) {
      const [dx, dy] = VSE[k]; let X = x + dx, Y = y + dy, n = 1;
      while (X >= 0 && X < 8 && Y >= 0 && Y < 8) {
        const p = b[Y * 8 + X] * t;
        if (p) { if (p === 5 || (p === 6 && n === 1) || p === (k < 4 ? 4 : 3)) return true; break; }
        X += dx; Y += dy; n++;
      }
    }
    return false;
  };
  const vSachu = (s, t = s.t) => utok(s.b, s.b.indexOf(6 * t), -t);

  /* Ťah = { z: odkiaľ, na: kam, p: premena } */
  const tah = (s, m) => {
    const b = s.b.slice(), p = b[m.z], t = s.t, a = Math.abs(p), cap = b[m.na];
    b[m.na] = m.p ? m.p * t : p; b[m.z] = 0;
    let e = -1, c = s.c;
    if (a === 1) { if (m.na === s.e) b[m.na + 8 * t] = 0; if (Math.abs(m.na - m.z) === 16) e = (m.na + m.z) / 2; }
    if (a === 6) {
      if (m.na - m.z === 2) { b[m.na - 1] = b[m.na + 1]; b[m.na + 1] = 0; }
      if (m.na - m.z === -2) { b[m.na + 1] = b[m.na - 2]; b[m.na - 2] = 0; }
      c &= t > 0 ? 12 : 3;
    }
    for (const i of [m.z, m.na]) { if (i === 63) c &= ~1; if (i === 56) c &= ~2; if (i === 7) c &= ~4; if (i === 0) c &= ~8; }
    return { b, t: -t, c, e, h: a === 1 || cap ? 0 : s.h + 1 };
  };

  const skoro = (s, ib) => {
    const { b, t } = s, o = [];
    for (let i = 0; i < 64; i++) {
      const a = b[i] * t; if (a <= 0) continue;
      const x = i & 7, y = i >> 3;
      if (a === 1) {
        const pr = (z, na) => { const r = na >> 3; if (r === 0 || r === 7) for (const p of [5, 4, 3, 2]) o.push({ z, na, p }); else o.push({ z, na }); };
        const n = i - 8 * t;
        if (!ib && !b[n]) { pr(i, n); if (y === (t > 0 ? 6 : 1) && !b[n - 8 * t]) o.push({ z: i, na: n - 8 * t }); }
        else if (ib && !b[n] && (n >> 3 === 0 || n >> 3 === 7)) pr(i, n);
        for (const d of [-1, 1]) if (x + d >= 0 && x + d < 8) { const q = n + d; if (b[q] * t < 0 || q === s.e) pr(i, q); }
      } else if (a === 2 || a === 6) {
        for (const [dx, dy] of a === 2 ? KON : VSE) { const X = x + dx, Y = y + dy; if (X < 0 || X > 7 || Y < 0 || Y > 7) continue; const q = b[Y * 8 + X] * t; if (q < 0 || (!q && !ib)) o.push({ z: i, na: Y * 8 + X }); }
        if (a === 6 && !ib) {
          const [K, D] = t > 0 ? [1, 2] : [4, 8];
          if (s.c & K && !b[i + 1] && !b[i + 2] && !utok(b, i, -t) && !utok(b, i + 1, -t)) o.push({ z: i, na: i + 2 });
          if (s.c & D && !b[i - 1] && !b[i - 2] && !b[i - 3] && !utok(b, i, -t) && !utok(b, i - 1, -t)) o.push({ z: i, na: i - 2 });
        }
      } else for (const [dx, dy] of SMER[a]) {
        let X = x + dx, Y = y + dy;
        while (X >= 0 && X < 8 && Y >= 0 && Y < 8) { const q = b[Y * 8 + X] * t; if (q > 0) break; if (q || !ib) o.push({ z: i, na: Y * 8 + X }); if (q) break; X += dx; Y += dy; }
      }
    }
    return o;
  };
  const tahy = (s, ib) => skoro(s, ib).filter(m => !vSachu(tah(s, m), s.t));

  const kluc = s => s.b.join('') + s.t + s.c + s.e;
  /* Koniec partie: 'mat', 'pat', 'remiza' alebo '' */
  const koniec = (s, hist = []) => {
    if (!tahy(s).length) return vSachu(s) ? 'mat' : 'pat';
    const f = s.b.filter(p => p && Math.abs(p) !== 6);
    if (!f.length || (f.length === 1 && [2, 3].includes(Math.abs(f[0])))) return 'remiza';
    const k = kluc(s); if (s.h >= 100 || hist.filter(x => x === k).length >= 3) return 'remiza';
    return '';
  };

  const CENA = [0, 100, 320, 330, 500, 900, 0];
  const hodnota = s => {
    let v = 0, f = 0; for (const p of s.b) if (Math.abs(p) > 1 && Math.abs(p) < 6) f += CENA[Math.abs(p)];
    for (let i = 0; i < 64; i++) {
      const p = s.b[i]; if (!p) continue;
      const a = Math.abs(p), t = p > 0 ? 1 : -1, x = i & 7, y = t > 0 ? 7 - (i >> 3) : i >> 3;
      const st = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5));
      let q = CENA[a];
      if (a === 1) q += [0, 0, 4, 10, 20, 45, 90, 0][y] + (x > 1 && x < 6 && y > 1 ? 8 : 0);
      else if (a === 2) q += st * 12 - 18;
      else if (a === 3) q += st * 6 + (y === 0 ? -10 : 0);
      else if (a === 4) q += y === 6 ? 18 : x > 2 && x < 5 ? 5 : 0;
      else if (a === 5) q += st * 3;
      else q += f > 2600 ? (y === 0 ? (x === 6 || x === 2 ? 30 : 5) : -25 * y) : st * 12;
      v += q * t;
    }
    return v * s.t;
  };
  const zorad = (s, m) => m.sort((p, q) => cena(s, q) - cena(s, p)), cena = (s, m) => (s.b[m.na] ? 10 * CENA[Math.abs(s.b[m.na])] - CENA[Math.abs(s.b[m.z])] + 1000 : 0) + (m.p ? CENA[m.p] : 0);
  const tiche = (s, a, b, d) => {
    const v = hodnota(s); if (v >= b || !d) return v; if (v > a) a = v;
    for (const m of zorad(s, tahy(s, true))) { const q = -tiche(tah(s, m), -b, -a, d - 1); if (q >= b) return q; if (q > a) a = q; }
    return a;
  };
  const hladaj = (s, d, a, b, r) => {
    if (!d) return tiche(s, a, b, 4);
    const ms = tahy(s); if (!ms.length) return vSachu(s) ? -99999 + r : 0;
    for (const m of zorad(s, ms)) { const q = -hladaj(tah(s, m), d - 1, -b, -a, r + 1); if (q >= b) return q; if (q > a) a = q; }
    return a;
  };
  /* Úroveň 0 ľahká, 1 stredná, 2 ťažká */
  const super_ = (s, u, hist = []) => {
    const ms = tahy(s); if (!ms.length) return null;
    if (u === 0 && Math.random() < .45) return ms[Math.floor(Math.random() * ms.length)];
    const d = [0, 1, 2][u], sum = [90, 35, 6][u]; let naj = null, best = -1e9;
    for (const m of zorad(s, ms)) {
      const n = tah(s, m); let q = -hladaj(n, d, -1e9, -(best - sum), 1);
      if (hist.filter(x => x === kluc(n)).length > 1) q = 0;
      if (Math.abs(q) < 9e4) q += Math.random() * sum;
      if (q > best) { best = q; naj = m; }
    }
    return naj;
  };
  return { start, tah, tahy, vSachu, koniec, kluc, super: super_, hodnota, KON, SMER, VSE };
})();
