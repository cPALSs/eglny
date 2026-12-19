/* EGLNY festival-weekend sun + ground shadows.
   Site: Elk Grove Park. Dates: Sat–Sun Feb 13–14, 2027 (PST, UTC-8).
   Azimuth is clockwise from north. Shadows are planning approximations:
   open-sided canopies cast the roof, shifted along the shadow; solid
   objects cast a ground-to-top prism. Winter deciduous trees are lighter. */
(function (root) {
  const LAT = 38.3925, LON = -121.3727, TZ = -8;
  const FT = 0.3048, K = Math.cos(LAT * Math.PI / 180), MX = 111320 * K, MY = 111320;
  const DAYS = [
    { id: 'sat', label: 'Sat Feb 13', y: 2027, m: 2, d: 13 },
    { id: 'sun', label: 'Sun Feb 14', y: 2027, m: 2, d: 14 },
  ];
  const HEIGHT = { truck: 11, wcbox: 8.5, dumpster: 6, table: 2.5, stage: 3, ambulance: 9.5, genpen: 6, rideitem: 14 };
  const CANOPY = { gen: [8, 9], cook: [8, 9], tent: [9, 11] };
  const RIDE_H = [
    [/ferris/, 36], [/wrecking/, 26], [/fun house/, 24], [/falcon|justice|dora|bounty|playland/, 19],
    [/galloping|horse/, 16], [/dragon/, 14], [/round ride|kiddie/, 11], [/tea cup/, 7],
    [/ticket/, 9], [/antique car/, 5],
  ];

  const toM = (ll, o) => [(ll[0] - o[0]) * MX, (ll[1] - o[1]) * MY];
  const fromM = (m, o) => [+(o[0] + m[0] / MX).toFixed(7), +(o[1] + m[1] / MY).toFixed(7)];
  const closeRing = g => { const a = g[0], b = g[g.length - 1]; return (a[0] === b[0] && a[1] === b[1]) ? g : [...g, a]; };
  const ringOpen = g => { const r = closeRing(g); return r.slice(0, -1); };

  function dayOfYear(y, m, d) {
    const N1 = Math.floor(275 * m / 9), N2 = Math.floor((m + 9) / 12);
    const N3 = 1 + Math.floor((y - 4 * Math.floor(y / 4) + 2) / 3);
    return N1 - N2 * N3 + d - 30;
  }

  function position(day, minutes) {
    const y = day.y, m = day.m, d = day.d, N = dayOfYear(y, m, d);
    const hour = minutes / 60;
    const gamma = 2 * Math.PI / 365 * (N - 1 + (hour - 12) / 24);
    const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
      - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
    const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
      - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
      - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
    const tst = hour * 60 + eqtime + 4 * LON - 60 * TZ;
    const ha = tst / 4 - 180;
    const latR = LAT * Math.PI / 180, haR = ha * Math.PI / 180;
    const cosZen = Math.sin(latR) * Math.sin(decl) + Math.cos(latR) * Math.cos(decl) * Math.cos(haR);
    const zen = Math.acos(Math.max(-1, Math.min(1, cosZen))) * 180 / Math.PI;
    const el = 90 - zen;
    let az = Math.acos(Math.max(-1, Math.min(1,
      (Math.sin(latR) * Math.cos(zen * Math.PI / 180) - Math.sin(decl))
      / (Math.cos(latR) * Math.sin(zen * Math.PI / 180))))) * 180 / Math.PI;
    if (ha > 0) az = 360 - az;
    az = (180 - az + 360) % 360;   // NOAA intermediate → clockwise from north
    return { el, az, up: el > 0.4, decl: decl * 180 / Math.PI, eqtime };
  }

  function compass(az) {
    const names = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return names[Math.round(((az % 360) + 360) % 360 / 22.5) % 16];
  }

  function fmtTime(mins) {
    const h = Math.floor(mins / 60), m = mins % 60, ap = h >= 12 ? 'PM' : 'AM';
    return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ap}`;
  }

  function shadowVec(el, az) {
    const elev = Math.max(el, 1.2) * Math.PI / 180;
    const shAz = (az + 180) % 360 * Math.PI / 180;
    return { e: Math.sin(shAz), n: Math.cos(shAz), invTan: 1 / Math.tan(elev) };
  }

  function offsetPt(p, h, vec) {
    const L = h * vec.invTan;
    return [p[0] + vec.e * L, p[1] + vec.n * L];
  }

  function hull(pts) {
    const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (P.length <= 2) return P;
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lower = [];
    for (const p of P) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop(); lower.push(p); }
    const upper = [];
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop(); upper.push(p); }
    lower.pop(); upper.pop();
    return lower.concat(upper);
  }

  function circle(c, r, n = 20) {
    const out = [];
    for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n; out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
    return out;
  }

  function polyAreaM(g) {
    const o = g[0]; let A = 0;
    for (let i = 0; i < g.length; i++) { const a = toM(g[i], o), b = toM(g[(i + 1) % g.length], o); A += a[0] * b[1] - b[0] * a[1]; }
    return A / 2;
  }

  function canopyFt(f) {
    const c = CANOPY[f.style];
    if (!c || f.vehicle || /riser|stage|truck|trailer/i.test(f.name || '')) return null;
    const big = Math.abs(polyAreaM(f.geom)) > 100;
    return big ? [10, 17, 'gable'] : c;
  }

  function heightFt(f) {
    const n = f.name || '';
    if (/riser/i.test(n)) return 3;
    if (/changing|truck/i.test(n)) return 11;
    if (/seating/i.test(n)) return 1.5;
    if (f.style === 'rideitem') {
      const hit = RIDE_H.find(([re]) => re.test(n.toLowerCase()));
      return hit ? hit[1] : 14;
    }
    return HEIGHT[f.style] || 0;
  }

  function feat(ringM, origin, props) {
    const ring = closeRing(ringM).map(p => fromM(p, origin));
    return { type: 'Feature', properties: props, geometry: { type: 'Polygon', coordinates: [ring] } };
  }

  function roofShadow(verts, vec, origin, props, out) {
    const proj = verts.map(v => offsetPt([v[0], v[1]], v[2], vec));
    const h = hull(proj);
    if (h.length >= 3) out.push(feat(h, origin, props));
  }

  function prismShadow(ringM, h, vec, origin, props, out) {
    if (h <= 0.05 || ringM.length < 3) return;
    const top = ringM.map(p => offsetPt(p, h, vec));
    const hll = hull(ringM.concat(top));
    if (hll.length >= 3) out.push(feat(hll, origin, props));
  }

  function gableRoof(geom) {
    const g = ringOpen(geom); if (g.length < 4) return null;
    const o = g[0], M = g.slice(0, 4).map(p => toM(p, o));
    const d = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
    let [a, b, c, e] = M; if (d(a, b) < d(b, c)) [a, b, c, e] = [b, c, e, a];
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    return { o, eave: [a, b, c, e], ridge: [mid(a, e), mid(b, c)] };
  }

  function popupRoof(geom) {
    const g = ringOpen(geom), o = g[0], M = g.map(p => toM(p, o));
    const c = [M.reduce((s, p) => s + p[0], 0) / M.length, M.reduce((s, p) => s + p[1], 0) / M.length];
    return { o, eave: M, peak: c };
  }

  function addFence(f, vec, origin, out) {
    const H = (f.fence.h_ft || 6) * FT, g = ringOpen(f.geom), o = g[0];
    const edges = f.fence.edges || g.map((_, i) => i);
    for (const i of edges) {
      const A = toM(g[i], o), B = toM(g[(i + 1) % g.length], o);
      const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy); if (L < 0.2) continue;
      const nx = -dy / L * 0.08, ny = dx / L * 0.08;
      const wall = [[A[0] + nx, A[1] + ny], [B[0] + nx, B[1] + ny], [B[0] - nx, B[1] - ny], [A[0] - nx, A[1] - ny]];
      prismShadow(wall, H, vec, o, { kind: 'fence', name: f.name, op: 0.34 }, out);
    }
  }

  function addGrove(f, vec, origin, out) {
    const md = f.model, R = md.radius_ft * FT, cLL = md.center, o = cLL;
    const r0 = R * 0.37, r1 = R * 0.9, z = 3.5;
    for (const sc of md.sectors || []) {
      const a0 = sc.from * Math.PI / 180, a1 = sc.to * Math.PI / 180;
      const n = Math.max(6, Math.round(Math.abs(a1 - a0) / (8 * Math.PI / 180)));
      const outer = [], inner = [];
      for (let i = 0; i <= n; i++) {
        const a = a0 + (a1 - a0) * i / n;
        outer.push([Math.cos(a) * r1, Math.sin(a) * r1]);
        inner.push([Math.cos(a) * r0, Math.sin(a) * r0]);
      }
      const ring = outer.concat(inner.reverse());
      const shifted = ring.map(p => offsetPt(p, z, vec));
      out.push(feat(shifted, o, { kind: 'canopy', name: 'Rotary Grove canopy', op: 0.42 }));
    }
  }

  function addPavilion(f, vec, origin, out) {
    const g = ringOpen(f.geom), o = g[0], M = g.map(p => toM(p, o));
    const wall = (f.model.wall_ft || 10) * FT, ridge = (f.model.ridge_ft || 42) * FT;
    prismShadow(M, wall, vec, o, { kind: 'solid', name: 'Pavilion', op: 0.5 }, out);
    const c = [M.reduce((s, p) => s + p[0], 0) / M.length, M.reduce((s, p) => s + p[1], 0) / M.length];
    const verts = M.map(p => [p[0], p[1], wall]).concat([[c[0], c[1], ridge]]);
    roofShadow(verts, vec, o, { kind: 'solid', name: 'Pavilion roof', op: 0.5 }, out);
  }

  function buildShadows(DATA, TREES, pos) {
    const out = [];
    if (!pos || !pos.up) return { type: 'FeatureCollection', features: out };
    const vec = shadowVec(pos.el, pos.az);
    const origin = [LON, LAT];

    for (const t of TREES || []) {
      const lon = t[0], lat = t[1], H = t[2], R0 = t[3];
      const con = H / (2 * R0) >= 1.3;
      const R = con ? Math.max(R0, H * 0.17) : R0 * 0.55;
      const h = con ? H * 0.82 : H * 0.62;
      const c = offsetPt([0, 0], h, vec);
      const o = [lon, lat];
      out.push(feat(circle(c, R, con ? 16 : 14), o, {
        kind: con ? 'tree' : 'tree-bare', name: con ? 'Conifer' : 'Park tree (winter)',
        op: con ? 0.46 : 0.28,
      }));
    }

    for (const feats of Object.values(DATA || {})) for (const f of feats) {
      if (f.model && f.model.type === 'pavilion') { addPavilion(f, vec, origin, out); continue; }
      if (f.model && f.model.type === 'grove') { addGrove(f, vec, origin, out); continue; }
      if (f.fence && f.kind === 'poly') addFence(f, vec, origin, out);
      if (f.kind === 'pt' && f.style === 'light') {
        const o = f.geom, mast = 9;
        prismShadow(circle([0, 0], 0.18, 8), mast, vec, o, { kind: 'solid', name: f.name, op: 0.36 }, out);
        continue;
      }
      if (f.kind !== 'poly') continue;
      const can = canopyFt(f);
      if (can) {
        if (can[2] === 'gable') {
          const gb = gableRoof(f.geom); if (!gb) continue;
          const eave = can[0] * FT, top = can[1] * FT;
          const verts = gb.eave.map(p => [p[0], p[1], eave]).concat(gb.ridge.map(p => [p[0], p[1], top]));
          roofShadow(verts, vec, gb.o, { kind: 'canopy', name: f.name, op: 0.5 }, out);
        } else {
          const pr = popupRoof(f.geom), eave = can[0] * FT, top = can[1] * FT;
          const verts = pr.eave.map(p => [p[0], p[1], eave]).concat([[pr.peak[0], pr.peak[1], top]]);
          roofShadow(verts, vec, pr.o, { kind: 'canopy', name: f.name, op: 0.5 }, out);
        }
        continue;
      }
      const h = heightFt(f) * FT;
      if (h > 0) {
        const g = ringOpen(f.geom), o = g[0], M = g.map(p => toM(p, o));
        prismShadow(M, h, vec, o, { kind: 'solid', name: f.name, op: 0.5 }, out);
      }
    }
    return { type: 'FeatureCollection', features: out };
  }

  function pip(pt, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      if (((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / ((yj - yi) || 1e-15) + xi)) inside = !inside;
    }
    return inside;
  }

  function shadeAt(fc, lngLat) {
    const hits = [];
    for (const f of fc.features || []) {
      const ring = f.geometry.coordinates[0];
      if (pip(lngLat, ring) && f.properties && f.properties.name) hits.push(f.properties.name);
    }
    return [...new Set(hits)];
  }

  function sunVector3(pos) {
    const az = pos.az * Math.PI / 180, el = Math.max(pos.el, 0) * Math.PI / 180;
    return { x: Math.sin(az) * Math.cos(el), y: Math.cos(az) * Math.cos(el), z: Math.sin(el) };
  }

  root.EglnySun = { DAYS, LAT, LON, position, compass, fmtTime, buildShadows, shadeAt, sunVector3, shadowVec };
})(typeof window !== 'undefined' ? window : globalThis);
