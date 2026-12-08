/* things.js: the pictures that are not people (the overhaul's things workstream). Plain JavaScript, no dependencies.
   Loads AFTER people.js. Defines window.THINGS:

     THINGS.one(spec)     ONE thing as an SVG <g> in the 160 x 190 picture box, or null when this file has no drawing of that kind (or of
                          those looks) yet: the caller then keeps its present drawing. spec is the course's entity: {is, looks, count ...};
                          count is NOT read here (the caller lays several out, as it does now).
     THINGS.kinds         the kinds drawn here so far
     THINGS.can(spec)     true when THINGS.one(spec) would draw

   Every picture: no card, no frame, transparent ground (the card face #FFFDF8 is assumed behind it); the subject fitted to x 12-148,
   y 14-176; light from the upper left (37 degrees off the vertical); flat tones: a lit tone, ONE shade tone on the side away from the
   light, a thin lighter rim on the lit edge of the large forms; no outlines; a soft shadow on the ground; no written word anywhere.
   Until people.js and index.html call THINGS.one themselves (see install below), this file wraps PICS.thing and PICS.car so that the
   pictures a lesson asks for by name are the new ones; things drawn inside other pictures (on a table, in a box, in a hand) stay as they
   were until the hook is in. */
(function(){
"use strict";
const NS = "http://www.w3.org/2000/svg", RAD = Math.PI / 180;
let seq = 0;
const uid = () => "th" + (seq++);
const r1 = n => Math.round(n * 10) / 10;
const mk = html => { const g = document.createElementNS(NS, "g"); g.innerHTML = html; return g; };

/* ---------- colour: a material is a pair [lit, shade]; the other tones are derived as the figures derive theirs ---------- */
const h2 = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const hx = a => "#" + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => { const A = h2(a), B = h2(b); return hx(A.map((v, i) => v + (B[i] - v) * t)); };
const INK = "#1d2233", FACE = "#FFFDF8";
const P = (l, s) => ({ l, s, r: mix(l, "#ffffff", 0.42), m: mix(l, s, 0.42), fl: mix(l, s, 0.62), fs: mix(s, INK, 0.2) });
const far = (p, t) => P(mix(p.l, FACE, t), mix(p.s, FACE, t));        // a thing further off: paler (the air), never darker
const C = {
  red: P("#DB4D3A", "#AB3529"), blue: P("#4489C8", "#2D659C"), green: P("#2F9160", "#1F6C46"), yellow: P("#F3BC3F", "#C8911F"),
  black: P("#4C5366", "#2C3142"), white: P("#FBF8F0", "#D9D3C4"), orange: P("#EE8B3A", "#C2651F"), purple: P("#8E6BBF", "#684A95"),
  pink: P("#EE8FA8", "#C7647F"), brown: P("#A9764A", "#7E5433"), grey: P("#AEB5C0", "#838B99"), silver: P("#C9CFD8", "#9AA2B0"),
  cream: P("#F8EBD0", "#DAC39C"), stone: P("#D6D1C6", "#A9A397"), brick: P("#CD7453", "#A05139"), wood: P("#DDAA6C", "#B58349"),
  tile: P("#DE6A45", "#AE472D"), slate: P("#6E7A92", "#4C576E"), glass: P("#CBE6F0", "#98C1D6"), leaf: P("#77B97F", "#4F9462"),
  grass: P("#B5D99A", "#94C27B"), paper: P("#FCF6E6", "#DDD1B8"), steel: P("#B9C0CB", "#8C94A3"), dark: P("#3A4254", "#272D3C"),
  gold: P("#F3BC3F", "#C8911F"), paving: P("#EAE2D0", "#D2C7B0") };
const colour = (k, def) => C[k.cn] || C[def] || def;

/* ---------- two-dimensional kit ---------- */
const fill = (d, c, x) => `<path d="${d}" fill="${c}"${x ? " " + x : ""}/>`;
const rect = (x, y, w, h, c, r, x2) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"${r ? ` rx="${r}"` : ""} fill="${c}"${x2 ? " " + x2 : ""}/>`;
const circ = (cx, cy, r, c, x) => `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="${c}"${x ? " " + x : ""}/>`;
const line = (d, c, w, x) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x ? " " + x : ""}/>`;
const poly = pts => "M" + pts.map(p => r1(p[0]) + " " + r1(p[1])).join("L") + "Z";
const rrd = (x, y, w, h, r) => `M${r1(x + r)} ${r1(y)}H${r1(x + w - r)}Q${r1(x + w)} ${r1(y)} ${r1(x + w)} ${r1(y + r)}V${r1(y + h - r)}Q${r1(x + w)} ${r1(y + h)} ${r1(x + w - r)} ${r1(y + h)}H${r1(x + r)}Q${r1(x)} ${r1(y + h)} ${r1(x)} ${r1(y + h - r)}V${r1(y + r)}Q${r1(x)} ${r1(y)} ${r1(x + r)} ${r1(y)}Z`;
const cd = (cx, cy, r) => `M${r1(cx - r)} ${r1(cy)}a${r1(r)} ${r1(r)} 0 1 0 ${r1(2 * r)} 0a${r1(r)} ${r1(r)} 0 1 0 ${r1(-2 * r)} 0Z`;
function rpoly(pts, r){                                    // a polygon with its corners rounded
  const n = pts.length; let d = "";
  for (let i = 0; i < n; i++){
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, k = Math.min(r, la / 2, lc / 2);
    const p = [b[0] + (a[0] - b[0]) * k / la, b[1] + (a[1] - b[1]) * k / la], q = [b[0] + (c[0] - b[0]) * k / lc, b[1] + (c[1] - b[1]) * k / lc];
    d += (i ? "L" : "M") + r1(p[0]) + " " + r1(p[1]) + "Q" + r1(b[0]) + " " + r1(b[1]) + " " + r1(q[0]) + " " + r1(q[1]);
  }
  return d + "Z";
}
/* a form in the figures' finish: the whole outline in the shade tone; the same outline moved toward the light leaves the ONE shade shape
   on the lower right; a thin rim of the lighter tone stays on the lit edge. k: how wide the shade is; rim: how wide the rim (0: none) */
function solid(d, p, o){
  o = o || {};
  const k = (o.k == null ? 5 : o.k) * KMUL, rim = o.rim == null ? 1.2 : o.rim, a = uid(), b = uid(), sx = r1(-0.6 * k), sy = r1(-0.8 * k);
  return `<clipPath id="${a}"><path d="${d}"/></clipPath><clipPath id="${b}"><path d="${d}" transform="translate(${sx} ${sy})"/></clipPath>` +
    `<path d="${d}" fill="${p.s}"/><g clip-path="url(#${a})"><path d="${d}" transform="translate(${sx} ${sy})" fill="${rim ? p.r : p.l}"/>` +
    (rim ? `<g clip-path="url(#${b})"><path d="${d}" transform="translate(${r1(rim * 0.6)} ${r1(rim * 0.8)})" fill="${p.l}"/></g>` : "") + `</g>`;
}
let KMUL = 1;                                              // T4: a pale (white) subject is drawn with a wider shade side (one() sets it)
const clipped = (d, inner) => { const a = uid(); return `<clipPath id="${a}"><path d="${d}"/></clipPath><g clip-path="url(#${a})">${inner}</g>`; };
function ground(cx, cy, rx, ry, op){                       // the soft shadow a thing stands on
  const a = uid(), o = op || 0.26;
  return `<radialGradient id="${a}"><stop offset="0" stop-color="${INK}" stop-opacity="${o}"/><stop offset=".55" stop-color="${INK}" stop-opacity="${r1(o * 6) / 10}"/><stop offset="1" stop-color="${INK}" stop-opacity="0"/></radialGradient>` +
    `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="url(#${a})"/>`;
}

/* ---------- one camera for things with sides (houses, trains, books): points in space, projected; a face takes its tone from where it
   faces. x to the right, y up, z toward the viewer; yaw turns the thing about the upright, pitch looks down on it. ---------- */
function scene(yaw, pitch, D){
  const cy = Math.cos(yaw * RAD), sy = Math.sin(yaw * RAD), cp = Math.cos(pitch * RAD), sp = Math.sin(pitch * RAD), dist = D || 900;
  const items = [], bb = [1e9, 1e9, -1e9, -1e9], LV = [-0.5, 0.74, 0.45];
  const view = p => { const xr = p[0] * cy + p[2] * sy, zr = -p[0] * sy + p[2] * cy; return [xr, p[1] * cp - zr * sp, zr * cp + p[1] * sp]; };
  const pr = p => { const v = view(p), s = dist / (dist - v[2]); return [v[0] * s, -v[1] * s, v[2]]; };
  const grow = q => { bb[0] = Math.min(bb[0], q[0]); bb[1] = Math.min(bb[1], q[1]); bb[2] = Math.max(bb[2], q[0]); bb[3] = Math.max(bb[3], q[1]); };
  const dot = pts => { const a = view(pts[0]), b = view(pts[1]), c = view(pts[2]), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(n[0], n[1], n[2]) || 1; if (n[2] < 0) n = n.map(v => -v);
    return (n[0] * LV[0] + n[1] * LV[1] + n[2] * LV[2]) / l; };
  const S = {
    pr,
    /* a flat face. mat: a material (the tone is chosen by the light) or a plain colour. o.t forces the tone; o.layer orders (higher is
       nearer; within a layer the further face is drawn first); o.r rounds the corners; o.nb: not counted in the picture's extent */
    face(pts, mat, o){ o = o || {};
      const q = pts.map(pr); if (!o.nb) q.forEach(grow);
      const d = dot(pts), t = o.t || (d > 0.5 ? "l" : d > 0.16 ? "m" : "s"), c = typeof mat === "string" ? mat : mat[t];
      items.push({ k: (o.layer || 0) * 1e5 + q.reduce((s, p) => s + p[2], 0) / q.length + (o.z || 0),
        s: `<path d="${rpoly(q, o.r == null ? 0.8 : o.r)}" fill="${c}"${o.op ? ` opacity="${o.op}"` : ""}/>` });
      return S; },
    line(pts, c, w, o){ o = o || {}; const q = pts.map(pr); if (!o.nb) q.forEach(grow);
      items.push({ k: (o.layer || 0) * 1e5 + q.reduce((s, p) => s + p[2], 0) / q.length + (o.z || 0),
        s: `<path d="M${q.map(p => r1(p[0]) + " " + r1(p[1])).join("L")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o.op ? ` opacity="${o.op}"` : ""}/>` });
      return S; },
    /* a disc: centre c, radius r, lying in the plane across the axis "x", "y" or "z" */
    disc(c, r, axis, mat, o){ const pts = []; for (let i = 0; i < 20; i++){ const a = i * Math.PI / 10, u = Math.cos(a) * r, v = Math.sin(a) * r;
        pts.push(axis === "x" ? [c[0], c[1] + u, c[2] + v] : axis === "y" ? [c[0] + u, c[1], c[2] + v] : [c[0] + u, c[1] + v, c[2]]); }
      return S.face(pts, mat, Object.assign({ r: 0 }, o)); },
    /* a ball (smoke): a round shape that faces us, its shade on the lower right */
    puff(c, r, lit, shade, o){ o = o || {}; const q = pr(c), R = r * dist / (dist - q[2]); grow([q[0] - R, q[1] - R]); grow([q[0] + R, q[1] + R]);
      items.push({ k: (o.layer || 0) * 1e5 + q[2], s: `<circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="${r1(R)}" fill="${shade}"/><circle cx="${r1(q[0] - R * 0.11)}" cy="${r1(q[1] - R * 0.14)}" r="${r1(R * 0.82)}" fill="${lit}"/>` });
      return S; },
    /* a box by its two corners; only the faces named in o.show ("f" front z+, "b" back, "r" right x+, "l" left, "t" top, "u" under) */
    box(a, b, mat, o){ o = o || {}; const [x0, y0, z0] = a, [x1, y1, z1] = b, sh = o.show || "frt";
      if (sh.indexOf("f") >= 0) S.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], mat, o);
      if (sh.indexOf("b") >= 0) S.face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], mat, o);
      if (sh.indexOf("r") >= 0) S.face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], mat, o);
      if (sh.indexOf("l") >= 0) S.face([[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]], mat, o);
      if (sh.indexOf("t") >= 0) S.face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], mat, o);
      return S; },
    /* the picture: everything fitted to the box (the subject fills its card, standing on the ground line) */
    out(o){ o = o || {};
      const x0 = o.x0 == null ? 13 : o.x0, x1 = o.x1 == null ? 147 : o.x1, y0 = o.y0 == null ? 16 : o.y0, y1 = o.y1 == null ? 172 : o.y1;
      const w = bb[2] - bb[0], h = bb[3] - bb[1], f = Math.min((x1 - x0) / w, (y1 - y0) / h), by = o.mid ? (y0 + y1) / 2 + h * f / 2 : y1;
      items.sort((a, b) => a.k - b.k);
      return `<g transform="translate(${r1((x0 + x1) / 2 - (bb[0] + w / 2) * f)} ${r1(by - bb[3] * f)}) scale(${Math.round(f * 1000) / 1000})">${items.map(i => i.s).join("")}</g>`; }
  };
  return S;
}
/* the shadow on the ground under a footprint (x0..x1, z0..z1): two soft steps, falling to the right, away from the light */
function cast(S, x0, x1, z0, z1, o){
  o = o || {}; const g = o.g == null ? 6 : o.g, c = o.c || INK, op = o.op || 0.1;
  const ring = (m, dx) => { const pts = []; const cx = (x0 + x1) / 2 + dx, cz = (z0 + z1) / 2, rx = (x1 - x0) / 2 + m, rz = (z1 - z0) / 2 + m;
    for (let i = 0; i < 24; i++){ const a = i * Math.PI / 12, ca = Math.cos(a), sa = Math.sin(a), e = 0.5;      // a rounded box (a squircle)
      pts.push([cx + rx * Math.sign(ca) * Math.pow(Math.abs(ca), e), 0.05, cz + rz * Math.sign(sa) * Math.pow(Math.abs(sa), e)]); }
    return pts; };
  S.face(ring(g, g * 0.9), c, { layer: -5, op, r: 0, nb: true }); S.face(ring(g * 0.3, g * 0.5), c, { layer: -5, z: 1, op, r: 0, nb: true });
}

/* ================================================================ a house (une maison) ================================================================
   ONE building standing alone on its own grass: a pitched roof, a chimney, one door, a few large windows with shutters. Seen from its
   corner (the door's wall in the light, the long wall in the shade). Against a town (many small buildings, a spire), a restaurant (a street
   front under an awning, tables) and a door (the door alone, as large as the card).
   looks: "red roof" (cream walls, red tiles: the usual one) | "brick, tall" (a narrow house of three floors) | "stone" | "wooden" */
function house(k){
  const V = k.has("brick", "tall") ? "brick" : k.has("stone") ? "stone" : k.has("wooden", "wood") ? "wood" : "red";
  const G = { red:   { w: 64, L: 70, h: 54, rise: 40, wall: C.cream, roof: C.red, shut: P("#5F97BD", "#44749B"), door: P("#5F97BD", "#44749B"), floors: 1 },
              brick: { w: 50, L: 56, h: 98, rise: 28, wall: C.brick, roof: C.slate, shut: null, door: P("#3F6DA8", "#2C4F80"), floors: 3 },
              stone: { w: 68, L: 74, h: 50, rise: 36, wall: C.stone, roof: C.slate, shut: P("#7DAA7B", "#5A875C"), door: C.brown, floors: 1, arch: 1 },
              wood:  { w: 64, L: 70, h: 52, rise: 44, wall: C.wood, roof: P("#5B7F86", "#3F5E66"), shut: null, door: P("#FBF8F0", "#D9D3C4"), floors: 1, trim: 1 } }[V];
  if (k.cn && V === "red" && !k.has("roof")) G.wall = colour(k);          // a colour alone: the walls (as now)
  else if (k.cn && k.has("roof")) G.roof = colour(k);
  const { w, L, h, rise } = G, W = G.wall, R = G.roof, hw = w / 2, hl = L / 2, S = scene(-40, 9, 620);
  const e = 5, o = 5, yE = h - e * rise / hw, yP = x => h + rise * (1 - Math.abs(x) / hw);
  const WIN = "#FFFFFF", glassL = C.glass.l, glassS = mix(C.glass.s, C.slate.l, 0.25);
  // the grass, and the house's shadow on it
  { const pts = []; for (let i = 0; i < 28; i++){ const a = i * Math.PI / 14; pts.push([Math.cos(a) * (hw + 17) + 3, 0, Math.sin(a) * (hl + 15)]); } S.face(pts, C.grass.l, { layer: -9, r: 0, t: "l" }); }
  cast(S, -hw, hw, -hl, hl, { c: "#3F7A4A", op: 0.2, g: 7 });
  // walls
  S.face([[-hw, 0, hl], [hw, 0, hl], [hw, h, hl], [0, h + rise, hl], [-hw, h, hl]], W, { t: "l", r: 0.6 });
  S.face([[hw, 0, hl], [hw, 0, -hl], [hw, h, -hl], [hw, h, hl]], W, { t: "s", r: 0.6 });
  const F = (x0, y0, x1, y1, m, oo) => S.face([[x0, y0, hl + 0.3], [x1, y0, hl + 0.3], [x1, y1, hl + 0.3], [x0, y1, hl + 0.3]], m, Object.assign({ layer: 2 }, oo));       // on the front wall
  const Sd = (z0, y0, z1, y1, m, oo) => S.face([[hw + 0.3, y0, z0], [hw + 0.3, y0, z1], [hw + 0.3, y1, z1], [hw + 0.3, y1, z0]], m, Object.assign({ layer: 2 }, oo));       // on the side wall
  // the walls' own look
  if (V === "brick"){ for (let r = 0; r < 12; r++) for (let c = 0; c < 3; c++) if ((r * 7 + c * 5) % 4 !== 1){ const x = -hw + 5 + c * 15 + (r % 2) * 6, y = 5 + r * 7.6; if (x + 8 < hw - 2) F(x, y, x + 8, y + 2.6, mix(W.l, W.r, (r + c) % 2 ? 0.5 : 0), { r: 0.5, t: "l", layer: 1 }); }
    for (let r = 0; r < 12; r++) for (let c = 0; c < 3; c++) if ((r * 5 + c * 3) % 4 === 1){ const z = hl - 8 - c * 17 - (r % 2) * 6, y = 5 + r * 7.6; if (z - 9 > -hl + 2) Sd(z, y, z - 9, y + 2.6, W.fs, { r: 0.5, t: "s", layer: 1 }); } }
  if (V === "stone"){ [[-28, 6, 12, 7], [10, 4, 13, 6], [-31, 34, 9, 6], [22, 6, 9, 6], [-6, 42, 10, 5], [-30, 20, 8, 5], [24, 42, 8, 5]].forEach(([x, y, a, b], i) => F(x, y, x + a, y + b, i % 2 ? W.r : mix(W.l, W.s, 0.45), { r: 2, t: "l", layer: 1 }));
    [[30, 6, 13, 6], [-6, 4, 12, 6], [8, 40, 10, 5], [-26, 6, 9, 6], [-25, 40, 8, 5]].forEach(([z, y, a, b]) => Sd(z, y, z - a, y + b, W.fs, { r: 2, t: "s", layer: 1 })); }
  if (V === "wood"){ for (let y = 6; y < h + rise - 6; y += 6.5){ const x = y > h ? hw * (1 - (y - h) / rise) - 1.5 : hw; S.line([[-x, y, hl + 0.3], [x, y, hl + 0.3]], W.s, 0.9, { layer: 1, op: 0.75 }); if (y < h) S.line([[hw + 0.3, y, hl], [hw + 0.3, y, -hl]], W.fs, 0.9, { layer: 1, op: 0.8 }); } }
  // the eaves' shadow on the side wall
  Sd(hl, h - 7, -hl, h, W.fs, { r: 0, t: "s", layer: 1 });
  // door and windows of the front wall (in the light)
  const dw = V === "brick" ? 13 : 16, dh = V === "brick" ? 27 : 34, wy = h * 0.3, wh = h * 0.38, dx = V === "brick" ? -10 : V === "red" || V === "stone" ? -12 : 0;
  const door = () => { F(dx - dw / 2 - 2, 0, dx + dw / 2 + 2, dh + 2, G.trim ? WIN : W.r, { r: G.arch ? 6 : 1 }); F(dx - dw / 2, 0, dx + dw / 2, dh, G.door, { t: "l", r: G.arch ? 5 : 0.8, z: 0.2 });
    F(dx - dw / 2 + 2.5, dh * 0.5, dx + dw / 2 - 2.5, dh - 3, G.door, { t: "s", r: 1, z: 0.4 }); S.disc([dx + dw / 2 - 3, dh * 0.42, hl + 0.6], 1.3, "z", C.gold.l, { layer: 2, z: 0.6, t: "l" });
    S.box([dx - dw / 2 - 4, 0, hl], [dx + dw / 2 + 4, 2.4, hl + 7], C.stone, { layer: 2, z: 0.8 }); };
  const win = (put, a, y, ww, wh, lit) => { const gl = lit ? glassL : glassS, fr = lit ? WIN : mix(WIN, W.s, 0.25), s = G.shut;
    if (s){ put(a - ww / 2 - ww * 0.48, y - 0.5, a - ww / 2 - 0.6, y + wh + 0.5, s, { t: lit ? "l" : "s", r: 0.6 }); put(a + ww / 2 + 0.6, y - 0.5, a + ww / 2 + ww * 0.48, y + wh + 0.5, s, { t: lit ? "m" : "fs", r: 0.6 }); }
    put(a - ww / 2 - 1.6, y - 1.6, a + ww / 2 + 1.6, y + wh + 1.6, fr, { r: 1, z: 0.2 }); put(a - ww / 2, y, a + ww / 2, y + wh, gl, { r: 0.6, z: 0.4 });
    put(a - 0.7, y, a + 0.7, y + wh, fr, { r: 0, z: 0.5 }); put(a - ww / 2, y + wh * 0.52, a + ww / 2, y + wh * 0.52 + 1.2, fr, { r: 0, z: 0.5 }); };
  const Fz = (a, y0, b, y1, m, oo) => F(Math.min(a, b), y0, Math.max(a, b), y1, m, oo), Sz = (a, y0, b, y1, m, oo) => Sd(-Math.min(a, b), y0, -Math.max(a, b), y1, m, oo);
  door();
  if (V === "brick"){ win(Fz, 13, 8, 10, 15, 1); [36, 66].forEach(y => { win(Fz, -11, y, 10, 16, 1); win(Fz, 12, y, 10, 16, 1); }); [8, 36, 66].forEach(y => { win(Sz, -12, y, 11, 16, 0); win(Sz, 13, y, 11, 16, 0); }); }
  else { if (V === "wood"){ win(Fz, -21, wy, 11, wh, 1); win(Fz, 21, wy, 11, wh, 1); F(dx - dw / 2 - 6, dh + 3, dx + dw / 2 + 6, dh + 6.5, WIN, { r: 1, z: 1 }); } else win(Fz, 15, wy, 12, wh, 1);
    S.disc([0, h + rise * 0.42, hl + 0.4], 5.4, "z", V === "wood" ? WIN : W.r, { layer: 2, t: "l" }); S.disc([0, h + rise * 0.42, hl + 0.6], 3.8, "z", glassL, { layer: 2, z: 0.3, t: "l" });
    win(Sz, -16, wy, 12, wh, 0); win(Sz, 16, wy, 12, wh, 0); }
  // the chimney (behind the roof's near slope; it comes out of the roof)
  { const cx0 = 6, cx1 = 18, cz1 = -hl + 30, cz0 = -hl + 18, top = h + rise + 9, M = V === "red" ? C.brick : V === "wood" ? C.brick : W;
    S.face([[cx0, yP(cx0), cz1], [cx1, yP(cx1), cz1], [cx1, top, cz1], [cx0, top, cz1]], M, { layer: 4, t: "l" });
    S.face([[cx1, yP(cx1), cz1], [cx1, yP(cx1), cz0], [cx1, top, cz0], [cx1, top, cz1]], M, { layer: 4, t: "s" });
    S.box([cx0 - 1.5, top, cz0 - 1.5], [cx1 + 1.5, top + 3, cz1 + 1.5], { l: M.r, m: M.l, s: M.fs }, { layer: 4, z: 1 }); }
  // the roof: the slope we see, its edge along the front (the verge) and along the eaves
  const rz1 = hl + o, rz0 = -hl - o, rf = mix(R.l, R.s, 0.18);
  S.face([[0, h + rise, rz1], [0, h + rise, rz0], [hw + e, yE, rz0], [hw + e, yE, rz1]], rf, { layer: 3, r: 0.6 });
  S.face([[hw + e, yE, rz1], [hw + e, yE, rz0], [hw + e, yE - 3, rz0], [hw + e, yE - 3, rz1]], R.fs, { layer: 3, z: 1, r: 0.4 });
  S.face([[-hw - e, yE, rz1], [0, h + rise, rz1], [hw + e, yE, rz1], [hw + e, yE - 3.6, rz1], [0, h + rise - 5.2, rz1], [-hw - e, yE - 3.6, rz1]], G.trim ? WIN : R.s, { layer: 3, z: 2, r: 0.5, t: "l" });
  S.line([[-hw - e + 1, yE + 0.4, rz1], [0, h + rise + 0.2, rz1], [0, h + rise + 0.2, rz0]], G.trim ? "#FFFFFF" : R.r, 1.3, { layer: 3, z: 3 });      // the light on the lit edge
  for (let i = 1; i < 5; i++){ const t = i / 5, x = (hw + e) * t, y = h + rise + (yE - h - rise) * t; S.line([[x, y, rz1 - 2], [x, y, rz0 + 2]], R.s, 0.8, { layer: 3, z: 0.5, op: 0.55 }); }     // courses of tiles or slates
  return S.out(V === "brick" ? { y0: 18, y1: 174 } : { mid: true, y0: 20, y1: 178 });
}

/* ================================================================ a train (un train) ================================================================
   Coming toward us along its rails from the upper left: the long nose of a fast train, a dark windscreen, a row of windows, a
   carriage behind, a pantograph, rails and sleepers. Against a bus and a car: rails, no road wheels, several carriages, the nose.
   looks: a colour (blue, red ...) | "old" (a square-fronted railcar, green and cream) | "steam" (a black engine, red wheels, smoke, a tender)
   The train is drawn short and full (a power car and one carriage), so that at the size of a card it is a bold shape and not a thin line. */
function train(k, spec){
  if (k.has("steam")) return steam();
  const v = (spec && spec._v) || {}, Lp = v.lp || (k.has("old") ? 44 : 38), Lc = v.lc || 42;
  const old = k.has("old"), B = old ? C.green : colour(k, "blue"), S = scene(v.yaw || -64, v.pitch || 18, v.D || 210), W = 32, hz = W / 2, yb = 7, ys = 34, yr = 40, zr = hz - 6;
  const CR = P("#FBF3E0", "#D9CDB4"), GL = "#2B3850", GL2 = "#55708F", RF = C.steel;
  const car = (x0, x1, front, lead) => {
    S.face([[x0, yb, hz], [x1, yb, hz], [x1, ys, hz], [x0, ys, hz]], B, { t: "l", r: 0.5 });                                    // the side
    S.face([[x0, ys, hz], [x1, ys, hz], [x1, yr, zr], [x0, yr, zr]], { l: B.r }, { t: "l", r: 0.3 });                              // the curve into the roof: the light's rim
    S.face([[x0, yr, zr], [x1, yr, zr], [x1, yr, -zr], [x0, yr, -zr]], RF, { t: "l", r: 0.5 });                                    // the roof
    if (front) S.face([[x1, yb, hz], [x1, yb, -hz], [x1, ys, -hz], [x1, yr, -zr], [x1, yr, zr], [x1, ys, hz]], old ? B : C.dark, { t: "s", r: 0.5 });     // its end
    const sd = (a, y0, b, y1, m, oo) => S.face([[a, y0, hz + 0.3], [b, y0, hz + 0.3], [b, y1, hz + 0.3], [a, y1, hz + 0.3]], m, Object.assign({ layer: 1, r: 0.5 }, oo));
    sd(x0, 13, x1, 16.5, CR.l, { r: 0 });                                                                                          // the pale line along it
    if (old) sd(x0, 20, x1, ys, CR.l, { r: 0, z: -0.2 });                                                                          // an old railcar: cream above the waist
    const n = Math.max(2, Math.round((x1 - x0 - (lead ? 26 : 22)) / 12)), wx0 = x0 + (lead ? 8 : 12), ww = (x1 - (lead ? 20 : 12) - wx0) / n;
    for (let i = 0; i < n; i++){ sd(wx0 + i * ww + 1.3, 21.5, wx0 + (i + 1) * ww - 1.3, 31, GL, { r: 1.2, z: 0.3 }); sd(wx0 + i * ww + 1.3, 27.5, wx0 + (i + 1) * ww - 1.3, 31, GL2, { r: 1, z: 0.4, op: 0.55 }); }
    const dxx = lead ? x1 - 16 : x0 + 3; sd(dxx, yb + 1.5, dxx + 7, 32.5, B.s, { r: 0.8, z: 0.3 }); sd(dxx + 1.6, 22, dxx + 5.4, 30.5, GL, { r: 0.8, z: 0.5 });       // a door
    S.face([[x0 + 4, 1.5, hz - 2], [x1 - 4, 1.5, hz - 2], [x1 - 4, yb, hz - 2], [x0 + 4, yb, hz - 2]], C.dark, { t: "s", r: 0.4, z: -1 });                     // under the floor
    [x0 + 11, x0 + 21, x1 - 21, x1 - 11].forEach(x => { S.disc([x, 4.6, hz - 1], 4.4, "z", C.dark.l, { layer: 1, t: "l", z: 0.2 }); S.disc([x, 4.6, hz - 0.8], 2, "z", C.steel.l, { layer: 1, t: "l", z: 0.4 }); });
  };
  // the track: ballast, sleepers, two rails
  const X0 = -Lc - 8, X1 = Lp + (old ? 10 : 46);
  S.face([[X0, 0, 21], [X1, 0, 21], [X1, 0, -21], [X0, 0, -21]], C.paving, { layer: -9, t: "l", r: 5 });
  for (let x = X0 + 6; x < X1 - 4; x += 13) S.face([[x, 0.2, 16], [x + 5, 0.2, 16], [x + 5, 0.2, -16], [x, 0.2, -16]], "#A98C69", { layer: -8, r: 0.6 });
  [10, -10].forEach(z => { S.face([[X0 + 2, 0.5, z + 1.1], [X1 - 2, 0.5, z + 1.1], [X1 - 2, 0.5, z - 1.1], [X0 + 2, 0.5, z - 1.1]], "#7F8796", { layer: -7, r: 0 }); S.line([[X0 + 2, 0.6, z + 0.6], [X1 - 2, 0.6, z + 0.6]], "#D5DAE2", 0.6, { layer: -7, z: 1 }); });
  cast(S, -Lc - 4, Lp + (old ? 0 : 32), -hz, hz, { g: 5, op: 0.12 });
  // the carriages, the far one first
  car(-Lc - 4, -4, true, false);
  if (old){ car(0, Lp, true, true);
    const fr = (z0, y0, z1, y1, m, oo) => S.face([[Lp + 0.3, y0, z0], [Lp + 0.3, y0, z1], [Lp + 0.3, y1, z1], [Lp + 0.3, y1, z0]], m, Object.assign({ layer: 2, r: 0.8 }, oo));
    fr(hz, 20, -hz, ys, CR.s, { r: 0, t: "s" }); fr(hz - 3, 22, 1.5, 32, GL); fr(-1.5, 22, -hz + 3, 32, GL); fr(hz - 3, 28, 1.5, 32, GL2, { op: 0.5, z: 0.2 });
    S.disc([Lp + 0.6, 13, 8], 2.6, "x", "#FFF1B8", { layer: 2, z: 0.4, t: "l" }); S.disc([Lp + 0.6, 13, -8], 2.6, "x", "#FFF1B8", { layer: 2, z: 0.4, t: "l" });
    fr(hz - 2, 2, -hz + 2, yb, C.dark.s, { t: "s" }); }
  else { car(0, Lp, false, true);
    const c = Lp, sideTop = [[c, ys, hz], [c + 10, 33, 14.5], [c + 26, 22, 12.5], [c + 38, 13, 9]];
    S.face([[c, yb, hz], [c + 38, yb, 9], sideTop[3], sideTop[2], sideTop[1], sideTop[0]], B, { t: "l", r: 1.2, layer: 1 });                                 // the nose's side
    S.face([[c, ys, hz], [c + 10, 33, 14.5], [c + 10, 38, zr], [c, yr, zr]], { l: B.r }, { t: "l", r: 0.3, layer: 1 });
    S.face([[c, yr, zr], [c + 10, 38, zr], [c + 10, 38, -zr], [c, yr, -zr]], RF, { t: "l", r: 0.5, layer: 1 });
    S.face([[c + 10, 33, 14.5], [c + 26, 22, 12.5], [c + 26, 23, 11], [c + 10, 38, zr]], { l: B.r }, { t: "l", r: 0.3, layer: 1 });                              // the pillar: the rim again
    S.face([[c + 10, 38, zr], [c + 26, 23, 11], [c + 26, 23, -11], [c + 10, 38, -zr]], GL, { layer: 1, r: 1.5 });                                               // the windscreen
    S.face([[c + 12, 36.4, zr - 1], [c + 17, 31.6, zr], [c + 17, 31.6, -2], [c + 12, 36.4, -2.4]], GL2, { layer: 1, z: 1, r: 1, op: 0.55 });                    // the sky in it
    S.face([[c + 26, 23, 11], [c + 38, 13, 8], [c + 38, 13, -8], [c + 26, 23, -11]], B, { t: "m", layer: 1, r: 1 });                                            // the bonnet
    S.face([[c + 26, 22, 12.5], [c + 38, 13, 9], [c + 38, 13, 8], [c + 26, 23, 11]], { l: B.r }, { t: "l", r: 0.3, layer: 1 });
    S.face([[c + 38, 13, 9], [c + 38, 13, -9], [c + 38, yb, -9], [c + 38, yb, 9]], B, { t: "s", layer: 1, r: 1 });                                              // the front
    S.disc([c + 38.3, 10.4, 5.4], 1.9, "x", "#FFF1B8", { layer: 2, t: "l" }); S.disc([c + 38.3, 10.4, -5.4], 1.9, "x", "#FFF1B8", { layer: 2, t: "l" });
    S.face([[c + 2, 1.5, hz - 2], [c + 37, 1.5, 8], [c + 37, yb, 8], [c + 2, yb, hz - 2]], C.dark, { t: "s", r: 0.4, layer: 1, z: -1 });
    S.face([[c + 37, 1.5, 8], [c + 37, 1.5, -8], [c + 37, yb, -8], [c + 37, yb, 8]], C.dark, { t: "fs", r: 0.4, layer: 1, z: -1 });
    S.face([[c - 40, 14, hz + 0.3], [c + 30, 14, 11.4], [c + 37.6, 13.4, 9.3], [c + 37.6, 16, 9.3], [c + 24, 17.5, 12.6], [c - 40, 16.5, hz + 0.3]], CR.l, { layer: 2, r: 0.3, t: "l" });       // the pale line runs on to the nose
    S.line([[16, yr, 0], [28, yr + 8, 0], [20, yr + 15, 0]], "#414B5E", 1.5, { layer: 3 }); S.line([[20, yr + 15, -8], [20, yr + 15, 8]], "#414B5E", 1.8, { layer: 3, z: 1 });       // the pantograph
  }
  return S.out({ y1: 176, y0: 14, x0: 9, x1: 151, mid: true });
}

function steam(){
  const S = scene(-64, 18, 210), hz = 16, B = C.black, RD = C.red, yb = 7, TY = "#262B36", X0 = -62, X1 = 86;
  S.face([[X0, 0, 21], [X1, 0, 21], [X1, 0, -21], [X0, 0, -21]], C.paving, { layer: -9, t: "l", r: 5 });
  for (let x = X0 + 6; x < X1 - 4; x += 13) S.face([[x, 0.2, 16], [x + 5, 0.2, 16], [x + 5, 0.2, -16], [x, 0.2, -16]], "#A98C69", { layer: -8, r: 0.6 });
  [10, -10].forEach(z => { S.face([[X0 + 2, 0.5, z + 1.1], [X1 - 2, 0.5, z + 1.1], [X1 - 2, 0.5, z - 1.1], [X0 + 2, 0.5, z - 1.1]], "#7F8796", { layer: -7, r: 0 }); S.line([[X0 + 2, 0.6, z + 0.6], [X1 - 2, 0.6, z + 0.6]], "#D5DAE2", 0.6, { layer: -7, z: 1 }); });
  cast(S, -52, 68, -hz, hz, { g: 5, op: 0.12 });
  const wheel = (x, r, col) => { S.disc([x, r, hz + 0.6], r, "z", TY, { layer: 2, t: "l" }); S.disc([x, r, hz + 0.8], r * 0.76, "z", col, { layer: 2, z: 0.2, t: "l" }); S.disc([x, r, hz + 1], r * 0.24, "z", C.steel.l, { layer: 2, z: 0.4, t: "l" }); };
  // the tender, with its coal
  S.box([-52, yb, -14], [-6, 27, 14], B, { show: "frt", r: 1 }); S.face([[-48, 27, 10], [-10, 27, 10], [-15, 33, 3], [-43, 33, 3]], "#1F232C", { layer: 1, r: 2 }); S.face([[-43, 33, 3], [-15, 33, 3], [-15, 33, -7], [-43, 33, -7]], "#2A2F3A", { layer: 1, r: 2 });
  S.face([[-50, 20, 14.3], [-8, 20, 14.3], [-8, 22.4, 14.3], [-50, 22.4, 14.3]], RD.l, { layer: 1, r: 0 }); S.face([[-50, 2.5, 13], [-8, 2.5, 13], [-8, yb, 13], [-50, yb, 13]], C.dark, { t: "s", z: -1 });
  [-42, -29, -16].forEach(x => wheel(x, 4.6, C.dark.l));
  // the cab and its roof
  S.box([0, yb, -15], [20, 41, 15], B, { show: "frt", r: 1 }); S.box([-3, 41, -17], [23, 43.6, 17], { l: B.r, m: B.l, s: B.fs }, { show: "frt", layer: 1, r: 1 });
  S.face([[5, 25, 15.3], [15, 25, 15.3], [15, 36, 15.3], [5, 36, 15.3]], "#FFE9A6", { layer: 1, r: 1.5 });
  // the boiler: a round barrel, its front a door
  for (let i = 0; i < 12; i++){ const a = i * Math.PI / 6, b = (i + 1) * Math.PI / 6; S.face([[20, 25 + 12 * Math.cos(a), 12 * Math.sin(a)], [64, 25 + 12 * Math.cos(a), 12 * Math.sin(a)], [64, 25 + 12 * Math.cos(b), 12 * Math.sin(b)], [20, 25 + 12 * Math.cos(b), 12 * Math.sin(b)]], B, { r: 0 }); }
  S.disc([64.2, 25, 0], 12, "x", B.fs, { layer: 1, t: "l" }); S.disc([64.4, 25, 0], 9.2, "x", B.s, { layer: 1, z: 0.2, t: "l" }); S.disc([64.6, 25, 0], 2.2, "x", C.steel.l, { layer: 1, z: 0.4, t: "l" }); S.disc([64.8, 40, 0], 2.6, "x", "#FFF1B8", { layer: 2, t: "l" });
  [30, 44].forEach(x => S.face([[x, 25 + 12.2, -3], [x + 1.6, 25 + 12.2, -3], [x + 1.6, 25 + 10.7, 6.2], [x + 1.6, 25 + 6.2, 10.7], [x + 1.6, 25, 12.3], [x, 25, 12.3], [x, 25 + 6.2, 10.7], [x, 25 + 10.7, 6.2]], C.gold.l, { layer: 1, r: 0, op: 0.9 }));      // two bands of brass
  S.box([20, 11.5, -16], [69, 13.2, 16], RD, { show: "frt", layer: 1 });                                                        // the running board
  S.box([51.5, 36, -3.4], [58.5, 49, 3.4], B, { layer: 1, r: 1 }); S.box([50.5, 49, -4.4], [59.5, 51.6, 4.4], { l: B.r, m: B.l, s: B.fs }, { layer: 1, z: 1, r: 1 });      // the chimney
  S.box([32, 36, -3.6], [41, 41.5, 3.6], C.gold, { layer: 1, r: 2.5 });                                                         // the dome
  S.face([[0, 2.5, 13], [66, 2.5, 13], [66, yb + 4.5, 13], [0, yb + 4.5, 13]], C.dark, { t: "s", z: -1 });
  wheel(28, 8.4, RD.l); wheel(46, 8.4, RD.l); wheel(61, 4.8, RD.l);
  S.line([[28, 8.4, hz + 1.4], [46, 8.4, hz + 1.4], [59, 10.5, hz + 1.4]], C.steel.l, 1.8, { layer: 3 });                       // the rod
  S.box([55, 7, 13], [65, 13, hz + 1.2], B, { layer: 2, z: -2, r: 1 });                                                         // the cylinder
  S.box([67, 5, -15], [70, 11.5, 15], RD, { show: "frt", layer: 1, r: 0.8 }); [9, -9].forEach(z => S.disc([70.3, 8.4, z], 2.3, "x", C.steel.l, { layer: 2, t: "l" }));      // the buffer beam
  S.puff([55, 60, 0], 6.5, "#DDE0E7", "#C3C8D3", { layer: 4 }); S.puff([48, 73, 0], 9.5, "#DDE0E7", "#C3C8D3", { layer: 4 }); S.puff([37, 86, 0], 7.5, "#E4E6EC", "#CDD1DA", { layer: 4 });      // smoke
  return S.out({ y1: 176, y0: 12, x0: 9, x1: 151, mid: true });
}

/* ================================================================ a book (un livre) ================================================================
   A block of pages between two boards: the pages' edge always shows (that is what tells a book from a photo, a card, a phone).
   looks: "closed" (lying, the usual one) | "open" | "thin" (standing) | "thick" (lying, twice as thick) | "old" ; a colour: the cover */
function book(k){
  const B = colour(k, k.has("old") ? "brown" : "red"), PG = C.paper, RB = B === C.red || B === C.orange || B === C.brown ? C.gold : C.red;
  if (k.has("open")){                                       // lying open, seen from above its lower edge
    const pgL = "M80 66C64 53 36 52 15 60L15 132C36 124 64 125 80 138Z", pgR = "M80 66C96 53 124 52 145 60L145 132C124 124 96 125 80 138Z";
    const cov = "M80 78C62 66 34 65 9 73L9 146C34 138 62 139 80 152C98 139 126 138 151 146L151 73C126 65 98 66 80 78Z";
    const lines = side => [0, 1, 2, 3, 4, 5].map(i => { const y = 76 + i * 9, a = side < 0 ? 24 : 136, b = side < 0 ? (i === 5 ? 50 : 70) : (i === 5 ? 112 : 90), c = (a + b) / 2;
      return line(`M${a} ${y}Q${c} ${y - 4.5} ${b} ${y + 2.5}`, mix(PG.s, "#8a8f9c", 0.35), 2.4, 'opacity=".8"'); }).join("");
    return ground(82, 150, 76, 10) + solid(cov, B, { k: 4, rim: 1 }) +
      fill("M80 72C64 59 36 58 13 66L13 137C36 129 64 130 80 143C96 130 124 129 147 137L147 66C124 58 96 59 80 72Z", PG.s) +       // the thickness of the pages
      fill(pgL, PG.l) + fill(pgR, mix(PG.l, PG.s, 0.28)) + fill("M80 66C86 61 93 58 100 56L100 126C93 128 86 132 80 138Z", PG.s, 'opacity=".55"') +     // the right-hand page turns from the light at the fold
      line("M15 60C36 52 64 53 80 66", "#FFFFFF", 1.2) + lines(-1) + lines(1) +
      fill("M77.5 66L82.5 66L82.5 150L80 146L77.5 152Z", RB.l) + fill("M80 66L82.5 66L82.5 150L80 146Z", RB.s);                    // the ribbon in the fold
  }
  if (k.has("thin")){                                       // standing up, its front board to us, the pages' edge at the right
    const S = scene(-32, 10, 700), w = 31, h = 92, t = 5;
    cast(S, -w, w, -t, t, { g: 5, op: 0.12 });
    S.box([-w, 0, -t], [w, h, t], B, { show: "f", t: "l", r: 1.5 });
    S.face([[w, 0, t], [w, 0, t - 1.4], [w, h, t - 1.4], [w, h, t]], B, { t: "s", r: 0.3 }); S.face([[w, 0, -t + 1.4], [w, 0, -t], [w, h, -t], [w, h, -t + 1.4]], B, { t: "s", r: 0.3 });
    S.face([[w - 0.8, 1.5, t - 1.4], [w - 0.8, 1.5, -t + 1.4], [w - 0.8, h - 1.5, -t + 1.4], [w - 0.8, h - 1.5, t - 1.4]], PG, { t: "s", r: 0 });
    S.face([[-w, h, t], [w, h, t], [w, h, -t], [-w, h, -t]], PG, { t: "l", r: 0.4, z: -1 }); S.line([[-w, h, t - 0.4], [w, h, t - 0.4]], B.r, 1.3, { layer: 1 });
    S.line([[-w + 0.6, 1, t + 0.2], [-w + 0.6, h - 1, t + 0.2]], B.r, 1.2, { layer: 1 });                                         // the light on the lit edge
    S.face([[-w + 5, 0, t + 0.2], [-w + 8, 0, t + 0.2], [-w + 8, h, t + 0.2], [-w + 5, h, t + 0.2]], B, { t: "s", layer: 1, r: 0, op: 0.7 });     // the hinge of the board
    S.face([[-w + 17, h * 0.6, t + 0.3], [w - 9, h * 0.6, t + 0.3], [w - 9, h * 0.82, t + 0.3], [-w + 17, h * 0.82, t + 0.3]], PG, { t: "l", layer: 1, r: 2.5 });     // a plain label (no word on it)
    S.face([[-w + 17, h * 0.2, t + 0.3], [w - 9, h * 0.2, t + 0.3], [w - 9, h * 0.23, t + 0.3], [-w + 17, h * 0.23, t + 0.3]], B, { t: "s", layer: 1, r: 0.6, op: 0.8 });
    return S.out({ y1: 166, y0: 30, x0: 44, x1: 116 });      // not the whole card: three of them are laid out together (index.html) and must not touch
  }
  const T = k.has("thick") ? 38 : 15, S = scene(33, 36, 760), w = 36, d = 48, c = 2.2;       // lying closed: the spine to the left in the light, the pages to the front
  cast(S, -w, w, -d, d, { g: 7, op: 0.11 });
  S.box([-w, 0, -d], [w, c, d], B, { show: "fl", r: 0.6 });
  S.face([[-w + 1.5, c, d - 2], [w - 2.5, c, d - 2], [w - 2.5, T - c, d - 2], [-w + 1.5, T - c, d - 2]], PG, { t: "s", r: 0 });                                 // the pages, from the front
  for (let i = 1; i < (T > 20 ? 7 : 3); i++){ const y = c + (T - 2 * c) * i / (T > 20 ? 7 : 3); S.line([[-w + 3, y, d - 1.9], [w - 4, y, d - 1.9]], PG.fs, 0.5, { op: 0.5, layer: 0, z: 0.3 }); }
  S.face([[-w, 0, d], [-w, 0, -d], [-w, T, -d], [-w, T, d]], B, { t: "m", r: 1.6 });                                                                           // the spine
  [0.16, 0.84].forEach(f => S.face([[-w - 0.2, 1.5, d - 2 * d * f - 2.2], [-w - 0.2, 1.5, d - 2 * d * f + 2.2], [-w - 0.2, T - 1.5, d - 2 * d * f + 2.2], [-w - 0.2, T - 1.5, d - 2 * d * f - 2.2]], RB, { t: "l", r: 0.4, layer: 1 }));     // two bands on it
  S.face([[-w, T - c, d], [w, T - c, d], [w, T, d], [-w, T, d]], B, { t: "s", r: 0.5, z: 0.5 });                                                               // the edge of the top board
  S.face([[-w, T, d], [w, T, d], [w, T, -d], [-w, T, -d]], B, { t: "l", r: 1.6, layer: 1 });                                                                   // the top board
  S.line([[-w + 0.5, T, d - 1], [-w + 0.5, T, -d + 1], [w - 1, T, -d + 0.5]], B.r, 1.2, { layer: 2 });                                                         // the light on its lit edges
  S.face([[-w + 6, T + 0.1, d], [-w + 9, T + 0.1, d], [-w + 9, T + 0.1, -d], [-w + 6, T + 0.1, -d]], B, { t: "s", layer: 2, r: 0, op: 0.55 });                 // the hinge
  S.face([[-w + 20, T + 0.1, -d + 16], [w - 10, T + 0.1, -d + 16], [w - 10, T + 0.1, -d + 38], [-w + 20, T + 0.1, -d + 38]], PG, { t: "l", layer: 2, r: 2.5 });      // a plain label
  S.face([[-w + 20, T + 0.1, d - 20], [w - 10, T + 0.1, d - 20], [w - 10, T + 0.1, d - 17], [-w + 20, T + 0.1, d - 17]], B, { t: "s", layer: 2, r: 0.6, op: 0.7 });
  S.face([[w - 16, T - c, d - 1.5], [w - 11, T - c, d - 1.5], [w - 11, -1, d + 4], [w - 13.5, 1.5, d + 3], [w - 16, -2, d + 5]], RB, { t: "l", layer: 3, r: 0.3 });     // the ribbon out of the pages
  return S.out({ mid: true, y0: 30, y1: 160 });
}

/* ================================================================ a car (une voiture) ================================================================
   From the side, facing right: two wheels on the road, a body with a glass cabin, lights. Against a bus (long, a row of many windows, tall)
   and a train (rails, carriages, no road wheels).
   looks: a colour (red: the usual one) | "old" (a 1930s saloon: upright cabin, separate wings, a round lamp, spoked wheels) |
          "small" (a short round town car, drawn smaller) | "sports" (low and long, a spoiler) */
function car(k){
  const old = k.has("old"), sports = k.has("sports"), small = k.has("small") && !old && !sports;
  const B = colour(k, old ? "black" : sports ? "green" : small ? "blue" : "red"), G = C.glass, TY = "#2E3442", lamp = "#FFF1B8", tail = B === C.red ? "#8F2B22" : "#C9422F";
  const wheel = (cx, cy, r, spoke) => circ(cx, cy, r, TY) + line(`M${r1(cx - r * 0.74)} ${r1(cy - r * 0.6)}A${r} ${r} 0 0 1 ${r1(cx + r * 0.3)} ${r1(cy - r * 0.95)}`, "#5A6274", 1.4) +
    (spoke ? circ(cx, cy, r * 0.72, "#EFE7D4") + [0, 45, 90, 135].map(a => line(`M${r1(cx - Math.cos(a * RAD) * r * 0.66)} ${r1(cy - Math.sin(a * RAD) * r * 0.66)}L${r1(cx + Math.cos(a * RAD) * r * 0.66)} ${r1(cy + Math.sin(a * RAD) * r * 0.66)}`, "#8B8472", 1.2)).join("") + circ(cx, cy, r * 0.24, TY)
      : solid(cd(cx, cy, r * 0.6), P("#E3E7EE", "#A9B1BF"), { k: 3, rim: 0 }) + circ(cx, cy, r * 0.2, "#7C8494"));
  const glint = d => clipped(d, fill("M0 0L11 0L-1 30L-12 30Z", "#FFFFFF", 'opacity=".5" transform="translate(52 90)"') + fill("M0 0L4 0L-8 30L-12 30Z", "#FFFFFF", 'opacity=".5" transform="translate(90 90)"'));      // kept inside the car's own extent: the caller measures the picture
  let s, w1, w2, r, wy, up;
  if (old){ w1 = 38; w2 = 118; r = 13; wy = 147; up = -30;
    const shell = "M22 140L22 110Q22 96 31 89Q36 84 46 84L82 84Q90 84 92 92L96 105L124 107Q134 108 134 116L134 140Z", g1 = "M31 93L53 93L53 108L28 108Q28 98 31 93Z", g2 = "M58 93L82 93Q85 93 86 97L89 108L58 108Z";
    s = ground(80, 162, 72, 7) + solid(shell, B, { k: 6 }) + fill(g1, G.l) + fill(g2, G.l) + glint(g1 + g2) +
      rect(133, 109, 5, 30, C.silver.l, 2) + line("M135.5 112V136", C.silver.s, 1) + circ(138.5, 110, 5.4, C.silver.s) + circ(139.2, 110, 4, lamp) +
      line("M55.5 110V138M92 110V138", B.fs, 1, 'opacity=".7"') + rect(60, 114, 6, 2, B.r, 1) + line("M100 110H130M100 115H130M100 120H130", B.fs, 1, 'opacity=".55"') +
      line("M100 147Q100 127 118 127Q136 127 138 144L146 146", B.l, 6) + line("M21 147Q21 127 38 127Q55 127 56 143L100 143", B.l, 6) +      // the wings and the running board
      line("M101 143Q102 126 118 125Q130 125 135 135", B.r, 1.3) + line("M22 143Q23 126 38 125Q48 125 53 133", B.r, 1.3) +
      wheel(w1, wy, r, 1) + wheel(w2, wy, r, 1) + rect(143, 138, 6, 4, C.silver.l, 2); }
  else if (sports){ w1 = 36; w2 = 121; r = 13; wy = 147; up = -28;
    const shell = "M9 147L9 138Q9 130 15 127L42 122Q54 108 71 107L84 107Q94 108 103 120L131 124Q147 127 148 137L148 143Q147 147 142 147Z", g1 = "M52 122Q60 112 71 111L83 111Q90 112 97 122Z";
    s = ground(79, 161, 76, 6.5) + fill("M9 121L24 119L25 124L21 124L22 128L17 128L16 125L9 126Z", B.s) +                          // the spoiler
      solid(shell, B, { k: 5 }) + fill(g1, G.l) + rect(73, 110, 2.6, 13, B.l) + glint(g1) +
      fill("M139 127Q146 129 147.5 134L140 133Z", lamp) + fill("M9 131L14 129L14 136L9 137Z", tail) + line("M100 124L101 142M60 124L58 142", B.fs, 1, 'opacity=".7"') +
      line("M16 139H142", "#FBF3E0", 2.2, 'opacity=".9"') + fill("M104 130L116 130L113 135L104 135Z", B.fs, 'opacity=".8"') + rect(78, 127, 6, 2, B.fs, 1) +
      circ(w1, wy, r + 2.4, B.fs) + circ(w2, wy, r + 2.4, B.fs) + wheel(w1, wy, r) + wheel(w2, wy, r); }
  else if (small){ w1 = 52; w2 = 108; r = 11.5; wy = 147; up = -28;
    const shell = "M29 147L28 133Q28 121 35 113Q44 96 60 94L84 94Q98 95 106 108L111 116Q126 118 130 124Q133 128 133 136L132 143Q131 147 127 147Z", g1 = "M43 114Q49 100 60 99L71 99L71 114Z", g2 = "M75 99L84 99Q94 100 100 110L102 114L75 114Z";
    s = ground(80, 161, 58, 6) + solid(shell, B, { k: 6 }) + fill(g1, G.l) + fill(g2, G.l) + glint(g1 + g2) +
      circ(127.5, 126, 3.8, lamp) + fill("M28 126L32 123L32 131L28 132Z", tail) + line("M73 116V142M103 118L104 142", B.fs, 1, 'opacity=".7"') + rect(78, 120, 6, 2, B.fs, 1) +
      rect(127, 140, 7, 4, C.silver.l, 2) + rect(26, 140, 7, 4, C.silver.l, 2) +
      circ(w1, wy, r + 2.2, B.fs) + circ(w2, wy, r + 2.2, B.fs) + wheel(w1, wy, r) + wheel(w2, wy, r); }
  else { w1 = 41; w2 = 117; r = 13; wy = 147; up = -28;
    const shell = "M14 147L12 137Q11 126 16 120L22 108Q28 96 44 95L80 94Q90 94 96 100L110 113Q130 115 142 121Q149 125 149 133L148 143Q147 147 142 147Z", g1 = "M30 113Q33 101 45 100L62 100L62 113Z", g2 = "M66 100L82 100Q88 100 92 104L102 113L66 113Z";
    s = ground(80, 161, 74, 7) + solid(shell, B, { k: 6 }) + fill(g1, G.l) + fill(g2, G.l) + glint(g1 + g2) +
      fill("M140 122.5Q147 125 148 131L140 130Z", lamp) + fill("M12.5 124L17 121L18 129L12.5 131Z", tail) +
      line("M64 115V142M103 116L105 142", B.fs, 1, 'opacity=".7"') + rect(69, 119, 7, 2.2, B.fs, 1) + rect(88, 119, 7, 2.2, B.fs, 1) + fill("M99 108L105 108Q106 113 102 113L99 113Z", B.s) +
      rect(141, 139, 9, 4.5, C.silver.l, 2) + rect(10, 139, 9, 4.5, C.silver.l, 2) +
      circ(w1, wy, r + 2.4, B.fs) + circ(w2, wy, r + 2.4, B.fs) + wheel(w1, wy, r) + wheel(w2, wy, r); }
  return `<g transform="translate(80 ${121 + up}) scale(${small ? 1.02 : 1.07}) translate(-80 -121)">${s}</g>`;
}

/* ================================================================ a town (une ville) ================================================================
   Seen from outside, as a whole: MANY buildings of different heights packed together, their windows small (so they are far off), roofs of
   tile and slate, a church spire over them, trees at the foot. Against a house (one building, a door, big windows), a street (seen from
   inside, down its length) and a restaurant (one front, close).
   looks: "with a church" | "with tall buildings" (towers of glass behind the old roofs, no church) | "by a river" | "at night" */
function town(k){
  const night = k.has("night"), tall = k.has("tall"), river = k.has("river"), nt = p => night ? P(mix(p.l, "#2A3566", 0.72), mix(p.s, "#1E2750", 0.78)) : p;
  const WALL = [C.cream, P("#F1D3B4", "#D0AC88"), P("#E9E2D2", "#C7BEA9"), P("#F4DDA6", "#D3B878"), P("#E7C9C0", "#C4A096")], winD = night ? "#FFD966" : "#5D6E8C", base = river ? 152 : 158;
  let s = "";
  const bld = (x0, x1, top, W0, kind, R0, back) => {
    let W = nt(W0), R = nt(R0); if (back && !night){ W = far(W, 0.38); R = far(R, 0.34); }
    const w = x1 - x0, m = (x0 + x1) / 2, rh = kind === "front" ? w * 0.5 : kind === "mansard" ? 9 : kind === "flat" ? 2.5 : 8, wc = back && !night ? mix(winD, FACE, 0.35) : winD;
    let o = rect(x0, top, w, base - top + 2, W.l) + rect(x1 - w * 0.3, top, w * 0.3, base - top + 2, W.s);
    const cols = w > 26 ? 4 : w > 19 ? 3 : 2, cw = w / (cols + 0.6), rows = Math.max(1, Math.floor((base - top - 5) / 10.5));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!night || (r * 3 + c * 5 + Math.round(x0)) % 5 !== 0) o += rect(x0 + cw * (c + 0.55), top + 5 + r * 10.5, cw * 0.5, 5.6, wc, 0.8);
      else o += rect(x0 + cw * (c + 0.55), top + 5 + r * 10.5, cw * 0.5, 5.6, mix(W.s, INK, 0.3), 0.8);
    if (kind === "front") o += fill(poly([[x0 - 1.5, top + 0.5], [m, top - rh], [x1 + 1.5, top + 0.5]]), R.l) + fill(poly([[m, top - rh], [x1 + 1.5, top + 0.5], [m + w * 0.12, top + 0.5]]), R.s) + line(`M${r1(x0 - 1)} ${r1(top)}L${r1(m)} ${r1(top - rh)}`, R.r, 1);
    else if (kind === "flat") o += rect(x0 - 1, top - rh, w + 2, rh + 0.5, W.r, 0.8) + rect(x1 - w * 0.3, top - rh, w * 0.3 + 1, rh + 0.5, W.l);
    else { const inset = kind === "mansard" ? 2.2 : 4.5; o += fill(poly([[x0 - 1.5, top + 0.5], [x0 + inset, top - rh], [x1 - inset, top - rh], [x1 + 1.5, top + 0.5]]), R.l) + fill(poly([[x1 - inset - w * 0.24, top - rh], [x1 - inset, top - rh], [x1 + 1.5, top + 0.5], [x1 - w * 0.3, top + 0.5]]), R.s) + line(`M${r1(x0 - 1)} ${r1(top)}L${r1(x0 + inset)} ${r1(top - rh)}H${r1(x1 - inset - w * 0.24)}`, R.r, 1);
      if (kind === "mansard") for (let c = 0; c < 2; c++) o += rect(x0 + w * (0.22 + c * 0.36), top - rh + 2.4, w * 0.16, 4.6, W.l, 0.6) + rect(x0 + w * (0.25 + c * 0.36), top - rh + 3.4, w * 0.1, 3.6, wc, 0.4);
      else if (!back) o += rect(x0 + w * 0.62, top - rh - 4, 3.6, 6, nt(C.brick).l) ; }
    return o;
  };
  const tree = (cx, cy, r) => solid(cd(cx, cy, r), nt(C.leaf), { k: r * 0.5, rim: night ? 0 : 1 });
  if (night){ s += fill(rrd(11, 13, 138, 164, 15), "#27325F") + fill("M11 28Q11 13 26 13H134Q149 13 149 28V60Q80 44 11 66Z", "#2F3B70") +
      [[30, 52], [52, 30], [112, 32], [132, 62], [96, 22], [22, 84], [138, 92]].map(([x, y], i) => circ(x, y, i % 2 ? 1.1 : 1.5, "#FFF6CF")).join("") +
      circ(118, 52, 9, "#FFF1B8") + circ(114.5, 49.5, 8, "#27325F"); }                                                              // a moon
  // the far row
  if (tall){ const GLS = nt(P("#B9D3E3", "#8DAFC6")), tw = (x0, x1, top) => { const w = x1 - x0; let o = rect(x0, top, w, base - top, GLS.l, 1) + rect(x1 - w * 0.32, top, w * 0.32, base - top, GLS.s) + rect(x0, top, 1.2, base - top, GLS.r);
        for (let y = top + 5; y < base - 40; y += 6.5) o += rect(x0 + 2.5, y, w - 5, 3, night ? ((Math.round(y) + Math.round(x0)) % 3 ? "#FFD966" : mix(GLS.s, INK, 0.3)) : "#FFFFFF", 0.6, night ? "" : 'opacity=".55"'); return o; };
    s += tw(40, 60, 40) + tw(96, 116, 52) + tw(63, 89, 18) + rect(74, 12, 1.6, 7, nt(C.slate).s) + bld(14, 40, 96, WALL[2], "flat", C.slate, 1) + bld(116, 146, 90, WALL[0], "mansard", C.slate, 1); }
  else { s += bld(16, 40, 94, WALL[2], "gable", C.tile, 1) + bld(38, 62, 78, WALL[0], "mansard", C.slate, 1) + bld(106, 130, 82, WALL[3], "mansard", C.slate, 1) + bld(128, 147, 100, WALL[1], "gable", C.tile, 1);
    // the church: a nave, a tower, a spire
    const ST = nt(P("#EFE6D2", "#CFC3A8")), SL = nt(C.slate);
    s += rect(84, 98, 26, base - 98, ST.l) + rect(102, 98, 8, base - 98, ST.s) + fill(poly([[82.5, 98.5], [86, 84], [107, 84], [111.5, 98.5]]), SL.l) + fill(poly([[101, 84], [107, 84], [111.5, 98.5], [103, 98.5]]), SL.s) +
      [90, 97].map(x => fill(`M${x} 118V109Q${x + 1.8} 105 ${x + 3.6} 109V118Z`, winD)).join("") +
      rect(66, 58, 18, base - 58, ST.l) + rect(78.5, 58, 5.5, base - 58, ST.s) + rect(66, 58, 1.2, base - 58, ST.r) +
      fill("M71.8 76V66Q75 61.5 78.2 66V76Z", night ? "#FFD966" : mix(winD, INK, 0.2)) + circ(75, 88, 3.4, "#FFFFFF") + circ(75, 88, 2.2, night ? "#FFD966" : ST.s) +
      fill(poly([[64, 58.5], [75, 20], [86, 58.5]]), SL.l) + fill(poly([[75, 20], [86, 58.5], [77.5, 58.5]]), SL.s) + line("M64.6 58L75 20.6", SL.r, 1) +
      line("M75 20V12M72 15H78", night ? "#C9CEE6" : "#414B5E", 1.5); }
  // the near row
  s += bld(12, 34, 122, WALL[1], "gable", C.tile) + bld(33, 55, 108, WALL[4], "mansard", C.slate) + bld(54, 76, 126, WALL[0], "front", C.tile) + bld(75, 99, 114, WALL[3], "gable", C.tile) +
    bld(98, 120, 128, WALL[2], "front", C.slate) + bld(119, 148, 112, WALL[0], "gable", C.tile);
  // the foot of the town: trees and the ground (or the river)
  if (river){ const WA = nt(P("#7FC0E4", "#58A0CB")); s += fill("M6 150Q80 144 154 150L154 166Q80 176 6 168Z", nt(C.grass).l) +
      [[22, 148, 7], [60, 150, 6], [104, 150, 6.5], [140, 148, 7]].map(a => tree(a[0], a[1], a[2])).join("") +
      fill("M4 158Q80 152 156 158L156 172Q80 180 4 173Z", WA.l) + fill("M4 166Q80 161 156 166L156 172Q80 180 4 173Z", WA.s) + line("M14 163H30M132 165H148M20 171H40M120 172H142", "#FFFFFF", 1.4, 'opacity=".75"') +
      fill("M34 156Q80 143 126 156L126 174H116Q116 160 104 160Q92 160 92 174H86Q86 159 74 159Q62 159 62 174H56Q56 160 46 160Q38 161 38 174H34Z", nt(C.stone).l) +      // a bridge of three arches: a river, not a lake
      fill("M34 156Q80 143 126 156L126 160Q80 147 34 160Z", nt(C.stone).r) + fill("M104 160Q116 160 116 174H112Q112 163 104 160ZM74 159Q86 159 86 174H82Q82 162 74 159ZM46 160Q56 160 56 174H52.5Q52.5 163 46 160Z", nt(C.stone).s); }
  else if (night) s += clipped(rrd(11, 13, 138, 164, 15), fill("M0 158Q80 150 160 158V190H0Z", nt(C.grass).l) + [[20, 156, 8], [44, 159, 6], [66, 158, 7], [92, 160, 6], [114, 158, 7.5], [138, 156, 8]].map(a => tree(a[0], a[1], a[2])).join(""));
  else s += ground(80, 168, 78, 9, 0.2) + fill("M8 160Q80 150 152 160Q150 172 80 174Q10 172 8 160Z", nt(C.grass).l) + fill("M40 171Q80 166 152 160Q150 172 80 174Z", nt(C.grass).s, 'opacity=".7"') +
      [[20, 156, 8], [44, 159, 6], [66, 158, 7], [92, 160, 6], [114, 158, 7.5], [138, 156, 8]].map(a => tree(a[0], a[1], a[2])).join("");
  return s;
}

/* ================================================================ a restaurant (un restaurant) ================================================================
   ONE front on a street, close: a striped awning with a scalloped edge, a big window with a half curtain, a glazed door, tables laid with
   white cloths and chairs on the pavement, a sign with a fork and a knife (a picture, never a word). Against a town (many buildings, far)
   and a house (a roof, a garden). looks: a colour + "awning" (blue, green, red, yellow) */
function restaurant(k){
  const A = colour(k, "red"), W = C.cream, F = P("#46536F", "#303A54"), CL = P("#FFFFFF", "#DDD6C6"), WD = "#B98A55", CRM = "#FBF3E0", G = P("#D3EAEE", "#A7CBD6");
  let s = ground(80, 172, 78, 7, 0.18);
  s += fill(rrd(5, 150, 150, 26, 8), C.paving.l) + fill("M5 164H155V168Q155 176 147 176H13Q5 176 5 168Z", C.paving.s);                                        // the pavement
  s += rect(18, 16, 124, 136, W.l) + rect(130, 22, 12, 130, W.s) + rect(14, 12, 132, 9, W.r, 2) + rect(18, 21, 124, 3, W.s);                                    // the wall, its cornice
  [[40], [120]].forEach(([x]) => { s += rect(x - 13, 30, 26, 27, "#FFFFFF", 1.5) + rect(x - 10.5, 32.5, 21, 22, C.glass.l, 1) + rect(x - 0.8, 32.5, 1.6, 22, "#FFFFFF") + rect(x - 10.5, 46, 21, 8.5, C.glass.s, 0, 'opacity=".5"') +
      rect(x - 20, 29.5, 7, 28, P("#8FA9A6", "#6F8B88").l, 1) + rect(x + 13, 29.5, 7, 28, P("#8FA9A6", "#6F8B88").s, 1) + line(`M${x - 13} 57H${x + 13}`, "#414B5E", 1.6); });       // two windows with shutters, upstairs
  s += circ(80, 43, 13, F.s) + circ(80, 43, 11.4, F.l) + line("M75.5 36V50.5M73 36V40Q75.5 43 78 40V36", CRM, 1.5) + fill("M83.4 36Q87.6 37.5 87 45L83.4 45Z", CRM) + line("M83.9 44V50.5", CRM, 1.6);       // the sign: a fork and a knife
  s += rect(20, 66, 120, 86, F.l, 2) + rect(20, 96, 120, 9, F.fs, 0, 'opacity=".55"');                                                                        // the painted front, the awning's shadow on it
  s += rect(27, 101, 72, 37, G.l, 2) + rect(27, 101, 72, 7, G.s, 0, 'opacity=".8"') + clipped(rrd(27, 101, 72, 37, 2), fill("M52 96L64 96L46 142L34 142Z", "#FFFFFF", 'opacity=".5"') + fill("M69 96L73 96L55 142L51 142Z", "#FFFFFF", 'opacity=".5"')) +
    rect(27, 123, 72, 15, CRM) + line("M27 123H99", "#C9A24A", 1.4) + [39, 51, 63, 75, 87].map(x => line(`M${x} 125V137`, "#E6DBC2", 1)).join("") + rect(27, 142, 72, 7, F.s, 1.5);       // the window and its half curtain
  s += rect(107, 101, 28, 51, F.s, 2) + rect(110.5, 104.5, 21, 27, G.l, 1.5) + rect(110.5, 104.5, 21, 5, G.s, 0, 'opacity=".8"') + rect(110.5, 135.5, 21, 13, F.l, 1.5) + circ(113.6, 133.6, 1.6, "#E3B94F");     // the door
  // the awning: stripes, and its scalloped edge
  { const n = 9, xt = i => 23 + 114 * i / n, xb = i => 11 + 138 * i / n; let a = "", v = "";
    for (let i = 0; i < n; i++){ const c = i % 2 ? CRM : A.l, c2 = i % 2 ? "#E2D7BE" : A.s, m = (xb(i) + xb(i + 1)) / 2;
      a += fill(poly([[xt(i), 62], [xt(i + 1) + 0.3, 62], [xb(i + 1) + 0.3, 88.5], [xb(i), 88.5]]), c);
      v += fill(`M${r1(xb(i))} 88H${r1(xb(i + 1) + 0.3)}V94Q${r1(m)} 101 ${r1(xb(i))} 94Z`, c2); }
    s += v + a + line("M23 62H137", A.r, 1.6) + line("M11.4 88.3H148.6", A.fs, 0.8, 'opacity=".5"'); }
  // on the pavement: bushes in boxes, two tables laid, three chairs
  [[14, 0], [146, 1]].forEach(([x, sh]) => { s += solid(cd(x, 134, 9.5), C.leaf, { k: 4.5, rim: 1 }) + rect(x - 8, 141, 16, 12, sh ? F.s : F.l, 2) + rect(x - 9, 140, 18, 3.4, F.l, 1.5); });
  const chair = (x, dir) => line(`M${x} 172V142Q${x} 137 ${x + dir * 3} 137`, WD, 3.4) + line(`M${x} 157H${x + dir * 10}V172`, WD, 3.4) + line(`M${x} 149H${x + dir * 2}`, WD, 2.6);      // (T3) thicker: they held at 60 px
  const table = cx => fill(`M${cx - 16} 151L${cx - 18} 166Q${cx - 12} 169 ${cx - 6} 166Q${cx} 169 ${cx + 6} 166Q${cx + 12} 169 ${cx + 18} 166L${cx + 16} 151Z`, CL.l) +
    fill(`M${cx + 5} 151L${cx + 6} 166Q${cx + 12} 169 ${cx + 18} 166L${cx + 16} 151Z`, CL.s) + `<ellipse cx="${cx}" cy="151" rx="16" ry="4.4" fill="#FFFFFF"/>` + `<ellipse cx="${cx - 5}" cy="151" rx="5" ry="1.5" fill="${CL.s}"/>` +
    line(`M${cx + 5} 150V142`, "#5E9A63", 1.4) + circ(cx + 5, 141, 2.6, A === C.red ? C.yellow.l : C.red.l) + rect(cx - 1.2, 166, 2.4, 7, "#414B5E");
  s += chair(24, 1) + chair(74, -1) + chair(78, 1) + table(49) + table(104);
  return s;
}

/* ================================================================ a bus (un bus) ================================================================
   From the side like the car, facing right, but ONE long tall box: a row of many large windows, two glazed doors, two (or three) road
   wheels, a wide windscreen. Against a train (rails, a nose, carriages, seen along its length) and a car (short, a cabin over a bonnet).
   looks: a colour (red: the usual town bus) | "long" (a bus in two halves with a bellows, three axles) | "school" (yellow, a bonnet in
          front, dark lines along it) | "green" alone (an old round bus, cream above) ; "plain" with a colour: the town bus in that colour */
const tyre = (cx, cy, r, hub) => circ(cx, cy, r, "#2E3442") + line(`M${r1(cx - r * 0.74)} ${r1(cy - r * 0.6)}A${r} ${r} 0 0 1 ${r1(cx + r * 0.3)} ${r1(cy - r * 0.95)}`, "#5A6274", 1.4) +
  solid(cd(cx, cy, r * 0.58), hub || P("#E3E7EE", "#A9B1BF"), { k: 3, rim: 0 }) + circ(cx, cy, r * 0.2, "#7C8494");
function bus(k){
  const school = k.has("school"), long = k.has("long"), oldB = k.cn === "green" && !k.has("plain") && !long && !school;
  const B = school ? C.yellow : colour(k, "red"), G = C.glass, CR = "#FBF3E0", lamp = "#FFF1B8", DK = C.dark;
  const win = (x, y, w, h, r) => rect(x, y, w, h, G.l, r == null ? 2.5 : r) + clipped(rrd(x, y, w, h, r == null ? 2.5 : r), fill(`M${x + w * 0.5} ${y}H${x + w * 0.8}L${x + w * 0.45} ${y + h}H${x + w * 0.15}Z`, "#FFFFFF", 'opacity=".45"'));
  let s;
  if (oldB){                                               // an old round bus: cream above the waist, a round lamp
    const body = "M14 140V98Q14 70 44 70H112Q146 70 146 104V140Z", top = "M14 110V98Q14 70 44 70H112Q146 70 146 104V110Z";
    s = ground(80, 156, 74, 7) + solid(body, B, { k: 6 }) + clipped(body, fill(top, CR) + fill("M14 106H146V110H14Z", "#E2D7BE")) + line("M16 96Q16 72 44 72", "#FFFFFF", 1.4) +
      [22, 49, 76, 103].map(x => win(x, 80, 22, 22, 6)).join("") + fill("M129 80Q141 84 142 102H129Z", G.l) +
      line("M14 122H146", CR, 2.4) + circ(139, 124, 5.2, C.silver.s) + circ(139.6, 124, 3.8, lamp) + rect(140, 136, 10, 4.5, C.silver.l, 2) + rect(10, 136, 10, 4.5, C.silver.l, 2) + rect(15, 116, 3, 7, "#C9422F", 1.2) +
      circ(42, 142, 15.2, B.fs) + circ(114, 142, 15.2, B.fs) + tyre(42, 142, 12.6, P("#F3EBD8", "#CFC5AE")) + tyre(114, 142, 12.6, P("#F3EBD8", "#CFC5AE")); }
  else if (school){                                        // a yellow school bus: a bonnet in front, dark lines along it
    const body = "M12 140V86Q12 76 22 76H112Q120 76 121 84L124 108H140Q148 108 148 118V140Z";
    s = ground(80, 156, 74, 7) + solid(body, B, { k: 6 }) + [18, 38, 58, 78].map(x => win(x, 84, 16, 20)).join("") + fill("M100 84H114L117 106H100Z", G.l) +
      line("M12 112H122M12 120H146", DK.l, 2.2) + line("M97 82V138", B.fs, 1.2, 'opacity=".8"') + rect(141, 124, 6.5, 5, lamp, 1.5) + rect(12, 124, 3.4, 8, "#C9422F", 1.2) + rect(139, 134, 11, 5, DK.l, 2) + rect(9, 134, 9, 5, DK.l, 2) +
      circ(24, 80, 2.2, "#C9422F") + circ(108, 80, 2.2, "#F08A2E") +
      circ(40, 142, 15.2, B.fs) + circ(128, 142, 14.2, B.fs) + tyre(40, 142, 12.6) + tyre(128, 142, 11.6); }
  else if (long){                                          // a long bus: two halves, a bellows between them, three axles
    const a = "M11 138V98Q11 88 21 88H72V138Z", b = "M82 138V88H136Q146 88 148 100L149 126V138Z";
    s = ground(80, 152, 76, 6.5) + rect(70, 91, 14, 45, DK.l, 2) + [72.5, 76, 79.5].map(x => line(`M${x} 93V134`, DK.s, 1.4)).join("") +
      solid(a, B, { k: 5 }) + solid(b, B, { k: 5 }) + [16, 30, 44].map(x => win(x, 95, 11.5, 15)).join("") + [88, 102].map(x => win(x, 95, 11.5, 15)).join("") + fill("M131 95H138Q143 96 144 104V112H131Z", G.l) +
      rect(58, 94, 10, 40, B.s, 1.5) + rect(59.6, 96, 6.8, 22, G.l, 1) + rect(116, 94, 12, 40, B.s, 1.5) + rect(117.6, 96, 8.8, 22, G.l, 1) + line("M122 96V132", B.s, 1) +
      line("M11 119H56M70 119H114M130 119H148", CR, 2.4) + rect(143, 124, 5, 4.4, lamp, 1.4) + rect(11, 122, 3, 7, "#C9422F", 1.2) +
      [28, 100, 134].map(x => circ(x, 139, 12.4, B.fs) + tyre(x, 139, 10.2)).join(""); }
  else {                                                   // the town bus
    const body = "M12 140V86Q12 74 24 74H134Q145 74 147 88L149 122V140Z";
    s = ground(80, 156, 74, 7) + solid(body, B, { k: 6 }) + [18, 37, 75, 94].map(x => win(x, 83, 16, 22)).join("") + fill("M131 83H139Q143 84 144 92L145 108H131Z", G.l) +
      rect(56, 82, 16, 52, B.s, 2) + rect(58, 84.5, 5.4, 30, G.l, 1) + rect(64.6, 84.5, 5.4, 30, G.l, 1) + rect(113, 82, 15, 52, B.s, 2) + rect(115, 84.5, 11, 30, G.l, 1) + line("M120.5 84.5V132", B.s, 1) +
      line("M12 118H54M74 118H111M130 118H148", CR, 2.6) + rect(131, 76.5, 13, 4.2, "#F6C453", 1.2) + rect(143.5, 124, 5, 5, lamp, 1.5) + rect(12, 122, 3.2, 8, "#C9422F", 1.2) + rect(141, 134, 10, 5, C.silver.l, 2) + rect(9, 134, 9, 5, C.silver.l, 2) +
      circ(38, 142, 15.2, B.fs) + circ(108, 142, 15.2, B.fs) + tyre(38, 142, 12.6) + tyre(108, 142, 12.6); }
  return `<g transform="translate(80 ${long ? 86 : 90}) scale(1.04) translate(-80 -112)">${s}</g>`;
}

/* ================================================================ a phone (un téléphone) ================================================================
   A slab with a dark screen of small coloured squares, standing a little turned. Against a book (pages), a photo (a print with a white
   border and a scene) and a picture card. looks: a colour: the case (black, red, blue, silver ...) */
function phone(k){
  const B = k.cn === "silver" ? C.silver : colour(k, "black"), body = rrd(45, 20, 70, 150, 13), scr = rrd(50.5, 27, 59, 136, 8);
  const ICON = ["#F3BC3F", "#4489C8", "#DB4D3A", "#5AA86D", "#EE8FA8", "#8E6BBF", "#EE8B3A", "#FBF8F0", "#4FB3B0", "#DB4D3A", "#F3BC3F", "#4489C8"];
  let ic = ""; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) ic += rect(57 + c * 16.4, 42 + r * 19, 12.6, 12.6, ICON[r * 3 + c], 3.6);
  return ground(84, 172, 46, 6) + `<g transform="rotate(-7 80 95)">` + solid(body, B, { k: 5, rim: 1.4 }) + fill(scr, "#243049") + clipped(scr, fill("M50 27H76L50 80Z", "#FFFFFF", 'opacity=".08"')) +
    rect(71, 30.5, 18, 4.4, "#101726", 2.2) + ic + rect(54.5, 124, 51, 20, "#34425F", 6) + [0, 1, 2].map(c => rect(59 + c * 15.4, 127.5, 12.6, 12.6, ["#5AA86D", "#FBF8F0", "#4489C8"][c], 3.6)).join("") + rect(68, 153.5, 24, 2.6, "#8D97AB", 1.3) + `</g>`;
}

/* ================================================================ a heart (un cœur) ================================================================
   The plain sign of a heart, full and round. looks: a colour (red, pink, purple, orange ...) */
function heart(k){
  const B = colour(k, "red"), d = "M80 166C44 136 15 108 15 71C15 45 34 28 55 28C67 28 76 34 80 45C84 34 93 28 105 28C126 28 145 45 145 71C145 108 116 136 80 166Z";
  return ground(84, 173, 40, 5, 0.2) + solid(d, B, { k: 9, rim: 1.6 }) + fill("M34 62C34 48 44 39 56 39C61 39 62 44 57 45C48 47 42 54 41 63C40 68 34 68 34 62Z", "#FFFFFF", 'opacity=".5"');
}

/* ================================================================ coffee (un café) ================================================================
   A cup ON ITS SAUCER with dark coffee in it and steam over it (the drink, not the place). Against a glass of water (clear, no handle,
   no saucer). looks: "in a white cup" (the usual one; a colour + "cup") | "in a small black cup" | "with milk" (a wide cup of pale
   coffee and a little jug) | "in a glass" (a glass of dark coffee on a saucer, a spoon) | "in a red mug" */
function coffee(k){
  const glass = k.has("glass"), milk = k.has("milk"), small = k.has("small"), mug = k.has("mug");
  const B = glass ? C.glass : k.cn && C[k.cn] ? C[k.cn] : C.white, CO = milk ? P("#C99B6E", "#A97C52") : P("#6B4630", "#4A2E1E"), SA = glass || milk || mug ? C.white : B;
  const steam = (x, y, h) => [0, 9, 18].map((dx, i) => line(`M${x + dx} ${y}q-6 ${-h * 0.25} 0 ${-h * 0.5}t0 ${-h * 0.5}`, "#A9B0C0", 2.6, `opacity="${i === 1 ? 0.75 : 0.5}"`)).join("");
  const saucer = (cx, cy, rx) => ground(cx + 2, cy + 6, rx * 1.05, rx * 0.2) + `<ellipse cx="${cx}" cy="${cy + 3}" rx="${rx}" ry="${r1(rx * 0.23)}" fill="${SA.s}"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${r1(rx * 0.23)}" fill="${SA.l}"/><ellipse cx="${cx + 2}" cy="${cy + 1}" rx="${r1(rx * 0.62)}" ry="${r1(rx * 0.13)}" fill="${SA.s}" opacity=".7"/>`;
  let s;
  if (glass){
    const g = "M52 62H108L102 140Q101 146 95 146H65Q59 146 58 140Z";
    s = saucer(80, 148, 56) + line("M96 152L132 142", C.silver.l, 3.2) + `<ellipse cx="135" cy="141" rx="7" ry="3.6" fill="${C.silver.l}" transform="rotate(-16 135 141)"/>` +
      fill(g, "#E4F1F6") + clipped(g, rect(40, 80, 80, 80, CO.l) + rect(84, 80, 40, 80, CO.s) + `<ellipse cx="80" cy="80" rx="27" ry="5" fill="${mix(CO.l, "#C99B6E", 0.5)}"/>`) +
      line("M57 70L62 138", "#FFFFFF", 3, 'opacity=".7"') + `<ellipse cx="80" cy="62" rx="28" ry="5.4" fill="none" stroke="${B.s}" stroke-width="2.2"/>` + line("M52 62L58 140Q59 146 65 146H95Q101 146 102 140L108 62", B.s, 2.2) + steam(71, 52, 30);
  } else {
    const w = milk ? 44 : mug ? 34 : 40, top = mug ? 70 : 84, bot = 142, cx = milk ? 62 : 78, k2 = small ? 0.72 : 1;
    const cup = mug ? `M${cx - w} ${top}H${cx + w}V${bot - 8}Q${cx + w} ${bot} ${cx + w - 8} ${bot}H${cx - w + 8}Q${cx - w} ${bot} ${cx - w} ${bot - 8}Z`
      : `M${cx - w} ${top}H${cx + w}Q${cx + w} ${bot - 6} ${cx + w * 0.42} ${bot}H${cx - w * 0.42}Q${cx - w} ${bot - 6} ${cx - w} ${top}Z`;
    const hy = top + (mug ? 16 : 10), handle = `M${cx + w - 3} ${hy}Q${cx + w + 24} ${hy - 4} ${cx + w + 22} ${hy + 16}Q${cx + w + 20} ${hy + 32} ${cx + w - (mug ? 3 : 12)} ${hy + (mug ? 36 : 30)}`;
    s = (mug ? ground(cx + 4, bot + 2, w * 1.5, 7) : saucer(cx, bot + 2, w * 1.42)) + line(handle, B.s, 9) + line(handle, B.l, 5.4) + solid(cup, B, { k: 7, rim: 1.4 }) +
      `<ellipse cx="${cx}" cy="${top}" rx="${w}" ry="${r1(w * 0.2)}" fill="${B.r}"/><ellipse cx="${cx}" cy="${top + 0.6}" rx="${w - 4}" ry="${r1(w * 0.2 - 2)}" fill="${CO.s}"/><ellipse cx="${cx}" cy="${top + 1.8}" rx="${w - 5.5}" ry="${r1(w * 0.2 - 3.2)}" fill="${CO.l}"/>` +
      (milk ? line(`M${cx - 14} ${top + 2}q8 -4 16 0t14 -1`, "#FBF3E0", 2.2, 'opacity=".9"') : `<ellipse cx="${cx - w * 0.3}" cy="${top + 0.6}" rx="${r1(w * 0.3)}" ry="2" fill="${mix(CO.l, "#C99B6E", 0.55)}" opacity=".8"/>`) + steam(cx - 9, top - 10, 30);
    if (milk) s += ground(132, 158, 20, 5) + line("M143 128Q155 128 153 139Q151 148 141 148", C.white.s, 4) + solid("M118 120H146L142 154Q142 158 138 158H126Q122 158 122 154Z", C.white, { k: 5 }) + `<ellipse cx="132" cy="120" rx="14" ry="3.4" fill="#FFFFFF"/><ellipse cx="132" cy="120.6" rx="11" ry="2.2" fill="#F3EBD8"/>` + fill("M115 117L121 119L120 125Z", C.white.l);
    if (small) s = `<g transform="translate(80 150) scale(${k2}) translate(-80 -150)">${s}</g>`;
    if (milk) s = `<g transform="translate(84 150) scale(0.88) translate(-80 -150)">${s}</g>`;      // (T3) the cup and the jug inside the card
  }
  return `<g transform="translate(0 4)">${s}</g>`;
}

/* ================================================================ a door (une porte) ================================================================
   The door ALONE, as large as the card: its frame of stone, its step, a knob. Against a house (a whole building, with a roof) and a
   window. looks: a colour (red: a panelled front door under a fanlight) | "wooden" (planks and a brace) | "with a window" (glazed above)
   | "old" (green: an arched door of planks on iron hinges) | "white" | "big" with black (a double door: not drawn here yet) */
function door(k){
  if (k.has("big")) return null;
  const old = k.has("old"), wooden = k.has("wooden") && !old, glazed = k.has("window"), B = wooden ? C.wood : colour(k, old ? "green" : "red"), ST = C.stone, BR = C.gold, IR = "#2E3442";
  let s = ground(82, 174, 62, 6, 0.2);
  if (old){
    const fr = "M32 170V70Q32 16 80 16Q128 16 128 70V170Z", lf = "M43 170V72Q43 28 80 28Q117 28 117 72V170Z";
    s += solid(fr, ST, { k: 5 }) + [[34, 96], [34, 128], [118, 84], [118, 142], [56, 22], [96, 20]].map(([x, y], i) => rect(x, y, i > 3 ? 12 : 8, i > 3 ? 5 : 12, i % 2 ? ST.r : ST.s, 2, 'opacity=".7"')).join("") +
      solid(lf, B, { k: 6 }) + clipped(lf, [55, 67.5, 80, 92.5, 105].map(x => line(`M${x} 26V170`, B.fs, 1.2, 'opacity=".6"')).join("")) +
      [70, 136].map(y => fill(`M43 ${y - 3.5}H96L101 ${y}L96 ${y + 3.5}H43Z`, IR) + circ(50, y, 1.3, "#8D97AB") + circ(64, y, 1.3, "#8D97AB") + circ(78, y, 1.3, "#8D97AB")).join("") +
      `<circle cx="104" cy="104" r="6" fill="none" stroke="${IR}" stroke-width="2.6"/>` + circ(104, 98, 2.2, IR);
  } else {
    const fan = !wooden && !glazed, top = fan ? 50 : 24;
    s += solid(fan ? "M32 170V58Q32 14 80 14Q128 14 128 58V170Z" : rrd(32, 14, 96, 156, 4), wooden ? C.stone : P("#FBF8F0", "#D9D3C4"), { k: 5 });
    if (fan) s += fill("M43 50Q43 25 80 25Q117 25 117 50Z", C.glass.l) + line("M80 26V50M56 32L68 50M104 32L92 50", "#FBF8F0", 2.4) + fill("M43 50Q43 25 80 25L80 28Q49 29 46 50Z", C.glass.s, 'opacity=".6"');
    const lf = rrd(43, top, 74, 170 - top, 2);
    s += solid(lf, B, { k: 6 });
    if (wooden) s += clipped(lf, [55.3, 67.6, 80, 92.3, 104.6].map(x => line(`M${x} ${top}V170`, B.fs, 1.2, 'opacity=".6"')).join("")) + fill(`M43 ${top + 16}H117V${top + 27}H43Z`, B.r, 'opacity=".55"') + fill("M43 136H117V147H43Z", B.r, 'opacity=".55"') +
        fill(`M49 136L105 ${top + 27}H117L61 136Z`, B.r, 'opacity=".55"') + `<circle cx="108" cy="104" r="5.5" fill="none" stroke="${IR}" stroke-width="2.6"/>` + circ(108, 98.5, 2.2, IR);
    else { const pan = (x, y, w, h) => rect(x, y, w, h, B.s, 2) + rect(x + 1.6, y + 1.8, w - 1.6, h - 1.8, B.m, 1.5);
      if (glazed) s += rect(51, top + 9, 58, 60, "#FBF8F0", 2.5) + rect(54, top + 12, 52, 54, C.glass.l, 1.5) + clipped(rrd(54, top + 12, 52, 54, 1.5), fill(`M78 ${top + 10}H94L72 ${top + 70}H56Z`, "#FFFFFF", 'opacity=".5"')) + rect(78.6, top + 12, 2.8, 54, "#FBF8F0") + rect(54, top + 37.6, 52, 2.8, "#FBF8F0") + pan(51, 112, 58, 48);
      else s += pan(51, top + 9, 25, 44) + pan(84, top + 9, 25, 44) + pan(51, top + 62, 25, 50) + pan(84, top + 62, 25, 50);
      s += rect(70, glazed ? 102 : top + 55, 20, 4.6, BR.l, 1.6) + circ(109.5, glazed ? 106 : top + 58, 3.4, BR.s) + circ(109, glazed ? 105.4 : top + 57.4, 2.6, BR.l); }
  }
  return s + fill(rrd(22, 168, 116, 9, 3), ST.l) + fill("M22 173H138V174Q138 177 135 177H25Q22 177 22 174Z", ST.s);
}

/* ================================================================ a photo (une photo) ================================================================
   A PRINT: a white border round a picture of people out of doors, a shine across it, a strip of tape; it lies turned on the card.
   Against a book (pages), a phone (a dark screen), a picture card (the learner's figure on a plain card) and a window.
   looks: "family" (three people) | "holiday" (two people, a tower, the sun) | "old" (brown, two people, corner mounts) |
          a colour (a portrait of one person on that colour: "blue") */
function photo(k){
  const old = k.has("old"), fam = k.has("family"), hol = k.has("holiday"), SK = ["#E8B58E", "#C98F62", "#F0C7A4"], x0 = 30, y0 = 34, w = 100, h = 96;
  const sep = c => old ? mix(mix(c, "#8A6A45", 0.55), "#E9D9BA", 0.25) : c;
  const head = (cx, cy, r, skin, hair, top) => fill(`M${cx - r * 1.9} ${y0 + h}Q${cx - r * 1.9} ${cy + r * 1.25} ${cx} ${cy + r * 1.15}Q${cx + r * 1.9} ${cy + r * 1.25} ${cx + r * 1.9} ${y0 + h}Z`, sep(top)) + circ(cx, cy, r, sep(skin)) +
    fill(`M${cx - r * 1.04} ${cy - r * 0.1}Q${cx - r * 1.1} ${cy - r * 1.25} ${cx} ${cy - r * 1.2}Q${cx + r * 1.1} ${cy - r * 1.25} ${cx + r * 1.04} ${cy - r * 0.1}Q${cx + r * 0.5} ${cy - r * 0.7} ${cx - r * 0.3} ${cy - r * 0.62}Q${cx - r * 0.8} ${cy - r * 0.55} ${cx - r * 1.04} ${cy - r * 0.1}Z`, sep(hair)) +
    line(`M${cx - r * 0.36} ${cy + r * 0.4}Q${cx} ${cy + r * 0.66} ${cx + r * 0.36} ${cy + r * 0.4}`, sep("#8A4B3A"), 1.3) + circ(cx - r * 0.36, cy + r * 0.02, r * 0.1, sep("#2B2420")) + circ(cx + r * 0.36, cy + r * 0.02, r * 0.1, sep("#2B2420"));
  const pic = rrd(x0, y0, w, h, 2);
  let in_ = "";
  if (k.cn && !old && !fam && !hol) in_ = rect(x0, y0, w, h, colour(k).l) + rect(x0, y0 + h * 0.62, w, h, colour(k).s, 0, 'opacity=".35"') + head(80, 78, 21, SK[0], "#5A3B28", C.red.l);
  else { in_ = rect(x0, y0, w, h, sep("#BFE0F2")) + fill(`M${x0} ${y0 + 66}Q${x0 + 50} ${y0 + 52} ${x0 + w} ${y0 + 64}V${y0 + h}H${x0}Z`, sep("#9FCF8C"));
    if (hol) in_ += circ(x0 + 20, y0 + 20, 9, sep("#F7C948")) + fill(`M${x0 + 80} ${y0 + 12}L${x0 + 84.5} ${y0 + 40}Q${x0 + 88} ${y0 + 62} ${x0 + 96} ${y0 + 78}H${x0 + 89}Q${x0 + 80} ${y0 + 60} ${x0 + 71} ${y0 + 78}H${x0 + 64}Q${x0 + 72} ${y0 + 62} ${x0 + 75.5} ${y0 + 40}Z`, sep("#6E7A92")) + head(52, 96, 13, SK[0], "#2B2420", C.red.l) + head(82, 102, 12, SK[1], "#B9763E", C.blue.l);
    else if (fam) in_ += circ(x0 + 78, y0 + 30, 22, sep("#8FCB8A")) + circ(x0 + 20, y0 + 36, 16, sep("#A9D79E")) + head(54, 88, 13, SK[0], "#5A3B28", C.blue.l) + head(104, 86, 13, SK[1], "#2B2420", C.red.l) + head(80, 106, 10.5, SK[2], "#C68A3E", C.yellow.l);
    else in_ += head(62, 84, 15, SK[0], "#3D2B1F", "#5F5448") + head(100, 90, 14, SK[2], "#6B4A2E", "#8A7A66"); }
  const paper = old ? P("#F1E4C6", "#D3C3A0") : P("#FFFFFF", "#E3DED2");
  let s = fill(rrd(22, 26, 116, old ? 112 : 126, 3), paper.s, 'transform="translate(2.4 3)"') + fill(rrd(22, 26, 116, old ? 112 : 126, 3), paper.l) + clipped(pic, in_ + fill(`M${x0 + 40} ${y0}H${x0 + 66}L${x0 + 26} ${y0 + h}H${x0}Z`, "#FFFFFF", 'opacity=".28"'));
  if (old) s += [[22, 26, 0], [138, 26, 90], [138, 138, 180], [22, 138, 270]].map(([x, y, a]) => fill("M-3 -3H16L-3 16Z", "#3A4254", `transform="translate(${x} ${y}) rotate(${a})"`)).join("");
  else s += fill("M62 18H98L99 31H61Z", "#F3DE9A", 'opacity=".92"') + fill("M62 18H98L98.3 22H61.8Z", "#FFF4C4", 'opacity=".9"');
  return ground(84, 170, 60, 6, 0.2) + `<g transform="rotate(${old ? 5 : -6} 80 95) translate(0 ${old ? 12 : 6})">${s}</g>`;
}

/* ================================================================ a street (une rue) ================================================================
   Seen from INSIDE, down its length: two rows of fronts running away to one point, the roadway between them with its line, pavements,
   a lamp. Against a town (seen whole from outside: a skyline, a spire) and a restaurant (one front, close).
   looks: "with cars" | "with trees" | "with shops" (awnings along both sides) | "with houses" | "at night" (a dark sky, lit windows) */
function street(k){
  const night = k.has("night"), shops = k.has("shops"), cars = k.has("cars"), trees = k.has("trees"), V = [80, 92], panel = rrd(11, 13, 138, 164, 15);
  const nt = p => night ? P(mix(p.l, "#2A3566", 0.7), mix(p.s, "#1E2750", 0.76)) : p, winC = night ? "#FFD966" : "#6C7E9C", L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const AW = [C.red, C.blue, C.yellow, C.green, C.orange, C.blue];
  /* one side: three fronts between x = xa (near, at the card's edge) and xb (far); y at the near edge: top ty[i], bottom 170 */
  const side = (sgn, W3, tops) => { let o = ""; const X = t => 80 + sgn * (68 - 54 * t), cuts = [0, 0.42, 0.74, 1];
    for (let i = 2; i >= 0; i--){ const W = nt(W3[i]), t0 = cuts[i], t1 = cuts[i + 1], xa = X(t0), xb = X(t1), nearTop = [80 + sgn * 68, tops[i]], nearBot = [80 + sgn * 68, 170];
      const top = t => L(nearTop, V, t * 54 / 68), bot = t => L(nearBot, V, t * 54 / 68), q = (t, f) => { const a = top(t), b = bot(t); return [X(t), a[1] + (b[1] - a[1]) * f]; };
      o += fill(poly([q(t0, 0), q(t1, 0), q(t1, 1), q(t0, 1)]), sgn < 0 ? W.s : W.l) + line(`M${r1(q(t0, 0)[0])} ${r1(q(t0, 0)[1])}L${r1(q(t1, 0)[0])} ${r1(q(t1, 0)[1])}`, sgn < 0 ? W.l : W.r, 1.2);
      const n = i === 0 ? 3 : 2; for (let c = 0; c < n; c++) for (let r = 0; r < 2; r++){ const a = t0 + (t1 - t0) * (c + 0.2) / n, b = t0 + (t1 - t0) * (c + 0.72) / n, f0 = 0.1 + r * 0.26, f1 = f0 + 0.17;
          if (night && (c + r + i) % 3 === 0) o += fill(poly([q(a, f0), q(b, f0), q(b, f1), q(a, f1)]), mix(W.s, INK, 0.3)); else o += fill(poly([q(a, f0), q(b, f0), q(b, f1), q(a, f1)]), winC); }
      const a = t0 + (t1 - t0) * 0.1, b = t0 + (t1 - t0) * 0.9;                                                 // the ground floor: a shop window under an awning, or a door
      if (shops){ const A = nt(AW[i + (sgn > 0 ? 3 : 0)]); o += fill(poly([q(a, 0.72), q(b, 0.72), q(b, 0.94), q(a, 0.94)]), night ? "#FFD966" : nt(C.glass).l) + fill(poly([q(a, 0.57), q(b, 0.57), [q(b, 0.7)[0] - sgn * 7 * (1 - t1 * 0.75), q(b, 0.7)[1]], [q(a, 0.7)[0] - sgn * 7 * (1 - t0 * 0.75), q(a, 0.7)[1]]]), sgn < 0 ? A.m : A.l) + fill(poly([[q(a, 0.7)[0] - sgn * 7 * (1 - t0 * 0.75), q(a, 0.7)[1]], [q(b, 0.7)[0] - sgn * 7 * (1 - t1 * 0.75), q(b, 0.7)[1]], [q(b, 0.74)[0] - sgn * 7 * (1 - t1 * 0.75), q(b, 0.74)[1]], [q(a, 0.74)[0] - sgn * 7 * (1 - t0 * 0.75), q(a, 0.74)[1]]]), A.fs); }
      else { const m = (a + b) / 2, d = (t1 - t0) * 0.1; o += fill(poly([q(m - d, 0.7), q(m + d, 0.7), q(m + d, 1), q(m - d, 1)]), nt(sgn < 0 ? C.brown : C.blue).s); }
    } return o; };
  let s = night ? fill(panel, "#27325F") + fill("M11 28Q11 13 26 13H134Q149 13 149 28V50Q80 36 11 54Z", "#2F3B70") + [[52, 30], [70, 22], [96, 40], [112, 24], [64, 52]].map(([x, y], i) => circ(x, y, i % 2 ? 1.1 : 1.5, "#FFF6CF")).join("") + circ(92, 28, 7.5, "#FFF1B8") + circ(89, 26, 6.8, "#27325F") : "";
  let in_ = fill(poly([[12, 178], [148, 178], [148, 170], [94, V[1] + 16], [66, V[1] + 16], [12, 170]]), nt(C.paving).l) +                                            // the pavements
    fill(poly([[32, 178], [128, 178], [86, V[1] + 16], [74, V[1] + 16]]), nt(P("#A3AAB8", "#858D9C")).l) +                                                           // the roadway
    [[0.04, 0.2], [0.34, 0.47], [0.6, 0.69], [0.8, 0.86]].map(([a, b]) => { const y = t => 178 + (V[1] + 16 - 178) * t, hw = t => 2.2 * (1 - t) + 0.4; return fill(poly([[80 - hw(a), y(a)], [80 + hw(a), y(a)], [80 + hw(b), y(b)], [80 - hw(b), y(b)]]), night ? "#C9CEE6" : "#FFFFFF"); }).join("") +
    rect(69, V[1] - 6, 22, 23, nt(far(C.cream, 0.3)).l, 1) + fill(poly([[67.5, V[1] - 5.5], [80, V[1] - 16], [92.5, V[1] - 5.5]]), nt(far(C.tile, 0.25)).l) + rect(77, V[1] + 4, 6, 12, nt(far(C.slate, 0.2)).l, 1) +      // the far end of the street
    side(-1, [P("#F1D3B4", "#CFA884"), C.cream, P("#E9E2D2", "#C2B9A3")], [20, 38, 28]) + side(1, [P("#F4DDA6", "#D3B878"), P("#E7C9C0", "#C4A096"), C.cream], [30, 18, 36]);
  if (trees) in_ += [[0.1, 1], [0.45, 1], [0.7, 1], [0.1, -1], [0.45, -1], [0.7, -1]].map(([t, sg]) => { const x = 80 + sg * (46 - 37 * t), y = 174 + (V[1] + 16 - 174) * t, r = 13 * (1 - t * 0.8); return rect(x - r * 0.1, y - r * 1.5, r * 0.2, r * 1.5, nt(C.brown).s) + solid(cd(x, y - r * 2, r), nt(C.leaf), { k: r * 0.45, rim: night ? 0 : 1 }); }).reverse().join("");
  if (cars){ const rear = (x, y, w, B) => { const h = w * 0.78; return ground(x, y + 1, w * 0.7, w * 0.12, 0.3) + solid(rrd(x - w / 2, y - h, w, h * 0.92, w * 0.16), B, { k: w * 0.12, rim: 0.8 }) + fill(rrd(x - w * 0.36, y - h * 0.9, w * 0.72, h * 0.34, w * 0.07), nt(C.glass).l) + rect(x - w * 0.46, y - h * 0.44, w * 0.2, h * 0.12, "#F2C24B", 1) + rect(x + w * 0.26, y - h * 0.44, w * 0.2, h * 0.12, "#F2C24B", 1) + rect(x - w * 0.42, y - h * 0.1, w * 0.18, h * 0.14, "#2E3442", 1) + rect(x + w * 0.24, y - h * 0.1, w * 0.18, h * 0.14, "#2E3442", 1); };
    in_ += rear(88, 124, 10, nt(C.blue)) + rear(63, 166, 28, nt(C.red)); }
  const lx = 126; in_ += line(`M${lx} 176V92Q${lx} 84 ${lx - 9} 84`, night ? "#141A2E" : "#414B5E", 2.6) + circ(lx - 11, 86.5, 4.2, night ? "#FFE9A6" : "#FBF8F0") + (night ? circ(lx - 11, 86.5, 11, "#FFE9A6", 'opacity=".25"') : "");
  return s + clipped(panel, in_);
}

/* ================================================================ T3: the things of Lessons 11 to 20 ================================================================
   Animals, food, clothes, furniture, places. The same finish as above. Organic forms are drawn with two tools: blob(points), a smooth
   closed curve through the points (Catmull-Rom), and tube(points, widths), a limb or a tail: a smooth tapered band through the points
   with round ends. Animals face right and stand on y = 172 (their far legs in the darker pair, as the figures' far limbs). */
function crSample(pts, closed, n){                         // points along a Catmull-Rom curve through pts
  const out = [], m = pts.length, N = n || 8, at = i => closed ? pts[(i + m) % m] : pts[Math.max(0, Math.min(m - 1, i))];
  for (let i = 0; i < (closed ? m : m - 1); i++){ const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let j = 0; j < N; j++){ const t = j / N, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(c => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3))); } }
  if (!closed) out.push(pts[m - 1]);
  return out;
}
const pth = (q, z) => "M" + q.map(p => r1(p[0]) + " " + r1(p[1])).join("L") + (z ? "Z" : "");
const blob = pts => pth(crSample(pts, true, 8), true);
function tube(pts, ws){                                    // a tapered band through pts; ws: the width at each point
  const q = crSample(pts, false, 6), n = q.length, wAt = i => { const f = i / (n - 1) * (ws.length - 1), a = Math.floor(f), b = Math.min(ws.length - 1, a + 1); return ws[a] + (ws[b] - ws[a]) * (f - a); };
  const L = [], R = [];
  for (let i = 0; i < n; i++){ const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = wAt(i) / 2;
    L.push([q[i][0] - dy / l * w, q[i][1] + dx / l * w]); R.push([q[i][0] + dy / l * w, q[i][1] - dx / l * w]); }
  const cap = (c, from, w, dir) => { const o = []; const a0 = Math.atan2(from[1] - c[1], from[0] - c[0]); for (let j = 1; j < 6; j++){ const a = a0 + dir * Math.PI * j / 6; o.push([c[0] + Math.cos(a) * w, c[1] + Math.sin(a) * w]); } return o; };
  const e0 = cap(q[n - 1], L[n - 1], wAt(n - 1) / 2, -1), e1 = cap(q[0], R[0], wAt(0) / 2, -1);
  return pth(L.concat(e0, R.reverse(), e1), true);
}
const eye = (x, y, r, c) => circ(x, y, r, c || "#262B36") + circ(x - r * 0.32, y - r * 0.36, r * 0.36, "#FFFFFF");
const rot = (a, x, y, inner) => `<g transform="rotate(${a} ${x} ${y})">${inner}</g>`;
const shift = (dx, dy, s, inner, cx, cy) => `<g transform="translate(${r1(dx)} ${r1(dy)})${s && s !== 1 ? ` translate(${cx} ${cy}) scale(${s}) translate(${-cx} ${-cy})` : ""}">${inner}</g>`;
const COAT = { brown: P("#A8693F", "#7C4A2A"), golden: P("#E6AD5C", "#BD8236"), black: P("#454A5A", "#2A2E3A"), grey: P("#A9B0BC", "#7E8696"), white: P("#F8F5EE", "#B3BBC8"),
  ginger: P("#EE9845", "#C46F28"), cream: P("#F2DFBA", "#CFB487"), chestnut: P("#B4572C", "#86391C"), tabby: P("#B9A68C", "#8D7A62") };
const coatOf = (k, def) => { const n = k.has("golden") ? "golden" : k.has("ginger", "orange") ? "ginger" : k.has("chestnut") ? "chestnut" : k.cn === "yellow" ? "golden" : k.cn === "silver" ? "grey" : k.cn; return COAT[n] || COAT[def]; };

/* ================================================================ a dog (un chien) ================================================================
   A friendly dog from the side, facing right: a long body, four legs, a tail up, a muzzle, a hanging ear. Against a cat (a round face to
   us, pointed ears, whiskers) and a horse (long legs, a long head, a mane). looks: a colour (brown: the usual one; golden, black, grey,
   white) | "spotted" (white with black spots) | "puppy" | "sitting" | "lying down" | "running" | doing / looks "sleeping" | "eating" */
function dog(k, spec){
  const doing = String(spec && spec.doing || "").toLowerCase(), sleep = k.has("sleeping") || /sleep/.test(doing), eat = k.has("eating") || /eat/.test(doing);
  const pose = sleep || k.has("lying") ? "lie" : k.has("sitting") ? "sit" : k.has("running") ? "run" : eat ? "eat" : "stand", pup = k.has("puppy");
  const spotted = k.has("spotted"), B = spotted ? COAT.white : coatOf(k, "brown"), FL = { l: B.fl, s: B.fs, r: B.fl }, E = spotted ? COAT.black : P(mix(B.l, B.s, 0.6), mix(B.s, INK, 0.28));
  const MZ = mix(B.l, "#FFFFFF", spotted || B === COAT.white ? 0 : 0.22), NOSE = "#2A2E3A";
  const far = (pts, ws) => fill(tube(pts, ws), FL.s) + fill(cd(pts[pts.length - 1][0] + 2, pts[pts.length - 1][1] + 1, ws[ws.length - 1] * 0.62), FL.s);
  const near = (pts, ws) => solid(tube(pts, ws), B, { k: 3, rim: 0 }) + solid(cd(pts[pts.length - 1][0] + 2.5, pts[pts.length - 1][1] + 1, ws[ws.length - 1] * 0.64), B, { k: 2, rim: 0 });
  const spots = (d, sp) => spotted ? clipped(d, sp.map(([x, y, r]) => circ(x, y, r, COAT.black.l)).join("")) : "";
  /* the head about the back of the skull, the muzzle to the right; sc its size; shut: the eyes closed */
  const head = (hx, hy, a, sc, shut, earUp) => {
    const sk = blob([[-15, -6], [-8, -16], [6, -17], [14, -10], [27, -7], [32, 0], [28, 8], [14, 11], [-2, 13], [-14, 7]]);
    let h = solid(sk, B, { k: 4, rim: 1.2 }) + (spotted ? clipped(sk, circ(-6, -8, 7, COAT.black.l)) : "") +
      fill(blob([[13, 1], [27, 0], [31.5, 4], [26, 10], [13, 10]]), MZ) +                                                          // the paler muzzle
      fill(blob([[25, -6.5], [32, -5.5], [33.5, -1], [29, 0.6], [24.5, -2.5]]), NOSE) + circ(28.6, -4.6, 1.1, "#FFFFFF", 'opacity=".55"') + line("M28 4.5Q23 8.5 17 7", mix(B.s, INK, 0.45), 1.3) +
      (shut ? line("M3 -6Q7 -3 11 -6", "#262B36", 1.8) : eye(7, -6.5, 3.4) + line("M3 -12Q7 -14 11 -12.5", mix(B.s, INK, 0.3), 1.4, 'opacity=".7"')) +
      (earUp ? solid(blob([[-9, -12], [-3, -16], [2, -12], [-1, -2], [-6, 2], [-11, -2]]), E, { k: 2.5, rim: 0.8 })
             : solid(blob([[-9, -15], [-1, -15], [1, -5], [-2, 10], [-8, 16], [-14, 12], [-13, -4]]), E, { k: 3, rim: 0.8 }));           // the ear: hanging, or flying back when running
    return `<g transform="translate(${hx} ${hy}) rotate(${a}) scale(${sc})">${h}</g>`; };
  const tail = pts => solid(tube(pts, [9, 6.5, 3.4]), B, { k: 2.5, rim: 0.8 });
  const neck = (pts, ws) => solid(tube(pts, ws), B, { k: 4, rim: 1.2 });
  const chest = d => fill(d, MZ, 'opacity=".55"');
  let s;
  if (pose === "stand" || pose === "eat"){
    /* the body box, the legs' length and the head's size: a puppy has a big head, a short round body, short legs */
    const x0 = pup ? 52 : 36, x1 = pup ? 112 : 116, yT = pup ? 116 : 102, yB = pup ? 150 : 140, lt = yB - 12, hs = pup ? 1.72 : 1.42, lw = pup ? 15 : 15.5;
    const body = blob([[x1 - 4, yT + 2], [x1 + 4, (yT + yB) / 2], [x1 - 4, yB - 2], [(x0 + x1) / 2, yB + 1], [x0 + 8, yB - 2], [x0 - 2, (yT + yB) / 2 + 2], [x0 + 6, yT + 2], [(x0 + x1) / 2, yT - 2]]);
    s = ground(80, 172, 58, 6) + tail([[x0 + 6, yT + 8], [x0 - 6, yT - 4], [x0 - 10, yT - 22]]) +
      far([[x1 - 10, lt], [x1 - 7, 150], [x1 - 6, 167]], [lw - 2, lw * 0.72, lw * 0.7]) + far([[x0 + 14, lt], [x0 + 8, 150], [x0 + 12, 167]], [lw, lw * 0.72, lw * 0.7]) +
      near([[x1 - 20, lt], [x1 - 19, 150], [x1 - 18, 167]], [lw, lw * 0.76, lw * 0.72]) + near([[x0 + 24, lt + 2], [x0 + 27, 150], [x0 + 22, 167]], [lw + 1, lw * 0.78, lw * 0.72]) +
      "<!--N-->" + solid(body, B, { k: 6, rim: 1.4 }) + spots(body, [[x0 + 30, yT + 14, 9], [x0 + 52, yT + 24, 6], [x0 + 12, yT + 20, 6], [x1 - 14, yT + 8, 5]]) +
      chest(blob([[x1 - 4, yT + 14], [x1 + 4, yT + 18], [x1 + 3, yB - 8], [x1 - 6, yB - 4]]));
    if (eat) s = s.replace("<!--N-->", neck([[x1 - 8, yT + 10], [x1 + 6, yT + 24], [x1 + 10, yT + 36]], [30, 25, 22])) + head(x1 + 2, yT + 38, 52, hs * 0.9) +
      solid("M112 154H156L151 167Q150 170 146 170H122Q118 170 117 167Z", C.red, { k: 3 }) + `<ellipse cx="134" cy="154" rx="22" ry="4" fill="${C.red.r}"/><ellipse cx="134" cy="154.6" rx="18.5" ry="2.6" fill="${C.red.fs}"/>`;
    else s = s.replace("<!--N-->", neck([[x1 - 10, yT + 14], [x1, yT - 8], [x1 + 2, yT - 22]], [32, 27, 24])) + head(x1 - 2, yT - 26, -4, hs);
  } else if (pose === "sit"){
    const body = blob([[104, 92], [116, 110], [114, 136], [100, 160], [76, 168], [54, 164], [50, 144], [70, 116], [88, 96]]);
    s = ground(84, 172, 52, 6) + tail([[56, 164], [38, 170], [22, 164]]) + far([[106, 124], [110, 150], [110, 167]], [12, 10.5, 10]) +
      near([[98, 124], [99, 150], [100, 167]], [15, 11.5, 11]) + solid(body, B, { k: 6, rim: 1.4 }) + spots(body, [[84, 120, 8], [70, 146, 7], [100, 140, 5]]) +
      chest(blob([[100, 104], [114, 112], [112, 140], [100, 146]])) + near([[98, 134], [99, 150], [100, 167]], [15, 11.5, 11]) +
      solid(blob([[54, 138], [78, 132], [88, 150], [84, 168], [54, 170], [46, 158]]), B, { k: 4, rim: 1 }) + fill(blob([[60, 164], [84, 162], [86, 170], [60, 171]]), B.s) +      // the haunch and the hind foot
      neck([[100, 104], [106, 86], [108, 72]], [32, 27, 24]) + head(104, 62, -4, 1.42);
  } else if (pose === "lie"){
    const body = blob([[100, 126], [114, 136], [112, 156], [90, 164], [60, 164], [36, 158], [32, 140], [48, 128], [76, 124]]);
    s = ground(80, 170, 66, 6) + tail([[38, 156], [22, 164], [8, 164]]) + solid(body, B, { k: 6, rim: 1.4 }) + spots(body, [[60, 140, 9], [86, 146, 6], [44, 152, 5]]) +
      solid(blob([[40, 140], [64, 136], [72, 152], [64, 166], [40, 166], [32, 154]]), B, { k: 4, rim: 1 }) + near([[98, 156], [120, 162], [140, 164]], [14, 11, 10]) + near([[60, 162], [78, 166]], [11, 10]) +
      (sleep ? head(104, 146, 2, 1.32, true) : neck([[100, 136], [110, 122], [114, 110]], [30, 25, 22]) + head(112, 102, -4, 1.36));
  } else {                                                  // running: stretched out, off the ground, the ears flying back
    const body = blob([[108, 92], [120, 102], [116, 120], [96, 126], [70, 124], [48, 120], [34, 108], [38, 96], [54, 90], [80, 88]]);
    s = ground(80, 172, 50, 5, 0.18) + tail([[40, 100], [24, 90], [8, 86]]) + far([[106, 112], [122, 128], [140, 136]], [12, 10, 9.5]) + far([[48, 110], [34, 126], [16, 132]], [14, 10, 9.5]) +
      near([[100, 112], [112, 134], [132, 148]], [15, 11, 10.5]) + near([[56, 106], [44, 132], [24, 146]], [21, 11, 10.5]) +
      solid(body, B, { k: 6, rim: 1.4 }) + spots(body, [[68, 102, 9], [90, 112, 6], [48, 106, 6]]) + chest(blob([[106, 106], [118, 104], [114, 120], [102, 122]])) +
      neck([[108, 100], [118, 86], [122, 76]], [30, 25, 22]) + head(116, 70, 6, 1.36, false, true);
  }
  const fitT = { stand: pup ? [-14, 0.9] : [-9, 0.93], eat: [-6, 0.94], sit: [-6, 0.96], lie: [-8, 0.93], run: [-2, 0.9] }[pose];
  return `<g transform="translate(80 172) scale(${fitT[1]}) translate(${-80 + fitT[0]} -172)">${s}</g>`;
}

/* ================================================================ a cat (un chat) ================================================================
   Its face turned to us (a broad round head, pointed ears, slit pupils, whiskers): the one sign a dog never has. looks: a colour (ginger:
   the usual one; black, white, grey, brown, cream) | "striped" (a tabby) | "spotted" (white with black and ginger patches) | "sitting" |
   "lying down" | "kitten" */
function cat(k){
  const pose = k.has("lying") ? "lie" : k.has("sitting", "kitten") ? "sit" : "stand", kit = k.has("kitten");
  const striped = k.has("striped", "tabby"), spotted = k.has("spotted"), B = spotted ? COAT.white : coatOf(k, striped ? "tabby" : "ginger"), FL = { l: B.fl, s: B.fs };
  const dark = B === COAT.black, ST = mix(B.s, INK, dark ? 0.1 : 0.32), PINK = "#E89AA6", EYE = dark ? "#E8C547" : "#7DBA5A", WH = dark ? "#C9CEDA" : mix(B.s, "#FFFFFF", 0.5);
  const marks = (d, list) => striped ? clipped(d, list.map(([x0, y0, x1, y1]) => line(`M${x0} ${y0}Q${(x0 + x1) / 2 + 3} ${(y0 + y1) / 2} ${x1} ${y1}`, ST, 4)).join(""))
    : spotted ? clipped(d, list.map(([x0, y0, x1, y1], i) => circ((x0 + x1) / 2, (y0 + y1) / 2, 7 + (i % 2) * 3, i % 2 ? COAT.ginger.l : COAT.black.l)).join("")) : "";
  /* the face, turned to us: a broad round head, two pointed ears (pink inside), almond eyes with slit pupils, a small pink nose, whiskers */
  const face = (cx, cy, sc) => {
    const hd = blob([[-22, 2], [-20, -12], [-10, -19], [10, -19], [20, -12], [22, 2], [16, 14], [0, 18], [-16, 14]]);
    const ear = sgn => solid(poly([[sgn * 6, -16], [sgn * 21, -36], [sgn * 21, -8]]), B, { k: 3, rim: 1 }) + fill(poly([[sgn * 9.5, -15], [sgn * 18.5, -29], [sgn * 18.5, -11]]), PINK, 'opacity=".85"');
    const ey = sgn => `<ellipse cx="${sgn * 8.5}" cy="-3" rx="5.2" ry="4.6" fill="${EYE}"/><ellipse cx="${sgn * 8.5}" cy="-3" rx="1.6" ry="4.2" fill="#22262F"/>` + circ(sgn * 8.5 - 1.8, -5, 1.2, "#FFFFFF");
    let h = ear(-1) + ear(1) + solid(hd, B, { k: 4, rim: 1.2 }) + (striped ? clipped(hd, line("M-6 -19L-4 -11M0 -20V-12M6 -19L4 -11", ST, 3)) : spotted ? clipped(hd, circ(-14, -12, 8, COAT.ginger.l)) : "") +
      fill(blob([[-9, 5], [0, 2], [9, 5], [8, 12], [0, 15], [-8, 12]]), mix(B.l, "#FFFFFF", dark ? 0.1 : 0.4), 'opacity=".8"') + ey(-1) + ey(1) +
      fill("M-3 4.4H3L0 8Z", PINK) + line("M0 8V10.5M0 10.5Q-3 13 -5.5 11M0 10.5Q3 13 5.5 11", mix(B.s, INK, 0.5), 1.1) +
      line("M-8 8L-27 4M-8 10.5L-27 11.5M8 8L27 4M8 10.5L27 11.5", WH, 0.9, 'opacity=".9"');
    return `<g transform="translate(${cx} ${cy}) scale(${sc})">${h}</g>`; };
  const leg = (pts, ws, f) => f ? fill(tube(pts, ws), FL.s) : solid(tube(pts, ws), B, { k: 2.5, rim: 0 });
  const tail = pts => solid(tube(pts, [9, 7.5, 6.5, 6]), B, { k: 2.5, rim: 0.8 }) + (striped ? clipped(tube(pts, [9, 7.5, 6.5, 6]), crSample(pts, false, 4).filter((p, i) => i % 3 === 1).map(p => circ(p[0], p[1], 3.2, ST)).join("")) : "");
  let s;
  if (pose === "stand"){                                    // walking along, the tail up, the head turned to us
    const body = blob([[112, 112], [120, 124], [112, 138], [80, 141], [52, 139], [38, 128], [42, 112], [62, 106], [90, 107]]);
    s = ground(80, 172, 54, 5.5) + tail([[44, 116], [30, 104], [26, 80], [34, 62]]) + leg([[106, 130], [110, 152], [112, 168]], [10, 8, 8], 1) + leg([[52, 130], [46, 152], [50, 168]], [12, 8, 8], 1) +
      leg([[98, 130], [98, 152], [97, 168]], [11, 8.5, 8.5]) + leg([[62, 126], [66, 150], [60, 168]], [17, 9, 8.5]) + solid(body, B, { k: 5, rim: 1.3 }) +
      marks(body, [[60, 106, 54, 136], [74, 105, 70, 138], [88, 106, 86, 138]]) + face(116, 96, 1.12);
  } else if (pose === "sit"){                               // sitting up, three-quarters to us, the tail round the front paws
    const body = blob([[96, 98], [110, 118], [116, 148], [104, 167], [80, 171], [56, 167], [44, 148], [52, 118], [66, 99]]);
    s = ground(80, 172, 46, 5.5) + solid(body, B, { k: 6, rim: 1.4 }) + marks(body, [[56, 112, 70, 118], [54, 128, 70, 134], [56, 144, 70, 150], [98, 120, 108, 126]]) +
      fill(blob([[72, 104], [88, 104], [94, 124], [82, 140], [70, 124]]), mix(B.l, "#FFFFFF", dark ? 0.08 : 0.35), 'opacity=".7"') +
      leg([[73, 140], [72, 156], [71, 168]], [11, 10, 10]) + leg([[88, 140], [89, 156], [90, 168]], [11, 10, 10]) +
      tail([[100, 166], [118, 168], [128, 160], [124, 150]]) + face(80, 84, 1.25);
  } else {                                                  // lying down like a loaf, the paws tucked, the face to us
    const body = blob([[118, 132], [126, 148], [118, 164], [80, 167], [42, 164], [32, 150], [40, 134], [70, 128], [100, 128]]);
    s = ground(80, 170, 60, 6) + tail([[40, 160], [24, 166], [14, 160], [14, 150]]) + solid(body, B, { k: 6, rim: 1.4 }) + marks(body, [[56, 128, 52, 162], [72, 127, 70, 164], [90, 128, 90, 164]]) +
      fill(blob([[86, 160], [100, 158], [104, 166], [86, 167]]), B.l) + face(104, 128, 1.15);
  }
  return kit ? `<g transform="translate(80 172) scale(0.8) translate(-80 -172)">${s.replace(/scale\(1\.25\)/, "scale(1.45)")}</g>` : `<g>${s}</g>`;      // one group, its face the last: people.js headOnly() takes it for "behind"
}

/* ================================================================ a horse (un cheval) ================================================================
   From the side, facing right: long legs with hooves, a long neck and a long head with a mane and pricked ears, a hanging tail. Against a
   dog (short legs, a round head and a muzzle) and a cow (later: horns, a udder, patches). looks: a colour (brown: a bay with a black mane
   and a white blaze; chestnut, black, white, grey) */
function horse(k){
  const n = k.has("white") ? "white" : k.has("grey") ? "grey" : k.has("black") ? "black" : k.has("chestnut") ? "chestnut" : "bay";
  const B = { bay: P("#A9653A", "#7A4426"), chestnut: P("#C0703A", "#8F4E24"), black: P("#454A5A", "#2A2E3A"), white: P("#F8F4EB", "#B5BCC9"), grey: P("#C3C7CF", "#959BA8") }[n];
  const M = { bay: P("#3A3132", "#231D1F"), chestnut: P("#D88A4C", "#A9622E"), black: P("#2E323E", "#1B1E27"), white: P("#E6E2DA", "#A9AFBC"), grey: P("#7E8594", "#5B6271") }[n];
  const FL = { l: B.fl, s: B.fs }, HOOF = "#3A3436", LOW = n === "bay" ? M : B;
  const leg = (pts, ws, far) => far ? fill(tube(pts, ws), FL.s) + (n === "bay" ? fill(tube(pts.slice(-2), ws.slice(-2)), mix(M.s, INK, 0.2)) : "")
    : solid(tube(pts, ws), B, { k: 2.5, rim: 0 }) + (n === "bay" ? solid(tube([[pts[pts.length - 2][0], pts[pts.length - 2][1] + 4], pts[pts.length - 1]], ws.slice(-2)), M, { k: 2, rim: 0 }) : "");
  const hoof = (x, far) => fill(rpoly([[x - 6, 163], [x + 5, 163], [x + 7.5, 171], [x - 6.5, 171]], 1.5), far ? mix(HOOF, INK, 0.3) : HOOF);
  const body = blob([[110, 92], [122, 104], [118, 124], [96, 130], [66, 129], [44, 126], [32, 110], [38, 94], [60, 88], [88, 90]]);
  const neck = blob([[96, 98], [104, 74], [116, 52], [128, 44], [138, 50], [134, 64], [124, 84], [120, 104], [108, 112]]);
  const head = blob([[122, 43], [134, 36], [144, 44], [156, 62], [160, 73], [155, 80], [143, 79], [130, 63], [120, 54]]);
  return `<g transform="translate(80 172) scale(0.95) translate(-88 -172)">` + ground(80, 172, 64, 6) +
    solid(tube([[36, 100], [26, 116], [24, 140], [30, 156]], [11, 13, 10, 6]), M, { k: 3, rim: 1 }) +                                              // the tail
    leg([[108, 120], [111, 146], [112, 164]], [12, 8.5, 8.5], 1) + leg([[44, 116], [40, 140], [46, 164]], [16, 8.5, 8.5], 1) + hoof(113, 1) + hoof(47, 1) +
    leg([[98, 120], [99, 146], [100, 164]], [14, 9, 9]) + leg([[56, 112], [62, 128], [54, 144], [58, 164]], [24, 12, 9, 9]) + hoof(101) + hoof(59) +
    solid(neck, B, { k: 5, rim: 1.3 }) + solid(body, B, { k: 6, rim: 1.4 }) + solid(head, B, { k: 4, rim: 1.2 }) +
    fill(blob([[146, 70], [155, 66], [160, 74], [155, 80], [145, 78]]), mix(B.s, INK, n === "black" ? 0 : 0.22), 'opacity=".55"') +                      // the muzzle
    (n === "bay" || n === "chestnut" ? fill(blob([[134, 42], [138, 44], [150, 64], [149, 69], [142, 58]]), "#FBF6EC", 'opacity=".9"') : "") +          // a white blaze
    circ(155, 71, 1.5, mix(B.s, INK, 0.5)) + eye(133, 51, 2.8) +
    solid(poly([[124, 44], [127, 30], [132, 42]]), B, { k: 2, rim: 0.8 }) + fill(poly([[126, 44], [128, 34], [131, 43]]), B.s) +                      // the ears
    solid(blob([[126, 40], [134, 38], [130, 50], [122, 62], [114, 78], [104, 96], [96, 98], [100, 82], [110, 62], [118, 48]]), M, { k: 3, rim: 1 }) +   // the mane
    solid(blob([[132, 38], [140, 42], [138, 48], [132, 46]]), M, { k: 1.5, rim: 0 }) + `</g>`;                                                  // the forelock
}

/* ================================================================ a fish (un poisson) ================================================================
   A live fish from the side, facing right: an oval body, a forked tail, fins, a round eye, a gill, scales, two bubbles. Against food
   (no plate, no lemon) and a bird (no wings, no legs). looks: a colour (orange: the usual one, a goldfish) | "striped" (white bands) |
   "long" (a long slim fish, a trout's spots) */
function fish(k){
  const long = k.has("long"), striped = k.has("striped"), B = k.cn && C[k.cn] ? C[k.cn] : long ? P("#8FA88E", "#647F68") : C.orange, F = P(mix(B.l, "#FFFFFF", 0.25), B.s);
  const body = long ? blob([[24, 98], [50, 82], [96, 78], [128, 86], [144, 98], [128, 110], [96, 116], [50, 114]]) : blob([[42, 98], [60, 70], [96, 62], [128, 76], [142, 98], [128, 118], [96, 130], [60, 124]]);
  const tail = long ? poly([[30, 98], [10, 80], [16, 98], [10, 116]]) : rpoly([[48, 98], [16, 66], [26, 98], [16, 130]], 4);
  const dorsal = long ? blob([[78, 81], [92, 70], [104, 72], [108, 80]]) : blob([[70, 70], [86, 46], [104, 48], [116, 70]]), anal = long ? blob([[70, 114], [80, 124], [92, 115]]) : blob([[72, 122], [80, 138], [96, 128]]);
  const ex = long ? 128 : 120, ey = long ? 94 : 88;
  return ground(82, 166, 50, 4.5, 0.12) + solid(tail, F, { k: 4, rim: 1 }) + clipped(tail, line(long ? "" : "M44 98L22 74M44 98L22 98M44 98L22 122", B.s, 1.2, 'opacity=".5"')) +
    solid(dorsal, F, { k: 3, rim: 1 }) + solid(anal, F, { k: 3, rim: 0 }) + solid(body, B, { k: 7, rim: 1.6 }) +
    clipped(body, (striped ? [76, 104].map(x => fill(`M${x - 6} 50Q${x + 4} 98 ${x - 6} 140H${x + 6}Q${x + 16} 98 ${x + 6} 50Z`, "#FBF8F0") + line(`M${x - 6} 50Q${x + 4} 98 ${x - 6} 140M${x + 6} 50Q${x + 16} 98 ${x + 6} 140`, "#2A2E3A", 1.6)).join("") : "") +
      (long ? [[60, 92], [72, 100], [84, 90], [96, 98], [108, 92], [66, 104], [90, 106]].map(([x, y]) => circ(x, y, 1.8, B.fs)).join("")
        : [[78, 84], [92, 80], [86, 98], [100, 96], [80, 112], [94, 114], [108, 108]].map(([x, y]) => line(`M${x} ${y - 5}Q${x + 6} ${y} ${x} ${y + 5}`, B.s, 1.4, 'opacity=".55"')).join("")) +
      fill(long ? "M24 104Q80 116 144 100L144 120H24Z" : "M40 108Q90 134 144 104L144 140H40Z", mix(B.l, "#FFFFFF", 0.35), 'opacity=".55"')) +
    line(long ? "M116 84Q110 96 116 108" : "M108 72Q100 92 110 112", B.s, 2.2, 'opacity=".75"') + solid(blob(long ? [[100, 100], [112, 98], [106, 108]] : [[96, 100], [112, 96], [104, 112]]), F, { k: 2, rim: 0 }) +
    circ(ex, ey, long ? 5 : 7.5, "#FFFFFF") + eye(ex + 1, ey, long ? 3.2 : 4.6) + line(long ? "M140 100Q136 102 132 101" : "M136 104Q131 107 126 105", B.fs, 1.6) +
    [[150, 66, 3.6], [143, 50, 2.6], [152, 38, 2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#8CC3DE" stroke-width="1.6"/>` + circ(x - r * 0.35, y - r * 0.35, r * 0.28, "#FFFFFF")).join("");
}

/* ================================================================ a shoe (une chaussure) ================================================================
   One shoe from the side, the toe to the right, a little turned so that the opening shows: its sole, its heel, its laces. Against a boot
   (later: up the leg), a sock (later). looks: a colour (brown leather: the usual one, a lace-up with a toe cap) | "trainer" / "sports"
   (white, coloured stripes, a thick white sole) | "high-heeled" (a woman's court shoe, red) | "child's" (small, a strap) */
function shoe(k){
  const tr = k.has("trainer", "sports", "running"), hh = k.has("high-heeled", "heel", "high", "woman's"), ch = k.has("child's", "child");
  if (hh){                                                  // (.110) classic high-heeled court pump: continuous sculpted heel joined seamlessly to heel cup, clean collar & insole, pointed-almond toe
    const B = k.cn && C[k.cn] ? C[k.cn] : C.red, DK = mix(B.s, INK, 0.48), IN = P("#E8D6BE", "#C9B193");
    const whole = "M24 72Q28 66 36 68Q42 70 46 84Q56 112 86 128Q108 138 134 138Q150 140 152 150Q152 158 138 159H92Q70 156 54 134Q44 120 38 122L36 162H28L27 114Q20 104 20 88Q20 76 24 72Z";
    const insole = "M30 74Q38 76 44 90Q56 116 88 132Q106 140 126 141Q100 144 80 135Q52 122 38 96Q32 84 30 74Z";
    const heelSh = "M27 114Q33 118 38 122L36 162H28Z";
    const sole = "M92 159H138Q151 158 152 152Q151 161 138 162H90Q68 159 52 136Q44 124 38 124L38 120Q46 122 54 134Q70 156 92 159Z";
    return ground(86, 164, 66, 6)
      + solid(whole, B, { k: 5, rim: 1.4 })
      + fill(heelSh, B.s, 'opacity=".55"')
      + fill("M27 158H37V164H27Z", INK)
      + fill(insole, IN.l) + line("M33 78Q44 102 68 122Q86 135 112 140", IN.s, 1.4, 'opacity=".7"')
      + fill(sole, DK)
      + line("M24 76Q22 86 24 100", B.r, 1.5)
      + line("M96 141Q118 142 142 145", B.r, 1.3, 'opacity=".85"');
  }
  const B = tr ? P("#F8F6F1", "#B6BECB") : k.cn && C[k.cn] ? C[k.cn] : P("#A0603A", "#723F24"), S2 = tr ? (k.cn && C[k.cn] ? C[k.cn] : C.blue) : null, SOLE = tr ? C.white : P("#4A3B36", "#2F2522");
  const up = tr ? "M18 146Q12 118 20 100Q30 90 44 96Q56 102 66 96Q76 90 86 96Q110 108 132 116Q150 124 150 140L148 148H18Z"
                : "M18 148Q14 120 18 102Q26 96 38 100Q52 104 64 94Q74 90 84 96Q108 110 128 118Q146 124 148 138L146 148H18Z";
  let s = ground(82, 162, 70, 6);
  s += solid(up, B, { k: 6, rim: 1.5 }) + fill(tr ? "M22 100Q34 94 46 100Q56 104 62 100Q52 112 36 110Q24 108 22 100Z" : "M22 102Q32 98 42 103Q54 106 62 99Q54 112 38 112Q26 110 22 102Z", mix(B.s, INK, tr ? 0.2 : 0.45));     // the opening
  if (tr) s += clipped(up, fill("M56 148L80 106H90L66 148ZM72 148L96 110H106L82 148Z", S2.l) + fill("M10 118Q20 114 28 126L24 150H10Z", S2.l) + fill("M118 112Q146 122 152 136V150H126Q128 128 118 112Z", "#FFFFFF", 'opacity=".5"')) +
    line("M66 98L80 106M72 95L86 102M78 93L92 99", S2.s, 2.2) + solid("M10 142H150Q156 146 154 152Q152 160 142 160H18Q8 160 8 150Z", C.white, { k: 3, rim: 1 }) + line("M12 152H150", C.grey.l, 1.8);
  else s += clipped(up, fill("M104 108Q128 118 148 132V150H122Q122 126 104 108Z", B.s, 'opacity=".5"')) + line("M104 109Q120 120 122 148", mix(B.s, INK, 0.3), 1.3, 'opacity=".7"') +      // the toe cap
    fill("M62 98Q74 92 86 98L94 110Q80 112 68 108Z", mix(B.l, B.s, 0.35)) + line("M66 99L84 106M70 96L88 103M66 104L80 97M72 106L90 100", "#F2E6CF", 1.8) +           // the lacing
    fill("M14 146H148Q154 148 152 154Q150 158 142 158H44V164H16Z", SOLE.l) + line("M18 147.5H146", mix(SOLE.l, "#FFFFFF", 0.25), 1.2) + fill("M16 158H44V164H16Z", SOLE.s);   // the sole and the heel
  return `<g transform="translate(80 146) scale(1.0) translate(-82 -162)">${ch ? `<g transform="translate(80 162) scale(0.7) translate(-80 -162)">${s}</g>` : s}</g>`;      // T4: larger and higher in the card (it sat low)
}

/* ================================================================ bread (un pain) ================================================================
   A crusty loaf, short and fat, cut across with slashes that show the paler crumb; flour on the top. NOT a baguette (that is its own
   word): it is a loaf. looks: (a bâtard: the usual one) | "round" (a boule, cut in a cross) | "with seeds" | "brown" (a tin loaf, square
   ended) | "sliced" (a loaf with slices fallen from it) | "in a basket" (round rolls in a bread basket) */
function bread(k){
  const CR = P("#D99A4E", "#A9692C"), DK = P("#9B5E2C", "#6E3F1C"), CRUMB = "#F6E3B8", FLOUR = "#FBF4E4";
  const slash = (x0, y0, x1, y1) => fill(`M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 - 7} ${x1} ${y1}Q${(x0 + x1) / 2 + 2} ${(y0 + y1) / 2 + 2} ${x0} ${y0}Z`, CRUMB) + line(`M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 - 7} ${x1} ${y1}`, CR.r, 1.4);
  if (k.has("basket")){
    const roll = (x, y, r) => solid(blob([[x - r, y], [x - r * 0.7, y - r * 0.75], [x, y - r * 0.95], [x + r * 0.75, y - r * 0.7], [x + r, y], [x + r * 0.7, y + r * 0.6], [x - r * 0.7, y + r * 0.6]]), CR, { k: 4, rim: 1.2 }) + line(`M${x - r * 0.4} ${y - r * 0.5}Q${x} ${y - r * 0.75} ${x + r * 0.45} ${y - r * 0.45}`, CRUMB, 2.4);
    const BK = P("#C9965C", "#9C6B37");
    return ground(82, 162, 66, 7) + `<ellipse cx="80" cy="112" rx="64" ry="14" fill="${BK.fs}"/>` + roll(52, 104, 22) + roll(106, 102, 22) + roll(80, 92, 24) +
      solid("M14 112Q80 128 146 112L132 156Q80 168 28 156Z", BK, { k: 6, rim: 1.4 }) + [126, 138, 150].map(y => line(`M${20 + (y - 120) * 0.4} ${y - 2}Q80 ${y + 12} ${140 - (y - 120) * 0.4} ${y - 2}`, BK.s, 1.6, 'opacity=".7"')).join("") +
      line("M15 112Q80 128 145 112", BK.r, 2);
  }
  if (k.has("brown", "tin")){                               // a tin loaf: square sides, a domed top, its cut end to us (the crumb)
    const T = P("#B9773D", "#874F22"), top = "M24 92Q26 66 52 68Q66 58 80 66H128Q150 66 148 92Z";
    return ground(88, 160, 64, 7) + solid("M44 154V96Q46 72 66 70H128Q148 70 148 92V154Z", T, { k: 7, rim: 1.4 }) + fill("M128 70Q148 70 148 92V154H136V92Q136 76 128 70Z", T.s, 'opacity=".6"') +
      solid("M14 156V96Q14 70 40 68Q52 62 64 70Q76 74 76 96V156Z", T, { k: 4, rim: 1.4 }) + fill("M20 152V98Q20 76 40 74Q50 70 60 76Q70 80 70 98V152Z", CRUMB) +
      [[30, 96], [44, 110], [56, 92], [36, 128], [58, 124], [48, 140]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.4" ry="1.6" fill="#E3C98F"/>`).join("") + line("M86 70Q110 62 132 70", T.r, 1.6, 'opacity=".6"');
  }
  const round = k.has("round"), seeds = k.has("seeds"), sliced = k.has("sliced");
  const loaf = round ? blob([[22, 140], [28, 96], [80, 74], [132, 96], [138, 140], [80, 150]]) : blob([[12, 132], [24, 100], [60, 84], [110, 86], [144, 104], [150, 130], [120, 146], [50, 148]]);
  let s = ground(82, 154, 70, 8) + solid(loaf, CR, { k: 8, rim: 1.8 }) + clipped(loaf, fill(round ? "M20 130Q80 150 140 130V160H20Z" : "M8 126Q80 148 152 124V160H8Z", DK.l, 'opacity=".55"') +
    fill(round ? "M40 92Q70 74 108 82Q80 82 52 100Z" : "M30 100Q60 82 104 84Q70 86 40 106Z", FLOUR, 'opacity=".75"'));
  s += round ? slash(48, 100, 112, 100) + slash(80, 80, 80, 132).replace(/Q80 99/, "Q73 106") : slash(28, 112, 58, 94) + slash(56, 112, 90, 92) + slash(88, 114, 124, 96);
  if (seeds) s += clipped(loaf, [...Array(34)].map((_, i) => { const x = 20 + (i * 37) % 124, y = 90 + (i * 23) % 40; return `<ellipse cx="${x}" cy="${y}" rx="2.2" ry="1.2" fill="${i % 3 ? "#F1E2BD" : "#4E3C30"}" transform="rotate(${(i * 53) % 180} ${x} ${y})"/>`; }).join(""));
  if (sliced){                                              // the loaf cut, its crumb to us, and two slices fallen in front
    const end = blob([[118, 140], [116, 106], [128, 92], [140, 100], [144, 132], [134, 146]]);
    s = `<g transform="translate(-10 -6) scale(0.92)">${s}${solid(end, CR, { k: 3, rim: 1 })}${fill(blob([[121, 138], [120, 108], [129, 97], [138, 104], [140, 130], [132, 142]]), CRUMB)}</g>` +
      [[72, 0], [104, 8]].map(([x, a]) => rot(a, x, 160, solid(blob([[x - 22, 168], [x - 22, 150], [x - 10, 142], [x + 10, 142], [x + 22, 150], [x + 22, 168]]), CR, { k: 2, rim: 0.6 }) + fill(blob([[x - 18, 165], [x - 18, 151], [x - 8, 146], [x + 8, 146], [x + 18, 151], [x + 18, 165]]), CRUMB))).join("");
  }
  return s;
}

/* ================================================================ soup (une soupe) ================================================================
   A wide bowl of soup seen from a little above, steam over it, a spoon in it, on a plate. Against coffee (a cup with a handle on a saucer,
   dark) and a plate of food. looks: a colour (orange: the usual one, tomato or carrot; green, red, yellow, brown) | "with bread" */
function soup(k){
  const SO = k.cn && C[k.cn] ? P(mix(C[k.cn].l, "#FFFFFF", 0.1), C[k.cn].s) : P("#EE8B3A", "#C8662A"), BW = k.has("white bowl") ? C.white : P("#F4EEE2", "#CBBFA9"), RIM = C.blue;
  const steam = [60, 80, 100].map((x, i) => line(`M${x} ${74 - i % 2 * 6}q-7 -9 0 -18t0 -18`, "#A9B0C0", 2.8, `opacity="${i === 1 ? 0.75 : 0.5}"`)).join("");
  return ground(82, 160, 72, 8) + `<ellipse cx="80" cy="146" rx="70" ry="15" fill="${C.white.s}"/><ellipse cx="80" cy="143" rx="70" ry="15" fill="${C.white.l}"/>` +
    solid("M16 104Q18 150 80 154Q142 150 144 104Z", BW, { k: 7, rim: 1.4 }) + line("M20 120Q80 140 140 120", RIM.l, 3.2) +
    `<ellipse cx="80" cy="104" rx="64" ry="17" fill="${BW.r}"/><ellipse cx="80" cy="105" rx="58" ry="13.5" fill="${SO.s}"/><ellipse cx="78" cy="106.5" rx="54" ry="11.5" fill="${SO.l}"/>` +
    fill("M44 100Q60 96 72 101", "none") + line("M46 102Q58 98 70 102", "#FFFFFF", 2.4, 'opacity=".55"') + circ(96, 104, 3, "#5FA35A") + circ(102, 108, 2.2, "#5FA35A") + circ(62, 110, 2, "#FBF4E4") +
    line("M112 106L150 70", C.silver.s, 6) + line("M112 106L150 70", C.silver.l, 3.4) + `<ellipse cx="108" cy="109" rx="10" ry="5" fill="${C.silver.l}" transform="rotate(-20 108 109)"/>` + steam +
    (k.has("bread") ? solid(blob([[118, 150], [126, 132], [146, 128], [154, 140], [146, 156]]), P("#D99A4E", "#A9692C"), { k: 3, rim: 1 }) : "");
}

/* ================================================================ a bottle (une bouteille) ================================================================
   A glass bottle standing: a round shoulder, a long neck, a cap or a cork, a blank label; light through the glass. Against a glass (un
   verre: open, short, no neck). looks: a colour (the glass: green, the usual one; blue, brown, clear) | "of water" (clear blue, a blue cap) |
   "of wine" (dark green, a cork, a red label band) | "of milk" (white, short, a foil cap) | "plastic" (a ridged water bottle) */
function bottle(k){
  const milk = k.has("milk"), water = k.has("water"), wine = k.has("wine"), plastic = k.has("plastic");
  const G = milk ? C.white : water || plastic ? P("#C4E2EF", "#8FBCD3") : k.cn && C[k.cn] && k.cn !== "white" ? C[k.cn] : P("#4F9A63", "#2F6E44");
  const body = milk ? "M54 168V96Q54 78 64 70V52H96V70Q106 78 106 96V168Q106 172 100 172H60Q54 172 54 168Z"
    : "M50 166V92Q50 74 66 66Q72 60 72 44V24H88V44Q88 60 94 66Q110 74 110 92V166Q110 172 102 172H58Q50 172 50 166Z";
  const cap = milk ? rrd(62, 46, 36, 10, 3) : rrd(70, 16, 20, 12, 2.5), capC = milk ? C.silver : water || plastic ? C.blue : wine ? P("#C9A27A", "#9D7651") : C.gold;
  let s = ground(82, 172, 38, 5) + solid(body, G, { k: 6, rim: 1.6 }) + (milk ? "" : clipped(body, fill("M50 140H110V172H50Z", mix(G.s, INK, 0.12), 'opacity=".35"')));
  if (water || plastic) s += clipped(body, rect(40, 104, 80, 70, "#9ACDE6", 0, 'opacity=".55"') + (plastic ? [118, 134, 150].map(y => line(`M50 ${y}Q80 ${y + 5} 110 ${y}`, "#7FB2CC", 2)).join("") : ""));
  s += clipped(body, line(milk ? "M62 84V160" : "M60 84V160", "#FFFFFF", 4, 'opacity=".55"') + line(milk ? "" : "M77 30V58", "#FFFFFF", 2.4, 'opacity=".5"'));
  if (!plastic) s += rrd(0, 0, 0, 0, 0).slice(0, 0) + fill(rrd(52, milk ? 108 : 104, 56, milk ? 30 : 36, 2), milk ? C.blue.l : "#FBF4E4") + (wine ? rect(52, 112, 56, 6, C.red.l) : rect(60, milk ? 116 : 114, 40, 3.4, mix("#FBF4E4", INK, 0.2), 1.5) + rect(64, milk ? 124 : 122, 32, 3, mix("#FBF4E4", INK, 0.12), 1.5));
  return s + solid(cap, capC, { k: 2, rim: 0.8 });
}

/* ================================================================ a table (une table) ================================================================
   The table alone, seen a little from above (the same table as the ground of sur / sous). Against a chair (a back, a seat) and a desk
   (later). looks: "wooden" (the usual one; a colour paints it) | "round" (a round café table on one foot) | "garden" (round, painted
   green, a parasol) | "long", "dining" (a long table laid with plates) | "small, low" (a low coffee table) | "glass" (a glass top on steel) */
function table(k){
  const W = k.has("garden") ? (k.cn && C[k.cn] ? C[k.cn] : C.green) : groundCol(k, "wood");
  if (k.has("garden", "round")){
    const garden = k.has("garden");
    let s = ground(82, 170, 52, 7, 0.2) + leg(80, 104, 80, 150, 7, W) + fill(blob([[52, 166], [80, 150], [108, 166], [80, 160]]), W.s) + leg(80, 148, 56, 168, 5.5, W) + leg(80, 148, 104, 168, 5.5, W) +
      `<ellipse cx="80" cy="100" rx="64" ry="19" fill="${W.s}"/><ellipse cx="80" cy="95" rx="64" ry="19" fill="${W.l}"/>` + fill("M16 95A64 19 0 0 0 144 95V100A64 19 0 0 1 16 100Z", W.m) +
      line("M18 92Q26 80 70 77", W.r, 1.6) + `<ellipse cx="96" cy="97" rx="34" ry="9" fill="${W.s}" opacity=".18"/>`;
    if (garden){ const U = C.red;
      s = line("M80 96V26", C.steel.s, 4.4) + line("M80 96V26", C.steel.l, 1.8) + s.replace(`<ellipse cx="80" cy="100"`, `${line("M80 96V40", C.steel.s, 4)}<ellipse cx="80" cy="100"`) +
        line("M80 92V30", C.steel.l, 3.6) + solid("M12 54Q22 14 80 10Q138 14 148 54Q131 46 114 54Q97 46 80 54Q63 46 46 54Q29 46 12 54Z", C.white, { k: 4, rim: 1 }) +
        clipped("M12 54Q22 14 80 10Q138 14 148 54Q131 46 114 54Q97 46 80 54Q63 46 46 54Q29 46 12 54Z", fill("M80 8Q30 14 12 56H46Q50 24 80 8ZM80 8Q106 24 114 56H148Q140 30 80 8Z", U.l) + fill("M80 8Q106 24 114 56H148Q140 30 80 8Z", U.s, 'opacity=".5"')) + circ(80, 10, 3, C.steel.s); }
    return s;
  }
  if (k.has("long", "dining")){
    const T = "M2 110L30 84H130L158 110Z";
    return ground(80, 172, 74, 7, 0.2) + leg(36, 92, 36, 148, 6.5, W, 1) + leg(124, 92, 124, 148, 6.5, W, 1) + leg(10, 116, 10, 168, 7, W) + leg(150, 116, 150, 168, 7, W) +
      fill("M2 110H158V117Q158 119 156 119H4Q2 119 2 117Z", W.m) + fill("M130 110H158V117Q158 119 156 119H130Z", W.s) + fill(T, W.l) + line("M3.5 109L30.5 85H129", W.r, 1.4) +
      [[40, 96], [80, 96], [120, 96]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="5.6" fill="${C.white.s}"/><ellipse cx="${x}" cy="${y - 1}" rx="15" ry="5.6" fill="#FFFFFF"/><ellipse cx="${x}" cy="${y - 1}" rx="9" ry="3.2" fill="${C.white.l}"/>` +
        line(`M${x - 20} ${y - 3}L${x - 21} ${y + 3}M${x + 20} ${y - 3}L${x + 21} ${y + 3}`, C.silver.s, 1.6)).join("");
  }
  if (k.has("glass")){
    const G = C.glass;
    return ground(82, 170, 66, 7, 0.18) + leg(46, 76, 46, 146, 4, C.steel, 1) + leg(114, 76, 114, 146, 4, C.steel, 1) + leg(22, 104, 22, 166, 4.5, C.steel) + leg(138, 104, 138, 166, 4.5, C.steel) +
      fill("M14 100H146V104H14Z", G.s) + fill(rpoly([[14, 100], [40, 74], [120, 74], [146, 100]], 2), G.l, 'opacity=".8"') + line("M34 96L52 80M46 96L62 82M94 96L110 82", "#FFFFFF", 3, 'opacity=".8"') + line("M15 99L41 75H119", "#FFFFFF", 1.4);
  }
  if (k.has("low")){
    return ground(82, 166, 66, 6, 0.2) + leg(42, 112, 42, 150, 7, W, 1) + leg(118, 112, 118, 150, 7, W, 1) + leg(22, 128, 22, 162, 8, W) + leg(138, 128, 138, 162, 8, W) +
      fill("M12 122H148V132Q148 134 146 134H14Q12 134 12 132Z", W.m) + fill("M118 122H148V132Q148 134 146 134H118Z", W.s) + fill(rpoly([[12, 122], [36, 104], [124, 104], [148, 122]], 2), W.l) + line("M13.5 121L36.5 105H123", W.r, 1.4) +
      line("M30 148H130", W.s, 4) + `<g transform="translate(66 104)">${solid(rrd(0, -8, 26, 8, 1.5), C.blue, { k: 2, rim: 0 })}${solid(rrd(2, -15, 22, 7, 1.5), C.red, { k: 2, rim: 0 })}</g>`;
  }
  return groundTable(k);
}

/* ================================================================ a box (une boîte) ================================================================
   A box seen from its corner, a little from above (the same box as the ground of dans / sur). Against a bag (soft, handles) and a house.
   looks: "cardboard" (closed, taped: the usual one; a colour paints it) | "open" | "gift" (wrapped, a ribbon and a bow) | "wooden" (a crate
   of planks) | "metal" (a round biscuit tin) | "plastic" (a clear storage box with a lid) */
function box(k){
  const corner = (B, x0, y0, w, h, d) => {                  // the front face (in the light), the side (shade), the top
    const dx = d * 0.9, dy = -d * 0.7;
    return { front: [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]], side: [[x0 + w, y0], [x0 + w + dx, y0 + dy], [x0 + w + dx, y0 + h + dy], [x0 + w, y0 + h]], top: [[x0, y0], [x0 + dx, y0 + dy], [x0 + w + dx, y0 + dy], [x0 + w, y0]] }; };
  if (k.has("gift")){
    const B = k.cn && C[k.cn] ? C[k.cn] : C.blue, R = k.cn === "yellow" || k.cn === "gold" ? C.red : C.gold, c = corner(B, 26, 92, 84, 66, 34);
    return ground(86, 160, 64, 7, 0.22) + fill(poly(c.side), B.s) + fill(poly(c.front), B.l) + fill(rpoly(c.top, 1), B.r) +
      fill(poly([[62, 92], [76, 92], [76, 158], [62, 158]]), R.l) + fill(poly([[110, 116], [125, 104], [125, 112], [110, 124]]), R.s) + fill(poly([[110, 116], [141, 92], [141, 100], [110, 124]]).replace(/.*/, ""), R.s) +
      fill(poly([[124, 68], [131, 68], [116, 122], [110, 128]]).replace(/.*/, ""), R.s) +
      fill(poly([[62, 92], [76, 92], [106, 68.2], [92, 68.2]]), R.r) + fill(poly([[43, 78], [123, 78], [118, 82], [38, 82]]), R.r) +
      fill(poly([[110, 115], [140.6, 91.2], [140.6, 98], [110, 122]]), R.s) +
      solid(blob([[84, 80], [66, 56], [52, 58], [54, 72], [70, 80]]), R, { k: 2, rim: 0.8 }) + solid(blob([[84, 80], [104, 54], [120, 58], [116, 72], [98, 80]]), R, { k: 2, rim: 0.8 }) +
      fill(poly([[84, 80], [72, 98], [80, 96], [84, 86], [88, 96], [96, 98]]), R.s) + solid(cd(84, 79, 6), R, { k: 2, rim: 0 });
  }
  if (k.has("metal", "tin")){
    const B = k.cn && C[k.cn] ? C[k.cn] : C.silver, T = k.cn && C[k.cn] ? C.silver : C.steel;
    return ground(84, 162, 62, 8, 0.22) + solid("M18 104V146Q18 160 80 160Q142 160 142 146V104Z", B, { k: 7, rim: 1.4 }) + line("M18 132Q80 146 142 132", T.s, 2) + line("M18 116Q80 130 142 116", T.s, 2) +
      line("M30 110V148", "#FFFFFF", 4, 'opacity=".6"') +
      `<ellipse cx="80" cy="102" rx="66" ry="20" fill="${T.s}"/><ellipse cx="80" cy="96" rx="66" ry="20" fill="${T.l}"/><ellipse cx="80" cy="96" rx="52" ry="14" fill="${T.s}" opacity=".35"/>` +
      fill("M14 96A66 20 0 0 0 146 96V102A66 20 0 0 1 14 102Z", T.m) + line("M18 92Q30 78 72 76", T.r, 1.6);
  }
  if (k.has("wooden", "crate") && !k.has("open")){
    const W = C.wood, c = corner(W, 24, 96, 88, 62, 34), DK = mix(W.s, INK, 0.45);
    return ground(86, 160, 64, 7, 0.22) + fill(poly(c.side), W.s) + fill(poly(c.front), W.l) +
      [0, 1, 2].map(i => line(`M24 ${117 + i * 20.5}H112`, DK, 1.6, 'opacity=".55"') + line(`M112 ${117 + i * 20.5}L142.6 ${93 + i * 20.5}`, DK, 1.4, 'opacity=".5"')).join("") +
      fill(poly([[24, 96], [54.6, 72.2], [142.6, 72.2], [112, 96]]), DK) + fill(poly([[29, 96], [54.6, 76], [138, 76], [112, 96]]).replace(/.*/, ""), DK) +
      fill(poly([[24, 96], [112, 96], [112, 101], [24, 101]]), W.r) + fill(poly([[112, 96], [142.6, 72.2], [142.6, 77], [112, 101]]), W.m) +
      line("M30 104L106 152M106 104L30 152", W.s, 3.2, 'opacity=".5"') + rect(24, 96, 6, 62, W.r) + rect(106, 96, 6, 62, W.m);
  }
  if (k.has("plastic")){
    const B = k.cn && C[k.cn] ? C[k.cn] : C.blue, G = P("#D7ECF4", "#A9CDE0"), c = corner(G, 24, 100, 90, 58, 34);
    return ground(86, 160, 64, 7, 0.2) + fill(poly(c.side), G.s, 'opacity=".9"') + fill(poly(c.front), G.l, 'opacity=".9"') + `<g transform="translate(40 112)">${solid(rrd(0, 0, 28, 30, 3), C.red, { k: 2, rim: 0 })}${solid(rrd(32, 12, 26, 18, 3), C.yellow, { k: 2, rim: 0 })}</g>` +
      fill(poly(c.front), G.l, 'opacity=".35"') + line("M32 108V150M44 108V150", "#FFFFFF", 3, 'opacity=".6"') +
      fill(poly([[20, 100], [52, 74], [148, 74], [118, 100]]), B.l) + fill(poly([[20, 100], [118, 100], [118, 108], [20, 108]]), B.m) + fill(poly([[118, 100], [148, 74], [148, 82], [118, 108]]), B.s);
  }
  return groundBox(k);
}

/* ================================================================ a newspaper (un journal) ================================================================
   A newspaper: big thin pages folded, a black masthead band, a photograph, columns of grey lines (no word anywhere). Against a book (a
   block of pages, a cover), a letter (one handwritten sheet and an envelope) and a magazine (later). looks: "folded" (the usual one:
   folded in half, lying a little turned) | "front page" (flat, the whole page) | "open" (spread, two pages) ; a colour: the paper (pink) */
function newspaper(k){
  const PG = k.cn && C[k.cn] ? P(mix(C[k.cn].l, "#FFFFFF", 0.62), mix(C[k.cn].s, "#FFFFFF", 0.45)) : P("#F7F4EC", "#D8D2C4"), INKL = "#5C6577", GR = mix(PG.s, INKL, 0.35);
  const cols = (x, y, w, n, h, gap) => { let o = ""; for (let c = 0; c < n; c++) for (let r = 0; r < h; r++) o += rect(x + c * (w + gap), y + r * 5.4, r === h - 1 ? w * 0.6 : w, 2.2, GR, 1); return o; };
  const page = (x, y, w, h, photo) => fill(rrd(x, y, w, h, 1.5), PG.l) + rect(x + 6, y + 6, w - 12, 9, "#2A2E3A", 1) + rect(x + 6, y + 18, w - 12, 1.2, INKL) +
    rect(x + 6, y + 22, w * 0.62, 5, INKL, 1.2) + rect(x + 6, y + 30, w * 0.48, 5, INKL, 1.2) +
    (photo ? fill(rrd(x + 6, y + 39, w * 0.55, h * 0.3, 1), "#9DB6CC") + fill(`M${x + 6} ${y + 39 + h * 0.3}L${x + 6 + w * 0.2} ${y + 39 + h * 0.14}L${x + 6 + w * 0.34} ${y + 39 + h * 0.24}L${x + 6 + w * 0.55} ${y + 39 + h * 0.1}V${y + 39 + h * 0.3}Z`, "#6E8FA8") + circ(x + 6 + w * 0.42, y + 39 + h * 0.08, 3, "#F3E3A0") : "") +
    cols(x + 6 + (photo ? w * 0.6 : 0), y + 40, photo ? w * 0.4 - 12 : (w - 20) / 3, photo ? 1 : 3, Math.floor((h * 0.3) / 5.4), 4) + cols(x + 6, y + 44 + h * 0.32, (w - 20) / 3, 3, Math.floor((h - 52 - h * 0.32) / 5.4), 4);
  if (k.has("open")){
    return ground(82, 166, 72, 7) + rot(-4, 80, 100, solid(rrd(6, 34, 148, 128, 2), PG, { k: 3, rim: 0 }) + page(8, 36, 70, 124, 1) + page(82, 36, 70, 124, 0) + fill("M78 36H82V160H78Z", PG.s, 'opacity=".7"') + fill("M82 36H96V160H82Z", PG.s, 'opacity=".25"'));
  }
  if (k.has("front page", "front")){
    return ground(82, 172, 52, 6) + rot(-5, 80, 96, solid(rrd(26, 16, 110, 152, 2), PG, { k: 4, rim: 1 }) + page(26, 16, 110, 152, 1).replace(/^<path[^>]*>/, ""));
  }
  /* folded: the top half of the front page lying on the bottom half, seen from a little above, turned; the fold at the bottom */
  return ground(82, 160, 70, 8) + rot(-8, 80, 110, fill(rrd(16, 60, 132, 96, 2), PG.s) + fill(rrd(14, 56, 132, 96, 2), PG.l) + page(14, 56, 132, 150, 1).replace(/^<path[^>]*>/, "").replace(/<rect x="[\d.]+" y="(1[5-9]\d|2\d\d)[^>]*\/>/g, "") +
    clipped(rrd(14, 56, 132, 96, 2), "") + fill("M14 148H146V152Q146 154 144 154H16Q14 154 14 152Z", PG.s) + line("M16 150H144", "#FFFFFF", 1.2, 'opacity=".7"'));
}

/* ================================================================ a radio (une radio) ================================================================
   A radio set: a rounded box with a big round speaker grille, a tuning dial with its needle, two knobs, a handle, an aerial. Against a
   phone (a slab with a screen), a computer (a screen and keys) and a television (later: a big screen). looks: a colour (red: the usual
   one; blue, green, yellow, black ...) | "old" (a wooden radio with an arched top and a cloth grille) */
function radio(k){
  if (k.has("old")){
    const W = C.brown, CL = P("#E9D3A6", "#C8AE7E"), body = "M26 168V92Q26 34 80 30Q134 34 134 92V168Z";
    return ground(82, 172, 58, 6) + solid(body, W, { k: 7, rim: 1.6 }) + solid("M38 128V94Q38 46 80 44Q122 46 122 94V128Z", CL, { k: 3, rim: 0 }) +
      clipped("M38 128V94Q38 46 80 44Q122 46 122 94V128Z", [52, 66, 80, 94, 108].map(x => rect(x - 3, 40, 6, 92, W.l)).join("")) +
      fill(rrd(40, 136, 80, 12, 3), "#F6E9C4") + line("M46 142H114", W.s, 1, 'opacity=".5"') + rect(76, 137, 2, 10, C.red.l) +
      [52, 108].map(x => circ(x, 158, 6.5, W.fs) + circ(x - 1, 157, 5, mix(W.s, INK, 0.2))).join("") + line("M28 92Q30 40 80 32", W.r, 1.8);
  }
  const B = k.cn && C[k.cn] ? C[k.cn] : C.red, body = rrd(14, 70, 132, 92, 16), FR = C.steel;
  return ground(82, 170, 66, 6) + line("M120 72L148 18", C.steel.s, 3) + circ(148, 18, 3, C.steel.s) +
    line("M48 72Q48 52 80 52Q112 52 112 72", mix(B.s, INK, 0.25), 7) + solid(body, B, { k: 7, rim: 1.6 }) +
    solid(cd(56, 118, 30), FR, { k: 4, rim: 0 }) + circ(56, 118, 25, mix(FR.s, INK, 0.25)) + [...Array(25)].map((_, i) => { const a = (i % 5) - 2, b = Math.floor(i / 5) - 2; return Math.hypot(a, b) <= 2.3 ? circ(56 + a * 9, 118 + b * 9, 2.6, FR.l) : ""; }).join("") +
    fill(rrd(96, 84, 40, 22, 4), "#F6E9C4") + line("M100 96H132", B.s, 1, 'opacity=".5"') + [102, 108, 114, 120, 126].map(x => line(`M${x} 90V93`, B.s, 1)).join("") + rect(113, 86, 2, 18, C.red.s) +
    [104, 128].map(x => solid(cd(x, 132, 9), FR, { k: 2, rim: 0 }) + circ(x, 132, 5, FR.s) + line(`M${x} 125V130`, "#FFFFFF", 1.6)).join("");
}

/* ================================================================ a computer (un ordinateur) ================================================================
   A laptop open toward us, a little turned: a screen with windows on it and a keyboard of keys (the keys are the sign: a phone and a
   television have none). looks: (silver: the usual one; a colour: the case) | "desktop" (a monitor on a foot, a keyboard, a mouse) |
   "old" (a beige box with a deep screen) */
function computer(k){
  const B = k.cn && C[k.cn] ? C[k.cn] : C.silver, SCR = "#2A3550";
  const desk = (x, y, w, h) => fill(rrd(x, y, w, h, 2), "#4489C8") + fill(rrd(x + w * 0.08, y + h * 0.12, w * 0.5, h * 0.48, 2), "#FBF8F0") + rect(x + w * 0.08, y + h * 0.12, w * 0.5, h * 0.09, "#DB4D3A", 1) +
    fill(rrd(x + w * 0.42, y + h * 0.36, w * 0.48, h * 0.42, 2), "#FBF8F0") + rect(x + w * 0.42, y + h * 0.36, w * 0.48, h * 0.09, "#2F9160", 1) + rect(x, y + h - h * 0.1, w, h * 0.1, "#1F2638");
  const keys = (x0, y0, w, rows, kw, kh, sk) => { let o = ""; for (let r = 0; r < rows; r++){ const n = Math.floor(w / kw); for (let c = 0; c < n; c++) o += rect(x0 + c * kw + r * sk, y0 + r * (kh + 1.6), kw - 1.6, kh, "#3E4554", 1); } return o; };
  if (k.has("old")){
    const BG = P("#E8E0C8", "#BDB295");
    return ground(82, 172, 66, 6) + solid(rrd(16, 30, 128, 96, 8), BG, { k: 6, rim: 1.4 }) + fill(rrd(28, 40, 104, 74, 10), "#2C3A2E") + fill(rrd(32, 44, 96, 66, 8), "#3A5640") +
      [0, 1, 2, 3].map(i => rect(40, 54 + i * 10, 40 + (i * 17) % 36, 3.4, "#9CE3A6", 1)).join("") + rect(40, 94, 8, 4, "#9CE3A6") +
      solid(rrd(10, 140, 140, 26, 4), BG, { k: 3, rim: 1 }) + keys(16, 145, 126, 3, 9, 4.4, 1.5).replace(/#3E4554/g, "#D8CFB4");
  }
  if (k.has("desktop")){
    return ground(82, 172, 70, 6) + solid(rrd(20, 18, 120, 84, 6), C.black, { k: 5, rim: 1.2 }) + desk(26, 24, 108, 72) + solid("M70 102H90L94 122H66Z", B, { k: 3, rim: 0 }) + solid(rrd(52, 120, 56, 6, 3), B, { k: 2, rim: 0 }) +
      solid("M10 150L20 136H120L128 150Z", B, { k: 3, rim: 1 }) + keys(24, 139, 94, 2, 8, 3.6, -2) + solid(blob([[136, 142], [146, 140], [150, 148], [142, 152], [134, 148]]), B, { k: 2, rim: 0 });
  }
  return ground(82, 166, 72, 7) +
    solid("M8 152L28 118H132L152 152Q152 158 146 158H14Q8 158 8 152Z", B, { k: 4, rim: 1.4 }) + fill("M30 122H130L146 150H14Z", mix(B.s, B.l, 0.3)) +
    [0, 1, 2, 3].map(r => { const y = 125 + r * 6, a = 30 - r * 4.3, b = 130 + r * 4.3, n = 12; let o = ""; for (let c = 0; c < n; c++){ const x0 = a + (b - a) * c / n, x1 = a + (b - a) * (c + 0.82) / n; o += fill(poly([[x0, y], [x1, y], [x1 - 0.7, y + 4.4], [x0 - 0.7, y + 4.4]]), "#3E4554"); } return o; }).join("") +
    fill(poly([[64, 150], [96, 150], [95, 155], [65, 155]]).replace(/.*/, ""), "none") + fill(rrd(66, 149, 28, 6, 1.5), mix(B.s, B.l, 0.15)) +
    solid("M26 118L30 30Q30 24 36 24H124Q130 24 130 30L134 118Z", B, { k: 4, rim: 1.2 }) + fill("M34 112L37 32H123L126 112Z", SCR) + desk(40, 36, 80, 72);
}

/* ================================================================ a leaf (une feuille) ================================================================
   One leaf from a tree, lying a little turned: its stalk, a middle vein and side veins. looks: a colour (green: the usual one) | "autumn"
   (orange and red) | "maple" (five points) | "oak" (round lobes) */
function leaf(k){
  const B = k.has("autumn") ? C.orange : k.cn && C[k.cn] ? C[k.cn] : P("#5DAE62", "#3B8547"), V = mix(B.l, "#FFFFFF", 0.42);
  let d, veins, stalk = "M80 172Q78 160 80 150";
  if (k.has("maple")){
    d = poly([[80, 150], [62, 154], [66, 140], [36, 132], [44, 124], [18, 104], [36, 100], [28, 76], [52, 84], [56, 66], [70, 74], [80, 30], [90, 74], [104, 66], [108, 84], [132, 76], [124, 100], [142, 104], [116, 124], [124, 132], [94, 140], [98, 154]]);
    veins = "M80 150V40M80 130L36 104M80 130L124 104M80 116L44 82M80 116L116 82";
  } else if (k.has("oak")){
    d = blob([[80, 152], [64, 146], [58, 132], [44, 128], [48, 114], [36, 104], [46, 92], [38, 78], [52, 70], [50, 54], [64, 50], [70, 34], [80, 26], [90, 34], [96, 50], [110, 54], [108, 70], [122, 78], [114, 92], [124, 104], [112, 114], [116, 128], [102, 132], [96, 146]]);
    veins = "M80 150V34M80 132L52 120M80 132L108 120M80 112L44 100M80 112L116 100M80 92L46 76M80 92L114 76M80 70L56 58M80 70L104 58";
  } else {
    d = blob([[80, 152], [56, 136], [40, 104], [44, 70], [62, 40], [80, 22], [98, 40], [116, 70], [120, 104], [104, 136]]);
    veins = "M80 150Q78 90 80 30M80 130L56 112M80 130L104 112M80 108L50 88M80 108L110 88M80 86L54 64M80 86L106 64M80 64L64 46M80 64L96 46";
  }
  const ex = k.has("autumn") ? clipped(d, circ(110, 60, 40, C.red.l, 'opacity=".55"') + circ(56, 130, 22, C.yellow.l, 'opacity=".5"')) : "";
  return ground(84, 172, 30, 4, 0.18) + rot(-14, 80, 100, line(stalk, B.s, 4) + solid(d, B, { k: 7, rim: 1.6 }) + ex + line(veins, V, 2, 'opacity=".85"'));
}

/* ================================================================ a mountain (une montagne) ================================================================
   ONE great peak standing on its own ground (no frame): the lit face to the left, the shade face to the right, a cap of snow, a lower
   peak behind, pines at its foot. Against a hill, a town (buildings) and the sea. looks: "snowy" (the usual one) | "green" (grass to the
   top, no snow) | "rocky" (bare grey crags) | "winter" (snow all over, snowy pines) */
function mountain(k){
  const green = k.has("green"), rocky = k.has("rocky"), winter = k.has("winter");
  const R = green ? P("#7DBF6E", "#4F9452") : winter ? P("#E6ECF5", "#AEBAD0") : P("#9AA3B6", "#6B7489"), BK = far(R, 0.35), SN = P("#FFFFFF", "#D4DCEA"), PI = winter ? P("#5F8F74", "#3F6B55") : P("#3F8F5A", "#2A6A42");
  const pk = [80, 22], L = [8, 160], Rr = [152, 160];
  let s = ground(80, 166, 76, 8, 0.16) + fill(poly([[70, 160], [118, 56], [160, 160]]), BK.s) + fill(poly([[70, 160], [118, 56], [126, 160]]), BK.l) +             // the far peak
    (green || rocky ? "" : fill(poly([[108, 78], [118, 56], [129, 80], [122, 76], [116, 84]]), far(SN, 0.2).l));
  s += fill(poly([L, pk, [96, 160]]), R.l) + fill(poly([pk, Rr, [96, 160]]), R.s);                                                                            // the lit face, the face in shade
  if (rocky) s += fill(poly([[80, 22], [64, 62], [72, 58], [60, 98], [70, 92], [52, 130], [62, 126]]), R.r, 'opacity=".6"') + line("M86 50L100 72M90 88L110 104M76 110L92 132M100 120L122 140", R.fs, 2, 'opacity=".7"') + line("M60 70L52 84M44 118L36 132", R.s, 2);
  else if (green) s += line("M80 22Q70 70 96 160", R.s, 1, 'opacity=".4"') + fill(poly([[80, 22], [62, 70], [96, 160], [8, 160]]), R.r, 'opacity=".25"');
  else s += fill(poly([[80, 22], [55, 74], [64, 68], [70, 80], [80, 66], [90, 82], [98, 70], [108, 76]]), SN.l) + fill(poly([[80, 22], [80, 66], [90, 82], [98, 70], [108, 76]]), SN.s) +
    line("M80 66L84 92M64 68L58 90M98 70L104 92", R.fs, 1.6, 'opacity=".5"') + (winter ? fill(poly([[55, 74], [8, 160], [96, 160], [108, 76], [80, 66]]), "#FFFFFF", 'opacity=".55"') : "");
  const pine = (x, y, h) => fill(poly([[x, y - h], [x - h * 0.36, y], [x + h * 0.36, y]]), PI.l) + fill(poly([[x, y - h], [x, y], [x + h * 0.36, y]]), PI.s) + (winter ? fill(poly([[x, y - h], [x - h * 0.16, y - h * 0.55], [x + h * 0.16, y - h * 0.55]]), "#FFFFFF") : "") + rect(x - 1.5, y, 3, 4, "#7E5433");
  s += fill("M0 160Q40 146 80 154Q120 144 160 158V168H0Z", winter ? "#FFFFFF" : C.grass.l) + [[22, 160, 26], [34, 164, 20], [130, 160, 24], [142, 164, 18], [116, 166, 16]].map(([x, y, h]) => pine(x, y, h)).join("");
  return `<g transform="translate(0 4)">${s}</g>`;
}

/* ================================================================ the sea (une mer) ================================================================
   Open water to the horizon under the sky, rows of waves with white crests coming in, a sail far off, two gulls: in a rounded window (a
   view, like the street). Against a river (banks), a lake (shores all round) and a beach (sand in front). looks: "waves" (the usual one) |
   "calm" | "sunset" | "stormy" */
function sea(k){
  const calm = k.has("calm"), sunset = k.has("sunset"), storm = k.has("stormy", "storm"), panel = rrd(11, 13, 138, 164, 18), H = 82;
  const sky = storm ? ["#8C95A8", "#B3BAC8"] : sunset ? ["#F2A65A", "#F8D9A0"] : ["#9ED3EE", "#DDF1FA"], W = storm ? P("#4E6E86", "#2F4C63") : sunset ? P("#3E73A8", "#2A527D") : P("#3D8CC7", "#2368A3");
  const g = uid();
  let s = `<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>` + rect(0, 0, 160, H + 2, `url(#${g})`);
  if (sunset) s += circ(80, H, 22, "#FFE7A3") + circ(80, H, 16, "#FFF4D0") + rect(0, H, 160, 120, W.s) + [0, 1, 2, 3].map(i => rect(80 - 18 + i * 3, H + 6 + i * 9, 36 - i * 6, 3, "#FFD98A", 1.5)).join("");
  else if (!storm) s += circ(122, 38, 11, "#FFE38A") + fill(blob([[24, 46], [34, 36], [48, 38], [56, 44], [50, 50], [28, 52]]), "#FFFFFF", 'opacity=".9"');
  else s += fill(blob([[0, 20], [40, 14], [80, 26], [130, 14], [160, 24], [160, 50], [100, 44], [40, 54], [0, 48]]), "#6E7789") + line("M30 52L24 70M52 50L46 68M76 48L70 66M104 48L98 66M128 46L122 64", "#D4D9E3", 1.4, 'opacity=".7"');
  if (!sunset) s += rect(0, H, 160, 120, W.l);
  if (!storm && !sunset) s += fill(`M98 ${H - 1}L104 ${H - 16}L104 ${H - 1}Z`, "#FFFFFF") + fill(`M96 ${H}H108L106 ${H + 2}H98Z`, "#5C6577");
  if (!storm) s += line("M40 58l4 3 4 -3M54 52l3 2.4 3 -2.4", "#4C5366", 1.4);
  const rows = calm ? 0 : 5;
  for (let r = 0; r < rows; r++){ const y = H + 14 + r * r * 3.2 + r * 10, a = (storm ? 7 : 4) + r * (storm ? 3 : 2), w = 20 + r * 6, ph = r % 2 ? w / 2 : 0;
    let d = `M-20 ${y}`; for (let x = -20 - ph; x < 180; x += w) d += `Q${x + w * 0.25} ${y - a} ${x + w * 0.5} ${y - a * 0.2}T${x + w} ${y}`;
    s += fill(d + `V200H-20Z`, r % 2 ? W.s : W.l) + line(d, "#FFFFFF", 1.4 + r * 0.5, `opacity="${storm ? 0.9 : 0.8}"`); }
  if (calm) s += [0, 1, 2, 3, 4].map(i => line(`M${20 + i * 23} ${H + 18 + i * 14}H${44 + i * 23}`, "#FFFFFF", 1.6, 'opacity=".55"')).join("");
  return clipped(panel, s);
}

/* ================================================================ a shop (un magasin) ================================================================
   One shop front, close, standing on its pavement (no frame): a wide display window full of things for sale, a glazed door, an awning,
   a plain fascia, a hanging sign with a shopping bag, a storey above. Against a restaurant (tables and chairs outside, the fork and knife)
   and a house. looks: a colour + "front" (the wall: cream the usual one) | a colour + "awning", or a colour alone (awning and fascia:
   blue the usual one) | "toy shop" (toys in the window) */
function shop(k){
  const front = k.has("front"), FR = front && k.cn && C[k.cn] ? C[k.cn] : null, AW = !front && k.cn && C[k.cn] ? C[k.cn] : C.blue, W = FR ? P(mix(FR.l, "#FFFFFF", 0.15), FR.s) : C.cream, toys = k.has("toy");
  const GL = C.glass, X0 = 16, X1 = 144;
  let s = ground(80, 172, 70, 5, 0.22) + fill(rrd(X0 - 4, 166, X1 - X0 + 8, 8, 2), C.paving.l) + solid(`M${X0} 166V22H${X1}V166Z`, W, { k: 5, rim: 1.2 }) + rect(X0 - 3, 16, X1 - X0 + 6, 8, W.r, 1.5) + rect(X0 - 3, 22, X1 - X0 + 6, 2.4, W.s);
  [40, 120].forEach(x => { s += rect(x - 14, 30, 28, 32, "#FFFFFF", 1.5) + rect(x - 11, 33, 22, 26, GL.l, 1) + rect(x - 0.8, 33, 1.6, 26, "#FFFFFF") + rect(x - 22, 30, 8, 32, AW.s, 1) + rect(x + 14, 30, 8, 32, AW.s, 1); });
  s += rect(66, 36, 28, 22, "#FFFFFF", 1.5) + rect(69, 39, 22, 16, GL.l, 1);
  s += solid(rrd(X0, 70, X1 - X0, 16, 1), AW, { k: 2, rim: 1 });                                                                                              // the fascia (no word)
  let aw = `M${X0 - 4} 88H${X1 + 4}L${X1 + 10} 106`; for (let x = X1 + 10; x > X0 - 10; x -= 12.5) aw += `Q${x - 6.25} 113 ${x - 12.5} 106`; aw += "Z";
  s += solid(aw, AW, { k: 3, rim: 1 }) + clipped(aw, [0, 1, 2, 3, 4, 5].map(i => { const b0 = X1 + 10 - 12.5 * (2 * i + 1), b1 = b0 - 12.5, t = x => X0 - 4 + (x - X0 + 10) * (X1 - X0 + 8) / (X1 - X0 + 20);
    return fill(`M${r1(t(b0))} 86L${r1(b0)} 116H${r1(b1)}L${r1(t(b1))} 86Z`, "#FFFFFF", 'opacity=".92"'); }).join(""));
  // the display window and the door
  const wx0 = X0 + 6, wx1 = 100, wy0 = 118, wy1 = 158;
  s += rect(wx0 - 3, wy0 - 3, wx1 - wx0 + 6, wy1 - wy0 + 10, mix(AW.s, INK, 0.15), 2) + rect(wx0, wy0, wx1 - wx0, wy1 - wy0, "#E8F3F8", 1) + rect(wx0, wy1 - 6, wx1 - wx0, 6, AW.fs);
  if (toys) s += solid(blob([[32, 150], [30, 138], [36, 130], [46, 130], [50, 138], [48, 150]]), C.brown, { k: 2, rim: 0 }) + circ(34, 128, 4, C.brown.l) + circ(48, 128, 4, C.brown.l) + circ(41, 134, 7, C.brown.l) + circ(39, 133, 1.2, INK) + circ(44, 133, 1.2, INK) +
    solid(cd(66, 145, 7), C.red, { k: 2, rim: 0 }) + line("M60 143Q66 147 72 143", "#FFFFFF", 1.6) + solid(rrd(78, 138, 18, 9, 3), C.yellow, { k: 2, rim: 0 }) + circ(82, 148, 3, INK) + circ(92, 148, 3, INK) + solid(rrd(80, 128, 14, 10, 2), C.blue, { k: 2, rim: 0 });
  else s += line("M40 124V150M33 152H47", C.steel.s, 1.6) + solid("M34 126Q40 122 46 126L48 150H32Z", C.red, { k: 2, rim: 0 }) +                                         // a dress on a stand
    solid(rrd(56, 136, 14, 16, 2), C.yellow, { k: 2, rim: 0 }) + line("M59 136Q63 128 67 136", C.yellow.s, 1.6) + solid(rrd(74, 140, 22, 12, 2), C.green, { k: 2, rim: 0 }) + solid(rrd(78, 128, 15, 12, 2), C.purple, { k: 2, rim: 0 }) +
    `<ellipse cx="62" cy="128" rx="9" ry="2.6" fill="${C.wood.s}"/>` + fill("M57 128Q57 120 62 120Q67 120 67 128Z", C.wood.l);
  s += fill(`M${wx0} ${wy0}L${wx0 + 20} ${wy0}L${wx0 + 6} ${wy1 - 6}H${wx0}Z`, "#FFFFFF", 'opacity=".35"');
  s += rect(106, 116, 32, 50, mix(AW.s, INK, 0.15), 2) + rect(109, 119, 26, 47, AW.l, 1) + rect(112, 122, 20, 30, "#E8F3F8", 1) + circ(130, 144, 1.6, C.gold.l);
  // the hanging sign: a shopping bag
  s += line("M144 92H152M150 92V98", "#414B5E", 1.6) + solid(rrd(140, 98, 18, 18, 3), C.white, { k: 2, rim: 0 }) + fill("M144 104H154L153 113H145Z", AW.l) + line("M146.5 104Q149 99 151.5 104", AW.s, 1.2);
  return s;
}

/* ================================================================ a glass (un verre) ================================================================
   A drinking glass: clear, no handle, no saucer, the light through it; what is in it shows its colour. Against coffee (a cup on a saucer)
   and a bottle (a neck). looks: "of water" (the usual one) | "empty" | "of juice" (orange) | "tall" (a long drink, ice, a straw) | "small"
   | "wine glass" (a stem, red wine) ; a colour: coloured glass */
function glass(k){
  const wine = k.has("wine"), tall = k.has("tall"), empty = k.has("empty"), juice = k.has("juice"), small = k.has("small") && !k.has("empty");
  const G = k.cn && C[k.cn] && !juice ? P(mix(C[k.cn].l, "#FFFFFF", 0.45), C[k.cn].s) : P("#E4F1F6", "#A9CCDD"), ED = mix(G.s, INK, 0.1);
  const LQ = wine ? P("#B0323F", "#7E1F2B") : juice ? P("#F7A436", "#D9801E") : P("#9FD3EC", "#6FB2D6");
  if (wine){
    const bowl = "M50 34Q48 96 80 104Q112 96 110 34Z";
    return ground(82, 170, 36, 5) + fill(bowl, G.l, 'opacity=".8"') + clipped(bowl, rect(40, 66, 80, 50, LQ.l) + rect(88, 66, 30, 50, LQ.s) + `<ellipse cx="80" cy="66" rx="29" ry="4.6" fill="${mix(LQ.l, "#FFFFFF", 0.2)}"/>`) +
      line("M58 44Q58 84 76 98", "#FFFFFF", 3, 'opacity=".75"') + `<ellipse cx="80" cy="34" rx="30" ry="5.6" fill="none" stroke="${ED}" stroke-width="2"/>` + line(bowl.replace("Z", ""), ED, 2) +
      line("M80 104V160", ED, 4.4) + line("M79 104V160", "#FFFFFF", 1.4, 'opacity=".8"') + `<ellipse cx="80" cy="162" rx="28" ry="6" fill="${G.s}"/><ellipse cx="80" cy="160" rx="28" ry="6" fill="${G.l}" stroke="${ED}" stroke-width="1.6"/>`;
  }
  const top = tall ? 26 : small ? 92 : 50, rx = tall ? 26 : small ? 24 : 32, bot = 164, lv = empty ? null : tall ? 44 : small ? 104 : 78;
  const body = `M${80 - rx} ${top}L${80 - rx * 0.82} ${bot - 6}Q${80 - rx * 0.82} ${bot} ${80 - rx * 0.7} ${bot}H${80 + rx * 0.7}Q${80 + rx * 0.82} ${bot} ${80 + rx * 0.82} ${bot - 6}L${80 + rx} ${top}Z`;
  let s = ground(84, 168, rx * 1.3, 6) + fill(body, G.l, 'opacity=".85"');
  if (lv != null) s += clipped(body, rect(40, lv, 80, 140, LQ.l, 0, 'opacity=".9"') + rect(80 + rx * 0.3, lv, 40, 140, LQ.s, 0, 'opacity=".6"') + `<ellipse cx="80" cy="${lv}" rx="${rx - 1}" ry="${r1(rx * 0.16)}" fill="${mix(LQ.l, "#FFFFFF", 0.35)}"/>`);
  if (tall) s += clipped(body, [[70, 60, 0], [88, 74, 20], [74, 90, -15]].map(([x, y, a]) => rot(a, x, y, rect(x - 7, y - 7, 14, 14, "#FFFFFF", 3, 'opacity=".75"'))).join("")) + line("M90 150L112 8", C.red.l, 4.4) + line("M90 150L112 8", "#FFFFFF", 1.4, 'stroke-dasharray="4 6"') + circ(80 + rx + 4, top + 4, 10, "#F6D24A") + circ(80 + rx + 4, top + 4, 7, "#FBE68E");
  s += fill(`M${80 - rx * 0.82} ${bot - 10}Q80 ${bot - 4} ${80 + rx * 0.82} ${bot - 10}L${80 + rx * 0.82} ${bot - 6}Q${80 + rx * 0.82} ${bot} ${80 + rx * 0.7} ${bot}H${80 - rx * 0.7}Q${80 - rx * 0.82} ${bot} ${80 - rx * 0.82} ${bot - 6}Z`, G.s, 'opacity=".8"') +
    line(`M${80 - rx * 0.66} ${top + 10}L${80 - rx * 0.58} ${bot - 16}`, "#FFFFFF", 3.4, 'opacity=".8"') + `<ellipse cx="80" cy="${top}" rx="${rx}" ry="${r1(rx * 0.18)}" fill="none" stroke="${ED}" stroke-width="2"/>` + line(body.replace("Z", "").replace(/^M[^L]*/, m => m), ED, 2);
  return s;
}

/* ================================================================ a plate (une assiette) ================================================================
   A round plate seen from a little above: a rim and a well, the light on the rim. looks: (white, empty: the usual one; a colour: the rim)
   | "empty" (a few crumbs) ; spec.was (a ghost of what was on it) is left to people.js */
function plate(k, spec){
  const crumbs = (spec && spec.was) ? `<circle cx="64" cy="116" r="3" fill="#B88746"/><circle cx="88" cy="124" r="2.5" fill="#B88746"/><circle cx="76" cy="112" r="2" fill="#C99A5B"/><circle cx="96" cy="115" r="2.2" fill="#B88746"/>` : "";
  const col = k.cn && C[k.cn] && k.cn !== "white", B = col ? P("#FFFFFF", "#FFFFFF") : C.blue, W = col ? C[k.cn] : P("#FFFFFF", "#CFC6B4");
  return ground(84, 150, 78, 14, 0.2) + `<ellipse cx="80" cy="122" rx="72" ry="38" fill="${W.s}"/><ellipse cx="80" cy="116" rx="72" ry="38" fill="${W.l}"/>` +
    `<ellipse cx="80" cy="116" rx="65" ry="33.5" fill="none" stroke="${B.l}" stroke-width="3.6"/>` +
    `<ellipse cx="80" cy="119" rx="46" ry="22" fill="${mix(W.s, W.l, 0.5)}"/><ellipse cx="80" cy="121" rx="44" ry="20" fill="${col ? W.m : "#FBF8F2"}"/>` + line("M14 108Q30 82 80 78", "#FFFFFF", 2.6) +
    (k.has("empty") ? [[66, 120], [92, 126], [84, 114], [72, 128], [98, 116]].map(([x, y]) => circ(x, y, 1.8, "#D9B47C")).join("") : "");
}

/* ================================================================ a ball (une balle, un ballon) ================================================================
   A ball: a full round with a seam band and the light on it (no stalk, no leaf: not an apple or a tomato). looks: a colour (red: the usual
   one, a ball with a white band) | "football" (white with black patches) | "beach" (stripes of colours) | "basketball" (orange, black lines) */
function ball(k){
  const r = 56, cx = 80, cy = 108, d = cd(cx, cy, r);
  const base = (B, inner) => ground(84, 168, 46, 6) + solid(d, B, { k: 12, rim: 2 }) + clipped(d, inner) + fill("M48 84Q56 66 74 62Q60 72 56 90Z", "#FFFFFF", 'opacity=".55"');
  if (k.has("football")) return base(C.white, [[80, 108, 15], [80, 60, 13], [36, 94, 13], [124, 94, 13], [50, 146, 13], [110, 146, 13]].map(([x, y, rr]) => fill(poly([0, 1, 2, 3, 4].map(i => [x + rr * Math.sin(i * 1.2566), y - rr * Math.cos(i * 1.2566)])), "#2E3442")).join("") +
    line("M80 93V73M94 103L111 97M89 120L99 135M71 120L61 135M66 103L49 97", "#7E8696", 1.4));
  if (k.has("basketball")) return base(P("#EE8B3A", "#C2651F"), line("M24 108H136M80 52V164M44 66Q66 108 44 150M116 66Q94 108 116 150", "#3A2A20", 2.4));
  if (k.has("beach")) return base(C.white, [C.red, C.yellow, C.blue].map((c, i) => fill(`M80 108L${80 + 80 * Math.cos((i * 120 - 70) * RAD)} ${108 + 80 * Math.sin((i * 120 - 70) * RAD)}A80 80 0 0 1 ${80 + 80 * Math.cos((i * 120 - 10) * RAD)} ${108 + 80 * Math.sin((i * 120 - 10) * RAD)}Z`, c.l)).join("") + circ(80, 108, 9, "#FFFFFF"));
  const B = k.cn && C[k.cn] ? C[k.cn] : C.red;
  return base(B, fill("M20 96Q80 124 140 96L142 112Q80 142 18 112Z", "#FFFFFF", 'opacity=".92"'));
}

/* ================================================================ a hat (un chapeau) ================================================================
   A hat with a crown and a brim all round, a band, seen from the side and a little above. No woolly hat and no cap (other words).
   looks: a colour (a felt hat: grey-blue the usual one) | "straw" (a straw sun hat, a ribbon) | "top hat" (black, tall) | "with a feather"
   | "cowboy" (brown, the brim turned up) | "sun" (as straw) */
function hat(k){
  const straw = k.has("straw", "sun"), top = k.has("top"), cow = k.has("cowboy"), B = top ? C.black : straw ? P("#EDD08C", "#C9A85E") : cow ? P("#B07A4A", "#80542F") : k.cn && C[k.cn] ? C[k.cn] : P("#6E7A92", "#4C576E");
  const BAND = top ? C.black.s : straw ? C.red.l : cow ? "#5A3A22" : mix(B.s, INK, 0.45);
  let s = ground(82, 150, 72, 8, 0.2);
  const brim = cow ? "M6 120Q10 104 30 114Q80 130 130 114Q150 104 154 120Q140 142 80 144Q20 142 6 120Z" : `M${straw ? 2 : 10} 124Q${straw ? 2 : 10} 106 80 104Q${straw ? 158 : 150} 106 ${straw ? 158 : 150} 124Q${straw ? 158 : 150} 142 80 142Q${straw ? 2 : 10} 142 ${straw ? 2 : 10} 124Z`;
  s += solid(brim, B, { k: 5, rim: 1.4 });
  const crown = top ? "M44 120V36Q44 30 50 30H110Q116 30 116 36V120Q80 130 44 120Z" : cow ? "M40 118Q38 64 60 56Q72 52 80 62Q88 52 100 56Q122 64 120 118Q80 128 40 118Z" : straw ? "M42 120Q40 74 80 72Q120 74 118 120Q80 130 42 120Z" : "M40 120Q40 64 62 58Q80 64 98 58Q120 64 120 120Q80 130 40 120Z";
  s += solid(crown, B, { k: 6, rim: 1.4 }) + clipped(crown, fill(top ? "M40 100Q80 110 120 100V122H40Z" : "M36 104Q80 114 124 104V124H36Z", BAND));
  if (straw) s += clipped(brim + crown, [0, 1, 2, 3, 4, 5, 6, 7].map(i => line(`M${10 + i * 20} 70L${-6 + i * 20} 150`, B.s, 1, 'opacity=".45"')).join("")) + fill("M116 106Q130 118 126 134L120 132Q122 120 112 110Z", C.red.s);
  if (!top && !straw && !cow) s += line("M62 60Q80 70 98 60", B.s, 2.4, 'opacity=".7"');
  if (k.has("feather")) s += solid(blob([[108, 106], [116, 72], [130, 46], [136, 50], [126, 82], [114, 108]]), C.red, { k: 2, rim: 0.8 }) + line("M110 106Q122 76 133 48", C.red.s, 1.2);
  return s;
}

/* ================================================================ a flower (une fleur) ================================================================
   One flower on its stem with two leaves: a round of petals and a yellow heart. looks: a colour (the petals: red the usual one) | "in a pot" */
function flower(k){
  const B = k.cn && C[k.cn] && k.cn !== "green" ? C[k.cn] : C.red, pot = k.has("pot"), cy = pot ? 52 : 50, Gs = P("#5DAE62", "#3B8547");
  let s = (pot ? "" : ground(84, 172, 30, 4)) + line(`M80 ${cy + 20}Q76 ${pot ? 110 : 120} 80 ${pot ? 126 : 170}`, Gs.s, 5) +
    solid(blob([[80, 128], [62, 114], [48, 96], [66, 100], [80, 116]].map(([x, y]) => [x, y - (pot ? 10 : 0)])), Gs, { k: 3, rim: 1 }) + solid(blob([[80, 118], [98, 102], [114, 88], [100, 108], [82, 126]].map(([x, y]) => [x, y + (pot ? -12 : 14)])), Gs, { k: 3, rim: 1 });
  for (let i = 0; i < 6; i++){ const a = i * 60 - 90, x = 80 + 22 * Math.cos(a * RAD), y = cy + 22 * Math.sin(a * RAD); s += rot(a + 90, x, y, solid(`M${x} ${y + 18}Q${x - 17} ${y} ${x} ${y - 18}Q${x + 17} ${y} ${x} ${y + 18}Z`, B, { k: 3, rim: 0.8 })); }
  s += solid(cd(80, cy, 14), C.yellow, { k: 3, rim: 0.8 }) + [[-5, -4], [4, -5], [6, 4], [-4, 5], [0, 0]].map(([dx, dy]) => circ(80 + dx, cy + dy, 1.4, C.yellow.s)).join("");
  if (pot) s += ground(82, 172, 40, 5) + solid("M46 126H114L106 168Q105 172 100 172H60Q55 172 54 168Z", C.tile, { k: 5, rim: 1.2 }) + solid(rrd(42, 120, 76, 14, 3), C.tile, { k: 3, rim: 1 }) + `<ellipse cx="80" cy="121" rx="34" ry="3" fill="#6E4A30"/>`;
  return s;
}

/* ================================================================ a tomato (une tomate) ================================================================
   Squat and round, glossy red, a green star of leaves and a stub of stalk on top (an apple has a brown stalk and one leaf; a ball a seam).
   looks: a colour (red the usual one; yellow, green) | "sliced" (a half, its seeds) | "on the vine" (three on a stalk) */
function tomato(k){
  const B = k.cn && C[k.cn] ? C[k.cn] : P("#E2493A", "#B32E25"), G = P("#5FA35A", "#3D7E3F");
  const one = (cx, cy, r) => { const d = blob([[cx - r, cy + r * 0.1], [cx - r * 0.8, cy - r * 0.62], [cx, cy - r * 0.78], [cx + r * 0.8, cy - r * 0.62], [cx + r, cy + r * 0.1], [cx + r * 0.6, cy + r * 0.72], [cx, cy + r * 0.82], [cx - r * 0.6, cy + r * 0.72]]);
    return solid(d, B, { k: r * 0.16, rim: 1.6 }) + fill(`M${cx - r * 0.6} ${cy - r * 0.3}Q${cx - r * 0.5} ${cy - r * 0.6} ${cx - r * 0.2} ${cy - r * 0.62}`, "none") + line(`M${cx - r * 0.62} ${cy - r * 0.18}Q${cx - r * 0.5} ${cy - r * 0.52} ${cx - r * 0.2} ${cy - r * 0.6}`, "#FFFFFF", r * 0.09, 'opacity=".6"') +
      fill(poly([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const a = i * 36 * RAD, rr = i % 2 ? r * 0.12 : r * 0.42; return [cx + rr * Math.cos(a), cy - r * 0.72 + rr * Math.sin(a) * 0.45]; })), G.l) + line(`M${cx} ${cy - r * 0.74}V${cy - r * 0.95}`, G.s, r * 0.1); };
  if (k.has("sliced")){
    return ground(82, 156, 66, 7) + one(46, 120, 36) + `<ellipse cx="108" cy="130" rx="40" ry="26" fill="${B.s}"/><ellipse cx="108" cy="126" rx="40" ry="26" fill="${B.l}"/><ellipse cx="108" cy="126" rx="33" ry="20" fill="#F47C66"/>` +
      [[94, 118], [96, 134], [120, 118], [122, 134], [108, 112], [108, 140]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="4.4" fill="#F7B28F"/>` + circ(x, y, 1.6, "#F3E2A6")).join("") + `<ellipse cx="108" cy="126" rx="6" ry="16" fill="#F7A68A"/>`;
  }
  if (k.has("vine")) return ground(82, 160, 64, 7) + line("M24 40Q80 26 136 44M50 34L44 70M80 32L80 92M112 38L118 66", G.s, 3) + one(44, 92, 28) + one(116, 90, 28) + one(80, 124, 34);
  return ground(82, 160, 56, 8) + one(80, 108, 58);
}

/* ================================================================ cheese (un fromage) ================================================================
   A wedge of yellow cheese with round holes, its rind on the curved back. looks: (yellow wedge: the usual one) | "round" (a whole white-
   rinded cheese, a piece cut out) | "with holes" (a block) | "slice" (slices) | "blue-veined" | "in a box" (a round wooden box) */
function cheese(k){
  const Y = k.cn && C[k.cn] ? C[k.cn] : P("#F7D36A", "#D9AE3E"), RIND = P("#E8B54A", "#C48E2A");
  if (k.has("round", "box")){
    /* T4: a white-rinded wheel (a brie, a camembert) with a wedge cut out toward us: the two cut faces show the yellow paste under the thin
       white rind, the cut piece lies in front (the cut was faint) */
    const W = P("#FBF6EA", "#D3CAB6"), box = k.has("box"), PA = P("#F8E3A0", "#E2BF63"), cx = 80, cy = 94, rx = 66, ry = 25, h = 36;
    const E = (t, dy) => [cx + rx * Math.cos(t * RAD), cy + ry * Math.sin(t * RAD) + (dy || 0)], arc = (t0, t1, dy) => { const o = []; for (let i = 0; i <= 16; i++) o.push(E(t0 + (t1 - t0) * i / 16, dy)); return o; };
    const t1 = 52, t2 = 118, P1 = E(t1), P2 = E(t2);
    let s = ground(84, 156, 76, 11) + fill(poly([[cx, cy]].concat(arc(t2, t1 + 360))), W.l) +                                               // the top: the round less the wedge
      fill(poly([[cx, cy], P1, E(t1, h), [cx, cy + h]]), PA.l) + fill(poly([[cx, cy], P2, E(t2, h), [cx, cy + h]]), PA.s) +                 // the cut faces: lit, shaded
      line(`M${r1(cx)} ${cy}L${r1(P1[0])} ${r1(P1[1])}M${r1(cx)} ${cy}L${r1(P2[0])} ${r1(P2[1])}`, "#FFFFFF", 2.2) + line(`M${r1(cx)} ${cy}V${cy + h}`, mix(PA.s, INK, 0.12), 1) +
      fill(poly(arc(0, t1).concat(arc(t1, 0, h))), W.s) + fill(poly(arc(t2, 180).concat(arc(180, t2, h))), W.m) +                     // the rind of the side, turned from / to the light
      line(pth(arc(0, t1, h)), W.s, 1.6) + line(pth(arc(t2, 180, h)), mix(W.m, W.s, 0.5), 1.6);
    if (box) s = ground(82, 160, 72, 9) + `<ellipse cx="80" cy="136" rx="68" ry="24" fill="${C.wood.s}"/>` + rect(12, 104, 136, 32, C.wood.m) + `<ellipse cx="80" cy="104" rx="68" ry="24" fill="${C.wood.l}"/><ellipse cx="80" cy="104" rx="62" ry="20" fill="${W.l}"/>` + line("M12 120Q80 146 148 120", C.wood.s, 1.4, 'opacity=".6"');
    return s;
  }
  if (k.has("slice")){
    return ground(82, 150, 68, 8) + [[0, 0], [14, -14], [28, -28]].map(([dx, dy]) => `<g transform="translate(${dx - 14} ${dy + 14})">${solid("M24 120L56 90H136L104 120Z", Y, { k: 3, rim: 1 })}${fill("M24 120H104V126H24Z", Y.s)}${fill("M104 120L136 90V96L104 126Z", Y.fs)}${circ(64, 106, 5, Y.s)}${circ(92, 100, 3.6, Y.s)}</g>`).join("");
  }
  const holes = (list) => list.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.85}" fill="${Y.s}"/><ellipse cx="${x + r * 0.15}" cy="${y + r * 0.2}" rx="${r * 0.7}" ry="${r * 0.6}" fill="${mix(Y.s, Y.l, 0.5)}"/>`).join("");
  if (k.has("block", "with holes")){
    return ground(84, 156, 66, 8) + fill(poly([[112, 92], [140, 74], [140, 132], [112, 150]]), Y.s) + fill(poly([[20, 92], [112, 92], [112, 150], [20, 150]]), Y.l) + fill(rpoly([[20, 92], [48, 74], [140, 74], [112, 92]], 1), mix(Y.l, "#FFFFFF", 0.2)) +
      holes([[40, 110, 7], [70, 124, 9], [96, 106, 6], [52, 138, 5], [92, 140, 5]]) + `<ellipse cx="80" cy="83" rx="7" ry="2.6" fill="${Y.s}"/><ellipse cx="124" cy="104" rx="3" ry="6" fill="${Y.fs}"/>`;
  }
  const blue = k.has("blue-veined", "blue"); if (blue) Y.l = "#F4EEDC", Y.s = "#D6CCB2";
  const top = "M14 120L104 64Q134 70 146 96Z", front = "M14 120L146 96V140L14 156Z";
  return ground(82, 160, 72, 8) + fill(front, Y.l) + fill("M14 156L146 140V146L14 162Z".replace(/.*/, ""), "none") + solid("M146 96Q146 72 104 64L104 66Q140 76 146 104V140Q152 120 146 96Z", RIND, { k: 2, rim: 0 }) +
    fill(top, mix(Y.l, "#FFFFFF", 0.22)) + clipped(front, holes([[40, 136, 7], [72, 126, 9], [108, 132, 6], [126, 116, 5], [54, 148, 4]])) + `<ellipse cx="84" cy="88" rx="7" ry="3" fill="${Y.s}"/><ellipse cx="116" cy="84" rx="4" ry="2" fill="${Y.s}"/>` +
    (blue ? clipped(front + top, line("M30 140Q50 120 60 136T90 120M100 140Q110 110 130 120M60 100Q80 90 100 96", "#5F7FA8", 2.4, 'opacity=".8"')) : "");
}

/* ================================================================ a lamp (une lampe) ================================================================
   A table lamp, lit: a shade, a base, the warm glow under the shade. looks: a colour (the shade: cream the usual one) | "desk" (an angled
   arm) | "tall", "floor" (a standard lamp) | "round" (a globe) | "old" (a brass desk lamp with a green shade) */
function lamp(k){
  const SH = k.cn && C[k.cn] ? C[k.cn] : P("#F6DC94", "#D6B566"), BR = C.gold, cone = (x0, x1, y, w) => fill(`M${x0} ${y}L${x0 - w} 168H${x1 + w}L${x1} ${y}Z`, "#FFE9A6", 'opacity=".42"'), glow = (cx, cy, r) => { const g = uid(); return `<radialGradient id="${g}"><stop offset="0" stop-color="#FFE9A6" stop-opacity=".75"/><stop offset="1" stop-color="#FFE9A6" stop-opacity="0"/></radialGradient><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${g})"/>`; };
  if (k.has("desk")){
    const B = k.cn && C[k.cn] ? C[k.cn] : C.blue;
    return ground(70, 170, 46, 6) + glow(112, 128, 44) + solid(rrd(34, 158, 60, 12, 5), B, { k: 3, rim: 1 }) + line("M64 158L48 92L104 56", B.s, 7) + line("M64 158L48 92L104 56", B.l, 4) + circ(48, 92, 6, B.s) +
      solid("M96 48L136 76L122 96L86 70Z", B, { k: 4, rim: 1 }) + fill("M122 96L136 76L140 82L128 100Z".replace(/.*/, ""), "none") + `<ellipse cx="129" cy="86" rx="12" ry="5" fill="#FFF1B8" transform="rotate(36 129 86)"/>`;
  }
  if (k.has("old")){
    const G = P("#2F8F5A", "#1E6B40");
    return ground(82, 170, 54, 6) + glow(80, 112, 50) + solid(rrd(40, 156, 80, 14, 5), BR, { k: 3, rim: 1 }) + line("M80 156V96", BR.s, 6) + line("M79 156V96", BR.l, 3) + line("M70 96H90", BR.s, 4) +
      solid("M24 96Q24 70 80 66Q136 70 136 96Z", G, { k: 5, rim: 1.4 }) + fill("M24 96H136Q136 100 132 100H28Q24 100 24 96Z", "#FFF1B8");
  }
  if (k.has("tall", "floor")){
    return ground(80, 172, 40, 6) + glow(80, 40, 50) + cone(56, 104, 52, 22) + `<ellipse cx="80" cy="168" rx="26" ry="6" fill="${C.black.s}"/><ellipse cx="80" cy="166" rx="26" ry="6" fill="${C.black.l}"/>` + line("M80 166V52", C.black.s, 5) + line("M79 166V52", C.black.l, 2) +
      solid("M54 52L62 14H98L106 52Z", SH, { k: 4, rim: 1.2 }) + `<ellipse cx="80" cy="52" rx="26" ry="5" fill="#FFF1B8"/>`;
  }
  if (k.has("round", "globe")) return ground(82, 170, 40, 6) + glow(80, 86, 60) + solid(rrd(58, 140, 44, 30, 8), C.wood, { k: 4, rim: 1 }) + solid(cd(80, 88, 50), P("#FFF6DA", "#F2D894"), { k: 8, rim: 2 }) + fill("M50 74Q56 56 74 50Q62 62 58 80Z", "#FFFFFF", 'opacity=".8"');
  return ground(82, 170, 46, 6) + glow(80, 108, 50) + cone(44, 116, 98, 18) + solid("M62 168Q46 146 60 128Q68 118 72 110H88Q92 118 100 128Q114 146 98 168Z", P("#5E9BC9", "#3C77A8"), { k: 5, rim: 1.4 }) + line("M66 122H94", "#FFFFFF", 2, 'opacity=".5"') + line("M80 112V96", BR.s, 4) +
    `<ellipse cx="80" cy="96" rx="40" ry="7" fill="#FFF1B8"/>` + solid("M40 96L56 30H104L120 96Q80 104 40 96Z", SH, { k: 6, rim: 1.4 }) + line("M44 92Q80 99 116 92", SH.s, 1.6, 'opacity=".6"');
}

/* ================================================================ a key (une clé) ================================================================
   A door key lying flat, a little turned: a round bow with its hole, a shaft, a bit with teeth. Against a fork, a pen. looks: a colour
   (gold: the usual one; silver) | "red", "black" (a plastic head) | "old" (a long iron key, an ornate bow) | "plastic" | "on a ring" (two
   keys on a ring) */
function key(k){
  const old = k.has("old"), plastic = k.has("plastic") || k.cn === "red" || k.cn === "black" || k.cn === "blue" || k.cn === "green";
  const M = old ? P("#8E8473", "#5F5748") : k.cn === "silver" || plastic ? C.silver : C.gold, H = plastic ? (k.cn && C[k.cn] ? C[k.cn] : C.red) : M;
  const one = (o) => {
    if (old) return solid("M30 98m-20 0a20 20 0 1 0 40 0a20 20 0 1 0 -40 0ZM30 98m-9 0a9 9 0 1 1 18 0a9 9 0 1 1 -18 0Z", M, { k: 4, rim: 1.2 }) + solid(rrd(48, 94, 92, 8, 4), M, { k: 2, rim: 0.8 }) + solid(rrd(54, 90, 6, 16, 2), M, { k: 2, rim: 0 }) +
      solid("M118 100H140V128H132V118H126V128H118Z", M, { k: 3, rim: 0.8 });
    const bow = plastic ? rrd(10, 70, 52, 56, 18) : cd(36, 98, 28);
    return solid(bow + (plastic ? "" : ""), H, { k: 5, rim: 1.4 }) + circ(plastic ? 24 : 26, 98, 7, FACE) +
      solid("M60 90H136L144 98L136 106H134L130 112L126 106L120 114L114 106L106 112L102 106H60Z", M, { k: 3, rim: 1 }) + line("M66 96H132", M.s, 1.4, 'opacity=".6"');
  };
  if (k.has("ring")) return `<g transform="translate(80 92) scale(.84) translate(-74 -112)">` + ground(84, 150, 62, 7) + `<ellipse cx="44" cy="70" rx="26" ry="22" fill="none" stroke="${C.silver.s}" stroke-width="5"/><ellipse cx="44" cy="70" rx="26" ry="22" fill="none" stroke="${C.silver.l}" stroke-width="2.4"/>` +
    `<g transform="translate(26 30) rotate(30 40 98) scale(.82)">${one()}</g>` + `<g transform="translate(18 50) rotate(70 40 98) scale(.72)">${one().replace(/#F3BC3F|#C8911F/g, m => m === "#F3BC3F" ? "#C9CFD8" : "#9AA2B0")}</g></g>`;
  return ground(84, 120, 66, 7) + rot(-14, 80, 98, one());
}

/* ================================================================ a shirt (une chemise) ================================================================
   A shirt laid flat: a collar, a button front, a pocket, long sleeves with cuffs. Against a jumper (later: no collar, ribbed), a dress,
   a T-shirt. looks: a colour (white-blue the usual one) | "checked" | "short-sleeved" */
function shirt(k){
  const B = k.cn === "white" ? P("#F8F6F1", "#B6BECB") : k.cn && C[k.cn] ? C[k.cn] : P("#BFD9EE", "#8EB4D6"), short = k.has("short", "short-sleeved");
  const body = "M48 30L36 36L40 172H120L124 36L112 30Q96 40 80 40Q64 40 48 30Z";
  const sl = short ? ["M48 30L36 36L14 76L34 88L42 64Z", "M112 30L124 36L146 76L126 88L118 64Z"] : ["M48 30L36 36L8 150L28 156L44 76Z", "M112 30L124 36L152 150L132 156L116 76Z"];
  let s = ground(80, 176, 56, 4, 0.14) + sl.map(d => solid(d, B, { k: 4, rim: 1 })).join("") + solid(body, B, { k: 6, rim: 1.4 }) +
    fill("M50 29Q80 22 110 29L80 47Z", mix(B.s, INK, 0.3)) + fill("M50 29Q80 22 110 29L108 33Q80 27 52 33Z", B.s);                                  // T4: the inside of the back of the neck, and the collar band behind it
  if (k.has("checked")) s += clipped(body + sl.join(""), [...Array(14)].map((_, i) => rect(0, i * 13, 160, 4.6, B.s, 0, 'opacity=".55"') + rect(i * 13, 0, 4.6, 190, B.s, 0, 'opacity=".55"')).join(""));
  if (!short) s += [[8, 150, 28, 156], [132, 156, 152, 150]].map(([a, b, c, d]) => line(`M${a + 1} ${b - 8}L${c} ${d - 8}`, B.s, 3)).join("");
  s += line("M80 46V170", B.s, 1.8) + [60, 84, 108, 132, 156].map(y => circ(84, y, 2.2, "#FFFFFF") + circ(84, y, 1, B.s)).join("") + fill(rrd(96, 64, 16, 18, 2), B.s, 'opacity=".45"') +
    solid("M48 30L80 46L66 58L46 40Z", P(mix(B.l, "#FFFFFF", 0.3), B.s), { k: 2, rim: 0 }) + solid("M112 30L80 46L94 58L114 40Z", P(mix(B.l, "#FFFFFF", 0.3), B.s), { k: 2, rim: 0 });
  return s;
}

/* ================================================================ trousers (un pantalon) ================================================================
   A pair of long trousers laid flat: a waistband with belt loops, a fly, two legs to the hem. Always long (shorts are another word).
   looks: a colour (blue denim the usual one) | "striped" */
function trousers(k){
  const B = k.cn && C[k.cn] ? C[k.cn] : P("#4F78A8", "#35587F"), d = "M44 16H116L132 174H92L80 64L68 174H28Z";
  let s = ground(80, 178, 58, 4, 0.14) + solid(d, B, { k: 6, rim: 1.4 }) + fill(rrd(42, 14, 76, 12, 2), B.s) + [52, 80, 108].map(x => rect(x - 2, 12, 4, 15, B.l, 1)).join("") + circ(80, 20, 2.6, C.gold.l) +
    line("M80 26V58", B.s, 1.6) + line("M80 58Q72 56 70 44", B.s, 1.6) + line("M56 30Q60 44 50 50M104 30Q100 44 110 50", B.s, 1.6) + line("M30 166H66M94 166H130", B.s, 1.6, 'opacity=".7"') + line("M74 80L68 164M86 80L92 164", B.r, 1.2, 'opacity=".6"');
  if (k.has("striped")) s += clipped(d, [...Array(12)].map((_, i) => rect(26 + i * 10, 0, 3, 190, "#FFFFFF", 0, 'opacity=".55"')).join(""));
  return s;
}

/* ================================================================ a dress (une robe) ================================================================
   A dress on a hanger: a fitted top with straps or little sleeves, a waist, a full skirt to the hem. Against a skirt (later: no top) and
   a shirt. looks: a colour (red the usual one) | "long" | "short" | "with dots" */
function dress(k){
  const B = k.cn && C[k.cn] ? C[k.cn] : C.red, long = k.has("long"), short = k.has("short"), hem = long ? 174 : short ? 136 : 160, wd = long ? 46 : short ? 42 : 52;
  const d = `M61 36Q80 54 99 36L107 40Q115 48 112 60L100 59Q96 73 95 86Q${80 + wd - 2} ${hem - 36} ${80 + wd} ${hem}Q${80 + wd * 0.45} ${hem + 6} 80 ${hem + 3}Q${80 - wd * 0.45} ${hem + 6} ${80 - wd} ${hem}Q${80 - wd + 2} ${hem - 36} 65 86Q64 73 60 59L48 60Q45 48 53 40Z`;
  const hanger = line("M80 26V15Q80 9 86 9Q92 9 91 15", C.steel.s, 2.2) + fill("M54 37Q68 25 80 25Q92 25 106 37L103 40Q90 30 80 30Q70 30 57 40Z", "#B8844A");
  const neck = fill("M63 37Q80 53 97 37Q80 44 63 37Z", mix(B.s, INK, 0.28));
  const sash = fill("M64 84Q80 90 96 84L97 92Q80 98 63 92Z", mix(B.s, INK, 0.18)) + fill("M74 87Q80 91 86 87L89 96Q80 93 71 96Z", B.r, 'opacity=".55"') + circ(80, 89, 3.2, B.r);
  const folds = clipped(d, [0, 1].map(i => line(`M${72 - i * 5} 95Q${66 - i * 10} ${hem - 28} ${60 - i * 15} ${hem + 4}`, B.s, 1.8, 'opacity=".45"')).join("") +
    line(`M88 95Q96 ${hem - 28} ${104} ${hem + 4}`, B.s, 1.8, 'opacity=".45"') + line(`M78 96Q79 ${hem - 26} 76 ${hem + 2}`, B.r, 1.6, 'opacity=".5"') +
    line(`M63 37Q80 54 97 37`, B.r, 1.5, 'opacity=".65"'));
  let s = hanger + solid(d, B, { k: 6, rim: 1.4 }) + neck + folds + sash;
  if (k.has("dots")) s += clipped(d, [...Array(36)].map((_, i) => circ(34 + (i * 29) % 94 + ((Math.floor(i / 4)) % 2) * 5, 46 + (i * 17) % (hem - 42), 2.8, "#FFFFFF", 'opacity=".9"')).join(""));
  return ground(80, hem + 8, 42, 3, 0.1) + s;
}

/* ================================================================ a chair (une chaise) ================================================================
   The chair alone, seen from its corner (the same chair as the ground of sur / sous). Against a table, an armchair (later). looks:
   "wooden" (the usual one; a colour paints it) | "kitchen" (white) | "garden" (green metal) | "office" (on wheels) | "plastic" (white,
   moulded) | "folding" (steel) */
function chair(k){
  if (k.has("office")){
    const B = k.cn && C[k.cn] ? C[k.cn] : C.black;
    return ground(80, 174, 56, 6) + line("M80 150V128", C.steel.s, 6) + [[-50, 8], [-18, 14], [24, 14], [52, 6], [10, 2]].map(([dx, dy]) => line(`M80 150L${80 + dx} ${160 + dy}`, C.steel.s, 5) + circ(80 + dx, 166 + dy, 5, C.black.s)).join("") +
      solid(rrd(46, 22, 68, 70, 16), B, { k: 5, rim: 1.4 }) + line("M60 92V108M100 92V108", C.steel.s, 5) + solid("M36 114Q34 102 50 102H112Q126 102 124 114L118 126Q80 134 42 126Z", B, { k: 4, rim: 1.2 }) +
      solid(rrd(28, 92, 14, 8, 3), B, { k: 2, rim: 0 }) + solid(rrd(118, 92, 14, 8, 3), B, { k: 2, rim: 0 });
  }
  if (k.has("plastic")){
    const B = k.cn && C[k.cn] ? C[k.cn] : P("#F6F3EC", "#C9C1B1");
    return ground(80, 176, 54, 6) + leg(64, 120, 58, 170, 7, B, 1) + leg(118, 116, 124, 164, 7, B, 1) + leg(44, 128, 36, 176, 8, B) + leg(100, 134, 106, 182, 8, B) +
      solid("M50 32Q86 20 120 36L118 110L98 130L44 124L52 104Z", B, { k: 5, rim: 1.4 }) + fill("M58 44Q86 34 110 46L108 70Q86 60 60 66Z", B.s, 'opacity=".35"') + solid(rpoly([[40, 124], [64, 104], [122, 110], [98, 132]], 6), B, { k: 3, rim: 1 });
  }
  if (k.has("folding")){
    const B = k.cn && C[k.cn] ? C[k.cn] : C.slate, ST = C.steel;
    return ground(80, 176, 50, 6) + line("M54 30L110 172M106 30L50 172", ST.s, 5) + line("M54 30L110 172M106 30L50 172", ST.l, 2) + solid(rrd(48, 24, 64, 34, 5), B, { k: 3, rim: 1 }) +
      solid(rpoly([[38, 118], [56, 102], [124, 104], [108, 122]], 3), B, { k: 3, rim: 1 }) + fill("M38 118H108V124H38Z", B.s);
  }
  const kit = k.has("kitchen"), gard = k.has("garden"), k2 = lookOf({ looks: [kit ? (k.cn || "white") : gard ? (k.cn || "green") : (k.cn || "wooden")] });
  return groundChair(k2);
}

/* ================================================================ a bag (un sac) ================================================================
   A bag standing: soft, its handles up (a box is hard and square). looks: (a handbag: brown leather the usual one; a colour) | "leather"
   | "backpack" (straps, a pocket, a zip) | "shopping" (a tote, bread and a leek showing) | "paper" (a paper carrier bag, string handles) |
   "sports" (a holdall, a stripe) */
function bag(k){
  const B = k.cn && C[k.cn] ? C[k.cn] : null;
  if (k.has("backpack")){
    const P0 = B || C.green;
    return ground(80, 172, 46, 6) + line("M58 40Q56 20 80 20Q104 20 102 40", P0.s, 6) + solid("M34 58Q34 34 80 34Q126 34 126 58V158Q126 168 116 168H44Q34 168 34 158Z", P0, { k: 6, rim: 1.4 }) +
      line("M40 70Q80 56 120 70", P0.s, 2) + solid("M48 108Q48 100 56 100H104Q112 100 112 108V150Q112 156 106 156H54Q48 156 48 150Z", P0, { k: 3, rim: 1 }) + line("M50 116H110", P0.s, 2) + rect(76, 112, 8, 4, C.steel.l, 1) +
      line("M38 76Q24 110 36 150M122 76Q136 110 124 150", P0.fs, 5);
  }
  if (k.has("paper")){
    const K = P("#D9AE74", "#B58A52");
    return ground(84, 170, 52, 6) + line("M58 62Q58 30 72 30Q86 30 86 62M74 62Q74 30 88 30Q102 30 102 62", "#8C6A44", 2.4) + fill(poly([[112, 62], [130, 54], [130, 156], [112, 166]]), K.s) + fill(poly([[34, 62], [112, 62], [112, 166], [34, 166]]), K.l) +
      fill(poly([[34, 62], [52, 54], [130, 54], [112, 62]]), mix(K.s, INK, 0.3)) + line("M34 74H112", K.s, 1.2, 'opacity=".6"');
  }
  if (k.has("shopping")){
    const T = B || P("#E9E2CF", "#C5BB9F");
    return ground(82, 170, 52, 6) + line("M34 30L66 94", "#5FA35A", 9) + line("M40 28L46 40", "#FFFFFF", 9) + solid(blob([[86, 94], [96, 54], [114, 44], [124, 52], [112, 92]]), P("#D99A4E", "#A9692C"), { k: 3, rim: 1 }) +
      line("M46 96Q48 52 80 52Q112 52 114 96", T.s, 5) + solid("M30 92H130L122 166Q122 170 116 170H44Q38 170 38 166Z", T, { k: 6, rim: 1.4 }) + line("M50 108Q80 114 110 108", T.s, 1.2, 'opacity=".5"');
  }
  if (k.has("sports")){
    const S2 = B || C.blue;
    return ground(80, 162, 66, 7) + line("M54 98Q54 66 80 66Q106 66 106 98", S2.s, 6) + solid("M14 118Q14 94 40 94H120Q146 94 146 118Q146 150 122 156H38Q14 150 14 118Z", S2, { k: 6, rim: 1.4 }) +
      line("M20 132H140", "#FFFFFF", 4) + line("M40 98Q80 92 120 98", S2.s, 2) + [44, 116].map(x => `<ellipse cx="${x}" cy="126" rx="10" ry="22" fill="${S2.s}" opacity=".35"/>`).join("");
  }
  const L = B || P("#A9693F", "#7C4A2A");
  return ground(80, 170, 56, 6) + line("M48 82Q48 32 80 32Q112 32 112 82", L.s, 7) + line("M48 82Q48 34 80 34Q112 34 112 82", L.l, 3.4) +
    solid("M28 84Q28 74 38 74H122Q132 74 132 84L140 158Q140 168 130 168H30Q20 168 20 158Z", L, { k: 6, rim: 1.4 }) + solid("M28 84Q28 74 38 74H122Q132 74 132 84L134 104Q80 118 26 104Z", L, { k: 3, rim: 1 }) +
    solid(rrd(72, 100, 16, 12, 3), C.gold, { k: 2, rim: 0 }) + line("M32 124H128", L.s, 1.4, 'opacity=".5"');
}

/* ================================================================ a tree (un arbre) ================================================================
   One tree standing on its own grass: a trunk that forks, a full crown of leaves in clumps (lit on the left). Against a bush, a flower, a
   forest (many trees, later). looks: (green, big: the usual one) | "with apples" | "pine" | "small, young" | "autumn" | "bare", "winter" */
function tree(k){
  const autumn = k.has("autumn"), bare = k.has("bare", "winter"), pine = k.has("pine"), young = k.has("young") || (k.has("small") && !k.has("green"));
  const T = P("#9B6A43", "#6E4A2E"), L = autumn ? P("#EE9A3A", "#C8682A") : P("#6DB46A", "#468C4E"), GR = C.grass;
  let s = ground(84, 170, 56, 7, 0.2) + `<ellipse cx="80" cy="168" rx="58" ry="8" fill="${GR.l}"/>`;
  if (pine){
    const PI = P("#3F8F5A", "#2A6A42");
    s += solid(rrd(74, 140, 12, 30, 2), T, { k: 2, rim: 0 }) + [[60, 146, 52], [40, 120, 44], [20, 96, 34]].reverse().map(([h, y, w]) => "").join("");
    [[150, 56], [118, 46], [88, 36], [60, 26]].forEach(([y, w], i) => { s += solid(`M80 ${y - 46}L${80 + w} ${y}Q80 ${y + 8} ${80 - w} ${y}Z`, PI, { k: 5, rim: 1.2 }); });
    return s;
  }
  if (young) return s + solid(tube([[80, 168], [80, 120], [80, 96]], [7, 5, 4]), T, { k: 2, rim: 0 }) + line("M80 132L96 116", T.l, 3) + solid(blob([[56, 100], [58, 76], [80, 62], [102, 76], [104, 100], [80, 112]]), L, { k: 6, rim: 1.4 }) +
    line("M80 168L66 172M80 168L94 172", T.s, 1.6);
  s += solid(tube([[80, 170], [80, 130], [76, 100]], [20, 15, 11]), T, { k: 3, rim: 0.8 }) + solid(tube([[79, 128], [100, 104], [110, 86]], [10, 7, 5]), T, { k: 2, rim: 0 }) + solid(tube([[78, 120], [58, 100], [50, 84]], [9, 6, 4]), T, { k: 2, rim: 0 });
  if (bare) return s + solid(tube([[76, 100], [72, 60], [64, 36]], [10, 6, 3]), T, { k: 2, rim: 0 }) + solid(tube([[74, 76], [96, 54], [104, 34]], [6, 4, 2.4]), T, { k: 2, rim: 0 }) + solid(tube([[110, 86], [126, 70], [136, 60]], [5, 3.4, 2]), T, { k: 2, rim: 0 }) +
    solid(tube([[50, 84], [36, 68], [26, 62]], [4, 3, 2]), T, { k: 2, rim: 0 }) + line("M64 36L56 24M64 36L72 22M104 34L98 22M104 34L114 26M96 54L110 50M72 60L58 50", T.s, 2) + (k.has("winter") ? fill("M22 168Q80 156 140 168Z", "#FFFFFF") : "");
  const crown = [[80, 70, 44], [46, 84, 30], [114, 84, 30], [60, 54, 28], [102, 54, 28], [80, 36, 26]];
  s += crown.map(([x, y, r]) => solid(cd(x, y, r), L, { k: r * 0.3, rim: 1.4 })).join("") + fill(blob([[30, 92], [56, 104], [80, 100], [104, 104], [130, 92], [120, 108], [80, 116], [40, 108]]), L.s, 'opacity=".45"');
  if (k.has("apples")) s += [[58, 74], [92, 60], [110, 88], [74, 96], [44, 96], [120, 70], [86, 34]].map(([x, y]) => solid(cd(x, y, 6), C.red, { k: 2, rim: 0 })).join("");
  if (autumn) s += [[32, 160], [118, 164], [100, 158], [52, 166]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.4" fill="${L.l}"/>`).join("");
  return s;
}

/* ================================================================ a bicycle (un vélo) ================================================================
   From the side, facing right: two big thin wheels with spokes, a diamond frame, pedals and a chain, a saddle, handlebars. Against a
   motorbike (fat tyres, an engine, no pedals). looks: a colour (red the usual one) | "child's" (small, stabilisers) | "racing" (drop bars,
   thin) | "old" (black, upright) | "with a basket" */
function bicycle(k){
  const B = k.has("old") ? C.black : k.cn && C[k.cn] ? C[k.cn] : C.red, TY = "#2E3442", R = 30, w1 = [38, 136], w2 = [122, 136], bb = [76, 138], seat = [66, 82], head = [112, 86];
  const wheel = ([x, y]) => `<circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="${TY}" stroke-width="6"/><circle cx="${x}" cy="${y}" r="${R - 4}" fill="none" stroke="${C.silver.l}" stroke-width="1.8"/>` +
    [...Array(12)].map((_, i) => line(`M${x} ${y}L${r1(x + (R - 4) * Math.cos(i * 30 * RAD))} ${r1(y + (R - 4) * Math.sin(i * 30 * RAD))}`, C.silver.s, 0.8)).join("") + circ(x, y, 3.4, C.silver.s);
  let s = ground(80, 170, 70, 5, 0.2) + wheel(w1) + wheel(w2) +
    line(`M${w1[0]} ${w1[1]}L${bb[0]} ${bb[1]}L${seat[0]} ${seat[1] + 8}Z`, B.s, 5) + line(`M${bb[0]} ${bb[1]}L${head[0] - 2} ${head[1] + 10}L${seat[0] + 2} ${seat[1] + 12}`, B.l, 6) + line(`M${w1[0]} ${w1[1]}L${seat[0]} ${seat[1] + 8}`, B.l, 4.4) +
    line(`M${head[0]} ${head[1]}L${w2[0]} ${w2[1]}`, B.l, 5) + line(`M${seat[0]} ${seat[1] + 8}L${seat[0] - 2} ${seat[1]}`, C.silver.s, 3) +
    fill("M52 80Q66 74 80 80Q76 85 66 85Q54 85 52 80Z", "#2E3442") + circ(bb[0], bb[1], 7, "none").replace('fill="none"', 'fill="none" stroke="#5A6274" stroke-width="2"') + line(`M${bb[0]} ${bb[1] - 7}L${w1[0]} ${w1[1] - 3}M${bb[0]} ${bb[1] + 7}L${w1[0]} ${w1[1] + 3}`, "#5A6274", 1.4) +
    line(`M${bb[0]} ${bb[1]}L${bb[0] + 10} ${bb[1] + 14}`, C.silver.s, 3) + rect(bb[0] + 4, bb[1] + 13, 13, 4, "#2E3442", 1.5);
  s += k.has("racing") ? line(`M${head[0]} ${head[1]}L${head[0] - 2} ${head[1] - 6}H${head[0] + 10}Q${head[0] + 16} ${head[1] - 4} ${head[0] + 12} ${head[1] + 6}`, "#2E3442", 3.4)
    : line(`M${head[0]} ${head[1]}L${head[0] - 4} ${head[1] - 14}M${head[0] - 12} ${head[1] - 14}H${head[0] + 2}`, "#2E3442", 3.6);
  if (k.has("basket")) s += solid(rrd(head[0] + 2, head[1] - 10, 30, 22, 3), P("#C9965C", "#9C6B37"), { k: 2, rim: 0 }) + [6, 12, 18, 24].map(x => line(`M${head[0] + 2 + x} ${head[1] - 10}V${head[1] + 12}`, "#9C6B37", 1)).join("");
  if (k.has("child's", "child")) s = `<g transform="translate(80 170) scale(0.7) translate(-80 -170)">${s}${line("M38 136L30 160M30 160H24", C.silver.s, 2.4)}${circ(24, 160, 6, TY)}</g>`;
  return s;
}

/* ================================================================ a motorbike (une moto) ================================================================
   From the side, facing right: two fat tyres, an engine and an exhaust between them, a fuel tank, a seat, handlebars, a round lamp. No
   pedals and no thin frame (a bicycle). looks: a colour (red the usual one: the tank and mudguards) | "old" (black, cream tank) | "police"
   (white, blue lamp) */
function motorbike(k){
  const pol = k.has("police"), old = k.has("old"), B = pol ? C.white : old ? P("#F2E2BE", "#CDB58A") : k.cn && C[k.cn] ? C[k.cn] : C.red, TY = "#2E3442", ST = C.steel;
  const wheel = (x, y) => circ(x, y, 26, TY) + circ(x, y, 15, ST.s) + circ(x, y, 12, ST.l) + circ(x, y, 4, ST.s) + line(`M${x - 18} ${y - 18}A26 26 0 0 1 ${x + 8} ${y - 25}`, "#5A6274", 2);
  return ground(80, 170, 72, 6, 0.22) + wheel(34, 140) + wheel(126, 140) +
    solid("M14 128Q20 108 40 106L58 112L54 120Q36 116 26 130Z", B, { k: 3, rim: 1 }) + solid("M108 112Q130 104 146 122L140 128Q128 116 112 120Z", B, { k: 3, rim: 1 }) +
    solid(rrd(56, 112, 40, 30, 6), P("#5A6274", "#3A4254"), { k: 3, rim: 0 }) + [118, 126, 134].map(y => line(`M60 ${y}H92`, "#8D97AB", 2)).join("") +
    line("M60 144Q40 150 16 146", ST.s, 6) + line("M60 143Q40 149 16 145", ST.l, 3) + line("M34 140L66 110M126 140L112 84", "#5A6274", 5) +
    solid("M66 100Q70 84 92 84Q110 84 112 98L102 110H70Z", B, { k: 4, rim: 1.4 }) + (old ? fill("M80 92H100", "none") : line("M74 100Q86 92 104 96", "#FFFFFF", 3, 'opacity=".6"')) +
    solid("M26 104Q30 96 44 96H70V106H30Z", P("#3A4254", "#272D3C"), { k: 2, rim: 0 }) + line("M112 84L104 70M98 70H110", TY, 4) + solid(cd(122, 92, 7), ST, { k: 2, rim: 0 }) + circ(123, 92, 4.4, "#FFF1B8") +
    (pol ? solid(rrd(100, 58, 10, 8, 2), C.blue, { k: 1, rim: 0 }) + rect(30, 114, 22, 5, C.blue.l, 1) : "");
}

/* ================================================================ a plane (un avion) ================================================================
   An airliner in the sky, climbing to the right: a long white body, a row of windows, swept wings, a tail fin, engines. Against a bird
   (wings that beat, no windows) and a rocket. looks: a colour (the tail and the stripe: blue the usual one) | "old" (a biplane with a
   propeller) | "toy" */
function plane(k){
  const B = k.cn && C[k.cn] ? C[k.cn] : C.blue, W = P("#FBF8F0", "#D3CCBD");
  if (k.has("old")){
    const Y = k.cn && C[k.cn] ? C[k.cn] : C.red;
    return rot(-8, 80, 100, solid(rrd(20, 104, 26, 12, 4), Y, { k: 2, rim: 0 }) + fill("M22 104L14 88L28 88L36 104Z", Y.s) + solid("M24 98Q22 92 32 92H124Q140 94 140 104Q140 114 124 116H32Q22 116 24 108Z", Y, { k: 4, rim: 1.4 }) +
      solid(rrd(54, 80, 54, 8, 3), Y, { k: 2, rim: 0 }) + solid(rrd(50, 120, 60, 8, 3), Y, { k: 2, rim: 0 }) + line("M62 88V120M98 88V120M62 88L98 120", "#5A6274", 1.6) +
      fill("M78 92Q82 84 92 86L94 96H78Z", "#2E3442") + rect(140, 98, 5, 12, "#5A6274", 2) + `<ellipse cx="146" cy="104" rx="3" ry="22" fill="#5A6274" opacity=".7"/>` + line("M60 128L56 142M100 128L104 142", "#5A6274", 2) + circ(56, 144, 5, "#2E3442") + circ(104, 144, 5, "#2E3442"));
  }
  /* T4: an airliner seen a little from below and in front, climbing: a full round body, the near wing sweeping toward us with its engine,
     the far wing behind, a tall coloured fin (it was a thin diagonal at 80 px) */
  const body = "M8 102Q8 84 32 82H122Q146 82 156 98Q148 116 122 118H32Q8 118 8 102Z", GW = P(mix(W.l, W.s, 0.25), W.s);
  let s = cloud(40, 54, 0.8) + cloud(122, 152, 0.75);
  s += rot(-10, 80, 100, `<g transform="translate(80 104) scale(0.86) translate(-80 -100)">` + fill("M78 86L100 86L70 44L58 44Z", GW.s) + fill(rrd(62, 52, 14, 8, 4), W.s) +            // the far wing and its engine
    solid("M30 84L12 40H32L58 84Z", B, { k: 3, rim: 1 }) + fill("M26 88L12 74H24L40 88Z", GW.s) + solid(body, W, { k: 6, rim: 1.5 }) +
    clipped(body, rect(0, 104, 160, 5, B.l) + fill("M0 112H160V120H0Z", W.s, 'opacity=".5"')) + [...Array(12)].map((_, i) => rect(42 + i * 7.4, 92, 4, 5.4, "#3A4D6E", 2)).join("") + fill("M138 90Q148 91 151 97H138Z", "#3A4D6E") +
    solid("M62 108L100 108L54 160L38 160Z", GW, { k: 3, rim: 1 }) + solid(rrd(46, 120, 30, 13, 6.5), P("#C9CFD8", "#9AA2B0"), { k: 3, rim: 0 }) + `<ellipse cx="75" cy="126.5" rx="3" ry="6" fill="#4C5366"/>` +
    solid("M22 104L4 116H18L40 106Z", GW, { k: 2, rim: 0 }) + `</g>`);
  return k.has("toy") ? `<g transform="translate(80 100) scale(.75) translate(-80 -100)">${s}</g>` + ground(80, 168, 40, 5) : s;
}

/* ================================================================ a window (une fenêtre) ================================================================
   A window ALONE in a piece of wall, as large as the card: its frame and panes, its sill (a door goes down to the ground; a house is the
   whole building). looks: "closed" (the usual one: two casements, French style) | "open" (the casements turned in, the curtain moving) |
   "with curtains" | "round" (a porthole window) | "shutters" (blue shutters open beside it) | "big", "shop", "wide" (a wide picture window) */
function windowPic(k){
  const WL = C.cream, FR = P("#FFFFFF", "#D9D3C4"), GL = C.glass, SKY = "#A8D4EC", wide = k.has("wide", "shop") || (k.has("big") && !k.has("round"));
  const x0 = wide ? 12 : 38, x1 = wide ? 148 : 122, y0 = wide ? 52 : 26, y1 = wide ? 132 : 148, mid = (x0 + x1) / 2;
  let s = solid(rrd(4, 10, 152, 166, 8), WL, { k: 4, rim: 0 }).replace(/<path d="[^"]*" fill="[^"]*"\/>/, m => m);
  if (k.has("round")) return s + solid(cd(80, 92, 52), FR, { k: 5, rim: 1.4 }) + circ(80, 92, 42, SKY) + fill("M44 82Q50 60 70 54Q56 70 54 92Z", "#FFFFFF", 'opacity=".6"') + line("M38 92H122M80 50V134", FR.l, 4) + solid(rrd(46, 148, 68, 8, 2), C.stone, { k: 2, rim: 0 });
  if (k.has("shutters")) s += [[x0 - 34, x0 - 2], [x1 + 2, x1 + 34]].map(([a, b]) => solid(rrd(a, y0 - 2, b - a, y1 - y0 + 4, 2), C.blue, { k: 2, rim: 0 }) + [...Array(9)].map((_, i) => line(`M${a + 4} ${y0 + 8 + i * 13}H${b - 4}`, C.blue.s, 2)).join("")).join("");
  s += solid(rrd(x0 - 6, y0 - 6, x1 - x0 + 12, y1 - y0 + 12, 2), FR, { k: 3, rim: 1 }) + rect(x0, y0, x1 - x0, y1 - y0, SKY, 1) +
    fill(`M${x0} ${y1}L${x0} ${y0 + (y1 - y0) * 0.6}Q${x0 + 30} ${y0 + (y1 - y0) * 0.4} ${x1} ${y0 + (y1 - y0) * 0.72}V${y1}Z`, "#BFE3C4") + fill(`M${x0 + 8} ${y0 + 14}L${x0 + 26} ${y0}H${x0 + 40}L${x0 + 8} ${y0 + 40}Z`, "#FFFFFF", 'opacity=".45"');
  if (k.has("open")) s += fill(`M${x0} ${y0}L${x0 + 18} ${y0 + 8}V${y1 - 6}L${x0} ${y1}Z`, FR.s) + fill(`M${x1} ${y0}L${x1 - 18} ${y0 + 8}V${y1 - 6}L${x1} ${y1}Z`, FR.s) + rect(x0 + 2, y0 + 10, 12, y1 - y0 - 20, GL.l, 0, 'opacity=".7"') + rect(x1 - 14, y0 + 10, 12, y1 - y0 - 20, GL.l, 0, 'opacity=".7"');
  else s += line(`M${mid} ${y0}V${y1}`, FR.l, 5) + (wide ? "" : line(`M${x0} ${(y0 + y1) / 2 - 10}H${x1}M${x0} ${y0 + (y1 - y0) * 0.75}H${x1}`, FR.l, 3.4)) + circ(mid + 4, (y0 + y1) / 2, 2, C.gold.l);
  if (k.has("curtains")) s += [[x0 - 4, 1], [x1 + 4, -1]].map(([x, sg]) => solid(`M${x} ${y0 - 8}H${x + sg * 26}Q${x + sg * 14} ${(y0 + y1) / 2} ${x + sg * 22} ${y1 + 8}H${x}Z`, C.red, { k: 3, rim: 1 })).join("") + rect(x0 - 12, y0 - 12, x1 - x0 + 24, 4, C.brown.l, 2);
  return s + solid(rrd(x0 - 12, y1 + 6, x1 - x0 + 24, 9, 2), C.stone, { k: 2, rim: 1 });
}

/* ================================================================ the places (le parc, la plage, le jardin, la gare, la cuisine) ================================================================
   Each place on its own island of ground, no frame (as the house stands on its grass): what makes it that place, close and whole.
   The same looks as the present scenes; with no looks, the usual one. */
const island = (fillC, edge, y, rx, ry) => `<ellipse cx="80" cy="${y + 4}" rx="${rx}" ry="${ry}" fill="${edge}"/><ellipse cx="80" cy="${y}" rx="${rx}" ry="${ry}" fill="${fillC}"/>`;
const roundTree = (x, y, r, L, T) => solid(tube([[x, y], [x, y - r * 0.9]], [r * 0.32, r * 0.24]), T || P("#9B6A43", "#6E4A2E"), { k: 2, rim: 0 }) +
  [[0, -r * 1.3, r * 0.82], [-r * 0.5, -r, r * 0.6], [r * 0.5, -r, r * 0.6], [0, -r * 1.8, r * 0.55]].map(([dx, dy, rr]) => solid(cd(x + dx, y + dy, rr), L || P("#6DB46A", "#468C4E"), { k: rr * 0.3, rim: 1.2 })).join("");
const bench = (x, y, w, B) => { B = B || C.green; return line(`M${x} ${y}V${y + 12}M${x + w} ${y}V${y + 12}`, "#3A4254", 2.4) + fill(rrd(x - 2, y - 2, w + 4, 4.4, 1.5), B.l) + fill(rrd(x - 2, y - 12, w + 4, 4, 1.5), B.l) + fill(rrd(x - 2, y - 6.6, w + 4, 3.4, 1.5), B.s) + line(`M${x + 1} ${y - 12}V${y}M${x + w - 1} ${y - 12}V${y}`, B.s, 2); };
/* T4: each outdoor place stands in its own patch of sky (a round-topped window of air, no frame, no outline) on a ground that spills out
   of it at the foot: the whole card is the place, read at once at 80 px; the sky says "outside", the ground says which place. */
const skyArch = (cols, top) => { const g = uid(), t = top == null ? 12 : top, d = `M12 176V${t + 68}A68 68 0 0 1 148 ${t + 68}V176Z`;
  return { d, s: `<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cols[0]}"/><stop offset="1" stop-color="${cols[1]}"/></linearGradient>` + fill(d, `url(#${g})`) }; };
const cloud = (x, y, s) => fill(blob([[x - 18 * s, y + 5 * s], [x - 14 * s, y - 3 * s], [x - 5 * s, y - 6 * s], [x + 3 * s, y - 11 * s], [x + 13 * s, y - 6 * s], [x + 19 * s, y + 1 * s], [x + 16 * s, y + 6 * s]]), "#FFFFFF", 'opacity=".92"');
const lawn = (top, G, x0, x1) => { x0 = x0 == null ? 4 : x0; x1 = x1 == null ? 156 : x1;
  const d = b => `M12 ${top + 7}Q80 ${top - 6} 148 ${top + 7}Q${x1} ${top + 12} ${x1} ${top + 30}V${b - 12}Q${x1} ${b} ${x1 - 14} ${b}H${x0 + 14}Q${x0} ${b} ${x0} ${b - 12}V${top + 30}Q${x0} ${top + 12} 12 ${top + 7}Z`;
  return fill(d(182), G.s) + fill(d(177), G.l); };
const treeLine = (y, L, xs) => xs.map(([x, r]) => circ(x, y - r * 0.5, r, L.l)).join("") + rect(8, y - 2, 144, 6, L.l);
const lampPost = (x, y, h) => line(`M${x} ${y}V${y - h}`, "#3A4254", 2.6) + line(`M${x - 3} ${y}H${x + 3}`, "#3A4254", 3) + fill(`M${x - 5} ${y - h - 2}H${x + 5}L${x + 3.4} ${y - h - 11}H${x - 3.4}Z`, "#3A4254") + rect(x - 3, y - h - 9, 6, 6, "#FFE9A6", 1) + fill(`M${x - 6} ${y - h - 11}H${x + 6}L${x} ${y - h - 16}Z`, "#3A4254");
function park(k){
  const autumn = k.has("autumn"), L = autumn ? P("#EE9A3A", "#C8682A") : P("#6DB46A", "#468C4E"), A = skyArch(autumn ? ["#BFD6E6", "#F1F0E4"] : ["#A6D8F0", "#E6F5FB"]);
  let s = ground(80, 176, 78, 7, 0.14) + A.s + clipped(A.d, cloud(46, 44, 1) + cloud(116, 30, 0.75) + treeLine(112, far(L, 0.5), [[20, 12], [36, 15], [54, 11], [70, 14], [92, 12], [110, 15], [128, 12], [144, 14]]));
  s += lawn(108, C.grass) + fill("M54 180C62 162 104 154 99 140C96 130 82 124 83 113L88 113C89 123 113 129 115 141C119 158 94 166 106 180Z", C.paving.l) +
    fill("M54 180C62 162 104 154 99 140C96 130 82 124 83 113L85 113C86 124 104 132 105 142C107 158 74 166 70 180Z", C.paving.s, 'opacity=".45"');
  if (k.has("pond")) s += `<ellipse cx="124" cy="132" rx="26" ry="8" fill="#7FBEDF"/><ellipse cx="124" cy="130.5" rx="22.5" ry="6" fill="#A8D4EC"/>` + solid(blob([[118, 127], [125, 125], [129, 128], [122, 131]]), C.white, { k: 1, rim: 0 }) + fill("M129 127l4 -1l-3 2Z", C.orange.l);
  s += roundTree(60, 116, 13, far(L, 0.25)) + roundTree(120, 118, 16, far(L, 0.2));
  if (k.has("playground")) s += line("M110 168L122 132H130L142 168", C.red.l, 3.4) + line("M124 134L150 168", C.yellow.l, 4.4) + line("M104 132H134", C.blue.l, 3.4);
  else s += bench(112, 160, 32, C.green) + (k.has("benches") ? bench(16, 150, 26, C.green) : "");
  s += lampPost(78, 172, 50) + roundTree(28, 168, 30, L) + (k.has("playground") ? "" : roundTree(140, 140, 18, L));
  if (k.has("flowers") || !k.has("trees", "pond", "playground")) s += [[64, 172, C.red], [72, 176, C.yellow], [110, 176, C.pink], [118, 172, C.red], [126, 177, C.purple], [58, 177, C.purple]].map(([x, y, c]) => circ(x, y, 3.4, c.l) + circ(x, y, 1.3, C.yellow.l)).join("");
  if (autumn) s += [[48, 172], [92, 176], [128, 150], [64, 150], [140, 170]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4.4" ry="2.2" fill="${L.l}"/>`).join("");
  return s;
}
function beach(k){
  const sunset = k.has("sunset"), SEA = sunset ? P("#4A7FB5", "#2F5F92") : P("#4FA9DA", "#2F86BD"), SAND = P("#F3DCA6", "#D9BC7C"), H = 94;
  const A = skyArch(sunset ? ["#F2A65A", "#F9DDA8"] : ["#8FD0F0", "#DDF2FB"]);
  let sky = sunset ? circ(80, H, 24, "#FFE7A3") + circ(80, H, 17, "#FFF4D0") : circ(122, 40, 12, "#FFE38A") + circ(122, 40, 16, "#FFE38A", 'opacity=".35"') + cloud(42, 44, 0.9);
  sky += rect(0, H, 160, 60, SEA.l) + rect(0, H, 160, 3, SEA.s) + line("M10 106Q26 102 42 106T74 106T106 106T138 106T170 106", "#FFFFFF", 1.8, 'opacity=".75"') + line("M0 116Q16 112 32 116T64 116T96 116T128 116T160 116", "#FFFFFF", 1.6, 'opacity=".6"');
  if (sunset) sky += [0, 1, 2].map(i => rect(80 - 16 + i * 4, H + 6 + i * 8, 32 - i * 8, 2.6, "#FFD98A", 1.3)).join("");
  if (k.has("boats") || !k.has("palm", "rocks", "parasol")) sky += fill(`M108 ${H - 1}L116 ${H - 20}V${H - 1}Z`, "#FFFFFF") + fill(`M117 ${H - 18}L124 ${H - 2}H117Z`, "#F3EEE3") + fill(`M104 ${H}H126L122 ${H + 4}H108Z`, C.red.l);
  let s = ground(80, 178, 78, 6, 0.12) + A.s + clipped(A.d, sky);
  const sd = b => `M12 129Q40 120 80 124Q120 120 148 126Q156 132 156 146V${b - 12}Q156 ${b} 142 ${b}H18Q4 ${b} 4 ${b - 12}V146Q4 134 12 129Z`;
  s += fill(sd(182), SAND.s) + fill(sd(177), SAND.l) + line("M6 130Q40 119 80 123Q120 119 154 127", "#FFFFFF", 3.4, 'opacity=".9"') + line("M10 136Q44 127 80 130Q118 126 150 133", SEA.l, 1.4, 'opacity=".35"');
  if (k.has("palm")) s += solid(tube([[28, 172], [22, 120], [32, 72]], [8, 7, 5]), P("#B88A5A", "#8A6340"), { k: 2, rim: 0 }) + [[-30, 12], [-12, -18], [18, -16], [34, 10], [2, 22]].map(([dx, dy]) => solid(blob([[32, 72], [32 + dx * 0.5, 72 + dy * 0.5 - 7], [32 + dx * 1.15, 72 + dy * 1.15], [32 + dx * 0.5, 72 + dy * 0.5 + 2]]), P("#4FA35A", "#357A42"), { k: 2, rim: 0 })).join("");
  if (k.has("rocks")) s += solid(blob([[104, 160], [112, 138], [130, 132], [146, 146], [140, 162]]), C.stone, { k: 4, rim: 1 }) + solid(blob([[132, 170], [138, 156], [152, 156], [154, 170]]), C.stone, { k: 3, rim: 1 });
  if (!k.has("palm", "rocks") || k.has("parasol")){
    const cn = "M36 82Q56 44 100 50Q130 58 136 90Q118 78 100 80Q84 70 68 76Q50 72 36 82Z";
    s += line("M72 172L94 62", "#5A6274", 2.8) + solid(cn, C.red, { k: 3, rim: 1 }) + clipped(cn, fill("M80 40L58 82H72L94 46ZM112 48L102 84H116L130 62Z", "#FFFFFF")) + circ(95.5, 52, 2.6, "#5A6274") +
      ground(66, 170, 30, 5, 0.18) + rot(-8, 54, 164, solid(rrd(30, 156, 50, 16, 2), C.blue, { k: 2, rim: 0 }) + line("M34 162H76M34 167H76", "#FFFFFF", 2.2));
  }
  s += solid(cd(128, 166, 9), C.white, { k: 2.5, rim: 0 }) + clipped(cd(128, 166, 9), fill("M128 166L120 156H134ZM128 166L138 168L132 178Z", C.red.l) + fill("M128 166L118 170L122 178Z", C.blue.l)) + circ(128, 166, 2, "#FFFFFF");
  return s + solid("M100 176L102 162H114L116 176Z", C.yellow, { k: 1.5, rim: 0 }) + line("M102 162Q108 152 114 162", C.yellow.s, 1.4);
}
function garden(k){
  const A = skyArch(["#A6D8F0", "#E6F5FB"]), W = C.cream, R = C.tile;
  let back = cloud(118, 36, 0.8) + solid("M6 120V58L44 30L82 58V120Z", W, { k: 4, rim: 1 }) + fill("M0 62L44 24L88 62L84 66L44 32L4 66Z", R.l) + fill("M44 24L88 62L84 66L44 32Z", R.s) +
    rect(24, 66, 20, 24, "#FFFFFF", 2) + rect(26, 68, 16, 20, "#8FB8D4", 1) + line("M34 68V88M26 78H42", "#FFFFFF", 1.6) + rect(20, 64, 4, 28, C.green.l, 1) + rect(44, 64, 4, 28, C.green.s, 1) + rect(22, 90, 24, 3, "#E6DCC6");
  let s = ground(80, 178, 78, 6, 0.14) + A.s + clipped(A.d, back);
  s += lawn(112, C.grass);
  if (k.has("fence") || !k.has("bench", "lawn")) { for (let x = 10; x <= 150; x += 11) s += fill(`M${x - 4.4} 136V100L${x} 93L${x + 4.4} 100V136Z`, "#FFFFFF") + fill(`M${x + 1.4} 136V98L${x + 4.4} 100V136Z`, "#DDD5C3");
    s += rect(6, 106, 148, 5, "#F3EEE3") + rect(6, 124, 148, 5, "#F3EEE3") + rect(6, 109, 148, 2, "#DDD5C3", 0, 'opacity=".7"') + rect(6, 127, 148, 2, "#DDD5C3", 0, 'opacity=".7"'); }
  if (k.has("tree") || !k.has("flowers", "roses")) s += roundTree(132, 150, 24);
  const fl = k.has("roses") ? [C.red, C.pink, C.red] : [C.red, C.yellow, C.purple, C.pink, C.orange];
  s += `<ellipse cx="56" cy="160" rx="48" ry="12" fill="#8C6A44"/><ellipse cx="56" cy="158" rx="46" ry="10" fill="#A77E52"/>`;
  for (let row = 0; row < 2; row++) for (let i = 0; i < 9 - row; i++){ const x = 18 + i * 9.6 + row * 4.8, y = 150 - row * 14 - (i % 2) * 5, c = fl[(i + row * 2) % fl.length];
    s += line(`M${x} ${y + 5}V${158 - row * 2}`, "#468C4E", 2) + fill(`M${x} ${y + 12}q-6 -2 -7 -7q6 0 7 5Z`, C.leaf.l) + solid(cd(x, y, row ? 6 : 7), c, { k: 2, rim: 0 }) + circ(x, y, 2.4, C.yellow.l); }
  if (k.has("bench")) s += bench(102, 168, 30, C.blue);
  else s += solid("M104 170H122L120 180H106Z", C.green, { k: 1.5, rim: 0 }) + line("M122 172L134 165", C.green.s, 2.2) + line("M106 170Q113 159 120 170", C.green.s, 1.8);          // a watering can
  return s;
}
function station(k){
  const B = k.cn && C[k.cn] ? C[k.cn] : k.has("brick") ? C.brick : C.cream, R = C.slate;
  const A = skyArch(["#A6D8F0", "#E6F5FB"], 8);
  let s = ground(80, 178, 78, 6, 0.14) + A.s + clipped(A.d, cloud(28, 40, 0.7) + cloud(134, 30, 0.6)) + solid("M14 108V54H146V108Z", B, { k: 4, rim: 1.2 }) + fill("M8 58L80 30L152 58Z", R.l) + fill("M80 30L152 58H120Z", R.s) +
    [30, 58, 102, 130].map(x => fill(`M${x - 9} 104V74Q${x - 9} 66 ${x} 66Q${x + 9} 66 ${x + 9} 74V104Z`, "#5D6E8C")).join("") + fill("M70 108V70Q70 60 80 60Q90 60 90 70V108Z", mix(B.s, INK, 0.3)) +
    solid(cd(80, 44, 11), C.white, { k: 2, rim: 0 }) + `<circle cx="80" cy="44" r="11" fill="none" stroke="#3A4254" stroke-width="2"/>` + line("M80 44V37M80 44L85 47", "#2A2E3A", 1.8) +
    rect(4, 108, 152, 10, C.paving.l) + rect(4, 116, 152, 3, "#F3C64B") + rect(4, 119, 152, 4, C.paving.s);
  s += rect(0, 150, 160, 6, "#A98C69", 0, 'opacity=".7"') + line("M0 152H160M0 158H160", "#7F8796", 2);
  if (!k.has("old") || k.has("train")){
    const T = C.silver, body = "M6 150V122Q6 112 18 112H128Q148 112 154 128L156 150Z";
    s += solid(body, T, { k: 5, rim: 1.4 }) + clipped(body, rect(0, 136, 160, 4, C.blue.l)) + [14, 32, 50, 68, 86, 104].map(x => rect(x, 118, 13, 12, "#3A4D6E", 2)).join("") + fill("M124 118H138Q146 120 148 130H124Z", "#3A4D6E") +
      [24, 46, 104, 126].map(x => circ(x, 152, 5, "#2E3442")).join("");
  }
  s += fill(rrd(4, 159, 152, 20, 4), C.paving.s) + fill(rrd(4, 159, 152, 16, 4), C.paving.l) + rect(4, 159, 152, 3.4, "#F3C64B") + [24, 64, 104, 144].map(x => rect(x - 12, 168, 24, 1.2, C.paving.s, 0, 'opacity=".6"')).join("");
  return s;
}
function kitchen(k){
  const B = k.has("wooden") ? C.wood : k.cn && C[k.cn] ? C[k.cn] : P("#9CC7B4", "#6FA08B"), TOP = P("#F3EEE3", "#CFC6B4"), ST = C.steel;
  let s = ground(80, 172, 76, 6, 0.16) + fill(rrd(6, 20, 148, 92, 4), "#F7F1E4") + [...Array(7)].map((_, i) => line(`M6 ${84 + i * 4}H154`, "#E6DCC6", 0.8)).join("") +
    [8, 44, 116].map(x => solid(rrd(x, 22, 34, 40, 3), B, { k: 3, rim: 1 }) + rect(x + (x < 80 ? 26 : 4), 48, 3, 8, ST.s, 1.5)).join("") +
    fill(rrd(79, 20, 36, 46, 2), "#FFFFFF") + fill(rrd(82, 23, 30, 40, 1), "#BFE3F6") + fill("M82 50Q92 44 100 48Q106 44 112 47V63H82Z", "#A8D49A") + rect(96, 23, 2.4, 40, "#FFFFFF") + rect(82, 41, 30, 2.4, "#FFFFFF") + rect(77, 64, 40, 4, "#E8E0D0", 1.5);      // T5: a window between the cupboards
  s = fill("M2 150H158V176Q158 180 154 180H6Q2 180 2 176Z", "#D9CBB0") + [14, 38, 62, 86, 110, 134].map((x, i) => fill(poly([[x, 166], [x + 24, 166], [x + 30, 180], [x + 4, 180]]), i % 2 ? "#E8DCC4" : "#CDBD9F")).join("") + s;      // T5: the floor, tiled
  s += solid(rrd(4, 110, 96, 58, 3), B, { k: 4, rim: 1 }) + [28, 76].map(x => rect(x - 12, 126, 24, 3, ST.s, 1.5)).join("") + line("M52 114V166", B.s, 1.6) + fill(rrd(2, 104, 100, 8, 2), TOP.l) +
    fill(rrd(18, 104, 36, 5, 2), "#AFC4D6") + line("M36 104V88Q36 82 44 82H48", ST.s, 3.6) + line("M36 104V88Q36 82 44 82H48", ST.l, 1.4);
  s += solid(rrd(102, 104, 54, 64, 3), C.white, { k: 4, rim: 1 }) + fill(rrd(108, 128, 42, 32, 3), "#2E3442") + rect(108, 116, 42, 5, ST.s, 2) + [114, 126, 138].map(x => circ(x, 110, 2.4, "#2E3442")).join("") +
    solid("M108 104V92Q108 88 114 88H134Q140 88 140 92V104Z", C.red, { k: 3, rim: 1 }) + line("M140 94H152", "#2E3442", 3) + [116, 124, 132].map((x, i) => line(`M${x} 84q-5 -7 0 -14t0 -14`, "#A9B0C0", 2.2, `opacity="${i === 1 ? 0.75 : 0.5}"`)).join("");
  return s;
}

/* ================================================================ T5: cake, pizza, banana, apple, pen, letter, metro, flag, weather ================================================================
   (the last of people.js's own drawings of things; references refs/things/T5) */
/* un gâteau: a round layer cake on a white cake plate, seen a little from above: the cream icing on top, its drips over the side, the side in
   the sponge's colour. looks: (with strawberries: the usual one) | "chocolate" | "with candles" | "a slice" (a wedge on a small plate: its
   layers) | "round" | a colour (the icing) */
function cake(k){
  const choc = k.has("chocolate"), I = k.cn && C[k.cn] ? C[k.cn] : choc ? P("#7A4A2E", "#55301C") : P("#FBF3E4", "#E3D3B6"), SP = choc ? P("#8E5A38", "#6A3F24") : P("#F1C77A", "#D6A456"),
    JAM = P("#E0505A", "#B23440"), PL = C.white, SB = P("#E2403F", "#B32A2D");
  const berry = (x, y, s) => solid(blob([[x - 6 * s, y - 3 * s], [x, y - 6 * s], [x + 6 * s, y - 3 * s], [x + 3 * s, y + 6 * s], [x - 3 * s, y + 6 * s]]), SB, { k: 1.6 * s, rim: 0.8 }) +
    fill(poly([[x - 5 * s, y - 4 * s], [x, y - 8.5 * s], [x + 5 * s, y - 4 * s], [x, y - 5.5 * s]]), "#4F9A4C") + [[-2, 0], [2, 1], [0, 3.4]].map(([dx, dy]) => circ(x + dx * s, y + dy * s, 0.6 * s, "#F7D36A")).join("");
  if (k.has("slice")){
    /* a wedge on its plate: the top (icing), the cut face toward us (sponge, cream, jam, sponge), the curved back */
    let s = ground(84, 160, 62, 8) + `<ellipse cx="80" cy="150" rx="66" ry="17" fill="${PL.s}"/><ellipse cx="80" cy="147" rx="66" ry="17" fill="${PL.l}"/><ellipse cx="80" cy="147" rx="46" ry="11" fill="${mix(PL.l, PL.s, 0.35)}"/>`;
    const A = [24, 102], B2 = [100, 62], T0 = [140, 104], h = 46, dn = p => [p[0], p[1] + h];
    s += fill(poly([B2, T0, dn(T0), dn(B2)]), mix(SP.s, INK, 0.1));                                                          // the back, in shade
    s += fill(poly([A, T0, dn(T0), dn(A)]), SP.l);                                                                           // the cut face
    const band = (t0, t1, c) => fill(poly([[A[0], A[1] + h * t0], [T0[0], T0[1] + h * t0], [T0[0], T0[1] + h * t1], [A[0], A[1] + h * t1]]), c);
    s += band(0.38, 0.5, "#FFF6E6") + band(0.5, 0.58, JAM.l) + band(0, 0.1, I.s) + line(`M${A[0]} ${A[1] + h}L${T0[0]} ${T0[1] + h}`, SP.s, 1.4, 'opacity=".5"');
    s += fill(poly([A, B2, T0]), I.l) + line(`M${A[0] + 1} ${A[1]}L${B2[0]} ${B2[1] + 0.6}`, I.r, 1.4);                    // the top
    return s + (choc ? fill(cd(88, 88, 5), "#F3E7D3") : berry(90, 86, 1.5));
  }
  const cx = 80, top = 78, rx = 58, ry = 18, h = 50, side = `M${cx - rx} ${top}V${top + h}A${rx} ${ry} 0 0 0 ${cx + rx} ${top + h}V${top}Z`;
  let s = ground(84, 162, 76, 9) + `<ellipse cx="80" cy="${top + h + 10}" rx="${rx + 14}" ry="${ry + 5}" fill="${PL.s}"/><ellipse cx="80" cy="${top + h + 6}" rx="${rx + 14}" ry="${ry + 5}" fill="${PL.l}"/>`;
  s += solid(side, SP, { k: 10, rim: 1.4 });
  /* the icing poured over the edge: a wavy hem of drips round the near side */
  let drip = `M${cx - rx - 1} ${top}`; const N = 9;
  for (let i = 0; i <= N; i++){ const a = Math.PI - i / N * Math.PI, x = cx + (rx + 1) * Math.cos(a), y = top + ry * Math.sin(a), L = [10, 18, 9, 22, 12, 16, 8, 20, 11, 14][i]; drip += `L${r1(x - 3)} ${r1(y + L)}Q${r1(x)} ${r1(y + L + 5)} ${r1(x + 3)} ${r1(y + L)}L${r1(x + 3)} ${r1(y + 2)}`; }
  drip += `L${cx + rx + 1} ${top}Z`;
  s += solid(drip, I, { k: 3, rim: 1 }) + `<ellipse cx="80" cy="${top}" rx="${rx + 1}" ry="${ry}" fill="${I.l}"/>` + `<ellipse cx="70" cy="${top - 3}" rx="${rx * 0.6}" ry="${ry * 0.48}" fill="${I.r}" opacity=".55"/>`;
  if (k.has("candles")) [[50, 74], [70, 68], [92, 70], [110, 76], [80, 84]].forEach(([x, y], i) => { const c = [C.blue, C.pink, C.yellow, C.green, C.purple][i];
    s += rect(x - 2.6, y - 26, 5.2, 26, c.l) + rect(x + 0.4, y - 26, 2.2, 26, c.s) + `<path d="M${x} ${y - 38}Q${x + 5} ${y - 31} ${x} ${y - 28}Q${x - 5} ${y - 31} ${x} ${y - 38}Z" fill="#F7B53A"/><ellipse cx="${x}" cy="${y - 31}" rx="1.6" ry="2.6" fill="#FFF3C4"/>`; });
  else if (choc) [[56, 74], [80, 70], [104, 74], [70, 84], [94, 84]].forEach(([x, y]) => { s += fill(cd(x, y, 5.5), "#F3E7D3") + fill(cd(x - 1, y - 1.5, 2.4), "#FFFFFF"); });
  else [[52, 76], [74, 70], [98, 72], [114, 80], [64, 86], [90, 86]].forEach(([x, y]) => { s += berry(x, y, 1.15); });
  return s;
}
/* une pizza: a Margherita on its board, seen from above at an angle: the raised golden rim, the tomato, the melted cheese in pools, basil.
   looks: "round" (the usual one) | "a slice" | "with tomatoes" (slices of tomato) | "with mushrooms" | "small" | "in a box" | a colour (the crust) */
function pizza(k){
  const CR = k.cn && C[k.cn] ? C[k.cn] : P("#E6AE52", "#BD7F2C"), TOM = P("#D13B27", "#A42819"), CH = P("#FCE078", "#E6BC44"), PEP = P("#C22B22", "#8E1B14"), BA = P("#3B9646", "#256E30");
  const pep = (x, y, rx, ry) => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${PEP.s}"/><ellipse cx="${r1(x - 0.6)}" cy="${r1(y - 0.6)}" rx="${r1(rx * 0.88)}" ry="${r1(ry * 0.86)}" fill="${PEP.l}"/>` +
    circ(x - rx * 0.28, y - ry * 0.2, 1.3, "#F19B88", 'opacity=".75"') + circ(x + rx * 0.25, y + ry * 0.15, 1.1, "#F19B88", 'opacity=".7"');
  const tops = (cx, cy, rx, ry, clipD, isSlice) => { let t = "";
    // Melted golden cheese sheet over tomato sauce (leaving a visible red tomato border)
    if (!isSlice) t += `<ellipse cx="${cx}" cy="${cy}" rx="${r1(rx * 0.91)}" ry="${r1(ry * 0.9)}" fill="${CH.l}"/><ellipse cx="${cx - 5}" cy="${cy - 4}" rx="${r1(rx * 0.72)}" ry="${r1(ry * 0.68)}" fill="#FFF0A8" opacity=".45"/>`;
    else t += fill(`M${cx - 2} ${cy + 66}L${cx - 48} ${cy - 34}Q${cx} ${cy - 50} ${cx + 50} ${cy - 30}Z`, CH.l);
    // Pepperoni slices (the unmistakable visual cue for pizza)
    const ppts = isSlice ? [[-0.25, -0.35], [0.22, -0.3], [-0.04, 0.05], [0.16, 0.3], [-0.14, 0.45]] : [[-0.5, -0.32], [0.02, -0.52], [0.48, -0.28], [0.55, 0.18], [0.12, 0.48], [-0.42, 0.36], [-0.1, -0.05], [0.26, 0.06]];
    ppts.forEach(([a, b]) => { const x = cx + a * rx, y = cy + b * ry; t += pep(x, y, isSlice ? 10 : 8.5, isSlice ? 8.5 : 6.2); });
    if (k.has("tomatoes")) [[-0.25, -0.1], [0.3, -0.2], [0.15, 0.28], [-0.38, 0.12]].forEach(([a, b]) => { const x = cx + a * rx, y = cy + b * ry; t += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="8.5" ry="6" fill="#D93626"/><ellipse cx="${r1(x)}" cy="${r1(y)}" rx="5.8" ry="3.8" fill="#F2725C"/>`; });
    if (k.has("mushrooms")) [[-0.28, 0.12], [0.32, -0.08], [0.02, 0.32], [-0.08, -0.34], [0.4, 0.3]].forEach(([a, b]) => { const x = cx + a * rx, y = cy + b * ry; t += fill(`M${r1(x - 7.5)} ${r1(y + 1)}Q${r1(x)} ${r1(y - 8)} ${r1(x + 7.5)} ${r1(y + 1)}Z`, "#CDB89E") + rect(x - 2.4, y, 4.8, 5.5, "#ECE0CC", 1.8); });
    [[-0.24, -0.2], [0.34, 0.22], [-0.18, 0.26]].forEach(([a, b], i) => { const x = cx + a * rx, y = cy + b * ry; t += fill(blob([[x - 6, y + 2], [x - 1.5, y - 3.5], [x + 6, y - 2.5], [x + 1.5, y + 3]]), i % 2 ? BA.l : BA.s) + line(`M${r1(x - 4.5)} ${r1(y + 1)}L${r1(x + 4.5)} ${r1(y - 2)}`, "#86CE88", 0.8); });
    return clipped(clipD, t); };
  if (k.has("slice")){
    const T = [80, 162], L = [22, 46], R = [138, 50], rim = `M${L[0]} ${L[1]}Q80 22 ${R[0]} ${R[1]}L${R[0] - 6} ${R[1] + 13}Q80 39 ${L[0] + 6} ${L[1] + 13}Z`, face = `M${T[0]} ${T[1]}L${L[0] + 5} ${L[1] + 9}Q80 33 ${R[0] - 5} ${R[1] + 9}Z`;
    return ground(84, 168, 46, 6) + fill(`M${T[0]} ${T[1] + 5}L${L[0] + 5} ${L[1] + 14}Q80 38 ${R[0] - 5} ${R[1] + 14}Z`, CR.s) + fill(face, TOM.l) + tops(80, 90, 44, 48, face, true) +
      solid(rim, CR, { k: 3.5, rim: 1 }) + fill(`M72 158Q76 171 73 177Q80 175 82 164Z`, CH.l);
  }
  const box = k.has("box"), cx = 80, cy = box ? 108 : 98, rx = 64, ry = 46;
  let s = box ? fill(poly([[8, 130], [38, 74], [122, 74], [152, 130]]), "#C79A62") + fill(poly([[8, 130], [152, 130], [152, 144], [8, 144]]), "#A87C46") + fill(poly([[38, 74], [122, 74], [130, 26], [30, 26]]), "#D9AE74") + line("M32 28H128", "#E8C590", 1.4)
    : ground(82, 152, 68, 10) + fill(`M${cx + 46} ${cy + 26}L${cx + 72} ${cy + 40}Q${cx + 75} ${cy + 45} ${cx + 68} ${cy + 48}L${cx + 40} ${cy + 34}Z`, "#B98A52") +
      `<ellipse cx="${cx}" cy="${cy + 7}" rx="${rx + 4}" ry="${ry + 3}" fill="#B98A52"/><ellipse cx="${cx}" cy="${cy + 3}" rx="${rx + 4}" ry="${ry + 3}" fill="#D9AE74"/>`;
  // Raised golden baked crust with subtle char blisters
  s += `<ellipse cx="${cx}" cy="${cy + 4}" rx="${rx}" ry="${ry}" fill="${CR.s}"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${CR.l}"/>` +
    `<ellipse cx="${cx - 4}" cy="${cy - 3}" rx="${rx - 4}" ry="${ry - 3}" fill="none" stroke="${CR.r}" stroke-width="2.2" opacity=".55"/>`;
  const sauce = `M${cx - rx + 10} ${cy}A${rx - 10} ${ry - 8} 0 1 0 ${cx + rx - 10} ${cy}A${rx - 10} ${ry - 8} 0 1 0 ${cx - rx + 10} ${cy}Z`;
  s += fill(sauce, TOM.l) + tops(cx, cy, rx - 10, ry - 8, sauce, false);
  // Crisp radial 6-slice cut lines across the pie so it reads unmistakably as pizza
  let cuts = "";
  for (let i = 0; i < 6; i++){ const a = (i * 60 + 18) * RAD, x2 = cx + Math.cos(a) * (rx - 2), y2 = cy + Math.sin(a) * (ry - 2);
    cuts += `M${cx} ${cy}L${r1(x2)} ${r1(y2)}`; }
  s += line(cuts, "#8B4E1B", 1.5, 'opacity=".55"');
  return s;
}
/* une banane: one ripe banana lying on its side, its curve upward, the stalk at one end, the dark tip at the other; the ridges along it.
   looks: "yellow" (the usual one) | "green" | "spotted" (ripe, brown spots) | "peeled" (the peel open in three flaps, the pale fruit) | a colour */
function banana(k){
  const green = k.has("green"), Y = green ? P("#B6CC52", "#86A034") : k.cn && C[k.cn] && k.cn !== "yellow" ? C[k.cn] : P("#F6D445", "#D9A926"), FR = P("#FBF1CF", "#E9D59A");
  if (k.has("peeled")){
    const s0 = ground(82, 170, 40, 6);
    const flap = (pts, ws) => { const d = tube(pts, ws); return solid(d, Y, { k: 3, rim: 1 }); };
    return s0 + flap([[78, 120], [56, 108], [36, 118], [26, 134]], [16, 14, 10, 4]) + flap([[84, 120], [106, 108], [126, 118], [136, 134]], [16, 14, 10, 4]) +
      solid(tube([[80, 168], [80, 140], [79, 96], [77, 54], [75, 30]], [12, 22, 24, 21, 12]), FR, { k: 4, rim: 1 }) + line("M75 40Q78 90 79 150", FR.s, 1.2, 'opacity=".5"') +
      flap([[80, 124], [81, 140], [81, 160]], [24, 20, 16]) + rect(76, 158, 9, 14, "#7A5A2E", 3);
  }
  const pts = [[22, 74], [36, 112], [70, 134], [108, 126], [136, 90], [142, 60]], ws = [4, 22, 32, 30, 20, 7];
  let s = ground(86, 150, 60, 8) + solid(tube(pts, ws), Y, { k: 6, rim: 1.4 }) + line("M30 90Q46 124 80 130Q116 126 136 84", Y.s, 1.6, 'opacity=".55"') + line("M28 80Q40 110 70 120Q106 120 130 82", Y.r, 2, 'opacity=".8"');
  s += fill(blob([[17, 66], [24, 64], [27, 76], [21, 80]]), "#4A3A26");
  s += fill(tube([[138, 66], [144, 52], [150, 44]], [8, 7, 6]), green ? "#6A7E2C" : "#8A6A34") + fill(rrd(146, 40, 8, 7, 2), "#5A4424");
  if (k.has("spotted")) [[48, 118], [62, 126], [84, 128], [100, 124], [118, 112], [72, 120], [92, 118], [128, 96], [40, 106]].forEach(([x, y], i) => { s += `<ellipse cx="${x}" cy="${y}" rx="${2 + (i % 3)}" ry="${1.5 + (i % 2)}" fill="#7A5226" opacity=".8"/>`; });
  return s;
}
/* une pomme: a round apple, a dimple at the top, the stalk and one leaf; its colour on the lit side, a little deeper in shade, a highlight.
   looks: "red" (the usual one) | "green" | "yellow" | "with a leaf" | "bitten" (a bite out of the right side: the white flesh) | a colour */
function apple(k){
  const A = k.has("green") ? P("#9CC84E", "#6E9A32") : k.has("yellow") ? P("#F2D158", "#CDA632") : k.cn && C[k.cn] ? C[k.cn] : P("#DA3B33", "#A82722"), LF = P("#62AE55", "#3F8644");
  const d = "M80 62C68 52 46 50 34 64C20 80 22 112 36 134C46 150 60 160 72 158C76 157 78 155 80 155C82 155 84 157 88 158C100 160 114 150 124 134C138 112 140 80 126 64C114 50 92 52 80 62Z";
  let s = ground(84, 164, 52, 7) + solid(d, A, { k: 9, rim: 1.6 }) + `<ellipse cx="56" cy="84" rx="9" ry="15" transform="rotate(25 56 84)" fill="#FFFFFF" opacity=".42"/>` +
    fill("M70 64Q80 70 90 64Q84 68 80 69Q76 68 70 64Z", mix(A.s, INK, 0.25));
  if (k.has("bitten")) s += clipped(d, fill("M142 82C122 86 110 102 114 118C116 130 126 140 142 144Z", "#F7EFD2") + line("M140 84C122 90 112 104 115 118C117 129 126 138 140 142", "#E3D4A0", 2.4) + fill(cd(124, 104, 2), "#5A3A22") + fill(cd(126, 120, 2), "#5A3A22"));
  s += line("M80 66Q79 52 84 40", "#6B4A2A", 4.4);
  if (k.has("leaf") || !k.S.trim() || k.cn) s += solid("M84 46C92 32 112 28 124 34C114 46 98 52 84 46Z", LF, { k: 2.6, rim: 0.8 }) + line("M86 45Q104 38 120 35", LF.s, 1);
  return s;
}
/* un stylo: a ballpoint pen lying across the card, its point down at the left: the barrel, the grip, the cap on the back with its clip.
   looks: a colour (the barrel: blue the usual one, black, red, silver ...) | "short" | "long" | "thick" */
function pen(k){
  const B = k.cn && C[k.cn] ? C[k.cn] : C.blue, len = k.has("short") ? 92 : k.has("long") ? 136 : 118, w = k.has("thick") ? 20 : 13, a = -32 * RAD, cx = 80, cy = 100;
  const at = (u, v) => [cx + u * Math.cos(a) - v * Math.sin(a), cy + u * Math.sin(a) + v * Math.cos(a)], q = pts => poly(pts.map(([u, v]) => at(u, v)));
  const L = len / 2, cap = L * 0.62;
  let s = ground(84, 150, len * 0.5, 6);
  s += solid(q([[-L + 14, -w / 2], [L, -w / 2], [L + 4, -w / 2 + 3], [L + 4, w / 2 - 3], [L, w / 2], [-L + 14, w / 2]]), B, { k: 3, rim: 1 });
  s += fill(q([[-L + 14, -w / 2 + 1], [-L + 34, -w / 2 + 1], [-L + 34, w / 2 - 1], [-L + 14, w / 2 - 1]]), mix(B.s, INK, 0.35));          // the grip
  s += fill(q([[-L + 14, -w / 2 + 1], [-L, -1.2], [-L - 4, 0], [-L, 1.2], [-L + 14, w / 2 - 1]]), C.silver.l) + fill(q([[-L + 4, -0.8], [-L - 4, 0], [-L + 4, 0.8]]), "#3A3F4C");  // the cone and the point
  s += fill(q([[cap, -w / 2 - 0.6], [L + 4, -w / 2 - 0.6], [L + 4, w / 2 + 0.6], [cap, w / 2 + 0.6]]), B.s) + fill(q([[cap + 2, -w / 2 - 3.2], [L - 2, -w / 2 - 3.2], [L - 2, -w / 2 - 0.4], [cap + 8, -w / 2 - 0.4]]), C.silver.l);  // the cap, its clip
  s += line(`M${at(-L + 36, -w / 2 + 2.4).join(" ")}L${at(cap - 2, -w / 2 + 2.4).join(" ")}`, "#FFFFFF", 1.6, 'opacity=".55"');
  return s;
}
/* une lettre: a letter: the sheet written by hand, folded, half out of its envelope; the envelope with a stamp (a picture on it, no word).
   looks: a colour (the envelope) | "open" */
function letter(k){
  const E = k.cn && C[k.cn] ? C[k.cn] : P("#F6EFDF", "#DCCFB2"), PA = C.paper;
  const scrawl = (x, y, w) => { let d = `M${x} ${y}`; for (let i = 0; i < w / 6; i++) d += `q1.6 -3.6 3 0t3 0`; return line(d, "#3757A8", 1.3, 'opacity=".85"'); };
  let s = ground(84, 168, 66, 8);
  s += `<g transform="rotate(-8 70 70)">` + solid(rrd(30, 18, 86, 104, 3), PA, { k: 3, rim: 1 }) + line("M30 70H116", PA.s, 1, 'opacity=".6"') + [32, 42, 52, 62, 80, 90].map((y, i) => scrawl(40, y, [62, 66, 58, 44, 64, 50][i])).join("") + `</g>`;
  const env = rrd(16, 92, 128, 70, 4);
  s += solid(env, E, { k: 4, rim: 1.2 }) + fill("M16 96L80 132L144 96", "none") + line("M18 94L80 130L142 94", E.s, 1.6) + line("M18 160L66 122M142 160L94 122", E.s, 1.2, 'opacity=".6"');
  s += rect(114, 100, 22, 26, "#FFFFFF", 1) + rect(116, 102, 18, 22, "#5F9FD3") + fill("M116 124L124 112L129 118L134 110V124Z", "#3F8A4E") + circ(129, 107, 2.4, "#F7D36A") +
    line("M100 104q4 -3 8 0t8 0M100 110q4 -3 8 0t8 0", "#7A7F8C", 1, 'opacity=".7"');                                                         // the stamp and its postmark
  return s;
}
/* le métro: a Paris métro train coming into a station: the vaulted tunnel of white bevelled tiles, the train's front (a large windscreen,
   two lamps lit), the platform's edge with its line. looks: a colour (the train's front; white banded in teal, as the MF 01, the usual one) */
function metro(k){
  const T = k.cn && C[k.cn] ? C[k.cn] : P("#F2F4F7", "#C3CAD6"), BL = P("#2FA89B", "#1F7E74"), TI = P("#F7F5EE", "#DCD6C8");      // (the MF 01: white, its front banded in teal: refs T5 metro_1)
  const vault = "M12 176V82A68 58 0 0 1 148 82V176Z", mouth = "M44 176V100A36 30 0 0 1 116 100V176Z";
  let s = clipped(vault, fill(vault, TI.l) + [...Array(14)].map((_, i) => line(`M0 ${30 + i * 10}H160`, TI.s, 1.1, 'opacity=".8"')).join("") +
    [...Array(14)].map((_, i) => [...Array(9)].map((_, j) => line(`M${j * 20 + (i % 2) * 10} ${30 + i * 10}v10`, TI.s, 1.1, 'opacity=".8"')).join("")).join("") +
    fill("M12 82A68 58 0 0 1 148 82V92A68 58 0 0 0 12 92Z", mix(TI.s, INK, 0.08)) + fill(mouth, "#20232E"));
  /* the train's front in the tunnel's mouth */
  const F = "M52 176V108Q52 92 66 90H94Q108 92 108 108V176Z";
  s += solid(F, T, { k: 5, rim: 1.2 }) + fill("M58 112Q58 98 68 97H92Q102 98 102 112V128H58Z", "#2E3B52") + fill("M60 112Q60 100 69 99H78L66 126H60Z", "#5A6E8E", 'opacity=".6"') +
    rect(52, 136, 56, 9, BL.l) + rect(52, 141, 56, 4, BL.s) + circ(61, 152, 4.2, "#FFF3B0") + circ(99, 152, 4.2, "#FFF3B0") + `<circle cx="61" cy="152" r="9" fill="#FFF3B0" opacity=".3"/><circle cx="99" cy="152" r="9" fill="#FFF3B0" opacity=".3"/>` +
    rect(70, 160, 20, 10, "#3A3F4C", 2) + rect(64, 100, 32, 5, "#F0C64A", 1.5);
  /* the platform in front, at the left, its edge line; the rails at the right */
  s += fill("M4 154H40L46 182H4Z", C.paving.s) + fill("M4 150H40L44 178H4Z", C.paving.l) + rect(4, 150, 37, 3.4, "#F2C94C");
  return s;
}
/* un drapeau: the French flag on its pole, waving: blue at the pole, white, red; the light on its folds. looks: "French" (the usual one) */
function flag(k){
  const wave = (x, y) => [x, y + 8 * Math.sin(x / 120 * Math.PI * 2 * 0.85)], X0 = 40, X1 = 146, Y0 = 34, Y1 = 104;
  const band = (a, b) => { const top = [], bot = []; for (let i = 0; i <= 10; i++){ const x = a + (b - a) * i / 10; top.push(wave(x, Y0)); bot.push(wave(x, Y1)); } return poly(top.concat(bot.reverse())); };
  const w = (X1 - X0) / 3, B = P("#2E4FA3", "#1F377A"), W = P("#FBFAF4", "#D8D6CC"), R = P("#E0413A", "#B32B27");
  let s = ground(40, 176, 22, 4) + rect(34, 22, 6, 154, "#9AA1AC") + rect(34, 22, 2.4, 154, "#C9CFD8") + circ(37, 20, 5, "#E8C150") + `<ellipse cx="37" cy="174" rx="12" ry="4" fill="#6B7280"/>`;
  s += fill(band(X0, X0 + w), B.l) + fill(band(X0 + w, X0 + 2 * w), W.l) + fill(band(X0 + 2 * w, X1), R.l);
  const g = uid(), stops = [...Array(11)].map((_, i) => { const x = X0 + (X1 - X0) * i / 10, v = Math.cos(x / 120 * Math.PI * 2 * 0.85); return `<stop offset="${i / 10}" stop-color="${v > 0 ? "#FFFFFF" : INK}" stop-opacity="${r1(Math.abs(v) * (v > 0 ? 0.18 : 0.16) * 100) / 100}"/>`; }).join("");
  s += `<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="${X0}" y1="0" x2="${X1}" y2="0">${stops}</linearGradient>` + fill(band(X0, X1), `url(#${g})`);
  return s;
}
/* le temps (the weather), as pictures: the sky in its window, the ground under it. looks: "sun" / "sunny" (the usual one) | "rain" / "rainy"
   (a dark cloud, slanting rain, puddles with rings) | "snow" / "snowy" (falling snow, snow on the ground and on a little fir) | "cloud" /
   "cloudy" (a grey-blue sky full of white clouds) | "hot" (a blazing sun, a red thermometer high) | "cold" (snow, a blue thermometer low) */
function weather(k){
  const rain = k.has("rain", "rainy", "raining"), snow = k.has("snow", "snowy", "snowing", "cold"), cloudy = k.has("cloud", "cloudy", "grey"), hot = k.has("hot"), cold = k.has("cold");
  const A = skyArch(rain ? ["#8E9AAE", "#C4CCD8"] : snow ? ["#C9D3DE", "#EEF2F6"] : cloudy ? ["#9DB6CC", "#D6E2EC"] : hot ? ["#F7C35A", "#FBE7B0"] : ["#6FBDE8", "#CDEAF8"]);
  const G = snow ? P("#FFFFFF", "#D7E0EA") : hot ? P("#E9C77A", "#C9A55A") : C.grass;
  let s = A.s + lawn(140, G);
  const bigCloud = (x, y, sc, col) => fill(blob([[x - 34 * sc, y + 10 * sc], [x - 30 * sc, y - 4 * sc], [x - 14 * sc, y - 12 * sc], [x, y - 24 * sc], [x + 18 * sc, y - 16 * sc], [x + 34 * sc, y - 4 * sc], [x + 36 * sc, y + 10 * sc]]), col);
  const sun = (x, y, r, n) => [...Array(n)].map((_, i) => { const a = i / n * 2 * Math.PI; return line(`M${r1(x + Math.cos(a) * (r + 6))} ${r1(y + Math.sin(a) * (r + 6))}L${r1(x + Math.cos(a) * (r + 16))} ${r1(y + Math.sin(a) * (r + 16))}`, "#F5A623", 5); }).join("") + `<circle cx="${x}" cy="${y}" r="${r + 4}" fill="#FCD45A" opacity=".5"/>` + solid(cd(x, y, r), P("#FCD34D", "#F5A623"), { k: r * 0.2, rim: 1.4 });
  if (rain){
    s += clipped(A.d, bigCloud(70, 62, 1.5, "#6E7787") + bigCloud(92, 54, 1.1, "#8790A0") + [...Array(18)].map((_, i) => { const x = 20 + ((i * 53 + (i * i * 7) % 29) % 124), y = 78 + ((i * 31 + (i * i) % 17) % 58); return line(`M${x} ${y}l-5 12`, "#3F6FB5", 2.6, 'opacity=".85"'); }).join(""));
    s += `<ellipse cx="54" cy="160" rx="22" ry="5" fill="#8FB4D8"/><ellipse cx="54" cy="160" rx="12" ry="2.6" fill="none" stroke="#DCEAF6" stroke-width="1.2"/><ellipse cx="114" cy="166" rx="18" ry="4" fill="#8FB4D8"/><ellipse cx="114" cy="166" rx="9" ry="2" fill="none" stroke="#DCEAF6" stroke-width="1.2"/>`;
  } else if (snow){
    s += clipped(A.d, bigCloud(78, 46, 1.2, "#DDE3EA") + [...Array(26)].map((_, i) => { const x = 18 + ((i * 47 + (i * i * 11) % 37) % 124), y = 56 + ((i * 29 + (i * i * 5) % 23) % 84), r = 1.8 + (i * 7 % 3); return circ(x, y, r, "#FFFFFF"); }).join(""));
    s += fill("M112 150L124 112L136 150Z", "#3F7E55") + fill("M116 132L124 106L132 132Z", "#4C9564") + fill("M118 122L124 104L130 122Z", "#FFFFFF") + fill("M112 150Q124 142 136 150Z", "#FFFFFF") + rect(122, 150, 4, 8, "#7A5A3A");
  } else if (cloudy){
    s += clipped(A.d, sun(110, 50, 14, 0) + bigCloud(56, 64, 1.1, "#F4F6F9") + bigCloud(104, 70, 1.3, "#FFFFFF") + bigCloud(78, 104, 0.9, "#E8ECF1"));
  } else s += clipped(A.d, sun(80, 72, hot ? 26 : 22, 12)) + (hot ? "" : clipped(A.d, bigCloud(126, 108, 0.5, "#FFFFFF")));
  if (hot || cold){ const c = hot ? "#E0413A" : "#3F7FD0", lv = hot ? 40 : 120;                // the thermometer at the right
    s += rect(126, 30, 18, 124, "#FFFFFF", 9) + rect(130, 34, 10, 112, "#E6EAF0", 5) + rect(132, lv, 6, 150 - lv, c, 3) + circ(135, 150, 9, c) + [50, 70, 90, 110, 130].map(y => rect(141, y, 5, 2, "#9AA1AC")).join(""); }
  return s;
}

/* ================================================================ the grounds of sur / sous / dans ================================================================
   THINGS.ground(kind, k): the table, chair, box or bag that a thing is put on, under or in (people.js placePic). The SAME places as the
   present drawings, so that placePic's own numbers still put the thing on the top, under it, in it: only the finish changes.
   k: people.js's look object (k.cn a colour name, k.has(...)); k.under: what stands under the table / chair (drawn behind the front legs);
   k.inside: what is in the open box / bag (drawn behind the front). Returns null for a variant not drawn here (the caller draws its own). */
const groundCol = (k, def) => { const n = k && k.cn === "wooden" ? "wood" : k && k.cn; return C[n] || C[def]; };
const leg = (x0, y0, x1, y1, w, p, farL) => { const q = farL ? { l: p.fl, s: p.fs, r: p.fl } : p, a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, dx = Math.cos(a) * w / 2, dy = Math.sin(a) * w / 2;
  const d = poly([[x0 - dx, y0 - dy], [x0 + dx, y0 + dy], [x1 + dx * 0.8, y1 + dy * 0.8], [x1 - dx * 0.8, y1 - dy * 0.8]]);
  return fill(d, q.s) + fill(poly([[x0 - dx, y0 - dy], [x0 - dx * 0.1, y0 - dy * 0.1], [x1 - dx * 0.1, y1 - dy * 0.1], [x1 - dx * 0.8, y1 - dy * 0.8]]), q.l); };
function groundTable(k){
  if (k.has && k.has("garden", "round", "low", "long", "dining", "glass")) return null;
  const W = groundCol(k, "wood");
  return ground(82, 168, 66, 7, 0.2) + leg(49, 78, 49, 146, 7, W, 1) + leg(111, 78, 111, 146, 7, W, 1) + (k.under || "") +
    leg(25, 104, 25, 166, 7.5, W) + leg(135, 104, 135, 166, 7.5, W) +
    fill("M18 98H142V104Q142 106.5 139.5 106.5H20.5Q18 106.5 18 104Z", W.m) + fill("M112 98H142V104Q142 106.5 139.5 106.5H112Z", W.s) +      // the edge of the top, its right end turned from the light
    fill(rpoly([[18, 98], [44, 72], [116, 72], [142, 98]], 2), W.l) + fill(poly([[96, 72], [116, 72], [142, 98], [118, 98]]), W.m, 'opacity=".55"') +
    line("M19.5 97L44.5 73.2H115", W.r, 1.4) + line("M40 92H104M54 82H112", W.s, 0.9, 'opacity=".35"');                                      // the light on the lit edge; the grain
}
function groundChair(k){
  if (k.has && k.has("office", "folding", "plastic", "garden", "kitchen")) return null;
  const W = groundCol(k, "wood");
  return ground(80, 178, 50, 6, 0.2) + leg(64, 104, 64, 150, 6, W, 1) + leg(122, 108, 122, 158, 6, W, 1) + leg(64, 104, 60, 36, 6.5, W) + leg(122, 108, 118, 42, 6.5, W, 1) +
    leg(74, 46, 76, 100, 3.6, W, 1) + leg(90, 47, 92, 102, 3.6, W, 1) + leg(105, 48, 107, 104, 3.6, W, 1) +
    fill("M56 34Q90 28 122 40V51Q90 39 56 45Z", W.l) + fill("M104 34.5Q114 36.5 122 40V51Q114 47 104 44.5Z", W.m) + line("M57 34Q90 28.5 121 39.6", W.r, 1.2) +       // the top rail
    (k.under || "") + leg(40, 128, 40, 176, 6.5, W) + leg(98, 134, 98, 182, 6.5, W) + leg(40, 158, 98, 164, 3.6, W) +
    fill("M40 124L98 130L122 108V115L98 137L40 131Z", W.s) + fill("M40 124L98 130V137L40 131Z", W.m) + fill(rpoly([[40, 124], [64, 102], [122, 108], [98, 130]], 1.5), W.l) + line("M41 123.4L64.4 102.6L121 108.2", W.r, 1.3);
}
function groundBox(k){
  if (k.has && k.has("gift", "plastic", "metal") || (k.has && k.has("wooden") && !k.has("open"))) return null;
  const B = groundCol(k, "kraft") || P("#D9AE74", "#B58A52");
  if (k.has && k.has("open")){
    const IN = mix(B.s, INK, 0.35);
    return ground(86, 168, 70, 8, 0.22) +
      fill(poly([[54, 70], [150, 70], [154, 40], [58, 40]]), B.m) + fill(poly([[54, 70], [150, 70], [151, 62], [55, 62]]), B.s, 'opacity=".5"') + line("M58.6 40.6H153.4", B.r, 1.2) +      // the back flap, standing
      fill(poly([[20, 96], [54, 70], [150, 70], [116, 96]]), IN) + fill(poly([[54, 70], [150, 70], [140, 78], [48, 78]]), mix(IN, INK, 0.25)) +                                  // the inside
      fill(poly([[20, 96], [54, 70], [32, 58], [2, 82]]), B.r) + line("M2.6 81.4L31.6 58.6", "#FFFFFF", 1, 'opacity=".6"') +                                                         // the left flap, laid open to the light
      (k.inside || "") +
      fill(poly([[116, 96], [150, 70], [150, 136], [116, 162]]), B.s) + fill(poly([[116, 96], [150, 70], [158, 92], [128, 116]]), B.fs) +                                          // the right side and its flap
      fill(poly([[20, 96], [116, 96], [116, 162], [20, 162]]), B.l) + fill(poly([[20, 96], [116, 96], [122, 118], [14, 118]]), B.m) + line("M15 117.4H121.4", B.s, 1, 'opacity=".6"') +      // the front, its flap folded down
      line("M20.6 119V161.4", B.r, 1.3);
  }
  return ground(88, 160, 62, 7, 0.22) + fill(poly([[110, 88], [140, 66], [140, 134], [110, 156]]), B.s) + fill(poly([[26, 88], [110, 88], [110, 156], [26, 156]]), B.l) +
    fill(rpoly([[26, 88], [56, 66], [140, 66], [110, 88]], 1), B.r) + fill(poly([[61, 88], [91, 66], [104, 66], [74, 88]]), "#F1E2B4") + fill(poly([[61, 88], [74, 88], [74, 112], [61, 112]]), "#E6D29E") +      // the top, and the tape
    line("M26.6 89V155.4", B.r, 1.3) + line("M32 146H52M32 140H44", B.s, 1.6, 'opacity=".5"');
}
function groundBag(k){
  const B = groundCol(k, "blue");
  return ground(82, 176, 52, 6, 0.2) + line("M56 96Q56 46 80 46Q104 46 104 96", B.fs, 7) + `<ellipse cx="80" cy="98" rx="52" ry="15" fill="${mix(B.s, INK, 0.3)}"/>` + (k.inside || "") +
    solid("M28 98Q80 126 132 98L124 166Q80 178 36 166Z", B, { k: 7, rim: 1.4 }) + line("M28.6 98.4Q80 125.6 131.4 98.4", B.r, 1.4) +
    line("M58 112Q60 146 80 146Q100 146 102 112", B.s, 7.4) + line("M58 112Q60 146 80 146Q100 146 102 112", B.l, 4.4);
}
const GROUND = { table: groundTable, chair: groundChair, box: groundBox, bag: groundBag };
function groundOf(kind, k){ const f = GROUND[String(kind || "").toLowerCase()]; if (!f) return null; try { return f(k || {}); } catch (e) { return null; } }

/* ---------- the looks, read as people.js reads them ---------- */
function lookOf(spec){
  const S = " " + (spec.looks || []).join(" ").toLowerCase().replace(/[^a-z'\- ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
  const cn = S.trim().split(" ").find(x => C[x] && !/^(cream|stone|brick|wood|tile|slate|glass|leaf|grass|paper|steel|dark|gold|paving)$/.test(x));
  return { S, cn, has: (...w) => w.some(x => S.indexOf(" " + x + " ") >= 0) };
}

function bridge(k){
  const P1 = colour(k, "stone"), W = C.blue;
  return ground(80, 162, 68, 9, 0.25)
    + rect(12, 134, 136, 26, W.l, 6) + rect(12, 148, 136, 12, W.s, 4)
    + `<path d="M14 138V92H146V138H126A22 22 0 0 0 82 138H78A22 22 0 0 0 34 138Z" fill="${P1.l}"/>`
    + `<path d="M14 92H146V100H14Z" fill="${P1.r}"/>`
    + `<path d="M14 100H146V106H14Z" fill="${P1.s}"/>`
    + rect(20, 82, 120, 10, P1.s, 2) + rect(20, 80, 120, 4, P1.r, 2);
}
function bowl(k){
  const P1 = colour(k, "blue");
  return ground(80, 152, 46, 9, 0.3)
    + `<path d="M22 92C22 134 44 152 80 152C116 152 138 134 138 92Z" fill="${P1.l}"/>`
    + `<path d="M80 92H138C138 134 116 152 80 152Z" fill="${P1.s}" opacity="0.55"/>`
    + `<ellipse cx="80" cy="92" rx="58" ry="15" fill="${P1.r}"/>`
    + `<ellipse cx="80" cy="93" rx="49" ry="10" fill="${P1.s}"/>`
    + rect(56, 148, 48, 7, P1.s, 3);
}
function wall(k){
  const P1 = colour(k, "brick"), M = C.cream;
  let s = ground(80, 162, 66, 9, 0.28) + rect(16, 46, 128, 114, M.s, 4);
  for (let row = 0; row < 5; row++) {
    const y = 50 + row * 22, off = (row % 2) * 16;
    for (let col = 0; col < 4; col++) {
      const x = 20 + col * 30 + (off ? (col === 0 ? 0 : off - 16) : 0);
      const w = (off && col === 0) ? 14 : (off && col === 3) ? 26 : 26;
      const bx = off ? (col === 0 ? 20 : 20 + 18 + (col - 1) * 30) : 20 + col * 30;
      if (bx + w <= 142) s += rect(bx, y, w, 18, (row + col) % 2 ? P1.l : P1.m, 2);
    }
  }
  return s + rect(14, 42, 132, 8, C.stone.r, 2);
}
function cup(k){
  const P1 = colour(k, "red");
  return ground(76, 156, 38, 8, 0.3)
    + `<path d="M112 88C138 88 140 130 112 132" fill="none" stroke="${P1.s}" stroke-width="11" stroke-linecap="round"/>`
    + `<path d="M112 88C135 88 137 128 112 130" fill="none" stroke="${P1.l}" stroke-width="6" stroke-linecap="round"/>`
    + `<path d="M34 74H118L110 148C108 154 96 156 76 156C56 156 44 154 42 148Z" fill="${P1.l}"/>`
    + `<path d="M78 74H118L110 148C108 154 96 156 78 156Z" fill="${P1.s}" opacity="0.45"/>`
    + `<ellipse cx="76" cy="74" rx="42" ry="11" fill="${P1.r}"/>`
    + `<ellipse cx="76" cy="75" rx="35" ry="7" fill="${C.brown.s}"/>`;
}
function sun(k){
  const P1 = colour(k, "yellow"), O = C.orange;
  let rays = "";
  for (let i = 0; i < 12; i++) {
    const a = i * 30 * RAD, x1 = 80 + Math.cos(a) * 44, y1 = 94 + Math.sin(a) * 44, x2 = 80 + Math.cos(a) * 62, y2 = 94 + Math.sin(a) * 62;
    rays += line(`M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}`, O.l, 7);
  }
  return rays + circ(80, 94, 36, P1.s) + circ(78, 92, 34, P1.l) + circ(68, 82, 12, P1.r, 'opacity="0.6"');
}
function suitcase(k){
  const P1 = colour(k, "brown");
  return ground(80, 162, 56, 8, 0.3)
    + `<path d="M58 64V50C58 44 64 40 72 40H88C96 40 102 44 102 50V64" fill="none" stroke="${P1.s}" stroke-width="8" stroke-linecap="round"/>`
    + rect(22, 62, 116, 94, P1.s, 12) + rect(22, 62, 108, 88, P1.l, 12)
    + rect(40, 62, 10, 94, C.gold.l, 2) + rect(110, 62, 10, 94, C.gold.l, 2)
    + rect(42, 62, 6, 94, C.gold.s, 1) + rect(112, 62, 6, 94, C.gold.s, 1);
}
function knife(k){
  const H = colour(k, "wood"), B = C.steel;
  return ground(80, 152, 54, 7, 0.25)
    + `<path d="M22 118C26 96 54 84 96 86L96 116Z" fill="${B.l}"/>`
    + `<path d="M24 116L96 106V116Z" fill="${B.s}"/>`
    + `<path d="M26 112C34 96 58 88 94 89" fill="none" stroke="${B.r}" stroke-width="2.5" stroke-linecap="round"/>`
    + rect(94, 88, 46, 26, H.l, 8) + rect(94, 102, 46, 12, H.s, 6)
    + circ(108, 101, 3, B.r) + circ(126, 101, 3, B.r);
}


function truck(k){
  const P1 = colour(k, "blue"), C1 = C.red, W = C.dark;
  return ground(80, 152, 64, 9, 0.3)
    + rect(16, 68, 80, 62, P1.l, 6) + rect(16, 114, 80, 16, P1.s, 4)
    + rect(96, 86, 46, 44, C1.l, 6) + rect(104, 92, 26, 18, C.glass.l, 3)
    + rect(16, 126, 128, 8, C.stone.s, 3)
    + circ(42, 138, 13, W.s) + circ(42, 138, 6, C.silver.l)
    + circ(118, 138, 13, W.s) + circ(118, 138, 6, C.silver.l);
}


function watch(k){
  const P1 = colour(k, "brown"), M = C.silver;
  return ground(80, 168, 32, 7, 0.25)
    + rect(62, 22, 36, 140, P1.l, 8) + rect(80, 22, 18, 140, P1.s, 6)
    + circ(80, 92, 34, M.s) + circ(78, 90, 32, M.l) + circ(78, 90, 26, C.white.l)
    + line("M78 90V72", C.dark.l, 3.5) + line("M78 90L92 96", C.dark.l, 3) + circ(78, 90, 3, C.red.l);
}
function skirt(k){
  const P1 = colour(k, "blue");
  return ground(80, 164, 52, 8, 0.28)
    + `<path d="M52 46H108L134 156H26Z" fill="${P1.l}"/>`
    + `<path d="M80 46H108L134 156H80Z" fill="${P1.s}" opacity="0.45"/>`
    + rect(50, 42, 60, 12, P1.s, 4);
}
function cloudPic(k){
  const P1 = colour(k, "white");
  return ground(80, 160, 56, 7, 0.16)
    + circ(54, 108, 28, P1.s) + circ(86, 98, 34, P1.s) + circ(114, 112, 24, P1.s) + rect(48, 108, 68, 28, P1.s, 10)
    + circ(52, 104, 26, P1.l) + circ(84, 94, 32, P1.l) + circ(112, 108, 22, P1.l) + rect(48, 104, 66, 26, P1.l, 10);
}


function boat(k){
  const P1 = colour(k, "red"), W = C.blue;
  return ground(80, 162, 66, 9, 0.25)
    + rect(12, 138, 136, 22, W.l, 8) + rect(12, 148, 136, 12, W.s, 6)
    + `<path d="M22 114H138L122 144H38Z" fill="${P1.l}"/>`
    + `<path d="M80 114H138L122 144H80Z" fill="${P1.s}" opacity="0.5"/>`
    + rect(77, 32, 6, 82, C.wood.s, 2)
    + `<path d="M83 36L128 106H83Z" fill="${C.white.l}"/>`
    + `<path d="M77 44L38 106H77Z" fill="${C.cream.l}"/>`;
}
function cow(k){
  const P1 = colour(k, "white"), D = C.dark, PK = C.pink;
  return ground(80, 166, 56, 8, 0.25)
    + rect(46, 122, 10, 40, P1.s, 3) + rect(102, 122, 10, 40, P1.s, 3)
    + rect(56, 124, 10, 38, P1.l, 3) + rect(112, 124, 10, 38, P1.l, 3)
    + rect(42, 74, 84, 54, P1.l, 22)
    + `<ellipse cx="76" cy="94" rx="16" ry="12" fill="${D.l}"/><ellipse cx="106" cy="108" rx="12" ry="10" fill="${D.l}"/>`
    + `<ellipse cx="38" cy="78" rx="20" ry="18" fill="${P1.l}"/>`
    + `<ellipse cx="32" cy="88" rx="14" ry="10" fill="${PK.l}"/>`
    + circ(27, 87, 2.2, D.s) + circ(37, 87, 2.2, D.s) + circ(33, 73, 2.8, D.s)
    + `<path d="M26 62Q22 50 30 56M48 62Q52 50 44 56" fill="none" stroke="${C.cream.s}" stroke-width="4" stroke-linecap="round"/>`;
}
function rabbit(k){
  const P1 = colour(k, "grey"), PK = C.pink, D = C.dark;
  return ground(80, 166, 44, 8, 0.25)
    + `<ellipse cx="66" cy="46" rx="10" ry="30" fill="${P1.l}"/><ellipse cx="66" cy="48" rx="5" ry="22" fill="${PK.l}"/>`
    + `<ellipse cx="94" cy="46" rx="10" ry="30" fill="${P1.s}"/><ellipse cx="94" cy="48" rx="5" ry="22" fill="${PK.l}"/>`
    + `<ellipse cx="82" cy="126" rx="34" ry="36" fill="${P1.l}"/><ellipse cx="116" cy="144" rx="12" ry="12" fill="${C.white.l}"/>`
    + circ(80, 84, 26, P1.l)
    + circ(70, 80, 3.2, D.s) + circ(90, 80, 3.2, D.s)
    + `<ellipse cx="80" cy="90" rx="5" ry="3.5" fill="${PK.s}"/>`
    + `<ellipse cx="66" cy="158" rx="14" ry="7" fill="${P1.s}"/><ellipse cx="96" cy="158" rx="14" ry="7" fill="${P1.s}"/>`;
}
function bird(k){
  const P1 = colour(k, "blue"), Y = C.yellow, D = C.dark;
  return ground(80, 164, 44, 7, 0.22)
    + line("M72 132L66 156M88 132L94 156", Y.s, 4)
    + `<path d="M108 106L142 94L134 118Z" fill="${P1.s}"/>`
    + `<ellipse cx="82" cy="108" rx="36" ry="28" fill="${P1.l}"/>`
    + `<path d="M62 104Q88 92 108 112Q86 124 62 104Z" fill="${P1.s}"/>`
    + circ(54, 84, 20, P1.l)
    + `<path d="M36 82L18 88L36 94Z" fill="${Y.l}"/>`
    + circ(48, 80, 3.2, D.s);
}
function carrot(k){
  const P1 = colour(k, "orange"), G = C.green;
  return ground(80, 166, 36, 7, 0.25)
    + `<path d="M80 48L62 20L76 42L80 14L84 42L98 20L80 48Z" fill="${G.l}"/>`
    + `<path d="M56 50Q80 42 104 50L84 162Q80 170 76 162Z" fill="${P1.l}"/>`
    + `<path d="M80 46Q94 46 104 50L84 162Q82 166 80 166Z" fill="${P1.s}" opacity="0.45"/>`
    + line("M64 74H82M72 96H92M68 118H84", P1.s, 2.5);
}
function coat(k){
  const P1 = colour(k, "blue"), D = C.dark;
  return ground(80, 166, 52, 8, 0.25)
    + `<path d="M54 38H106L134 74L120 124L106 118V158H54V118L40 124L26 74Z" fill="${P1.l}"/>`
    + `<path d="M80 38H106L134 74L120 124L106 118V158H80Z" fill="${P1.s}" opacity="0.4"/>`
    + `<path d="M66 38L80 62L94 38" fill="${P1.s}"/>`
    + line("M80 62V158", P1.s, 2.5)
    + circ(74, 82, 3, D.s) + circ(74, 102, 3, D.s) + circ(74, 122, 3, D.s);
}


function school(k){
  const P1 = colour(k, "brick"), R = C.red, Y = C.yellow;
  return ground(80, 166, 68, 9, 0.25)
    + rect(18, 74, 124, 88, P1.l, 4) + rect(80, 74, 62, 88, P1.s, 4)
    + `<path d="M12 76L80 34L148 76Z" fill="${R.l}"/>`
    + `<path d="M80 34L148 76H80Z" fill="${R.s}" opacity="0.5"/>`
    + rect(66, 20, 28, 22, C.cream.l, 3) + circ(80, 31, 6, Y.l)
    + rect(66, 114, 28, 48, C.wood.s, 3) + rect(70, 118, 20, 44, C.wood.l, 2)
    + rect(30, 92, 24, 22, C.glass.l, 2) + rect(106, 92, 24, 22, C.glass.l, 2)
    + rect(30, 124, 24, 22, C.glass.l, 2) + rect(106, 124, 24, 22, C.glass.l, 2);
}


function wardrobe(k){
  const P1 = colour(k, "wood"), G = C.gold;
  return ground(80, 168, 56, 8, 0.28)
    + rect(32, 24, 96, 136, P1.s, 5) + rect(32, 24, 90, 132, P1.l, 5)
    + rect(28, 20, 104, 10, P1.s, 3) + rect(36, 156, 12, 10, P1.s, 2) + rect(112, 156, 12, 10, P1.s, 2)
    + line("M78 30V154", P1.s, 3)
    + rect(40, 36, 32, 108, P1.m, 3) + rect(84, 36, 32, 108, P1.m, 3)
    + circ(70, 92, 3.5, G.l) + circ(86, 92, 3.5, G.l);
}


/* (.119 Stage 10 flat-tone drawings) hen, roof, branch, banknote, bedroom, fruit, coin, sofa */
function hen(k){
  const B = colour(k, "orange"), W = C.red, Y = C.yellow, D = C.dark;
  return ground(80, 173, 40, 8, 0.26) +
    `<path d="M72 150 L68 170 M68 170 L60 172 M68 170 L74 172 M90 150 L92 170 M92 170 L84 172 M92 170 L98 172" stroke="${Y.s}" stroke-width="3.5" stroke-linecap="round" fill="none"/>` +
    `<path d="M46 118 C46 92 70 86 96 96 C116 96 126 112 122 132 C116 150 96 154 74 154 C54 154 44 138 46 118 Z" fill="${B.l}"/>` +
    `<path d="M114 102 L134 86 L130 110 L138 116 L118 122 Z" fill="${B.s}"/>` +
    `<circle cx="56" cy="90" r="17" fill="${B.l}"/>` +
    `<path d="M46 74 C44 64 52 62 55 70 C58 62 66 64 64 74 Z" fill="${W.l}"/>` +
    `<polygon points="40,88 26,93 40,97" fill="${Y.l}"/>` +
    `<circle cx="48" cy="100" r="4" fill="${W.s}"/>` +
    `<circle cx="50" cy="87" r="2.6" fill="${D.s}"/>` +
    `<path d="M68 114 C82 108 102 114 104 128 C94 138 76 138 66 130 Z" fill="${B.r}"/>`;
}
function roof(k){
  const R = colour(k, "red"), W = C.cream, S = C.stone, D = C.dark;
  return ground(80, 173, 56, 8, 0.26) +
    `<rect x="34" y="122" width="92" height="48" rx="2" fill="${W.l}"/>` +
    `<rect x="66" y="138" width="28" height="32" rx="2" fill="${S.l}"/>` +
    `<polygon points="20,124 80,66 140,124" fill="${R.l}"/>` +
    `<polygon points="80,66 140,124 126,124 80,80" fill="${R.s}"/>` +
    `<rect x="104" y="72" width="16" height="30" fill="${S.s}"/>` +
    `<rect x="101" y="68" width="22" height="6" rx="1" fill="${D.l}"/>` +
    `<path d="M36 110 H124 M50 96 H110 M64 82 H96" stroke="${R.s}" stroke-width="2" opacity=".45"/>`;
}
function branch(k){
  const W = colour(k, "wood"), G = C.green;
  return ground(80, 170, 50, 7, 0.24) +
    `<path d="M22 146 C52 134 94 114 136 96" stroke="${W.s}" stroke-width="10" stroke-linecap="round" fill="none"/>` +
    `<path d="M64 128 C72 108 82 96 96 86" stroke="${W.l}" stroke-width="6" stroke-linecap="round" fill="none"/>` +
    `<path d="M98 112 C110 120 120 126 132 128" stroke="${W.l}" stroke-width="5" stroke-linecap="round" fill="none"/>` +
    `<ellipse cx="52" cy="118" rx="14" ry="8" transform="rotate(-32 52 118)" fill="${G.l}"/>` +
    `<ellipse cx="98" cy="82" rx="15" ry="8" transform="rotate(-24 98 82)" fill="${G.r}"/>` +
    `<ellipse cx="128" cy="88" rx="15" ry="8" transform="rotate(-15 128 88)" fill="${G.l}"/>` +
    `<ellipse cx="130" cy="128" rx="13" ry="7" transform="rotate(18 130 128)" fill="${G.s}"/>`;
}
function banknote(k){
  const G = colour(k, "green");
  return ground(80, 166, 52, 7, 0.24) +
    `<rect x="20" y="76" width="120" height="70" rx="6" fill="${G.l}"/>` +
    `<rect x="28" y="84" width="104" height="54" rx="4" fill="${G.r}" stroke="${G.s}" stroke-width="2"/>` +
    `<circle cx="80" cy="111" r="18" fill="${G.l}"/>` +
    `<circle cx="80" cy="111" r="11" fill="${G.r}"/>` +
    `<circle cx="42" cy="96" r="5" fill="${G.s}"/><circle cx="118" cy="126" r="5" fill="${G.s}"/>` +
    `<rect x="38" y="120" width="18" height="4" rx="2" fill="${G.s}"/><rect x="104" y="94" width="18" height="4" rx="2" fill="${G.s}"/>`;
}
function bedroom(k){
  const W = C.cream, F = C.wood, B = colour(k, "blue"), P1 = C.white;
  return ground(80, 174, 60, 8, 0.25) +
    `<rect x="18" y="54" width="124" height="114" rx="4" fill="${W.l}"/>` +
    `<rect x="18" y="138" width="124" height="30" fill="${F.r}"/>` +
    `<rect x="96" y="66" width="32" height="34" rx="2" fill="${C.glass.l}" stroke="${F.s}" stroke-width="3"/>` +
    `<path d="M112 66 V100 M96 83 H128" stroke="${F.s}" stroke-width="2"/>` +
    `<rect x="26" y="106" width="8" height="52" rx="2" fill="${F.s}"/>` +
    `<rect x="26" y="128" width="86" height="24" rx="4" fill="${B.l}"/>` +
    `<rect x="34" y="116" width="24" height="14" rx="5" fill="${P1.l}"/>` +
    `<rect x="56" y="124" width="56" height="22" rx="4" fill="${B.r}"/>` +
    `<rect x="26" y="148" width="86" height="8" fill="${F.l}"/>`;
}
function fruit(k){
  const R = C.red, Y = C.yellow, O = colour(k, "orange"), G = C.green, B = C.wood;
  return ground(80, 173, 46, 8, 0.25) +
    `<path d="M36 138 Q80 176 124 138 Z" fill="${B.s}"/>` +
    `<circle cx="58" cy="126" r="18" fill="${R.l}"/>` +
    `<circle cx="96" cy="124" r="19" fill="${O.l}"/>` +
    `<path d="M62 110 C70 90 100 84 114 96 C98 100 82 108 74 120 Z" fill="${Y.l}"/>` +
    `<ellipse cx="62" cy="106" rx="7" ry="4" transform="rotate(-25 62 106)" fill="${G.l}"/>` +
    `<circle cx="52" cy="120" r="4" fill="#fff" opacity=".35"/>` +
    `<circle cx="90" cy="118" r="4" fill="#fff" opacity=".35"/>`;
}
function coin(k){
  const G = colour(k, "gold");
  return ground(80, 172, 36, 7, 0.24) +
    `<circle cx="80" cy="114" r="44" fill="${G.s}"/>` +
    `<circle cx="80" cy="112" r="41" fill="${G.l}"/>` +
    `<circle cx="80" cy="112" r="31" fill="${G.r}" stroke="${G.s}" stroke-width="2.5"/>` +
    `<polygon points="80,90 86,106 102,106 89,116 94,132 80,122 66,132 71,116 58,106 74,106" fill="${G.l}"/>`;
}
function sofa(k){
  const P1 = colour(k, "blue"), W = C.wood;
  return ground(80, 173, 56, 8, 0.25) +
    `<rect x="30" y="152" width="10" height="18" rx="2" fill="${W.s}"/>` +
    `<rect x="120" y="152" width="10" height="18" rx="2" fill="${W.s}"/>` +
    `<rect x="26" y="88" width="108" height="44" rx="12" fill="${P1.s}"/>` +
    `<rect x="34" y="114" width="46" height="28" rx="6" fill="${P1.l}"/>` +
    `<rect x="82" y="114" width="44" height="28" rx="6" fill="${P1.l}"/>` +
    `<rect x="18" y="106" width="18" height="48" rx="8" fill="${P1.r}"/>` +
    `<rect x="124" y="106" width="18" height="48" rx="8" fill="${P1.r}"/>` +
    `<rect x="26" y="138" width="108" height="18" rx="4" fill="${P1.s}"/>`;
}

function pencil(k){
  const B = colour(k, "yellow");
  return ground(80, 174, 48, 7, 0.22) +
    `<g transform="translate(80 112) rotate(-32)">` +
    `<rect x="-50" y="-10" width="84" height="20" rx="2" fill="${B.l}" stroke="${B.s}" stroke-width="2"/>` +
    `<rect x="-50" y="-4" width="84" height="8" fill="${B.r}" opacity="0.45"/>` +
    `<rect x="-64" y="-10" width="14" height="20" rx="3" fill="#f48fb1" stroke="#ad1457" stroke-width="2"/>` +
    `<rect x="-53" y="-10" width="6" height="20" fill="#cbd5e1" stroke="#64748b" stroke-width="1.5"/>` +
    `<polygon points="34,-10 58,0 34,10" fill="#f3d5a5" stroke="#8d6e63" stroke-width="2"/>` +
    `<polygon points="49,-4 58,0 49,4" fill="#1e293b"/>` +
    `</g>`;
}
function lemon(k){
  const B = colour(k, "yellow");
  return ground(80, 174, 42, 7, 0.22) +
    `<ellipse cx="80" cy="118" rx="46" ry="30" fill="${B.l}" stroke="${B.s}" stroke-width="2.5"/>` +
    `<circle cx="34" cy="118" r="6" fill="${B.l}" stroke="${B.s}" stroke-width="2"/>` +
    `<circle cx="126" cy="118" r="6" fill="${B.l}" stroke="${B.s}" stroke-width="2"/>` +
    `<path d="M76 88 Q96 66 114 82 Q98 98 76 88 Z" fill="#2e7d32" stroke="#1b5e20" stroke-width="2"/>` +
    `<ellipse cx="66" cy="106" rx="14" ry="5" fill="#fffde7" opacity="0.65"/>`;
}
function colourSwatch(k){
  return ground(80, 174, 48, 7, 0.20) +
    `<rect x="26" y="76" width="108" height="72" rx="12" fill="#fffaf0" stroke="#7c6f64" stroke-width="3"/>` +
    `<circle cx="52" cy="112" r="14" fill="#e53935"/>` +
    `<circle cx="80" cy="112" r="14" fill="#1e88e5"/>` +
    `<circle cx="108" cy="112" r="14" fill="#43a047"/>`;
}
function gift(k){
  const B = colour(k, "red"), R = (B === C.yellow ? C.red : C.yellow);
  return ground(80, 174, 48, 8, 0.25) +
    `<rect x="34" y="88" width="92" height="78" rx="6" fill="${B.l}"/>` +
    `<rect x="30" y="72" width="100" height="22" rx="5" fill="${B.r}"/>` +
    `<rect x="72" y="72" width="16" height="94" fill="${R.l}"/>` +
    `<rect x="34" y="116" width="92" height="14" fill="${R.l}"/>` +
    `<path d="M80 72 C62 48 40 58 54 72 C62 76 74 74 80 72 Z" fill="${R.r}"/>` +
    `<path d="M80 72 C98 48 120 58 106 72 C98 76 86 74 80 72 Z" fill="${R.r}"/>` +
    `<circle cx="80" cy="71" r="7" fill="${R.s}"/>`;
}
function guitar(k){
  const W = colour(k, "brown"), N = C.wood, S = C.grey;
  return ground(80, 174, 38, 7, 0.25) +
    `<rect x="74" y="24" width="12" height="70" rx="3" fill="${N.s}"/>` +
    `<rect x="70" y="18" width="20" height="16" rx="4" fill="${N.r}"/>` +
    `<circle cx="67" cy="23" r="2.5" fill="${S.l}"/><circle cx="67" cy="29" r="2.5" fill="${S.l}"/>` +
    `<circle cx="93" cy="23" r="2.5" fill="${S.l}"/><circle cx="93" cy="29" r="2.5" fill="${S.l}"/>` +
    `<ellipse cx="80" cy="108" rx="28" ry="22" fill="${W.l}"/>` +
    `<ellipse cx="80" cy="142" rx="38" ry="28" fill="${W.l}"/>` +
    `<ellipse cx="80" cy="142" rx="34" ry="24" fill="${W.r}"/>` +
    `<circle cx="80" cy="116" r="12" fill="${N.s}"/>` +
    `<rect x="66" y="146" width="28" height="7" rx="2" fill="${N.s}"/>` +
    `<line x1="77" y1="30" x2="77" y2="146" stroke="#f5f0e4" stroke-width="1.2"/>` +
    `<line x1="80" y1="30" x2="80" y2="146" stroke="#f5f0e4" stroke-width="1.2"/>` +
    `<line x1="83" y1="30" x2="83" y2="146" stroke="#f5f0e4" stroke-width="1.2"/>`;
}
function rug(k){
  const P = colour(k, "red"), A = (P === C.yellow ? C.blue : C.yellow), B = C.cream;
  let fr = "";
  for (let y = 70; y <= 148; y += 8) fr += `<line x1="16" y1="${y}" x2="26" y2="${y}" stroke="${B.s}" stroke-width="2.5"/><line x1="134" y1="${y}" x2="144" y2="${y}" stroke="${B.s}" stroke-width="2.5"/>`;
  return ground(80, 168, 60, 8, 0.22) + fr +
    `<rect x="26" y="64" width="108" height="90" rx="5" fill="${P.s}"/>` +
    `<rect x="33" y="71" width="94" height="76" rx="3" fill="${P.l}"/>` +
    `<rect x="42" y="80" width="76" height="58" rx="2" fill="none" stroke="${A.l}" stroke-width="4"/>` +
    `<polygon points="80,88 102,109 80,130 58,109" fill="${A.r}"/>` +
    `<polygon points="80,98 91,109 80,120 69,109" fill="${B.l}"/>`;
}
function ice_cream(k){
  const S1 = colour(k, "pink"), S2 = (S1 === C.yellow ? C.pink : C.yellow), W = C.wood;
  return ground(80, 174, 28, 6, 0.24) +
    `<polygon points="56,100 104,100 80,170" fill="${W.l}"/>` +
    `<path d="M62 108 L94 128 M68 126 L88 140 M98 108 L66 128 M92 126 L72 140" stroke="${W.s}" stroke-width="2"/>` +
    `<circle cx="66" cy="86" r="22" fill="${S1.l}"/>` +
    `<circle cx="94" cy="86" r="22" fill="${S2.l}"/>` +
    `<circle cx="80" cy="64" r="22" fill="${S1.r}"/>` +
    `<circle cx="80" cy="40" r="7" fill="${C.red.l}"/>` +
    `<path d="M80 34 Q86 24 94 26" fill="none" stroke="${C.green.s}" stroke-width="2.5" stroke-linecap="round"/>`;
}
function mirror(k){
  const F = colour(k, "gold"), G = C.blue;
  return ground(80, 174, 34, 7, 0.24) +
    `<rect x="74" y="138" width="12" height="28" rx="4" fill="${F.s}"/>` +
    `<ellipse cx="80" cy="166" rx="28" ry="6" fill="${F.r}"/>` +
    `<ellipse cx="80" cy="88" rx="44" ry="56" fill="${F.s}"/>` +
    `<ellipse cx="80" cy="88" rx="36" ry="48" fill="#d9eef8"/>` +
    `<path d="M58 64 L78 44 M54 88 L98 46 M68 118 L106 80" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity=".75"/>` +
    `<ellipse cx="80" cy="88" rx="36" ry="48" fill="none" stroke="${G.l}" stroke-width="2" opacity=".35"/>`;
}
function turtle(k){
  const S = colour(k, "green"), H = C.green;
  return ground(80, 168, 52, 8, 0.25) +
    `<ellipse cx="52" cy="152" rx="12" ry="9" fill="${H.s}"/>` +
    `<ellipse cx="102" cy="152" rx="12" ry="9" fill="${H.s}"/>` +
    `<path d="M116 126 Q134 114 140 124 Q142 136 126 138 L114 138 Z" fill="${H.l}"/>` +
    `<circle cx="132" cy="124" r="3" fill="#231f20"/>` +
    `<path d="M36 142 C36 92 118 92 118 142 Z" fill="${S.s}"/>` +
    `<path d="M44 138 C46 100 108 100 110 138 Z" fill="${S.l}"/>` +
    `<polygon points="77,106 92,118 86,134 68,134 62,118" fill="${S.r}"/>` +
    `<rect x="34" y="138" width="86" height="9" rx="4" fill="${H.r}"/>`;
}
function basket(k){
  const W = colour(k, "brown");
  return ground(80, 174, 50, 8, 0.25) +
    `<path d="M44 102 C44 48 116 48 116 102" fill="none" stroke="${W.s}" stroke-width="9" stroke-linecap="round"/>` +
    `<path d="M32 102 L128 102 L116 164 L44 164 Z" fill="${W.l}"/>` +
    `<rect x="28" y="96" width="104" height="14" rx="6" fill="${W.r}"/>` +
    `<line x1="38" y1="122" x2="122" y2="122" stroke="${W.s}" stroke-width="3"/>` +
    `<line x1="41" y1="142" x2="119" y2="142" stroke="${W.s}" stroke-width="3"/>` +
    `<line x1="60" y1="108" x2="64" y2="164" stroke="${W.s}" stroke-width="3"/>` +
    `<line x1="80" y1="108" x2="80" y2="164" stroke="${W.s}" stroke-width="3"/>` +
    `<line x1="100" y1="108" x2="96" y2="164" stroke="${W.s}" stroke-width="3"/>`;
}
function feather(k){
  const P = colour(k, "blue"), Q = C.cream;
  return ground(80, 174, 34, 6, 0.22) +
    `<path d="M40 162 C44 106 76 46 122 30 C118 82 94 128 46 154 Z" fill="${P.l}"/>` +
    `<path d="M46 154 C74 114 96 76 122 30 C110 46 80 68 62 100 Z" fill="${P.r}" opacity=".75"/>` +
    `<path d="M32 170 Q76 104 120 34" fill="none" stroke="${Q.s}" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M62 110 L76 116 M74 90 L90 96 M88 70 L102 74" stroke="${P.s}" stroke-width="2" stroke-linecap="round"/>`;
}
function arrow_left(k){
  const B = colour(k, "blue");
  return ground(80, 174, 46, 7, 0.2) +
    `<rect x="74" y="122" width="12" height="48" rx="4" fill="${C.grey.s}"/>` +
    `<rect x="18" y="48" width="124" height="78" rx="14" fill="${B.s}"/>` +
    `<rect x="23" y="53" width="114" height="68" rx="10" fill="${B.l}"/>` +
    `<path d="M112 87 H54" stroke="#ffffff" stroke-width="14" stroke-linecap="round"/>` +
    `<path d="M74 65 L46 87 L74 109" fill="none" stroke="#ffffff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function arrow_right(k){
  const B = colour(k, "blue");
  return ground(80, 174, 46, 7, 0.2) +
    `<rect x="74" y="122" width="12" height="48" rx="4" fill="${C.grey.s}"/>` +
    `<rect x="18" y="48" width="124" height="78" rx="14" fill="${B.s}"/>` +
    `<rect x="23" y="53" width="114" height="68" rx="10" fill="${B.l}"/>` +
    `<path d="M48 87 H106" stroke="#ffffff" stroke-width="14" stroke-linecap="round"/>` +
    `<path d="M86 65 L114 87 L86 109" fill="none" stroke="#ffffff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function calendar(k, spec){
  const _cv = String((spec && spec.value) || "").toLowerCase();
  if(_cv.endsWith(" mai")){
    const num = _cv.split(" ")[0];
    return ground(80, 174, 48, 7, 0.22) +
      `<rect x="24" y="40" width="112" height="124" rx="12" fill="#fffdf8" stroke="#c8c0b4" stroke-width="3"/>` +
      `<path d="M24 52 Q24 40 36 40 H124 Q136 40 136 52 V76 H24 Z" fill="${C.red.l}"/>` +
      `<rect x="46" y="28" width="10" height="22" rx="5" fill="#5a5248"/><rect x="104" y="28" width="10" height="22" rx="5" fill="#5a5248"/>` +
      `<text x="80" y="65" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="16" fill="#ffffff">MAI</text>` +
      `<text x="80" y="136" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="58" fill="#1e293b">${num}</text>`;
  }
  const looks = (spec && spec.looks) || [];
  const rawVal = ((spec && spec.value) || "").toLowerCase();
  if (rawVal === "jamais" || rawVal === "toujours") {
    const isNever = rawVal === "jamais";
    const hdr = isNever ? C.red : C.green;
    let marks = "";
    for (let i = 0; i < 7; i++) {
      const cx = 36 + i * 14.5;
      if (isNever) {
        marks += `<circle cx="${cx.toFixed(1)}" cy="124" r="6" fill="#fde8e8" stroke="${C.red.l}" stroke-width="1.5"/>` +
                 `<path d="M${(cx-3).toFixed(1)} 121 L${(cx+3).toFixed(1)} 127 M${(cx+3).toFixed(1)} 121 L${(cx-3).toFixed(1)} 127" stroke="${C.red.d}" stroke-width="1.8" stroke-linecap="round"/>`;
      } else {
        marks += `<circle cx="${cx.toFixed(1)}" cy="124" r="6" fill="#e4f5ea" stroke="${C.green.l}" stroke-width="1.5"/>` +
                 `<path d="M${(cx-3.2).toFixed(1)} 124 L${(cx-0.8).toFixed(1)} 126.8 L${(cx+3.4).toFixed(1)} 121" fill="none" stroke="${C.green.d}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
    }
    const big = isNever
      ? `<circle cx="80" cy="96" r="16" fill="#fde8e8" stroke="${C.red.l}" stroke-width="3"/><path d="M72 88 L88 104 M88 88 L72 104" stroke="${C.red.d}" stroke-width="4" stroke-linecap="round"/>`
      : `<circle cx="80" cy="96" r="16" fill="#e4f5ea" stroke="${C.green.l}" stroke-width="3"/><path d="M71 96 L77 103 L90 89" fill="none" stroke="${C.green.d}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    return ground(80, 174, 48, 7, 0.22) +
      `<rect x="24" y="40" width="112" height="124" rx="12" fill="#fffdf8" stroke="#c8c0b4" stroke-width="3"/>` +
      `<path d="M24 52 Q24 40 36 40 H124 Q136 40 136 52 V72 H24 Z" fill="${hdr.l}"/>` +
      `<rect x="46" y="28" width="10" height="22" rx="5" fill="#5a5248"/><rect x="104" y="28" width="10" height="22" rx="5" fill="#5a5248"/>` +
      big + marks;
  }
  if (rawVal === "hier" || rawVal === "aujourd'hui" || rawVal === "demain") {
    const slot = rawVal === "hier" ? 0 : rawVal === "aujourd'hui" ? 1 : 2;
    const hdr = slot === 0 ? C.purple : slot === 1 ? C.green : C.blue;
    const xs = [44, 80, 116];
    let boxes = "";
    for (let i = 0; i < 3; i++) {
      const act = i === slot;
      boxes += `<rect x="${xs[i]-13}" y="94" width="26" height="32" rx="6" fill="${act ? hdr.l : '#efeae1'}" stroke="${act ? hdr.d : '#c8c0b4'}" stroke-width="${act ? 2.5 : 1.5}"/>`;
      if (act) boxes += `<circle cx="${xs[i]}" cy="110" r="6" fill="#ffffff"/>`;
    }
    const arrow = slot === 0
      ? `<path d="M80 86 Q62 72 44 86" fill="none" stroke="${hdr.d}" stroke-width="3.2" stroke-linecap="round"/><path d="M49 80 L43 87 L51 89" fill="none" stroke="${hdr.d}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
      : slot === 2
      ? `<path d="M80 86 Q98 72 116 86" fill="none" stroke="${hdr.d}" stroke-width="3.2" stroke-linecap="round"/><path d="M111 80 L117 87 L109 89" fill="none" stroke="${hdr.d}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<circle cx="80" cy="82" r="5" fill="${hdr.d}"/>`;
    return ground(80, 174, 48, 7, 0.22) +
      `<rect x="24" y="40" width="112" height="124" rx="12" fill="#fffdf8" stroke="#c8c0b4" stroke-width="3"/>` +
      `<path d="M24 52 Q24 40 36 40 H124 Q136 40 136 52 V68 H24 Z" fill="${hdr.l}"/>` +
      `<rect x="46" y="28" width="10" height="22" rx="5" fill="#5a5248"/><rect x="104" y="28" width="10" height="22" rx="5" fill="#5a5248"/>` +
      arrow + boxes +
      `<line x1="36" y1="144" x2="124" y2="144" stroke="#d5cdc0" stroke-width="2.5" stroke-linecap="round"/>` +
      `<circle cx="${xs[slot]}" cy="144" r="5.5" fill="${hdr.l}"/>`;
  }
  const day = (spec && spec.value) || looks.find(x => /^(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)$/i.test(x)) || "lundi";
  const idx = ["lundi","mardi","mercredi","jeudi","vendredi","samedi","dimanche"].indexOf(day.toLowerCase());
  const hdr = [C.red, C.blue, C.green, C.orange, C.purple, C.yellow, C.pink][idx >= 0 ? idx : 0];
  const lbl = day.slice(0, 3).toUpperCase();
  const num = (idx >= 0 ? idx + 1 : 1);
  let dots = "";
  for (let i = 0; i < 7; i++) {
    const cx = 36 + i * 14.5;
    dots += `<circle cx="${cx.toFixed(1)}" cy="144" r="${i === idx ? 5.2 : 3.2}" fill="${i === idx ? hdr.l : '#c8c0b4'}"/>`;
  }
  return ground(80, 174, 48, 7, 0.22) +
    `<rect x="24" y="40" width="112" height="124" rx="12" fill="#fffdf8" stroke="#c8c0b4" stroke-width="3"/>` +
    `<path d="M24 52 Q24 40 36 40 H124 Q136 40 136 52 V76 H24 Z" fill="${hdr.l}"/>` +
    `<rect x="46" y="28" width="10" height="22" rx="5" fill="#5a5248"/>` +
    `<rect x="104" y="28" width="10" height="22" rx="5" fill="#5a5248"/>` +
    `<text x="80" y="65" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="18" font-weight="800" fill="#ffffff">${lbl}</text>` +
    `<text x="80" y="122" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="44" font-weight="800" fill="#2a2522">${num}</text>` +
    dots;
}
function empty_table(k){
  const W = colour(k, "brown");
  return ground(80, 174, 58, 8, 0.22) +
    `<rect x="30" y="114" width="10" height="54" rx="2" fill="${W.s}"/>` +
    `<rect x="120" y="114" width="10" height="54" rx="2" fill="${W.s}"/>` +
    `<rect x="46" y="114" width="8" height="44" rx="2" fill="${W.r}"/>` +
    `<rect x="106" y="114" width="8" height="44" rx="2" fill="${W.r}"/>` +
    `<polygon points="18,108 142,108 128,88 32,88" fill="${W.l}"/>` +
    `<rect x="18" y="106" width="124" height="12" rx="3" fill="${W.s}"/>`;
}
function bike_rider(k, spec){
  const looks = (spec && spec.looks) || [];
  const isW = looks.includes("woman");
  const top = colour(k, isW ? "red" : "blue");
  const hair = isW ? "#5b3a24" : "#3a2d24";
  return ground(80, 174, 58, 7, 0.22) +
    `<circle cx="46" cy="142" r="24" fill="none" stroke="#363c46" stroke-width="5.5"/>` +
    `<circle cx="116" cy="142" r="24" fill="none" stroke="#363c46" stroke-width="5.5"/>` +
    `<circle cx="46" cy="142" r="4" fill="#363c46"/><circle cx="116" cy="142" r="4" fill="#363c46"/>` +
    `<path d="M46 142 L74 108 L108 108 L116 142 M74 108 L80 142 L46 142 M104 94 L118 94" fill="none" stroke="#c94b4b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M68 106 L80 134" stroke="#475569" stroke-width="8" stroke-linecap="round"/>` +
    `<path d="M72 72 L68 106 L94 94" fill="none" stroke="${top.l}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M78 78 L108 94" stroke="#e5b899" stroke-width="7" stroke-linecap="round"/>` +
    (isW ? `<path d="M62 46 Q52 60 58 76 Q68 72 74 66 Z" fill="${hair}"/>` : "") +
    `<circle cx="76" cy="52" r="14" fill="#e5b899"/>` +
    `<path d="M63 50 Q76 34 89 50 Q84 42 76 42 Q68 42 63 50 Z" fill="${hair}"/>` +
    `<circle cx="82" cy="51" r="2" fill="#231f20"/>` +
    `<path d="M78 58 Q83 61 86 58" fill="none" stroke="#8a4b38" stroke-width="2" stroke-linecap="round"/>`;
}


function forest(k){
  return ground(80, 174, 62, 8, 0.24) +
    `<ellipse cx="80" cy="170" rx="64" ry="9" fill="#82b86d"/>` +
    `<rect x="42" y="132" width="10" height="38" rx="2" fill="#7d5638"/>` +
    `<polygon points="47,68 24,136 70,136" fill="#2f7d44"/><polygon points="47,48 29,104 65,104" fill="#3c9453"/>` +
    `<rect x="106" y="136" width="10" height="34" rx="2" fill="#7d5638"/>` +
    `<polygon points="111,76 89,140 133,140" fill="#2a6e3c"/><polygon points="111,56 93,108 129,108" fill="#388a4e"/>` +
    `<rect x="74" y="128" width="12" height="44" rx="2" fill="#6b462b"/>` +
    `<polygon points="80,50 50,134 110,134" fill="#276e3a"/><polygon points="80,32 56,96 104,96" fill="#3ea158"/>`;
}
function castle(k){
  return ground(80, 174, 60, 8, 0.24) +
    `<rect x="42" y="76" width="76" height="94" fill="#d8cfc0" stroke="#9e927f" stroke-width="2.5"/>` +
    `<rect x="24" y="54" width="26" height="116" fill="#cfc4b2" stroke="#9e927f" stroke-width="2.5"/>` +
    `<rect x="110" y="54" width="26" height="116" fill="#cfc4b2" stroke="#9e927f" stroke-width="2.5"/>` +
    `<polygon points="37,26 20,56 54,56" fill="#4f6d9a"/><polygon points="123,26 106,56 140,56" fill="#4f6d9a"/>` +
    `<rect x="52" y="64" width="12" height="14" fill="#d8cfc0" stroke="#9e927f" stroke-width="2"/>` +
    `<rect x="74" y="64" width="12" height="14" fill="#d8cfc0" stroke="#9e927f" stroke-width="2"/>` +
    `<rect x="96" y="64" width="12" height="14" fill="#d8cfc0" stroke="#9e927f" stroke-width="2"/>` +
    `<path d="M64 170 V132 A16 16 0 0 1 96 132 V170 Z" fill="#6e4b30" stroke="#4f341f" stroke-width="2.5"/>` +
    `<rect x="33" y="78" width="8" height="16" rx="4" fill="#4a4038"/><rect x="119" y="78" width="8" height="16" rx="4" fill="#4a4038"/>`;
}
function pool(k){
  return ground(80, 172, 62, 8, 0.18) +
    `<path d="M22 112 L42 78 H138 L118 112 Z" fill="#e6dfd3" stroke="#b8ae9e" stroke-width="3"/>` +
    `<path d="M22 112 H118 L138 78 V138 L118 164 H22 Z" fill="#d4cab8" stroke="#b8ae9e" stroke-width="2.5"/>` +
    `<path d="M30 108 L46 84 H130 L114 108 Z" fill="#46b6e6"/>` +
    `<path d="M30 108 H114 L130 84 V126 L114 152 H30 Z" fill="#2d9fd4" opacity="0.88"/>` +
    `<path d="M44 96 Q58 92 72 96 T100 96" fill="none" stroke="#b6ebff" stroke-width="2.8" stroke-linecap="round"/>` +
    `<path d="M48 134 Q66 128 84 134 T112 134" fill="none" stroke="#8fdfff" stroke-width="2.8" stroke-linecap="round"/>` +
    `<path d="M108 62 V90 M120 62 V90 M108 72 H120 M108 82 H120" stroke="#cfd8df" stroke-width="3.5" stroke-linecap="round"/>`;
}
function piano(k){
  return ground(80, 174, 58, 8, 0.24) +
    `<rect x="26" y="46" width="108" height="96" rx="6" fill="#2b2726" stroke="#181514" stroke-width="3"/>` +
    `<rect x="34" y="142" width="12" height="28" rx="2" fill="#2b2726"/>` +
    `<rect x="114" y="142" width="12" height="28" rx="2" fill="#2b2726"/>` +
    `<rect x="30" y="96" width="100" height="32" rx="2" fill="#fffdf8" stroke="#181514" stroke-width="2"/>` +
    `<path d="M44 96 V128 M58 96 V128 M72 96 V128 M86 96 V128 M100 96 V128 M114 96 V128" stroke="#c8c0b4" stroke-width="1.5"/>` +
    `<rect x="40" y="96" width="8" height="19" rx="1" fill="#181514"/><rect x="54" y="96" width="8" height="19" rx="1" fill="#181514"/>` +
    `<rect x="82" y="96" width="8" height="19" rx="1" fill="#181514"/><rect x="96" y="96" width="8" height="19" rx="1" fill="#181514"/><rect x="110" y="96" width="8" height="19" rx="1" fill="#181514"/>` +
    `<rect x="64" y="156" width="32" height="8" rx="2" fill="#c9a24b"/>`;
}
function plant(k){
  return ground(80, 174, 34, 6, 0.22) +
    `<path d="M54 114 H106 L98 168 H62 Z" fill="#c7683e" stroke="#8f4524" stroke-width="2.5"/>` +
    `<rect x="49" y="106" width="62" height="12" rx="4" fill="#d9774c" stroke="#8f4524" stroke-width="2.5"/>` +
    `<path d="M80 106 Q78 72 80 42" fill="none" stroke="#2d7a42" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M80 96 Q50 86 44 62 Q66 64 80 86 Z" fill="#46a35c" stroke="#2a6e3b" stroke-width="2"/>` +
    `<path d="M80 92 Q110 82 116 58 Q94 60 80 82 Z" fill="#3c9451" stroke="#2a6e3b" stroke-width="2"/>` +
    `<path d="M80 70 Q56 52 56 34 Q76 42 80 62 Z" fill="#52b568" stroke="#2a6e3b" stroke-width="2"/>` +
    `<path d="M80 68 Q104 50 104 32 Q84 40 80 60 Z" fill="#46a35c" stroke="#2a6e3b" stroke-width="2"/>`;
}
function lion(k){
  return ground(80, 174, 46, 7, 0.22) +
    `<ellipse cx="86" cy="134" rx="34" ry="22" fill="#e6a944" stroke="#b57a22" stroke-width="2.5"/>` +
    `<rect x="60" y="148" width="11" height="24" rx="5" fill="#e6a944" stroke="#b57a22" stroke-width="2"/>` +
    `<rect x="102" y="148" width="11" height="24" rx="5" fill="#e6a944" stroke="#b57a22" stroke-width="2"/>` +
    `<path d="M118 128 Q138 118 134 100" fill="none" stroke="#b57a22" stroke-width="4" stroke-linecap="round"/>` +
    `<circle cx="134" cy="98" r="6" fill="#9c541a"/>` +
    `<circle cx="64" cy="88" r="32" fill="#a85b1c" stroke="#7d3f10" stroke-width="2.5"/>` +
    `<circle cx="44" cy="66" r="8" fill="#e6a944" stroke="#a85b1c" stroke-width="2"/><circle cx="84" cy="66" r="8" fill="#e6a944" stroke="#a85b1c" stroke-width="2"/>` +
    `<circle cx="64" cy="90" r="22" fill="#f0ba56"/>` +
    `<circle cx="56" cy="86" r="3" fill="#2a221d"/><circle cx="72" cy="86" r="3" fill="#2a221d"/>` +
    `<polygon points="60,94 68,94 64,99" fill="#5a3418"/>` +
    `<path d="M58 103 Q64 107 70 103" fill="none" stroke="#5a3418" stroke-width="2" stroke-linecap="round"/>`;
}
function tv(k){
  return ground(80, 174, 54, 7, 0.22) +
    `<line x1="62" y1="30" x2="78" y2="54" stroke="#5a5a5a" stroke-width="3.5" stroke-linecap="round"/>` +
    `<line x1="98" y1="30" x2="82" y2="54" stroke="#5a5a5a" stroke-width="3.5" stroke-linecap="round"/>` +
    `<rect x="24" y="54" width="112" height="92" rx="12" fill="#3a3d42" stroke="#222428" stroke-width="3"/>` +
    `<rect x="34" y="64" width="76" height="72" rx="6" fill="#6cc4e8" stroke="#222428" stroke-width="2"/>` +
    `<path d="M40 74 L58 74 M40 82 L50 82" stroke="#c8f0ff" stroke-width="3" stroke-linecap="round"/>` +
    `<circle cx="122" cy="78" r="6" fill="#d9d5cc"/><circle cx="122" cy="98" r="6" fill="#d9d5cc"/>` +
    `<rect x="116" y="114" width="12" height="16" rx="2" fill="#5c6066"/>` +
    `<rect x="66" y="146" width="28" height="12" fill="#2c2e33"/><rect x="48" y="158" width="64" height="10" rx="4" fill="#3a3d42"/>`;
}

function empty_room(k, spec){
  const alt = k.has("b") || (spec && spec.value === "b");
  const wall = alt ? "#ece4d8" : "#e5edf4";
  const floor = alt ? "#d7c5ac" : "#cfc2ae";
  return ground(80, 174, 58, 7, 0.18) +
    `<rect x="16" y="28" width="128" height="136" rx="12" fill="${wall}" stroke="#b9b2a8" stroke-width="2.5"/>` +
    `<polygon points="16,132 144,132 144,164 16,164" fill="${floor}"/>` +
    `<line x1="16" y1="132" x2="144" y2="132" stroke="#b0a28f" stroke-width="2"/>` +
    `<rect x="34" y="46" width="38" height="44" rx="4" fill="#d9eef8" stroke="#9aa8b5" stroke-width="2.5"/>` +
    `<line x1="53" y1="46" x2="53" y2="90" stroke="#9aa8b5" stroke-width="2"/><line x1="34" y1="68" x2="72" y2="68" stroke="#9aa8b5" stroke-width="2"/>` +
    `<rect x="94" y="54" width="32" height="78" rx="3" fill="#c9b498" stroke="#9b876d" stroke-width="2"/>` +
    `<circle cx="120" cy="95" r="2.8" fill="#7c6850"/>` +
    `<ellipse cx="64" cy="148" rx="22" ry="6" fill="none" stroke="#a69784" stroke-width="2" stroke-dasharray="4 4"/>`;
}
function meal_well(k, spec){
  return ground(80, 174, 54, 7, 0.22) +
    `<ellipse cx="80" cy="126" rx="54" ry="26" fill="#fffdf8" stroke="#c8c0b4" stroke-width="3"/>` +
    `<ellipse cx="80" cy="126" rx="38" ry="17" fill="#f5f1e8" stroke="#ded7ca" stroke-width="2"/>` +
    `<circle cx="72" cy="122" r="2.5" fill="#d4a373"/><circle cx="89" cy="128" r="2" fill="#d4a373"/><circle cx="80" cy="133" r="1.8" fill="#d4a373"/>` +
    `<rect x="18" y="102" width="6" height="44" rx="3" fill="#9aa4b0"/><path d="M18 102 V90 M21 102 V90 M24 102 V90" stroke="#9aa4b0" stroke-width="2" stroke-linecap="round"/>` +
    `<rect x="136" y="102" width="6" height="44" rx="3" fill="#9aa4b0"/><path d="M136 102 Q142 86 142 102 Z" fill="#9aa4b0"/>` +
    `<circle cx="80" cy="56" r="22" fill="#e4f5ea" stroke="${C.green.l}" stroke-width="3"/>` +
    `<path d="M70 56 L77 64 L92 48" fill="none" stroke="${C.green.d}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function meal_lots(k, spec){
  let stack = "";
  for (let i = 0; i < 4; i++) {
    const y = 148 - i * 14;
    stack += `<ellipse cx="80" cy="${y}" rx="46" ry="13" fill="#fffdf8" stroke="#c8c0b4" stroke-width="2.5"/>` +
             `<ellipse cx="80" cy="${y - 2}" rx="34" ry="8" fill="#f2ede3"/>`;
  }
  return ground(80, 174, 56, 7, 0.22) + stack +
    `<ellipse cx="32" cy="144" rx="18" ry="9" fill="#e89a4c" stroke="#c7792e" stroke-width="2"/>` +
    `<ellipse cx="128" cy="144" rx="18" ry="9" fill="#e89a4c" stroke="#c7792e" stroke-width="2"/>` +
    `<circle cx="80" cy="50" r="20" fill="#fef3c7" stroke="${C.orange.l}" stroke-width="3"/>` +
    `<path d="M70 50 H90 M80 40 V60" stroke="${C.orange.d}" stroke-width="4.5" stroke-linecap="round"/>`;
}
function mystery_box(k, spec){
  const v = String((spec && spec.value) || "").toLowerCase();
  const isQui = v === "qui";
  const badge = isQui
    ? `<circle cx="80" cy="54" r="14" fill="#94a3b8"/><path d="M58 84 Q80 68 102 84" fill="#94a3b8"/>`
    : v === "ou_voiture"
    ? `<rect x="52" y="54" width="56" height="22" rx="7" fill="${C.red.l}"/><circle cx="64" cy="78" r="7" fill="#334155"/><circle cx="96" cy="78" r="7" fill="#334155"/>`
    : v === "ou_train"
    ? `<rect x="48" y="50" width="64" height="26" rx="6" fill="${C.blue.l}"/><circle cx="62" cy="79" r="6" fill="#334155"/><circle cx="98" cy="79" r="6" fill="#334155"/>`
    : `<rect x="56" y="48" width="48" height="32" rx="4" fill="${C.green.l}"/><line x1="80" y1="48" x2="80" y2="80" stroke="#ffffff" stroke-width="2.5"/>`;
  return ground(80, 174, 52, 7, 0.22) +
    `<rect x="26" y="34" width="108" height="128" rx="16" fill="#f1f5f9" stroke="#64748b" stroke-width="3" stroke-dasharray="7 5"/>` +
    badge +
    `<text x="80" y="144" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="56" fill="#475569">?</text>`;
}
function quant_set(k, spec){
  const v = String((spec && spec.value) || "all_book").toLowerCase();
  const isAll = v.startsWith("all_");
  const itemKind = v.replace(/^(all_|some_)/, "");
  const cols = isAll ? 6 : 6;
  const active = isAll ? 6 : 2;
  const pal = itemKind === "train" ? C.blue : itemKind === "ball" ? C.red : itemKind === "dog" ? C.orange : C.green;
  let cells = "";
  for (let i = 0; i < cols; i++) {
    const cx = 42 + (i % 3) * 38;
    const cy = 66 + Math.floor(i / 3) * 52;
    const on = i < active;
    const fill = on ? pal.l : "#e2e8f0";
    const stroke = on ? pal.d : "#cbd5e1";
    if (itemKind === "ball") {
      cells += `<circle cx="${cx}" cy="${cy}" r="14" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>`;
    } else if (itemKind === "train") {
      cells += `<rect x="${cx-15}" y="${cy-10}" width="30" height="18" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="2"/>` +
               `<circle cx="${cx-8}" cy="${cy+11}" r="3.5" fill="${stroke}"/><circle cx="${cx+8}" cy="${cy+11}" r="3.5" fill="${stroke}"/>`;
    } else if (itemKind === "dog") {
      cells += `<ellipse cx="${cx}" cy="${cy+2}" rx="13" ry="10" fill="${fill}" stroke="${stroke}" stroke-width="2"/>` +
               `<circle cx="${cx-8}" cy="${cy-8}" r="5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>` +
               `<circle cx="${cx+8}" cy="${cy-8}" r="5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
    } else {
      cells += `<rect x="${cx-12}" y="${cy-15}" width="24" height="30" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="2"/>` +
               `<line x1="${cx-5}" y1="${cy-15}" x2="${cx-5}" y2="${cy+15}" stroke="#ffffff" stroke-width="2"/>`;
    }
  }
  const ring = isAll
    ? `<rect x="18" y="34" width="124" height="122" rx="14" fill="#f8fafc" stroke="${pal.l}" stroke-width="4"/>`
    : `<rect x="18" y="34" width="124" height="122" rx="14" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2.5"/>` +
      `<rect x="24" y="44" width="76" height="44" rx="10" fill="none" stroke="${pal.l}" stroke-width="3.5" stroke-dasharray="5 3"/>`;
  return ground(80, 174, 54, 7, 0.2) + ring + cells;
}
function season_scene(k, spec){
  const v = String((spec && spec.value) || "hiver").toLowerCase();
  const isSummer = v === "ete" || v === "été";
  if (isSummer) {
    return ground(80, 174, 54, 7, 0.2) +
      `<rect x="18" y="28" width="124" height="136" rx="16" fill="#fef3c7" stroke="#f59e0b" stroke-width="3"/>` +
      `<circle cx="80" cy="76" r="24" fill="#f59e0b"/>` +
      `<g stroke="#f59e0b" stroke-width="4" stroke-linecap="round">` +
      `<line x1="80" y1="38" x2="80" y2="46"/><line x1="80" y1="106" x2="80" y2="114"/>` +
      `<line x1="42" y1="76" x2="50" y2="76"/><line x1="110" y1="76" x2="118" y2="76"/>` +
      `<line x1="53" y1="49" x2="59" y2="55"/><line x1="101" y1="97" x2="107" y2="103"/>` +
      `<line x1="107" y1="49" x2="101" y2="55"/><line x1="59" y1="97" x2="53" y2="103"/>` +
      `</g>` +
      `<path d="M18 134 Q50 120 80 132 Q112 144 142 130 V164 H18 Z" fill="#38bdf8"/>` +
      `<rect x="122" y="106" width="10" height="44" rx="5" fill="#ffffff" stroke="#b91c1c" stroke-width="2"/>` +
      `<rect x="125" y="112" width="4" height="34" rx="2" fill="#ef4444"/><circle cx="127" cy="148" r="7" fill="#ef4444"/>`;
  }
  return ground(80, 174, 54, 7, 0.2) +
    `<rect x="18" y="28" width="124" height="136" rx="16" fill="#dbeafe" stroke="#3b82f6" stroke-width="3"/>` +
    `<g stroke="#2563eb" stroke-width="3.5" stroke-linecap="round">` +
    `<line x1="80" y1="44" x2="80" y2="108"/><line x1="48" y1="76" x2="112" y2="76"/>` +
    `<line x1="57" y1="53" x2="103" y2="99"/><line x1="103" y1="53" x2="57" y2="99"/>` +
    `</g>` +
    `<circle cx="80" cy="76" r="8" fill="#ffffff" stroke="#2563eb" stroke-width="2.5"/>` +
    `<path d="M18 138 Q56 124 88 138 Q116 146 142 134 V164 H18 Z" fill="#ffffff"/>` +
    `<rect x="122" y="106" width="10" height="44" rx="5" fill="#ffffff" stroke="#1d4ed8" stroke-width="2"/>` +
    `<rect x="125" y="134" width="4" height="12" rx="2" fill="#3b82f6"/><circle cx="127" cy="148" r="7" fill="#3b82f6"/>`;
}
function think_act(k, spec){
  const v = String((spec && spec.value) || "jump").toLowerCase();
  const icon = v === "jump"
    ? `<circle cx="96" cy="50" r="8" fill="#1e293b"/><path d="M96 58 V74 M84 64 L96 60 L108 64 M96 74 L86 84 M96 74 L106 84" stroke="#1e293b" stroke-width="3.5" stroke-linecap="round"/><path d="M96 92 L96 84 M91 88 L96 83 L101 88" stroke="${C.blue.l}" stroke-width="2.5" stroke-linecap="round" fill="none"/>`
    : v === "dance"
    ? `<circle cx="96" cy="52" r="8" fill="#1e293b"/><path d="M96 60 V76 M84 56 L96 64 L110 54 M96 76 L86 90 M96 76 L108 86" stroke="#1e293b" stroke-width="3.5" stroke-linecap="round"/><text x="116" y="54" font-size="18" fill="${C.purple.l}">♪</text>`
    : v === "travel"
    ? `<rect x="80" y="58" width="32" height="24" rx="4" fill="${C.orange.l}" stroke="${C.orange.d}" stroke-width="2"/><path d="M90 58 V52 H102 V58" fill="none" stroke="${C.orange.d}" stroke-width="2.5"/><path d="M74 48 L118 42 L106 50" fill="none" stroke="${C.blue.l}" stroke-width="3" stroke-linecap="round"/>`
    : `<path d="M82 82 L108 52 L114 58 L88 88 L78 90 Z" fill="${C.green.l}" stroke="${C.green.d}" stroke-width="2"/><path d="M76 92 Q92 86 112 92" fill="none" stroke="#475569" stroke-width="2.5" stroke-linecap="round"/>`;
  return ground(80, 174, 52, 7, 0.2) +
    `<circle cx="40" cy="126" r="16" fill="#f4cfa8" stroke="#8b6b4e" stroke-width="2.5"/>` +
    `<path d="M22 162 Q40 144 58 162" fill="${C.blue.l}"/>` +
    `<circle cx="62" cy="108" r="4" fill="#ffffff" stroke="#64748b" stroke-width="2"/>` +
    `<circle cx="70" cy="96" r="6" fill="#ffffff" stroke="#64748b" stroke-width="2"/>` +
    `<ellipse cx="96" cy="68" rx="40" ry="32" fill="#ffffff" stroke="#64748b" stroke-width="2.8"/>` +
    icon;
}


function wheel(k){
  const col = k.cn === "red" ? "#C93B32" : k.cn === "blue" ? "#3B6EA5" : k.cn === "green" ? "#3E8B5B" : "#38414C";
  let out = ground(80, 166, 52, 9, 0.25);
  out += `<circle cx="80" cy="100" r="56" fill="#2A3038"/><circle cx="80" cy="100" r="40" fill="#DDE4EC"/><circle cx="80" cy="100" r="34" fill="${col}"/>`;
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    out += `<line x1="80" y1="100" x2="${(80 + Math.cos(a)*34).toFixed(1)}" y2="${(100 + Math.sin(a)*34).toFixed(1)}" stroke="#F5F7FA" stroke-width="5" stroke-linecap="round"/>`;
  }
  out += `<circle cx="80" cy="100" r="11" fill="#F5F7FA"/><circle cx="80" cy="100" r="5" fill="#5A6472"/>`;
  return out;
}
function juice(k){
  const liq = k.cn === "red" ? "#D64545" : k.cn === "green" ? "#72B043" : k.cn === "blue" ? "#5B8EC9" : "#F39C2A";
  let out = ground(80, 166, 36, 8, 0.22);
  out += `<line x1="94" y1="30" x2="112" y2="16" stroke="#E04E4E" stroke-width="5" stroke-linecap="round"/>`;
  out += `<line x1="84" y1="128" x2="94" y2="30" stroke="#E04E4E" stroke-width="5" stroke-linecap="round"/>`;
  out += `<path d="M48 48 L112 48 L102 158 Q80 164 58 158 Z" fill="#E8F3FA" opacity="0.72" stroke="#9AB8CC" stroke-width="2.5"/>`;
  out += `<path d="M52 72 L108 72 L100 154 Q80 160 60 154 Z" fill="${liq}"/>`;
  out += `<ellipse cx="80" cy="72" rx="28" ry="6" fill="#FFD17A" opacity="0.85"/>`;
  out += `<ellipse cx="80" cy="48" rx="32" ry="7" fill="none" stroke="#9AB8CC" stroke-width="2.5"/>`;
  return out;
}
function crowd_act(k, spec){
  const v = String((spec && spec.value) || "danse_0");
  const isJump = v.startsWith("saute");
  const dy = isJump ? -14 : 0;
  let out = `<rect x="10" y="18" width="140" height="156" rx="14" fill="#F4F0E4" stroke="#D8CFBE" stroke-width="2"/>`;
  out += ground(80, 162, 60, 9, 0.22);
  const cols = ["#D45646", "#3D7AB5", "#439962"];
  const xs = [44, 80, 116];
  xs.forEach((x, i) => {
    const oy = dy + (i === 1 ? -6 : 0);
    out += `<circle cx="${x}" cy="${74+oy}" r="12" fill="#F2C6A0"/>`;
    out += `<path d="M${x-11} ${88+oy} Q${x} ${84+oy} ${x+11} ${88+oy} L${x+13} ${128+oy} L${x-13} ${128+oy} Z" fill="${cols[i]}"/>`;
    out += `<line x1="${x-10}" y1="${96+oy}" x2="${x-20}" y2="${isJump?74+oy:82+oy}" stroke="${cols[i]}" stroke-width="5" stroke-linecap="round"/>`;
    out += `<line x1="${x+10}" y1="${96+oy}" x2="${x+20}" y2="${isJump?74+oy:82+oy}" stroke="${cols[i]}" stroke-width="5" stroke-linecap="round"/>`;
    out += `<line x1="${x-5}" y1="${128+oy}" x2="${x-8}" y2="${154+oy}" stroke="#394452" stroke-width="5" stroke-linecap="round"/>`;
    out += `<line x1="${x+5}" y1="${128+oy}" x2="${x+8}" y2="${154+oy}" stroke="#394452" stroke-width="5" stroke-linecap="round"/>`;
  });
  out += `<text x="80" y="42" text-anchor="middle" font-size="18" fill="#D45646">♪ ♪ ♪</text>`;
  return out;
}
function curtain_act(k, spec){
  const v = String((spec && spec.value) || "danse_0");
  const isJump = v.startsWith("saute");
  let out = `<rect x="10" y="18" width="140" height="156" rx="14" fill="#F4F0E4" stroke="#D8CFBE" stroke-width="2"/>`;
  out += `<rect x="24" y="34" width="112" height="126" rx="6" fill="#E6DFCE"/>`;
  // Silhouette behind translucent curtain
  const oy = isJump ? -14 : 0;
  out += `<g opacity="0.45"><circle cx="80" cy="${78+oy}" r="13" fill="#44505E"/><path d="M68 ${94+oy} L92 ${94+oy} L96 ${132+oy} L64 ${132+oy} Z" fill="#44505E"/><line x1="68" y1="${100+oy}" x2="52" y2="${82+oy}" stroke="#44505E" stroke-width="5" stroke-linecap="round"/><line x1="92" y1="${100+oy}" x2="108" y2="${82+oy}" stroke="#44505E" stroke-width="5" stroke-linecap="round"/></g>`;
  // Curtain folds + rod
  out += `<rect x="24" y="34" width="112" height="126" rx="6" fill="#8A3E4A" opacity="0.32"/>`;
  for (let x = 36; x <= 124; x += 22) out += `<line x1="${x}" y1="34" x2="${x}" y2="160" stroke="#7A2F3B" stroke-width="2" opacity="0.38"/>`;
  out += `<line x1="18" y1="34" x2="142" y2="34" stroke="#5E4B3C" stroke-width="5" stroke-linecap="round"/>`;
  out += `<text x="80" y="114" text-anchor="middle" font-size="28" font-weight="700" fill="#FFFFFF">?</text>`;
  return out;
}
function near_far(k, spec){
  const v = String((spec && spec.value) || "book_near_0");
  const isFar = v.includes("_far_");
  const kind = v.split("_")[0];
  let out = `<rect x="10" y="16" width="140" height="158" rx="14" fill="#EBF3FA" stroke="#C9D8E6" stroke-width="2"/>`;
  out += `<path d="M10 112 L150 112 L150 174 L10 174 Z" fill="#C9E0B8"/>`;
  out += `<path d="M58 174 L74 112 L86 112 L102 174 Z" fill="#E6D9BE"/>`;
  const drawObj = (cx, cy, sc) => {
    const col = kind === "book" ? "#C9473D" : kind === "train" ? "#3B6EA5" : kind === "dog" ? "#9C6B3B" : "#448E5B";
    return `<g transform="translate(${cx} ${cy}) scale(${sc})"><rect x="-18" y="-14" width="36" height="28" rx="6" fill="${col}" stroke="#FFFFFF" stroke-width="2"/><circle cx="0" cy="0" r="6" fill="#FFF4D6"/></g>`;
  };
  if (isFar) {
    out += drawObj(80, 106, 0.45);
    out += `<path d="M80 156 L80 124 M72 132 L80 122 L88 132" fill="none" stroke="#C9473D" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else {
    out += drawObj(80, 146, 1.15);
    out += `<path d="M80 86 L80 118 M72 110 L80 120 L88 110" fill="none" stroke="#2A8048" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return out;
}
function size_pair(k, spec){
  const v = String((spec && spec.value) || "train_book_big_0");
  const isHouseCar = v.startsWith("house_car") || v.startsWith("car_house");
  const bigLeft = v.endsWith("_big_0") || v.endsWith("_big_1") || v.endsWith("_big_2") || v.endsWith("_big_3") || v.includes("_big_");
  let out = ground(80, 166, 66, 9, 0.22);
  const cBig = isHouseCar ? "#D47A3E" : "#3B6EA5";
  const cSm  = isHouseCar ? "#C9473D" : "#439962";
  if (bigLeft) {
    out += `<rect x="18" y="48" width="76" height="114" rx="10" fill="${cBig}" stroke="#2A3A4A" stroke-width="2.5"/>`;
    out += `<rect x="108" y="122" width="34" height="40" rx="6" fill="${cSm}" stroke="#2A3A4A" stroke-width="2"/>`;
  } else {
    out += `<rect x="18" y="122" width="34" height="40" rx="6" fill="${cSm}" stroke="#2A3A4A" stroke-width="2"/>`;
    out += `<rect x="66" y="48" width="76" height="114" rx="10" fill="${cBig}" stroke="#2A3A4A" stroke-width="2.5"/>`;
  }
  return out;
}
function place_group(k, spec){
  const v = String((spec && spec.value) || "ils_parc_0");
  const isParc = v.includes("parc");
  const isPlage = v.includes("plage");
  const isShop = v.includes("magasin");
  const isPlural = v.startsWith("ils_") || v.startsWith("elles_");
  const isFem = v.startsWith("elles_");
  const bg = isParc ? "#E4F4E7" : isPlage ? "#E2F2FC" : isShop ? "#F5ECF7" : "#F8EFE2";
  let out = `<rect x="10" y="16" width="140" height="158" rx="14" fill="${bg}" stroke="#D0C7B5" stroke-width="2"/>`;
  if (isParc) {
    out += `<circle cx="122" cy="64" r="24" fill="#59A35B"/><rect x="118" y="84" width="8" height="42" fill="#8C5B32"/>`;
    out += `<rect x="10" y="124" width="140" height="50" fill="#8AC47A"/>`;
  } else if (isPlage) {
    out += `<circle cx="122" cy="46" r="15" fill="#F2C94C"/><rect x="10" y="102" width="140" height="24" fill="#4BA3D9"/><rect x="10" y="126" width="140" height="48" fill="#F2D79B"/>`;
  } else if (isShop) {
    out += `<rect x="90" y="60" width="52" height="66" fill="#F7EFE4" stroke="#9B829E" stroke-width="2"/><path d="M86 60 L146 60 L142 74 L90 74 Z" fill="#C9453E"/><rect x="102" y="88" width="28" height="22" fill="#D5ECFA" stroke="#7A8A99" stroke-width="1.5"/>`;
    out += `<rect x="10" y="126" width="140" height="48" fill="#DED8CE"/>`;
  } else {
    out += `<polygon points="88,68 118,40 144,68" fill="#C95642"/><rect x="94" y="68" width="44" height="58" fill="#F2DFC4" stroke="#B59B78" stroke-width="2"/><rect x="110" y="96" width="14" height="30" fill="#7D5636"/>`;
    out += `<rect x="10" y="126" width="140" height="48" fill="#D9CEB8"/>`;
  }
  const xs = isPlural ? [40, 74] : [56];
  const shirt = isFem ? "#C94E78" : "#3B6EA5";
  xs.forEach(x => {
    out += `<circle cx="${x}" cy="96" r="11" fill="#F2C6A0"/>`;
    out += `<path d="M${x-11} 109 L${x+11} 109 L${x+(isFem?15:10)} 144 L${x-(isFem?15:10)} 144 Z" fill="${shirt}"/>`;
    out += `<line x1="${x-4}" y1="144" x2="${x-5}" y2="164" stroke="#394452" stroke-width="4.5" stroke-linecap="round"/>`;
    out += `<line x1="${x+4}" y1="144" x2="${x+5}" y2="164" stroke="#394452" stroke-width="4.5" stroke-linecap="round"/>`;
  });
  return out;
}
function skill_badge(k, spec){
  const v = String((spec && spec.value) || "nager_yes_0");
  const isYes = v.includes("_yes_");
  const act = v.split("_")[0];
  const bg = act === "sauter" ? "#DDF0FA" : act === "danser" ? "#FBF0DC" : "#EFE8FA";
  const ico = act === "sauter" ? "〰" : act === "danser" ? "♪" : "♫";
  let out = `<rect x="12" y="18" width="136" height="154" rx="16" fill="${bg}" stroke="#C9D0D8" stroke-width="2"/>`;
  out += `<text x="80" y="88" text-anchor="middle" font-size="44" fill="#3B5B78">${ico}</text>`;
  if (isYes) {
    out += `<circle cx="80" cy="136" r="22" fill="#2E9655"/><path d="M69 136 L77 144 L92 127" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else {
    out += `<circle cx="80" cy="136" r="22" fill="#C9453E"/><path d="M71 127 L89 145 M89 127 L71 145" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>`;
  }
  return out;
}
function food_amount(k, spec){
  const v = String((spec && spec.value) || "soup_lots_0");
  const lots = v.includes("_lots_");
  const col = v.startsWith("cheese") ? "#F2C444" : v.startsWith("bread") ? "#C98D49" : "#E06D3B";
  let out = ground(80, 162, 54, 9, 0.24);
  out += `<path d="M26 96 L134 96 Q130 156 80 156 Q30 156 26 96 Z" fill="#F5EFE4" stroke="#9B8E7A" stroke-width="3"/>`;
  if (lots) {
    out += `<ellipse cx="80" cy="94" rx="50" ry="22" fill="${col}"/>`;
    out += `<ellipse cx="80" cy="84" rx="38" ry="14" fill="${col}"/>`;
  } else {
    out += `<ellipse cx="80" cy="132" rx="22" ry="8" fill="${col}"/>`;
  }
  out += `<ellipse cx="80" cy="96" rx="54" ry="11" fill="none" stroke="#9B8E7A" stroke-width="3"/>`;
  return out;
}
function near_obj(k, spec){
  const v = String((spec && spec.value) || "dog_house_near_0");
  const isFar = v.includes("_far_");
  const ref = v.split("_")[1];
  let out = `<rect x="10" y="18" width="140" height="154" rx="14" fill="#EFF6EA" stroke="#C8D6BE" stroke-width="2"/>`;
  out += `<rect x="10" y="122" width="140" height="50" fill="#B8D89E"/>`;
  if (ref === "park") {
    out += `<circle cx="38" cy="84" r="22" fill="#4B944F"/><rect x="34" y="102" width="8" height="32" fill="#7D522D"/>`;
  } else if (ref === "car") {
    out += `<rect x="18" y="104" width="46" height="22" rx="6" fill="#C9473D"/><circle cx="28" cy="128" r="6" fill="#2A3038"/><circle cx="54" cy="128" r="6" fill="#2A3038"/>`;
  } else {
    out += `<polygon points="16,90 40,66 64,90" fill="#C95642"/><rect x="22" y="90" width="36" height="42" fill="#F2DFC4" stroke="#B59B78" stroke-width="2"/>`;
  }
  const ox = isFar ? 126 : 74;
  out += `<circle cx="${ox}" cy="124" r="12" fill="#3B6EA5" stroke="#FFFFFF" stroke-width="2.5"/>`;
  if (isFar) {
    out += `<line x1="68" y1="124" x2="110" y2="124" stroke="#8C4A3A" stroke-width="2.5" stroke-dasharray="5 4"/>`;
  }
  return out;
}


function have_group(k, spec){
  // F-SND-18 & F-PRON-13: two friends holding a shared object (Ils ont ...) or one man (one_*, Il a ...)
  const v = String((spec && spec.value) || "book_0");
  const isOne = v.startsWith("one_");
  const obj = isOne ? v.split("_")[1] : v.split("_")[0];
  let out = `<rect x="10" y="16" width="140" height="158" rx="14" fill="#F5F3EC" stroke="#CFC7B6" stroke-width="2"/>`;
  if (isOne) {
    // One man (Pierre) on left holding the object
    out += `<circle cx="52" cy="58" r="16" fill="#F2C8A0" stroke="#A67B5B" stroke-width="1.5"/>`;
    out += `<path d="M38 52 Q52 38 66 52 Q64 43 52 41 Q40 43 38 52 Z" fill="#6E472B"/>`;
    out += `<circle cx="47" cy="57" r="2" fill="#2A2421"/><circle cx="57" cy="57" r="2" fill="#2A2421"/>`;
    out += `<path d="M47 64 Q52 68 57 64" fill="none" stroke="#8C533D" stroke-width="1.8" stroke-linecap="round"/>`;
    out += `<path d="M32 108 Q34 80 52 80 Q70 80 72 108 Z" fill="#3B6EA5"/>`;
    out += `<path d="M68 92 L92 98" stroke="#3B6EA5" stroke-width="9" stroke-linecap="round"/>`;
    out += `<circle cx="94" cy="99" r="5" fill="#F2C8A0"/>`;
    out += `<g transform="translate(82,66) scale(0.46)">`;
  } else {
    // Two friends (Pierre & Sylvie) side by side holding the object together
    out += `<circle cx="48" cy="54" r="14" fill="#F2C8A0" stroke="#A67B5B" stroke-width="1.5"/>`;
    out += `<path d="M35 49 Q48 37 61 49 Q59 41 48 39 Q37 41 35 49 Z" fill="#6E472B"/>`;
    out += `<circle cx="44" cy="53" r="1.8" fill="#2A2421"/><circle cx="52" cy="53" r="1.8" fill="#2A2421"/>`;
    out += `<path d="M44 59 Q48 63 52 59" fill="none" stroke="#8C533D" stroke-width="1.6" stroke-linecap="round"/>`;
    out += `<path d="M30 98 Q32 74 48 74 Q64 74 66 98 Z" fill="#3B6EA5"/>`;
    out += `<circle cx="112" cy="54" r="14" fill="#F4CEAB" stroke="#A67B5B" stroke-width="1.5"/>`;
    out += `<path d="M97 56 Q97 38 112 38 Q127 38 127 56 L124 68 L100 68 Z" fill="#D9A84E"/>`;
    out += `<circle cx="112" cy="54" r="12" fill="#F4CEAB"/>`;
    out += `<circle cx="108" cy="53" r="1.8" fill="#2A2421"/><circle cx="116" cy="53" r="1.8" fill="#2A2421"/>`;
    out += `<path d="M108 59 Q112 63 116 59" fill="none" stroke="#8C533D" stroke-width="1.6" stroke-linecap="round"/>`;
    out += `<path d="M94 98 Q96 74 112 74 Q128 74 130 98 Z" fill="#C45B6E"/>`;
    out += `<g transform="translate(46,96) scale(0.44)">`;
  }
  if (obj === "train") out += train(k, spec);
  else if (obj === "ball") out += ball(k, spec);
  else if (obj === "hat") out += hat(k, spec);
  else out += book(k, spec);
  out += `</g>`;
  return out;
}
function todo_card(k, spec){
  // F-SV-07: obligation checklist card ("Tu dois partir / dormir / manger / lire ?")
  const v = String((spec && spec.value) || "partir_yes_0");
  const parts = v.split("_");
  const act = parts[0];
  const isYes = parts[1] === "yes";
  let out = `<rect x="12" y="16" width="136" height="158" rx="14" fill="#FFFDF8" stroke="#C9BFA8" stroke-width="2.5"/>`;
  // clipboard top clip
  out += `<rect x="56" y="10" width="48" height="16" rx="5" fill="#7D6B54"/><circle cx="80" cy="16" r="3" fill="#FFFDF8"/>`;
  // activity pictogram in upper center
  if (act === "danser" || act === "partir") {
    out += `<circle cx="62" cy="78" r="9" fill="#3B6EA5"/><circle cx="98" cy="72" r="9" fill="#3B6EA5"/>`;
    out += `<path d="M70 78 L70 42 L106 36 L106 72" fill="none" stroke="#3B6EA5" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else if (act === "dormir") {
    out += `<rect x="34" y="68" width="92" height="18" rx="5" fill="#4B79A8"/><rect x="38" y="58" width="24" height="12" rx="5" fill="#E8EEF5"/><circle cx="106" cy="46" r="12" fill="#F2C94C"/><circle cx="111" cy="43" r="10" fill="#FFFDF8"/>`;
  } else if (act === "manger") {
    out += `<circle cx="80" cy="64" r="24" fill="#F4F0E8" stroke="#B8AFA0" stroke-width="2.5"/><circle cx="80" cy="64" r="15" fill="#E57A44"/>`;
    out += `<line x1="42" y1="46" x2="42" y2="82" stroke="#6C7A89" stroke-width="3.5" stroke-linecap="round"/><line x1="118" y1="46" x2="118" y2="82" stroke="#6C7A89" stroke-width="3.5" stroke-linecap="round"/>`;
  } else {
    // lire
    out += `<path d="M40 44 L80 50 L120 44 L120 88 L80 94 L40 88 Z" fill="#3B6EA5" stroke="#234569" stroke-width="2"/><path d="M44 48 L80 54 L116 48 L116 84 L80 90 L44 84 Z" fill="#FAF6EE"/><line x1="80" y1="52" x2="80" y2="92" stroke="#B5AA98" stroke-width="2"/>`;
  }
  // obligation badge below: exclamation + check (must) vs crossed-out (need not)
  if (isYes) {
    out += `<circle cx="80" cy="134" r="24" fill="#2E9655"/><path d="M68 134 L77 143 L93 125" fill="none" stroke="#FFFFFF" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    out += `<circle cx="118" cy="116" r="11" fill="#D97724"/><rect x="116.5" y="109" width="3" height="9" rx="1.5" fill="#FFF"/><circle cx="118" cy="122" r="1.8" fill="#FFF"/>`;
  } else {
    out += `<circle cx="80" cy="134" r="24" fill="#C9453E"/><path d="M70 124 L90 144 M90 124 L70 144" fill="none" stroke="#FFFFFF" stroke-width="5.5" stroke-linecap="round"/>`;
  }
  return out;
}
function plan_obj(k, spec){
  // F-OBJ-04: learner about to eat/read/drink a specific object ("Oui, je vais le/la manger / lire / boire.")
  const v = String((spec && spec.value) || "apple_0");
  const obj = v.split("_")[0];
  let out = `<rect x="12" y="16" width="136" height="158" rx="14" fill="#F2F7FB" stroke="#C5D5E4" stroke-width="2"/>`;
  // upcoming green forward arrow at top
  out += `<path d="M36 42 L114 42 M102 32 L116 42 L102 52" fill="none" stroke="#2E9655" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  // object centered below
  out += `<g transform="translate(22,42) scale(0.72)">`;
  if (obj === "apple") out += apple(k, spec);
  else if (obj === "cake") out += cake(k, spec);
  else if (obj === "book") out += book(k, spec);
  else if (obj === "coffee") out += coffee(k, spec);
  else out += soup(k, spec);
  out += `</g>`;
  return out;
}
function very_card(k, spec){
  // F-ADJ-11: extreme degree ("très grand / très grande / très petit / très chaud / très froid")
  const v = String((spec && spec.value) || "train_big_0");
  const parts = v.split("_");
  const obj = parts[0];
  const deg = parts[1]; // big, small, hot, cold
  const bg = deg === "hot" ? "#FDF0E8" : deg === "cold" ? "#E8F4FD" : "#F6F3EC";
  let out = `<rect x="10" y="16" width="140" height="158" rx="14" fill="${bg}" stroke="#CFC6B4" stroke-width="2"/>`;
  if (deg === "big") {
    // giant object filling almost the entire frame + upward emphasis chevrons
    out += `<g transform="translate(8,16) scale(0.90)">` + (obj === "house" ? house(k, spec) : train(k, spec)) + `</g>`;
    out += `<path d="M22 40 L30 30 L38 40 M22 50 L30 40 L38 50" fill="none" stroke="#D9534F" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else if (deg === "small") {
    // tiny object in vast empty space with inward arrows
    out += `<g transform="translate(56,96) scale(0.30)">` + (obj === "car" ? car(k, spec) : book(k, spec)) + `</g>`;
    out += `<path d="M40 120 L54 120 M120 120 L106 120 M80 76 L80 92" fill="none" stroke="#3B6EA5" stroke-width="3" stroke-linecap="round"/>`;
  } else if (deg === "hot") {
    // steaming hot coffee/soup with bold red rising steam waves
    out += `<g transform="translate(22,42) scale(0.72)">` + (obj === "soup" ? soup(k, spec) : coffee(k, spec)) + `</g>`;
    out += `<path d="M56 58 Q48 44 58 30 M80 54 Q72 40 82 26 M104 58 Q96 44 106 30" fill="none" stroke="#D9483B" stroke-width="4" stroke-linecap="round"/>`;
  } else {
    // freezing cold soup/coffee with snowflakes & ice-blue aura
    out += `<g transform="translate(22,42) scale(0.72)">` + (obj === "soup" ? soup(k, spec) : coffee(k, spec)) + `</g>`;
    [[44,44],[80,34],[116,44]].forEach(([cx,cy]) => {
      out += `<path d="M${cx-9} ${cy} L${cx+9} ${cy} M${cx} ${cy-9} L${cx} ${cy+9} M${cx-6} ${cy-6} L${cx+6} ${cy+6} M${cx+6} ${cy-6} L${cx-6} ${cy+6}" stroke="#2E86C1" stroke-width="2.5" stroke-linecap="round"/>`;
    });
  }
  return out;
}
function place_card_go(k, spec){
  // F-OBJ-10 (go yes/no) & F-ETV-01 (past/hier visited place)
  const v = String((spec && spec.value) || "park_yes_0");
  const parts = v.split("_");
  const pl = parts[0];   // park, beach, shop, station, house
  const mode = parts[1]; // yes, no, past
  let out = `<rect x="10" y="16" width="140" height="158" rx="14" fill="#F5F3EC" stroke="#CFC7B6" stroke-width="2"/>`;
  out += `<g transform="translate(26,20) scale(0.68)">`;
  if (pl === "park") out += park(k, spec);
  else if (pl === "beach") out += beach(k, spec);
  else if (pl === "shop") out += shop(k, spec);
  else if (pl === "station") out += station(k, spec);
  else out += house(k, spec);
  out += `</g>`;
  const who = parts[2] || "";
  if (who === "il" || who === "elle") {
    out += `<circle cx="34" cy="38" r="16" fill="#FFFDF8" stroke="${who === "il" ? "#3B6EA5" : "#C45B6E"}" stroke-width="2.5"/>`;
    if (who === "il") {
      out += `<circle cx="34" cy="35" r="8" fill="#F2C8A0"/><path d="M26 32 Q34 24 42 32 Z" fill="#6E472B"/><path d="M25 50 Q34 43 43 50" fill="#3B6EA5"/>`;
    } else {
      out += `<path d="M24 38 Q24 25 34 25 Q44 25 44 38 L42 46 L26 46 Z" fill="#D9A84E"/><circle cx="34" cy="35" r="7.5" fill="#F4CEAB"/><path d="M25 50 Q34 43 43 50" fill="#C45B6E"/>`;
    }
  }
  if (mode === "yes") {
    out += `<circle cx="118" cy="144" r="19" fill="#2E9655"/><path d="M108 144 L126 144 M119 136 L128 144 L119 152" fill="none" stroke="#FFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else if (mode === "no") {
    out += `<circle cx="118" cy="144" r="19" fill="#C9453E"/><path d="M110 136 L126 152 M126 136 L110 152" fill="none" stroke="#FFF" stroke-width="4" stroke-linecap="round"/>`;
  } else {
    // past (Hier): rewind clock / past badge + optional il/elle mini-avatar
    out += `<rect x="18" y="132" width="52" height="32" rx="7" fill="#4A6482" stroke="#2D4057" stroke-width="2"/>`;
    out += `<path d="M46 148 L32 148 M38 142 L31 148 L38 154" fill="none" stroke="#FFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    out += `<circle cx="56" cy="148" r="8" fill="none" stroke="#FFF" stroke-width="2"/><path d="M56 144 L56 148 L59 150" fill="none" stroke="#FFF" stroke-width="2" stroke-linecap="round"/>`;
    if (mode === "pastyes") {
      out += `<circle cx="118" cy="148" r="18" fill="#2E9655"/><path d="M109 148 L116 155 L128 141" fill="none" stroke="#FFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (mode === "pastno") {
      out += `<circle cx="118" cy="148" r="18" fill="#C9453E"/><path d="M110 140 L126 156 M126 140 L110 156" fill="none" stroke="#FFF" stroke-width="4" stroke-linecap="round"/>`;
    }
  }
  return out;
}


function _miniThing(name, k, spec){
  if (typeof DRAW !== "undefined" && name && typeof DRAW[name] === "function") return DRAW[name](k, spec);
  if (name === "ball") return ball(k, spec);
  if (name === "box") return box(k, spec);
  if (name === "chair") return chair(k, spec);
  if (name === "table") return table(k, spec);
  if (name === "train") return train(k, spec);
  if (name === "house") return house(k, spec);
  if (name === "bus") return bus(k, spec);
  if (name === "car") return car(k, spec);
  if (name === "apple") return apple(k, spec);
  if (name === "pen") return pen(k, spec);
  if (name === "cake") return cake(k, spec);
  if (name === "hat") return hat(k, spec);
  if (name === "bread") return bread(k, spec);
  if (name === "cheese") return cheese(k, spec);
  if (name === "coffee") return coffee(k, spec);
  if (name === "juice") return juice(k, spec);
  if (name === "pizza") return pizza(k, spec);
  if (name === "soup") return soup(k, spec);
  return book(k, spec);
}
function same_size_pair(k, spec){
  // F-CMP-04: two objects drawn at identical height with alignment guides & "=" badge
  const v = String((spec && spec.value) || "ball_box_0");
  const parts = v.split("_");
  const a = parts[0], b = parts[1];
  let out = `<rect x="8" y="16" width="144" height="158" rx="14" fill="#F5F3EC" stroke="#CFC7B6" stroke-width="2"/>`;
  out += `<line x1="16" y1="62" x2="144" y2="62" stroke="#D97B29" stroke-width="2" stroke-dasharray="5 4"/>`;
  out += `<line x1="16" y1="146" x2="144" y2="146" stroke="#D97B29" stroke-width="2" stroke-dasharray="5 4"/>`;
  out += `<g transform="translate(10,58) scale(0.46)">` + _miniThing(a, k, spec) + `</g>`;
  out += `<g transform="translate(82,58) scale(0.46)">` + _miniThing(b, k, spec) + `</g>`;
  out += `<circle cx="80" cy="38" r="14" fill="#2E7D5B"/><path d="M73 35 H87 M73 41 H87" stroke="#FFF" stroke-width="3" stroke-linecap="round"/>`;
  return out;
}
function super_trio(k, spec){
  // F-CMP-05: 3 scaled instances (small, medium, large) with gold arrow highlighting big or small
  const v = String((spec && spec.value) || "book_big_0");
  const parts = v.split("_");
  const obj = parts[0], target = parts[1]; // "big" or "small"
  let out = `<rect x="8" y="16" width="144" height="158" rx="14" fill="#F5F3EC" stroke="#CFC7B6" stroke-width="2"/>`;
  out += `<line x1="16" y1="158" x2="144" y2="158" stroke="#C8C0AE" stroke-width="2"/>`;
  // Small (left), medium (mid), large (right)
  const slots = [
    { x: 12, y: 112, sc: 0.25, cx: 32, cy: 134, r: 22, isTgt: target === "small" },
    { x: 42, y: 88,  sc: 0.38, cx: 72, cy: 122, r: 30, isTgt: false },
    { x: 82, y: 58,  sc: 0.52, cx: 120, cy: 106, r: 38, isTgt: target === "big" },
  ];
  for (const s of slots) {
    if (s.isTgt) {
      out += `<circle cx="${s.cx}" cy="${s.cy}" r="${s.r}" fill="#FFF5D6" stroke="#D99B16" stroke-width="3"/>`;
      out += `<path d="M${s.cx} 26 V${s.cy - s.r - 4} M${s.cx - 8} ${s.cy - s.r - 12} L${s.cx} ${s.cy - s.r - 3} L${s.cx + 8} ${s.cy - s.r - 12}" fill="none" stroke="#D99B16" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    out += `<g transform="translate(${s.x},${s.y}) scale(${s.sc})">` + _miniThing(obj, k, spec) + `</g>`;
  }
  return out;
}
function have_obj(k, spec){
  // F-OBJ-03: Tu as le livre / la pomme / le stylo / la boîte ? -> Oui, je l'ai. / Non, je l'ai pas.
  const v = String((spec && spec.value) || "book_yes_0");
  const parts = v.split("_");
  const obj = parts[0], yes = parts[1] === "yes";
  let out = `<rect x="10" y="16" width="140" height="158" rx="14" fill="#F5F3EC" stroke="#CFC7B6" stroke-width="2"/>`;
  out += `<g transform="translate(26,26) scale(0.66)" opacity="${yes ? 1 : 0.35}">` + _miniThing(obj, k, spec) + `</g>`;
  if (yes) {
    out += `<circle cx="118" cy="142" r="20" fill="#2E9655"/><path d="M108 142 L116 150 L129 134" fill="none" stroke="#FFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else {
    out += `<circle cx="118" cy="142" r="20" fill="#C9453E"/><path d="M110 134 L126 150 M126 134 L110 150" fill="none" stroke="#FFF" stroke-width="4.5" stroke-linecap="round"/>`;
  }
  return out;
}
function act_obj(k, spec){
  // F-OBJ-05 (singular) & F-OBJ-06 (plural): touch / eat object(s) with green check or red cross
  const v = String((spec && spec.value) || "touch_book_yes_0");
  const parts = v.split("_");
  const act = parts[0], obj = parts[1], yes = parts[2] === "yes", pl = parts[3] === "pl";
  let out = `<rect x="10" y="16" width="140" height="158" rx="14" fill="#F5F3EC" stroke="#CFC7B6" stroke-width="2"/>`;
  if (pl) {
    out += `<g transform="translate(14,42) scale(0.44)">` + _miniThing(obj, k, spec) + `</g>`;
    out += `<g transform="translate(76,42) scale(0.44)">` + _miniThing(obj, k, spec) + `</g>`;
  } else {
    out += `<g transform="translate(26,28) scale(0.66)">` + _miniThing(obj, k, spec) + `</g>`;
  }
  // Action cue icon bottom-left: hand pointer (touch) or fork+spoon (eat)
  out += `<circle cx="42" cy="144" r="18" fill="#4A6482"/>`;
  if (act === "eat") {
    out += `<path d="M36 135 V153 M33 135 V142 M39 135 V142 M48 135 V153 M45 135 Q48 132 51 135 Q51 142 48 143 Q45 142 45 135 Z" fill="none" stroke="#FFF" stroke-width="2.2" stroke-linecap="round"/>`;
  } else {
    out += `<path d="M35 146 L42 136 L49 146 M42 136 V153" fill="none" stroke="#FFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  if (yes) {
    out += `<circle cx="118" cy="144" r="19" fill="#2E9655"/><path d="M108 144 L116 152 L129 136" fill="none" stroke="#FFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else {
    out += `<circle cx="118" cy="144" r="19" fill="#C9453E"/><path d="M110 136 L126 152 M126 136 L110 152" fill="none" stroke="#FFF" stroke-width="4" stroke-linecap="round"/>`;
  }
  return out;
}
function cmp_count(k, spec){
  // F-CMP-07: Pierre vs Sylvie holding unequal counts (4 vs 1) of apples/books/balls/hats
  const v = String((spec && spec.value) || "apple_pierre_0");
  const parts = v.split("_");
  const obj = parts[0], winner = parts[1]; // "pierre" or "sylvie"
  const pMore = winner === "pierre";
  let out = `<rect x="8" y="16" width="144" height="158" rx="14" fill="#F5F3EC" stroke="#CFC7B6" stroke-width="2"/>`;
  out += `<line x1="80" y1="24" x2="80" y2="166" stroke="#D4CCB8" stroke-width="2"/>`;
  // Left header: Pierre (blue), Right header: Sylvie (rose)
  out += `<circle cx="44" cy="40" r="14" fill="#3B6EA5"/><circle cx="44" cy="38" r="7" fill="#F2C8A0"/><path d="M37 35 Q44 28 51 35 Z" fill="#6E472B"/>`;
  out += `<circle cx="116" cy="40" r="14" fill="#C45B6E"/><path d="M107 40 Q107 29 116 29 Q125 29 125 40 L123 47 L109 47 Z" fill="#D9A84E"/><circle cx="116" cy="38" r="6.5" fill="#F4CEAB"/>`;
  const fourPos = (ox) => [[ox, 62], [ox + 30, 62], [ox, 108], [ox + 30, 108]];
  const onePos  = (ox) => [[ox + 15, 86]];
  const pSlots = pMore ? fourPos(12) : onePos(12);
  const sSlots = pMore ? onePos(84) : fourPos(84);
  for (const [x, y] of pSlots) out += `<g transform="translate(${x},${y}) scale(0.22)">` + _miniThing(obj, k, spec) + `</g>`;
  for (const [x, y] of sSlots) out += `<g transform="translate(${x},${y}) scale(0.22)">` + _miniThing(obj, k, spec) + `</g>`;
  return out;
}


function action_group(k, spec){
  // F-PRON-14: 1 or 2 people drinking or eating ("ils_drink_0", "elles_drink_0", "il_drink_0", "elle_drink_0", "ils_eat_0", "il_eat_0")
  const v = String((spec && spec.value) || "ils_drink_0");
  const parts = v.split("_");
  const who = parts[0], act = parts[1];
  let out = `<rect x="10" y="16" width="140" height="158" rx="14" fill="#F5F3EC" stroke="#CFC7B6" stroke-width="2"/>`;
  function drawActor(cx, isWoman){
    let s = "";
    if (isWoman) {
      s += `<path d="M${cx-15} 62 Q${cx-15} 42 ${cx} 42 Q${cx+15} 42 ${cx+15} 62 L${cx+12} 76 L${cx-12} 76 Z" fill="#D9A84E"/>`;
      s += `<circle cx="${cx}" cy="60" r="12" fill="#F4CEAB" stroke="#A67B5B" stroke-width="1.4"/>`;
    } else {
      s += `<circle cx="${cx}" cy="60" r="13" fill="#F2C8A0" stroke="#A67B5B" stroke-width="1.4"/>`;
      s += `<path d="M${cx-13} 55 Q${cx} 43 ${cx+13} 55 Q${cx+11} 47 ${cx} 45 Q${cx-11} 47 ${cx-13} 55 Z" fill="#6E472B"/>`;
    }
    s += `<circle cx="${cx-4}" cy="59" r="1.7" fill="#2A2421"/><circle cx="${cx+4}" cy="59" r="1.7" fill="#2A2421"/>`;
    s += `<circle cx="${cx}" cy="66" r="2.6" fill="#8C533D"/>`;
    s += `<path d="M${cx-18} 112 Q${cx-16} 80 ${cx} 80 Q${cx+16} 80 ${cx+18} 112 Z" fill="${isWoman ? "#C45B6E" : "#3B6EA5"}"/>`;
    if (act === "drink") {
      // Raised hand holding a blue glass up to the mouth
      s += `<path d="M${cx+10} 92 L${cx+12} 74" stroke="${isWoman ? "#C45B6E" : "#3B6EA5"}" stroke-width="7" stroke-linecap="round"/>`;
      s += `<rect x="${cx+4}" y="63" width="12" height="15" rx="2" fill="#6EC1E4" stroke="#2D6D8C" stroke-width="1.6"/>`;
      s += `<rect x="${cx+6}" y="67" width="8" height="9" fill="#B8E4F7"/>`;
    } else if (act === "dance") {
      // Both arms raised joyfully dancing + musical notes
      s += `<path d="M${cx-14} 88 L${cx-22} 66" stroke="${isWoman ? "#C45B6E" : "#3B6EA5"}" stroke-width="6.5" stroke-linecap="round"/>`;
      s += `<path d="M${cx+14} 88 L${cx+22} 64" stroke="${isWoman ? "#C45B6E" : "#3B6EA5"}" stroke-width="6.5" stroke-linecap="round"/>`;
      s += `<circle cx="${cx+18}" cy="46" r="3" fill="#B5485D"/><path d="M${cx+21} 46 L${cx+21} 35 L${cx+27} 37" fill="none" stroke="#B5485D" stroke-width="2"/>`;
    } else {
      // Eating a red apple held up to mouth
      s += `<path d="M${cx+10} 92 L${cx+12} 76" stroke="${isWoman ? "#C45B6E" : "#3B6EA5"}" stroke-width="7" stroke-linecap="round"/>`;
      s += `<circle cx="${cx+10}" cy="70" r="7" fill="#D94A38" stroke="#8C2A1E" stroke-width="1.5"/>`;
      s += `<path d="M${cx+10} 63 L${cx+12} 59" stroke="#5A3A22" stroke-width="1.6" stroke-linecap="round"/>`;
    }
    return s;
  }
  if (who === "ils") {
    out += drawActor(52, false) + drawActor(108, true);
  } else if (who === "elles") {
    out += drawActor(52, true) + drawActor(108, true);
  } else if (who === "elle") {
    out += drawActor(80, true);
  } else {
    out += drawActor(80, false);
  }
  // Action icon strip at bottom
  out += `<rect x="24" y="124" width="112" height="36" rx="10" fill="#FFFDF8" stroke="#DDD4C3" stroke-width="1.5"/>`;
  if (act === "drink") {
    out += `<path d="M68 132 L71 152 H89 L92 132 Z" fill="#6EC1E4" stroke="#2D6D8C" stroke-width="2"/>`;
    out += `<path d="M70 139 H90" stroke="#FFF" stroke-width="2"/>`;
  } else {
    out += `<circle cx="80" cy="143" r="10" fill="#D94A38" stroke="#8C2A1E" stroke-width="1.8"/>`;
    out += `<path d="M80 133 Q83 128 87 130" fill="none" stroke="#3B8A4E" stroke-width="2"/>`;
  }
  return out;
}
function seq_two(k, spec){
  // F-LOG-03: 2-panel chronological sequence ("il_dance_jump_first_0", "elle_eat_sing_after_0")
  const v = String((spec && spec.value) || "il_dance_jump_first_0");
  const parts = v.split("_");
  const who = parts[0], a1 = parts[1], a2 = parts[2], focus = parts[3];
  const isW = who === "elle";
  let out = `<rect x="8" y="16" width="144" height="158" rx="14" fill="#F5F3EC" stroke="#CFC7B6" stroke-width="2"/>`;
  // Mini person badge at top
  out += `<circle cx="80" cy="36" r="13" fill="#FFFDF8" stroke="${isW ? "#C45B6E" : "#3B6EA5"}" stroke-width="2.2"/>`;
  if (isW) {
    out += `<path d="M72 38 Q72 27 80 27 Q88 27 88 38 L86 44 L74 44 Z" fill="#D9A84E"/><circle cx="80" cy="35" r="6" fill="#F4CEAB"/>`;
  } else {
    out += `<circle cx="80" cy="35" r="6.5" fill="#F2C8A0"/><path d="M74 33 Q80 26 86 33 Z" fill="#6E472B"/>`;
  }
  function actGlyph(act, x, y){
    if (act === "dance") return `<g transform="translate(${x},${y})"><circle cx="24" cy="16" r="7" fill="#F2C8A0"/><path d="M24 23 V42 M12 30 L24 26 L36 22 M16 54 L24 42 L34 52" stroke="#3B6EA5" stroke-width="4" stroke-linecap="round"/><text x="36" y="16" font-size="13" fill="#D97B29">♪</text></g>`;
    if (act === "jump")  return `<g transform="translate(${x},${y})"><circle cx="24" cy="12" r="7" fill="#F2C8A0"/><path d="M24 19 V35 M12 18 L24 23 L36 18 M15 44 L24 35 L33 44" stroke="#2E7D5B" stroke-width="4" stroke-linecap="round"/><path d="M12 56 H36" stroke="#A69B89" stroke-width="2" stroke-dasharray="3 2"/></g>`;
    if (act === "travel")return `<g transform="translate(${x},${y})"><rect x="8" y="22" width="32" height="22" rx="4" fill="#8B5A2B" stroke="#5A3A1B" stroke-width="2"/><path d="M18 22 V16 H30 V22" fill="none" stroke="#5A3A1B" stroke-width="2.5"/><path d="M10 12 L38 12 M32 8 L38 12 L32 16" fill="none" stroke="#3B6EA5" stroke-width="2.5" stroke-linecap="round"/></g>`;
    if (act === "sleep") return `<g transform="translate(${x},${y})"><rect x="6" y="34" width="36" height="14" rx="4" fill="#5B7DA6"/><circle cx="15" cy="30" r="6" fill="#F2C8A0"/><text x="26" y="22" font-size="12" font-weight="bold" fill="#3B6EA5">Z</text><text x="34" y="14" font-size="14" font-weight="bold" fill="#3B6EA5">Z</text></g>`;
    if (act === "eat")   return `<g transform="translate(${x},${y})"><circle cx="24" cy="34" r="14" fill="#FFF" stroke="#B8AF9E" stroke-width="2"/><circle cx="24" cy="34" r="7" fill="#D94A38"/><path d="M24 27 L26 23" stroke="#5A3A22" stroke-width="2"/></g>`;
    return `<g transform="translate(${x},${y})"><circle cx="24" cy="20" r="8" fill="#F4CEAB"/><path d="M20 23 Q24 27 28 23" fill="none" stroke="#8C533D" stroke-width="2"/><text x="34" y="18" font-size="14" fill="#C45B6E">♫</text><path d="M14 48 Q24 34 34 48 Z" fill="#C45B6E"/></g>`;
  }
  const f1 = focus === "first";
  out += `<rect x="14" y="56" width="56" height="106" rx="10" fill="${f1 ? "#FFF4CF" : "#FFFDF8"}" stroke="${f1 ? "#D99B16" : "#CFC7B6"}" stroke-width="${f1 ? "3.2" : "1.8"}"/>`;
  out += `<rect x="90" y="56" width="56" height="106" rx="10" fill="${!f1 ? "#FFF4CF" : "#FFFDF8"}" stroke="${!f1 ? "#D99B16" : "#CFC7B6"}" stroke-width="${!f1 ? "3.2" : "1.8"}"/>`;
  out += `<circle cx="26" cy="70" r="9" fill="${f1 ? "#D99B16" : "#9E9585"}"/><text x="26" y="74" text-anchor="middle" font-size="11" font-weight="bold" fill="#FFF">1</text>`;
  out += `<circle cx="102" cy="70" r="9" fill="${!f1 ? "#D99B16" : "#9E9585"}"/><text x="102" y="74" text-anchor="middle" font-size="11" font-weight="bold" fill="#FFF">2</text>`;
  out += `<path d="M72 108 H88 M83 103 L88 108 L83 113" fill="none" stroke="#5A534A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  out += actGlyph(a1, 18, 90);
  out += actGlyph(a2, 94, 90);
  return out;
}
function taste_cmp(k, spec){
  // F-CMP-06: food taste comparison ("cake_bread_left_0", "cake_only_bon_0")
  const v = String((spec && spec.value) || "cake_bread_left_0");
  const parts = v.split("_");
  const a = parts[0], b = parts[1], win = parts[2];
  let out = `<rect x="8" y="16" width="144" height="158" rx="14" fill="#F5F3EC" stroke="#CFC7B6" stroke-width="2"/>`;
  if (b === "only") {
    // Single food rated good (1 star)
    out += `<circle cx="80" cy="44" r="14" fill="#FFF4CF" stroke="#D99B16" stroke-width="2"/>`;
    out += `<text x="80" y="50" text-anchor="middle" font-size="18" fill="#D99B16">★</text>`;
    out += `<g transform="translate(36,68) scale(0.55)">` + _miniThing(a, k, spec) + `</g>`;
    return out;
  }
  const lWin = win === "left";
  out += `<rect x="14" y="26" width="60" height="138" rx="10" fill="${lWin ? "#FFF5D6" : "#FFFDF8"}" stroke="${lWin ? "#D99B16" : "#CFC7B6"}" stroke-width="${lWin ? "3" : "1.6"}"/>`;
  out += `<rect x="86" y="26" width="60" height="138" rx="10" fill="${!lWin ? "#FFF5D6" : "#FFFDF8"}" stroke="${!lWin ? "#D99B16" : "#CFC7B6"}" stroke-width="${!lWin ? "3" : "1.6"}"/>`;
  out += `<text x="44" y="50" text-anchor="middle" font-size="${lWin ? "16" : "15"}" fill="${lWin ? "#D99B16" : "#9E9585"}">${lWin ? "★★★" : "★"}</text>`;
  out += `<text x="116" y="50" text-anchor="middle" font-size="${!lWin ? "16" : "15"}" fill="${!lWin ? "#D99B16" : "#9E9585"}">${!lWin ? "★★★" : "★"}</text>`;
  out += `<g transform="translate(12,68) scale(0.40)">` + _miniThing(a, k, spec) + `</g>`;
  out += `<g transform="translate(84,68) scale(0.40)">` + _miniThing(b, k, spec) + `</g>`;
  return out;
}
function same_pair(k, spec){
  // F-OPP-06: him + you holding identical ("same") or different ("diff") objects
  const v = String((spec && spec.value) || "book_same_0");
  const parts = v.split("_");
  const obj = parts[0], mode = parts[1];
  const isSame = mode === "same";
  const alt = { book: "apple", car: "train", hat: "ball", chair: "table" }[obj] || "ball";
  let out = `<rect x="8" y="16" width="144" height="158" rx="14" fill="#F5F3EC" stroke="#CFC7B6" stroke-width="2"/>`;
  // Left: Il (Pierre mini portrait)
  out += `<circle cx="44" cy="46" r="14" fill="#F2C8A0" stroke="#3B6EA5" stroke-width="2"/>`;
  out += `<path d="M32 42 Q44 30 56 42 Z" fill="#6E472B"/>`;
  out += `<circle cx="40" cy="45" r="1.6" fill="#2A2421"/><circle cx="48" cy="45" r="1.6" fill="#2A2421"/>`;
  // Right: Moi (green learner silhouette)
  out += `<circle cx="116" cy="46" r="14" fill="#DCEFE5" stroke="#2E7D5B" stroke-width="2"/>`;
  out += `<circle cx="116" cy="42" r="5" fill="#2E7D5B"/><path d="M106 56 Q116 49 126 56" fill="#2E7D5B"/>`;
  // Center = or != badge
  out += `<circle cx="80" cy="46" r="12" fill="${isSame ? "#2E7D5B" : "#C94A3A"}"/>`;
  if (isSame) {
    out += `<path d="M74 43 H86 M74 49 H86" stroke="#FFF" stroke-width="2.8" stroke-linecap="round"/>`;
  } else {
    out += `<path d="M74 43 H86 M74 49 H86 M84 39 L76 53" stroke="#FFF" stroke-width="2.4" stroke-linecap="round"/>`;
  }
  out += `<g transform="translate(10,74) scale(0.44)">` + _miniThing(obj, k, spec) + `</g>`;
  out += `<g transform="translate(82,74) scale(0.44)">` + _miniThing(isSame ? obj : alt, k, spec) + `</g>`;
  return out;
}
function route_card(k, spec){
  // F-LOC-11: top-down 2-turn route ("il_lr_0", "elle_rl_0")
  const v = String((spec && spec.value) || "il_lr_0");
  const parts = v.split("_");
  const who = parts[0], dir = parts[1]; // lr = gauche puis droite, rl = droite puis gauche
  const isW = who === "elle";
  let out = `<rect x="8" y="16" width="144" height="158" rx="14" fill="#EEF4EC" stroke="#B8CBB5" stroke-width="2"/>`;
  // Mini portrait badge at bottom start
  out += `<circle cx="80" cy="150" r="14" fill="#FFFDF8" stroke="${isW ? "#C45B6E" : "#3B6EA5"}" stroke-width="2.4"/>`;
  if (isW) {
    out += `<path d="M72 152 Q72 141 80 141 Q88 141 88 152 L86 158 L74 158 Z" fill="#D9A84E"/><circle cx="80" cy="149" r="6" fill="#F4CEAB"/>`;
  } else {
    out += `<circle cx="80" cy="149" r="6.5" fill="#F2C8A0"/><path d="M74 147 Q80 140 86 147 Z" fill="#6E472B"/>`;
  }
  if (dir === "lr") {
    // Up -> LEFT (1) -> Up -> RIGHT (2)
    out += `<path d="M80 134 V112 H36 V62 H118" fill="none" stroke="#FFFFFF" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>`;
    out += `<path d="M80 134 V112 H36 V62 H118" fill="none" stroke="#2E7D5B" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
    // Arrowhead 1 (left)
    out += `<path d="M52 104 L38 112 L52 120" fill="none" stroke="#D97B29" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    // Arrowhead 2 (right)
    out += `<path d="M106 52 L124 62 L106 72" fill="none" stroke="#2E7D5B" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    out += `<circle cx="62" cy="96" r="9" fill="#D97B29"/><text x="62" y="100" text-anchor="middle" font-size="11" font-weight="bold" fill="#FFF">1</text>`;
    out += `<circle cx="76" cy="44" r="9" fill="#2E7D5B"/><text x="76" y="48" text-anchor="middle" font-size="11" font-weight="bold" fill="#FFF">2</text>`;
  } else {
    // Up -> RIGHT (1) -> Up -> LEFT (2)
    out += `<path d="M80 134 V112 H124 V62 H42" fill="none" stroke="#FFFFFF" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>`;
    out += `<path d="M80 134 V112 H124 V62 H42" fill="none" stroke="#2E7D5B" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
    // Arrowhead 1 (right)
    out += `<path d="M108 104 L122 112 L108 120" fill="none" stroke="#D97B29" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    // Arrowhead 2 (left)
    out += `<path d="M54 52 L36 62 L54 72" fill="none" stroke="#2E7D5B" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    out += `<circle cx="98" cy="96" r="9" fill="#D97B29"/><text x="98" y="100" text-anchor="middle" font-size="11" font-weight="bold" fill="#FFF">1</text>`;
    out += `<circle cx="84" cy="44" r="9" fill="#2E7D5B"/><text x="84" y="48" text-anchor="middle" font-size="11" font-weight="bold" fill="#FFF">2</text>`;
  }
  return out;
}
function have_count(k, spec){
  // F-OBJ-01: learner owns 2, 3, 4, or 5 firm objects ("book_2_0", "apple_3_0", "ball_4_0", "pen_5_0")
  const v = String((spec && spec.value) || "book_2_0");
  const parts = v.split("_");
  const obj = parts[0], cnt = parseInt(parts[1] || "2", 10);
  let out = `<rect x="8" y="16" width="144" height="158" rx="14" fill="#F5F3EC" stroke="#CFC7B6" stroke-width="2"/>`;
  // Top learner badge (green silhouette)
  out += `<circle cx="80" cy="38" r="14" fill="#DCEFE5" stroke="#2E7D5B" stroke-width="2.2"/>`;
  out += `<circle cx="80" cy="34" r="5" fill="#2E7D5B"/><path d="M70 48 Q80 41 90 48" fill="#2E7D5B"/>`;
  const layouts = {
    2: [[22, 80, 0.36], [84, 80, 0.36]],
    3: [[12, 84, 0.30], [56, 84, 0.30], [100, 84, 0.30]],
    4: [[26, 62, 0.28], [86, 62, 0.28], [26, 112, 0.28], [86, 112, 0.28]],
    5: [[14, 62, 0.26], [58, 62, 0.26], [102, 62, 0.26], [36, 112, 0.26], [84, 112, 0.26]],
  };
  for (const [x, y, sc] of (layouts[cnt] || layouts[2])) {
    out += `<g transform="translate(${x},${y}) scale(${sc})">` + _miniThing(obj, k, spec) + `</g>`;
  }
  return out;
}


function person_have_count(k, spec){
  // F-OBJ-09: Pierre or Sylvie owns 2, 3, or 4 firm objects ("il_book_3_0", "elle_apple_2_0", etc.)
  const v = String((spec && spec.value) || "il_book_3_0");
  const parts = v.split("_");
  const who = parts[0], obj = parts[1], cnt = parseInt(parts[2] || "2", 10);
  const col = who === "il" ? "#3B6EA5" : "#C45B6E";
  const bg  = who === "il" ? "#E7F0FA" : "#FAEAEF";
  let out = `<rect x="8" y="16" width="144" height="158" rx="14" fill="#F5F3EC" stroke="#CFC7B6" stroke-width="2"/>`;
  // Top person badge (Pierre = blue boy bust; Sylvie = coral girl bust; zero text)
  out += `<circle cx="80" cy="40" r="17" fill="${bg}" stroke="${col}" stroke-width="2.4"/>`;
  if (who === "il") {
    out += `<circle cx="80" cy="36" r="7.5" fill="#F2C8A0"/><path d="M72 34 Q80 25 88 34 Z" fill="#6E472B"/><path d="M70 52 Q80 44 90 52" fill="${col}"/>`;
  } else {
    out += `<path d="M70 34 Q80 22 90 34 L92 48 Q80 44 68 48 Z" fill="#8C4B2D"/><circle cx="80" cy="36" r="7.5" fill="#F4CEAA"/><path d="M70 52 Q80 44 90 52" fill="${col}"/>`;
  }
  const layouts = {
    2: [[22, 82, 0.36], [84, 82, 0.36]],
    3: [[12, 86, 0.30], [56, 86, 0.30], [100, 86, 0.30]],
    4: [[26, 66, 0.28], [86, 66, 0.28], [26, 114, 0.28], [86, 114, 0.28]],
  };
  for (const [x, y, sc] of (layouts[cnt] || layouts[2])) {
    out += `<g transform="translate(${x},${y}) scale(${sc})">` + _miniThing(obj, k, spec) + `</g>`;
  }
  return out;
}

function was_at_place(k, spec){
  // F-IMP-03: Learner was/wasn't at a place yesterday ("park_yes_0", "park_no_0", "beach_yes_0", "house_no_0", "garden_yes_0")
  const v = String((spec && spec.value) || "park_yes_0");
  const parts = v.split("_");
  const pl = parts[0], yes = parts[1] !== "no";
  let out = `<rect x="10" y="16" width="140" height="158" rx="14" fill="#F5F3EC" stroke="#CFC7B6" stroke-width="2"/>`;
  out += `<g transform="translate(24,28) scale(0.70)">`;
  if (pl === "park") out += park(k, spec);
  else if (pl === "beach") out += beach(k, spec);
  else if (pl === "garden") out += garden(k, spec);
  else out += house(k, spec);
  out += `</g>`;
  // Learner green silhouette badge bottom-left
  out += `<circle cx="38" cy="144" r="16" fill="#DCEFE5" stroke="#2E7D5B" stroke-width="2.4"/>`;
  out += `<circle cx="38" cy="140" r="6" fill="#2E7D5B"/><path d="M27 154 Q38 146 49 154" fill="#2E7D5B"/>`;
  // Warm amber backward-time clock badge top-left (no text)
  out += `<circle cx="34" cy="38" r="14" fill="#FFF3DC" stroke="#D97B29" stroke-width="2.2"/>`;
  out += `<path d="M39 33 A7 7 0 1 0 40 41" fill="none" stroke="#D97B29" stroke-width="2.2" stroke-linecap="round"/>`;
  out += `<polyline points="36,30 40,33 35,36" fill="none" stroke="#D97B29" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  // Crisp green checkmark (yes) or red X (no) top-right
  if (yes) {
    out += `<circle cx="124" cy="38" r="14" fill="#DCEFE5" stroke="#2E7D5B" stroke-width="2.4"/>`;
    out += `<polyline points="117,38 122,43 132,32" fill="none" stroke="#2E7D5B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else {
    out += `<circle cx="124" cy="38" r="14" fill="#FCE5E2" stroke="#C04A3A" stroke-width="2.4"/>`;
    out += `<line x1="118" y1="32" x2="130" y2="44" stroke="#C04A3A" stroke-width="3" stroke-linecap="round"/>`;
    out += `<line x1="130" y1="32" x2="118" y2="44" stroke="#C04A3A" stroke-width="3" stroke-linecap="round"/>`;
  }
  return out;
}

function come_card(k, spec){
  // F-ETV-03: Pierre or Sylvie came in yesterday ("il_yes_0", "elle_yes_0", "il_no_0", "elle_no_0")
  const v = String((spec && spec.value) || "il_yes_0");
  const parts = v.split("_");
  const who = parts[0], yes = parts[1] === "yes";
  const col = who === "il" ? "#3B6EA5" : "#C45B6E";
  const bg  = who === "il" ? "#E7F0FA" : "#FAEAEF";
  let out = `<rect x="10" y="16" width="140" height="158" rx="14" fill="#F5F3EC" stroke="#CFC7B6" stroke-width="2"/>`;
  // Cozy open doorway on right
  out += `<rect x="86" y="54" width="46" height="96" rx="4" fill="#FFF8E8" stroke="#7A5A3A" stroke-width="2.6"/>`;
  out += `<polygon points="86,54 114,62 114,142 86,150" fill="#D4A373" stroke="#7A5A3A" stroke-width="2"/>`;
  out += `<circle cx="106" cy="102" r="2.6" fill="#5A3E24"/>`;
  // Person figure on left
  out += `<circle cx="46" cy="84" r="16" fill="${bg}" stroke="${col}" stroke-width="2.4"/>`;
  if (who === "il") {
    out += `<circle cx="46" cy="80" r="7.5" fill="#F2C8A0"/><path d="M38 78 Q46 69 54 78 Z" fill="#6E472B"/><path d="M36 96 Q46 88 56 96" fill="${col}"/>`;
  } else {
    out += `<path d="M36 78 Q46 66 56 78 L58 92 Q46 88 34 92 Z" fill="#8C4B2D"/><circle cx="46" cy="80" r="7.5" fill="#F4CEAA"/><path d="M36 96 Q46 88 56 96" fill="${col}"/>`;
  }
  // Yesterday backward-clock badge top-left
  out += `<circle cx="34" cy="38" r="14" fill="#FFF3DC" stroke="#D97B29" stroke-width="2.2"/>`;
  out += `<path d="M39 33 A7 7 0 1 0 40 41" fill="none" stroke="#D97B29" stroke-width="2.2" stroke-linecap="round"/>`;
  out += `<polyline points="36,30 40,33 35,36" fill="none" stroke="#D97B29" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (yes) {
    // Green inward arrow into doorway + checkmark badge
    out += `<line x1="60" y1="118" x2="96" y2="118" stroke="#2E7D5B" stroke-width="4" stroke-linecap="round"/>`;
    out += `<polyline points="86,109 98,118 86,127" fill="none" stroke="#2E7D5B" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    out += `<circle cx="122" cy="38" r="14" fill="#DCEFE5" stroke="#2E7D5B" stroke-width="2.2"/>`;
    out += `<polyline points="115,38 120,43 130,32" fill="none" stroke="#2E7D5B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else {
    // Red crossed-out arrow + X badge
    out += `<line x1="60" y1="118" x2="92" y2="118" stroke="#C04A3A" stroke-width="3.2" stroke-dasharray="4 4" stroke-linecap="round"/>`;
    out += `<circle cx="122" cy="38" r="14" fill="#FCE5E2" stroke="#C04A3A" stroke-width="2.2"/>`;
    out += `<line x1="116" y1="32" x2="128" y2="44" stroke="#C04A3A" stroke-width="3" stroke-linecap="round"/>`;
    out += `<line x1="128" y1="32" x2="116" y2="44" stroke="#C04A3A" stroke-width="3" stroke-linecap="round"/>`;
  }
  return out;
}

function yes_badge(k, spec){
  // F-SND-24: /wi/ vs /ɥi/ ear discrimination ("Oui." card paired with numeral 8 "Huit.", zero text)
  const v = parseInt(String((spec && spec.value) || "0"), 10) || 0;
  const bgs = ["#E6F5EC", "#E8F4F8", "#EDF6E5", "#E4F3EE"];
  const strokes = ["#2E7D5B", "#2A7B76", "#3D8B40", "#1F7A65"];
  const bg = bgs[v % bgs.length], st = strokes[v % strokes.length];
  let out = `<rect x="12" y="18" width="136" height="154" rx="16" fill="${bg}" stroke="${st}" stroke-width="3"/>`;
  out += `<circle cx="80" cy="95" r="44" fill="${st}"/>`;
  out += `<polyline points="58,96 74,112 104,78" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`;
  return out;
}

function ask_count_card(k, spec){
  // F-Q-05: Ask Sylvie how many ("book_0", "apple_0", "ball_0", "train_0") or where ("loc_book_0", "loc_car_0")
  const v = String((spec && spec.value) || "book_0");
  const parts = v.split("_");
  const isLoc = parts[0] === "loc";
  const obj = isLoc ? parts[1] : parts[0];
  let out = `<rect x="10" y="16" width="140" height="158" rx="14" fill="#F5F3EC" stroke="#CFC7B6" stroke-width="2"/>`;
  // Sylvie bust top-left
  out += `<circle cx="42" cy="46" r="18" fill="#FAEAEF" stroke="#C45B6E" stroke-width="2.4"/>`;
  out += `<path d="M31 40 Q42 26 53 40 L55 56 Q42 52 29 56 Z" fill="#8C4B2D"/><circle cx="42" cy="43" r="8" fill="#F4CEAA"/><path d="M31 60 Q42 51 53 60" fill="#C45B6E"/>`;
  // Speech/question bubble top-right with crisp ? glyph (no letters)
  out += `<circle cx="114" cy="46" r="18" fill="#FFF8E1" stroke="#D97B29" stroke-width="2.4"/>`;
  out += `<path d="M108 40 C108 35 120 35 120 41 C120 45 114 45 114 50" fill="none" stroke="#D97B29" stroke-width="3.2" stroke-linecap="round"/>`;
  out += `<circle cx="114" cy="56" r="2.2" fill="#D97B29"/>`;
  if (isLoc) {
    // Location pin next to object
    out += `<g transform="translate(20,86) scale(0.42)">` + _miniThing(obj, k, spec) + `</g>`;
    out += `<path d="M114 88 C104 88 97 95 97 105 C97 118 114 138 114 138 C114 138 131 118 131 105 C131 95 124 88 114 88 Z" fill="#3B6EA5"/>`;
    out += `<circle cx="114" cy="105" r="6" fill="#FFFFFF"/>`;
  } else {
    // Mystery covered box with small stacked object icon
    out += `<rect x="24" y="84" width="112" height="72" rx="10" fill="#E9E2D2" stroke="#9C8E75" stroke-width="2" stroke-dasharray="5 3"/>`;
    out += `<g transform="translate(30,94) scale(0.32)">` + _miniThing(obj, k, spec) + `</g>`;
    out += `<g transform="translate(76,94) scale(0.32)">` + _miniThing(obj, k, spec) + `</g>`;
  }
  return out;
}


function leave_card(k, spec){
  const [code, lk] = String((spec && spec.value) || "il_part:0").split(":");
  const isF = code.startsWith("elle"), bg = ["#eef5ff","#f6f1ff","#eefaf3","#fff5eb"][(+lk||0)%4];
  const fig = isF
    ? `<circle cx="104" cy="76" r="15" fill="#f3c5a2"/><path d="M89 72q15-18 30 0v14h-30z" fill="#7c4a26"/><path d="M90 93h28l6 44H84z" fill="#d96584"/><rect x="93" y="137" width="8" height="24" rx="4" fill="#3a4c6a"/><rect x="107" y="137" width="8" height="24" rx="4" fill="#3a4c6a"/>`
    : `<circle cx="104" cy="76" r="15" fill="#f3c5a2"/><path d="M89 73q15-16 30 0z" fill="#4b3425"/><rect x="89" y="93" width="30" height="42" rx="8" fill="#3586c8"/><rect x="92" y="135" width="9" height="26" rx="4" fill="#2c3e50"/><rect x="107" y="135" width="9" height="26" rx="4" fill="#2c3e50"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="#cbd5e1" stroke-width="2"/>`
    + `<rect x="18" y="42" width="44" height="122" rx="4" fill="#c9935b" stroke="#8a5a2b" stroke-width="2"/><circle cx="53" cy="105" r="3.5" fill="#f7d774"/>`
    + `<path d="M68 104h22m-7-7l7 7-7 7" stroke="#c0392b" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    + `${fig}`
    + `<g transform="translate(124,26)"><circle r="13" fill="#ede9fe" stroke="#7c3aed" stroke-width="2"/><path d="M-4-4a6 6 0 1 1-1 6m-2-6h4v4" fill="none" stroke="#6d28d9" stroke-width="2" stroke-linecap="round"/></g></g>`;
}
function like_kind_card(k, spec){
  const [en, yn] = String((spec && spec.value) || "dog:yes:0").split(":");
  const yes = yn !== "no", bg = yes ? "#eefaf3" : "#fff1f2";
  const m = _miniThing(en, k, spec);
  const badge = yes
    ? `<circle cx="80" cy="146" r="21" fill="#22c55e"/><path d="M70 146l7 7 14-14" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<circle cx="80" cy="146" r="21" fill="#ef4444"/><path d="M71 137l18 18m0-18l-18 18" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${yes?'#86efac':'#fecdd3'}" stroke-width="2"/>`
    + `<g transform="translate(16,18) scale(0.36)">${m}</g><g transform="translate(84,18) scale(0.36)">${m}</g><g transform="translate(50,58) scale(0.36)">${m}</g>${badge}</g>`;
}
function had_thing_card(k, spec){
  const [en, lk] = String((spec && spec.value) || "bag:0").split(":");
  const bg = ["#f5f3ff","#eef2ff","#f0f9ff","#fdf4ff"][(+lk||0)%4];
  const m = _miniThing(en, k, spec);
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="#c4b5fd" stroke-width="2"/>`
    + `<g opacity="0.85" transform="translate(26,20) scale(0.68)">${m}</g>`
    + `<g transform="translate(80,158)"><circle r="15" fill="#ede9fe" stroke="#7c3aed" stroke-width="2"/><path d="M-4-4a6 6 0 1 1-1 6m-2-6h4v4" fill="none" stroke="#6d28d9" stroke-width="2.2" stroke-linecap="round"/></g></g>`;
}
function took_thing_card(k, spec){
  const [subj, en, lk] = String((spec && spec.value) || "il:bag:0").split(":");
  const isF = subj === "elle", bg = ["#ecfeff","#f0fdf4","#fefce8","#fff7ed"][(+lk||0)%4];
  const fig = isF
    ? `<circle cx="44" cy="72" r="15" fill="#f3c5a2"/><path d="M29 68q15-18 30 0v14H29z" fill="#7c4a26"/><path d="M30 89h28l6 46H24z" fill="#d96584"/>`
    : `<circle cx="44" cy="72" r="15" fill="#f3c5a2"/><path d="M29 69q15-16 30 0z" fill="#4b3425"/><rect x="29" y="89" width="30" height="46" rx="8" fill="#2563eb"/>`;
  const m = _miniThing(en, k, spec);
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="#cbd5e1" stroke-width="2"/>`
    + `${fig}<path d="M62 102h24m-17-7l-7 7 7 7" stroke="#0f766e" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<g transform="translate(84,54) scale(0.42)">${m}</g></g>`;
}
function wanted_act_card(k, spec){
  const [act, lk] = String((spec && spec.value) || "dance:0").split(":");
  const bg = ["#f5f3ff","#fdf4ff","#eef2ff","#f0f9ff"][(+lk||0)%4];
  const glyph = {
    dance: `<circle cx="80" cy="54" r="8" fill="#7c3aed"/><path d="M80 62v22m-14-12l14-4 14-8m-14 24l-12 16m12-16l14 14" stroke="#7c3aed" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
    jump:  `<circle cx="80" cy="48" r="8" fill="#0284c7"/><path d="M80 56v20m-14-16l14 6 14-6m-14 16l-10 14m10-14l10 14" stroke="#0284c7" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M62 98h36" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="4 4"/>`,
    sleep: `<path d="M74 52a16 16 0 1 0 18 22 12 12 0 1 1-18-22z" fill="#4f46e5"/><rect x="52" y="84" width="56" height="12" rx="6" fill="#94a3b8"/>`,
    drink: `<path d="M66 56h28l-4 38H70z" fill="#38bdf8" stroke="#0284c7" stroke-width="3"/><line x1="88" y1="44" x2="82" y2="72" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>`,
  }[act] || `<circle cx="80" cy="74" r="14" fill="#7c3aed"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="#c4b5fd" stroke-width="2"/>`
    + `<ellipse cx="80" cy="74" rx="52" ry="38" fill="#fff" stroke="#a78bfa" stroke-width="2.5"/>`
    + `<circle cx="54" cy="122" r="7" fill="#fff" stroke="#a78bfa" stroke-width="2"/><circle cx="44" cy="136" r="4.5" fill="#fff" stroke="#a78bfa" stroke-width="2"/>`
    + `${glyph}`
    + `<g transform="translate(124,154)"><circle r="14" fill="#ede9fe" stroke="#7c3aed" stroke-width="2"/><path d="M-4-4a6 6 0 1 1-1 6m-2-6h4v4" fill="none" stroke="#6d28d9" stroke-width="2" stroke-linecap="round"/></g></g>`;
}
function past_weather_card(k, spec){
  const [code] = String((spec && spec.value) || "past_hot:0").split(":");
  const isPast = code.startsWith("past"), isHot = code.endsWith("hot");
  const bg = isHot ? "#fffbeb" : "#eff6ff";
  const wx = isHot
    ? `<circle cx="80" cy="84" r="26" fill="#f59e0b"/><g stroke="#f59e0b" stroke-width="5" stroke-linecap="round"><line x1="80" y1="40" x2="80" y2="50"/><line x1="80" y1="118" x2="80" y2="128"/><line x1="36" y1="84" x2="46" y2="84"/><line x1="114" y1="84" x2="124" y2="84"/><line x1="49" y1="53" x2="56" y2="60"/><line x1="104" y1="108" x2="111" y2="115"/><line x1="111" y1="53" x2="104" y2="60"/><line x1="56" y1="108" x2="49" y2="115"/></g>`
    : `<g stroke="#2563eb" stroke-width="5" stroke-linecap="round"><line x1="80" y1="46" x2="80" y2="122"/><line x1="42" y1="84" x2="118" y2="84"/><line x1="53" y1="57" x2="107" y2="111"/><line x1="107" y1="57" x2="53" y2="111"/></g><circle cx="80" cy="84" r="10" fill="#dbeafe" stroke="#2563eb" stroke-width="3"/>`;
  const badge = isPast
    ? `<g transform="translate(80,156)"><circle r="15" fill="#ede9fe" stroke="#7c3aed" stroke-width="2"/><path d="M-4-4a6 6 0 1 1-1 6m-2-6h4v4" fill="none" stroke="#6d28d9" stroke-width="2.2" stroke-linecap="round"/></g>`
    : `<circle cx="80" cy="156" r="8" fill="#16a34a"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${isHot?'#fcd34d':'#93c5fd'}" stroke-width="2"/>${wx}${badge}</g>`;
}
function family_card(k, spec){
  const [rel, who, lk] = String((spec && spec.value) || "mother:paul:0").split(":");
  const isJulie = who === "julie", bg = ["#fdf2f8","#eff6ff","#fefce8","#f0fdf4"][(+lk||0)%4];
  if (rel === "self") {
    const fig = isJulie
      ? `<circle cx="80" cy="70" r="19" fill="#f3c5a2"/><path d="M61 66q19-21 38 0v18H61z" fill="#7c4a26"/><path d="M62 92h36l8 56H54z" fill="#d96584"/>`
      : `<circle cx="80" cy="70" r="19" fill="#f3c5a2"/><path d="M61 67q19-19 38 0z" fill="#4b3425"/><rect x="61" y="92" width="38" height="56" rx="9" fill="#2563eb"/>`;
    return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="#cbd5e1" stroke-width="2"/>${fig}</g>`;
  }
  const isMom = rel === "mother";
  const parent = (rel === "chien")
    ? `<g transform="translate(62,34) scale(0.56)">${_miniThing("dog", k, spec)}</g>`
    : isMom
    ? `<circle cx="52" cy="64" r="18" fill="#f3c5a2"/><path d="M32 60q20-22 40 0v22H32z" fill="#6b7280"/><path d="M34 86h36l8 58H26z" fill="#7c3aed"/>`
    : `<circle cx="52" cy="64" r="18" fill="#f3c5a2"/><path d="M34 58q18-16 36 0z" fill="#6b7280"/><rect x="33" y="86" width="38" height="58" rx="9" fill="#0f766e"/>`;
  const child = isJulie
    ? `<circle cx="114" cy="90" r="13" fill="#f3c5a2"/><path d="M101 87q13-15 26 0v13h-26z" fill="#7c4a26"/><path d="M102 105h24l5 39h-34z" fill="#d96584"/>`
    : `<circle cx="114" cy="90" r="13" fill="#f3c5a2"/><path d="M101 88q13-14 26 0z" fill="#4b3425"/><rect x="101" y="105" width="26" height="39" rx="7" fill="#2563eb"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="#cbd5e1" stroke-width="2"/>${parent}${child}`
    + `<path d="M74 114h22" stroke="#f59e0b" stroke-width="4" stroke-dasharray="5 4" stroke-linecap="round"/></g>`;
}
function eli_un_card(k, spec){
  const [kind, lk] = String((spec && spec.value) || "man:0").split(":");
  const bg = ["#eff6ff","#f0fdf4","#fef2f2","#fffbeb"][(+lk||0)%4];
  const art = kind === "man"
    ? `<circle cx="80" cy="64" r="20" fill="#f3c5a2"/><path d="M60 60q20-18 40 0z" fill="#4b3425"/><rect x="56" y="88" width="48" height="60" rx="12" fill="#334155"/>`
    : kind === "tree"
    ? `<rect x="70" y="106" width="20" height="48" rx="4" fill="#92400e"/><circle cx="80" cy="76" r="34" fill="#16a34a"/><circle cx="60" cy="90" r="22" fill="#15803d"/><circle cx="100" cy="90" r="22" fill="#22c55e"/>`
    : `<g transform="translate(26,22) scale(0.68)">${_miniThing(kind, k, spec)}</g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="#cbd5e1" stroke-width="2"/>${art}</g>`;
}
function eli_l_card(k, spec){
  const parts = String((spec && spec.value) || "il:tree:0").split(":");
  const subj = parts[0], kind = parts[1] || "tree", lk = parts[2] || "0";
  const isF = subj === "elle", bg = ["#f5f3ff","#ecfeff","#fffbeb","#fdf2f8"][(+lk||0)%4];
  const fig = isF
    ? `<circle cx="44" cy="72" r="15" fill="#f3c5a2"/><path d="M29 68q15-18 30 0v14H29z" fill="#7c4a26"/><path d="M30 89h28l6 46H24z" fill="#d96584"/>`
    : `<circle cx="44" cy="72" r="15" fill="#f3c5a2"/><path d="M29 69q15-16 30 0z" fill="#4b3425"/><rect x="29" y="89" width="30" height="46" rx="8" fill="#2563eb"/>`;
  const obj = kind === "man"
    ? `<g transform="translate(110,94)"><circle cx="0" cy="-24" r="14" fill="#f3c5a2"/><path d="M-14-27q14-14 28 0z" fill="#4b3425"/><rect x="-15" y="-8" width="30" height="42" rx="8" fill="#334155"/></g>`
    : kind === "tree"
    ? `<g transform="translate(112,96)"><rect x="-7" y="10" width="14" height="32" rx="3" fill="#92400e"/><circle cx="0" cy="-8" r="24" fill="#16a34a"/></g>`
    : `<g transform="translate(82,54) scale(0.42)">${_miniThing(kind, k, spec)}</g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="#a78bfa" stroke-width="2.5"/>${fig}`
    + `<path d="M58 102h26" stroke="#f3c5a2" stroke-width="7" stroke-linecap="round"/>${obj}</g>`;
}
function imp_act_card(k, spec){
  const [subj, act, lk] = String((spec && spec.value) || "il:dance:0").split(":");
  const isF = subj === "elle", bg = ["#f5f3ff","#fdf4ff","#eef2ff","#f0f9ff"][(+lk||0)%4];
  const fig = isF
    ? `<circle cx="52" cy="70" r="15" fill="#f3c5a2"/><path d="M37 66q15-18 30 0v15H37z" fill="#7c4a26"/><path d="M38 88h28l6 44H32z" fill="#d96584"/>`
    : `<circle cx="52" cy="70" r="15" fill="#f3c5a2"/><path d="M37 67q15-16 30 0z" fill="#4b3425"/><rect x="37" y="88" width="30" height="44" rx="8" fill="#2563eb"/>`;
  const actSvg = {
    dance: `<path d="M96 64q12-12 22 0m-16 14l16-6m-14 18l16 8" stroke="#7c3aed" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="118" cy="54" r="5" fill="#7c3aed"/>`,
    jump:  `<path d="M104 62v26m-12-16l12-12 12 12" stroke="#0284c7" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><line x1="90" y1="100" x2="118" y2="100" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="4 3"/>`,
    eat:   `<circle cx="108" cy="84" r="16" fill="#fef3c7" stroke="#d97706" stroke-width="3"/><circle cx="108" cy="84" r="7" fill="#ef4444"/>`,
    sleep: `<path d="M104 60a14 14 0 1 0 16 19 10 10 0 1 1-16-19z" fill="#4f46e5"/><path d="M90 98h36" stroke="#64748b" stroke-width="5" stroke-linecap="round"/>`,
  }[act] || `<circle cx="108" cy="84" r="12" fill="#7c3aed"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="#c4b5fd" stroke-width="2"/>${fig}${actSvg}`
    + `<g transform="translate(80,158)"><circle r="15" fill="#ede9fe" stroke="#7c3aed" stroke-width="2"/><path d="M-4-4a6 6 0 1 1-1 6m-2-6h4v4" fill="none" stroke="#6d28d9" stroke-width="2.2" stroke-linecap="round"/></g></g>`;
}
function drank_card(k, spec){
  const [subj, drink, lk] = String((spec && spec.value) || "il:coffee:0").split(":");
  const isF = subj === "elle", bg = ["#fffbeb","#f0f9ff","#fefce8","#ecfeff"][(+lk||0)%4];
  const fig = isF
    ? `<circle cx="48" cy="70" r="15" fill="#f3c5a2"/><path d="M33 66q15-18 30 0v15H33z" fill="#7c4a26"/><path d="M34 88h28l6 44H28z" fill="#d96584"/>`
    : `<circle cx="48" cy="70" r="15" fill="#f3c5a2"/><path d="M33 67q15-16 30 0z" fill="#4b3425"/><rect x="33" y="88" width="30" height="44" rx="8" fill="#2563eb"/>`;
  const cup = drink === "coffee"
    ? `<rect x="92" y="76" width="28" height="30" rx="5" fill="#78350f" stroke="#451a03" stroke-width="2.5"/><path d="M120 82h8a7 7 0 0 1 0 14h-8" fill="none" stroke="#451a03" stroke-width="3"/><path d="M100 66q4-6 0-12m12 12q4-6 0-12" stroke="#92400e" stroke-width="2.5" fill="none" stroke-linecap="round"/>`
    : drink === "cup" ? `<g transform="translate(82,50) scale(0.44)">${_miniThing("cup", k, spec)}</g>`
    : drink === "bottle" ? `<g transform="translate(82,48) scale(0.44)">${_miniThing("bottle", k, spec)}</g>`
    : `<path d="M94 72h26l-4 36H98z" fill="#bae6fd" stroke="#0284c7" stroke-width="2.5"/><path d="M96 92h22l-2 14H98z" fill="#38bdf8"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="#cbd5e1" stroke-width="2"/>${fig}${cup}`
    + `<g transform="translate(80,158)"><circle r="14" fill="#dcfce7" stroke="#15803d" stroke-width="2"/><path d="M-6 0l4 4 8-8" fill="none" stroke="#15803d" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
}
function poss_owner_card(k, spec){
  const [owner, en, lk] = String((spec && spec.value) || "julie:book:0").split(":");
  const isF = owner === "julie", bg = ["#fdf2f8","#eff6ff","#f5f3ff","#ecfeff"][(+lk||0)%4];
  const fig = isF
    ? `<circle cx="46" cy="74" r="16" fill="#f3c5a2"/><path d="M30 70q16-19 32 0v16H30z" fill="#7c4a26"/><path d="M31 92h30l6 46H25z" fill="#d96584"/>`
    : `<circle cx="46" cy="74" r="16" fill="#f3c5a2"/><path d="M30 71q16-17 32 0z" fill="#4b3425"/><rect x="30" y="92" width="32" height="46" rx="8" fill="#2563eb"/>`;
  const m = _miniThing(en, k, spec);
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="#cbd5e1" stroke-width="2"/>`
    + `${fig}<path d="M68 104h18m-6-6l6 6-6 6" stroke="#6366f1" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<g transform="translate(84,54) scale(0.44)">${m}</g></g>`;
}
function not_now_card(k, spec){
  const [code, lk] = String((spec && spec.value) || "notme_dance:0").split(":");
  const isPos = code.startsWith("yes"), isNow = code.includes("now");
  const bg = isPos ? "#f0fdf4" : "#fff1f2";
  const mid = isNow
    ? `<circle cx="80" cy="84" r="32" fill="#fff" stroke="#475569" stroke-width="4"/><line x1="80" y1="84" x2="80" y2="62" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/><line x1="80" y1="84" x2="98" y2="84" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>`
    : `<circle cx="80" cy="66" r="16" fill="#f3c5a2"/><rect x="60" y="86" width="40" height="40" rx="10" fill="#10b981"/>`;
  const ov = isPos
    ? `<g transform="translate(80,152)"><circle r="16" fill="#16a34a"/><path d="M-7 1l5 5 9-10" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>`
    : `<circle cx="80" cy="92" r="44" fill="none" stroke="#dc2626" stroke-width="7"/><line x1="50" y1="62" x2="110" y2="122" stroke="#dc2626" stroke-width="7" stroke-linecap="round"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${isPos?'#86efac':'#fca5a5'}" stroke-width="2"/>${mid}${ov}</g>`;
}
function snd27_card(k, spec){
  const [code, lk] = String((spec && spec.value) || "veux_dance:0").split(":");
  const isVeux = code.startsWith("veux"), isDance = code.endsWith("dance");
  const bg = isVeux ? "#fdf4ff" : "#ecfeff";
  const act = isDance
    ? `<circle cx="80" cy="60" r="8" fill="#7c3aed"/><path d="M80 68v22m-14-12l14-4 14-8m-14 24l-12 16m12-16l14 14" stroke="#7c3aed" stroke-width="4.5" fill="none" stroke-linecap="round"/>`
    : `<circle cx="80" cy="54" r="8" fill="#0284c7"/><path d="M80 62v20m-14-14l14 6 14-6m-14 14l-10 14m10-14l10 14" stroke="#0284c7" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M60 104h40" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="4 4"/>`;
  const cue = isVeux
    ? `<ellipse cx="80" cy="78" rx="46" ry="38" fill="#fff" stroke="#a855f7" stroke-width="3"/><circle cx="52" cy="128" r="7" fill="#fff" stroke="#a855f7" stroke-width="2.5"/><circle cx="42" cy="142" r="4.5" fill="#fff" stroke="#a855f7" stroke-width="2"/>${act}`
    : `<rect x="28" y="34" width="104" height="84" rx="14" fill="#fff" stroke="#0891b2" stroke-width="3"/>${act}<path d="M52 146h52m-12-10l12 10-12 10" stroke="#0891b2" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${isVeux?'#d8b4fe':'#67e8f9'}" stroke-width="2"/>${cue}</g>`;
}
function seek_card(k, spec){
  const [subj, en, lk] = String((spec && spec.value) || "il:cat:0").split(":");
  const isF = subj === "elle", bg = ["#f0fdf4","#eff6ff","#fefce8","#fff7ed"][(+lk||0)%4];
  const fig = isF
    ? `<circle cx="46" cy="72" r="15" fill="#f3c5a2"/><path d="M31 68q15-18 30 0v14H31z" fill="#7c4a26"/><path d="M32 89h28l6 46H26z" fill="#d96584"/>`
    : `<circle cx="46" cy="72" r="15" fill="#f3c5a2"/><path d="M31 69q15-16 30 0z" fill="#4b3425"/><rect x="31" y="89" width="30" height="46" rx="8" fill="#2563eb"/>`;
  const m = _miniThing(en, k, spec);
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="#cbd5e1" stroke-width="2"/>${fig}`
    + `<g transform="translate(82,50) scale(0.42)">${m}</g>`
    + `<circle cx="110" cy="88" r="24" fill="none" stroke="#0f766e" stroke-width="4.5"/><line x1="127" y1="105" x2="140" y2="122" stroke="#0f766e" stroke-width="6" stroke-linecap="round"/></g>`;
}
function like_person_card(k, spec){
  const [code, lk] = String((spec && spec.value) || "like_paul:0").split(":");
  const isLove = code.startsWith("love"), bg = isLove ? "#fff1f2" : "#f0fdf4";
  const paul = (cx) => `<g transform="translate(${cx},0)"><circle cx="0" cy="74" r="15" fill="#f3c5a2"/><path d="M-15 71q15-16 30 0z" fill="#4b3425"/><rect x="-15" y="91" width="30" height="44" rx="8" fill="#2563eb"/></g>`;
  const julie = (cx) => `<g transform="translate(${cx},0)"><circle cx="0" cy="74" r="15" fill="#f3c5a2"/><path d="M-15 70q15-18 30 0v15h-30z" fill="#7c4a26"/><path d="M-14 91h28l6 44h-40z" fill="#d96584"/></g>`;
  let figs = "";
  if (code === "like_paul") figs = paul(80);
  else if (code === "like_julie") figs = julie(80);
  else if (code === "love_il") figs = paul(48) + julie(114);
  else figs = julie(48) + paul(114);
  const badge = isLove
    ? `<path d="M80 48c-8-14-26-8-26 6 0 13 26 26 26 26s26-13 26-26c0-14-18-20-26-6z" fill="#e11d48"/>`
    : `<g transform="translate(80,156)"><circle r="18" fill="#dcfce7" stroke="#16a34a" stroke-width="2.5"/><path d="M-6 2h4v8h-4zm5 0l4-8c1.5 0 3 1.5 2 4h5c1.5 0 2.5 1.5 2 3l-1.5 5c-.4 1.2-1.4 2-2.7 2H-1z" fill="#16a34a"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${isLove?'#fda4af':'#86efac'}" stroke-width="2"/>${figs}${badge}</g>`;
}
function class_card(k, spec){
  const [en, lk] = String((spec && spec.value) || "dog:0").split(":");
  const isAnim = (en === "dog" || en === "cat"), bg = isAnim ? "#fefce8" : "#f0fdf4";
  const m = _miniThing(en, k, spec);
  const badge = isAnim
    ? `<g transform="translate(80,158)" fill="#a16207"><circle cx="-10" cy="-6" r="4"/><circle cx="0" cy="-9" r="4"/><circle cx="10" cy="-6" r="4"/><ellipse cx="0" cy="4" rx="10" ry="7"/></g>`
    : `<g transform="translate(80,158)"><circle cx="-8" cy="2" r="7" fill="#dc2626"/><circle cx="8" cy="2" r="7" fill="#eab308"/><path d="M-8-5q4-6 8-4" stroke="#15803d" stroke-width="2.5" fill="none"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${isAnim?'#fde047':'#86efac'}" stroke-width="2"/>`
    + `<g transform="translate(26,18) scale(0.68)">${m}</g>${badge}</g>`;
}

// (.133) Stage 22 SVG cards (F-POSS-03, F-ELI-05, F-CLS-01, F-NEG-24, F-OBJ-18, F-PC-09, F-CLA-07, F-ACT-15)
function poss_owner_card(k, spec){
  const [owner, en, lk] = String((spec && spec.value) || "julie:book:0").split(":");
  const isF = (owner === "julie");
  const bg = isF ? "#fdf2f8" : "#eff6ff", stroke = isF ? "#f9a8d4" : "#93c5fd";
  const m = _miniThing(en, k, spec);
  const head = isF
    ? `<g transform="translate(46,48)"><circle cx="0" cy="0" r="18" fill="#fed7aa"/><path d="M-18-4q0-20 18-20t18 20v12h-6v-10q-12-8-24 0v10h-6z" fill="#92400e"/><circle cx="-6" cy="-1" r="2.2" fill="#1e293b"/><circle cx="6" cy="-1" r="2.2" fill="#1e293b"/><path d="M-5 7q5 5 10 0" stroke="#9a3412" stroke-width="2" fill="none"/></g>`
    : `<g transform="translate(46,48)"><circle cx="0" cy="0" r="18" fill="#fed7aa"/><path d="M-18-4q0-18 18-18t18 18z" fill="#334155"/><circle cx="-6" cy="-1" r="2.2" fill="#1e293b"/><circle cx="6" cy="-1" r="2.2" fill="#1e293b"/><path d="M-5 7q5 5 10 0" stroke="#9a3412" stroke-width="2" fill="none"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2"/>`
    + head + `<path d="M68 54 L94 74" stroke="#64748b" stroke-width="3" stroke-linecap="round"/><polygon points="94,74 84,74 91,65" fill="#64748b"/>`
    + `<g transform="translate(52,64) scale(0.62)">${m}</g></g>`;
}
function eli_pasde_card(k, spec){
  const [en, pol, lk] = String((spec && spec.value) || "tree:neg:0").split(":");
  const isNeg = (pol !== "pos");
  const m = _miniThing(en, k, spec);
  const mark = isNeg
    ? `<g opacity="0.92"><circle cx="80" cy="96" r="56" fill="none" stroke="#dc2626" stroke-width="8"/><line x1="40" y1="56" x2="120" y2="136" stroke="#dc2626" stroke-width="8" stroke-linecap="round"/></g>`
    : `<g transform="translate(128,34)"><circle cx="0" cy="0" r="14" fill="#16a34a"/><path d="M-6 0l4 4 8-9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${isNeg?'#fef2f2':'#f0fdf4'}" stroke="${isNeg?'#fca5a5':'#86efac'}" stroke-width="2"/>`
    + `<g transform="translate(26,24) scale(0.68)" opacity="${isNeg?'0.45':'1'}">${m}</g>${mark}</g>`;
}
function class_card(k, spec){
  const [en, lk] = String((spec && spec.value) || "dog:0").split(":");
  const isAnim = (en === "dog" || en === "cat"), isCol = (en === "red" || en === "blue");
  const bg = isAnim ? "#fefce8" : isCol ? "#fef2f2" : "#f0fdf4";
  const stroke = isAnim ? "#fde047" : isCol ? "#fca5a5" : "#86efac";
  const m = isCol
    ? `<g><rect x="28" y="28" width="104" height="104" rx="20" fill="${en==='red'?'#dc2626':'#2563eb'}" stroke="#fff" stroke-width="4"/></g>`
    : _miniThing(en, k, spec);
  const badge = isAnim
    ? `<g transform="translate(80,158)" fill="#a16207"><circle cx="-10" cy="-6" r="4"/><circle cx="0" cy="-9" r="4"/><circle cx="10" cy="-6" r="4"/><ellipse cx="0" cy="4" rx="10" ry="7"/></g>`
    : isCol
    ? `<g transform="translate(80,158)"><circle cx="-14" cy="0" r="6" fill="#dc2626"/><circle cx="0" cy="0" r="6" fill="#eab308"/><circle cx="14" cy="0" r="6" fill="#2563eb"/></g>`
    : `<g transform="translate(80,158)"><circle cx="-8" cy="2" r="7" fill="#dc2626"/><circle cx="8" cy="2" r="7" fill="#eab308"/><path d="M-8-5q4-6 8-4" stroke="#15803d" stroke-width="2.5" fill="none"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2"/>`
    + `<g transform="translate(26,18) scale(0.68)">${m}</g>${badge}</g>`;
}
function agree_card(k, spec){
  const [code, lk] = String((spec && spec.value) || "pos_coffee:0").split(":");
  const isPos = code.startsWith("pos");
  const en = code.includes("coffee") ? "coffee" : code.includes("bread") ? "bread" : code.includes("cheese") ? "cheese" : code.includes("apple") ? "apple" : "soup";
  const m = _miniThing(en, k, spec);
  const sym = isPos
    ? `<g transform="translate(80,154)"><circle cx="-18" cy="0" r="13" fill="#16a34a"/><path d="M-24 0l4 4 8-8" stroke="#fff" stroke-width="2.8" fill="none"/><circle cx="18" cy="0" r="13" fill="#16a34a"/><path d="M12 0l4 4 8-8" stroke="#fff" stroke-width="2.8" fill="none"/></g>`
    : `<g transform="translate(80,154)"><circle cx="-18" cy="0" r="13" fill="#dc2626"/><path d="M-23-5l10 10M-13-5l-10 10" stroke="#fff" stroke-width="2.8"/><circle cx="18" cy="0" r="13" fill="#dc2626"/><path d="M13-5l10 10M23-5l-10 10" stroke="#fff" stroke-width="2.8"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${isPos?'#f0fdf4':'#fef2f2'}" stroke="${isPos?'#86efac':'#fca5a5'}" stroke-width="2"/>`
    + `<g transform="translate(28,16) scale(0.66)">${m}</g>${sym}</g>`;
}
function like_person_card(k, spec){
  const [code, lk] = String((spec && spec.value) || "like_paul:0").split(":");
  const isLike = code.startsWith("like");
  const bg = isLike ? "#f0fdf4" : "#fff1f2", stroke = isLike ? "#86efac" : "#fda4af";
  const sym = isLike
    ? `<g transform="translate(80,94)"><circle cx="0" cy="0" r="34" fill="#dcfce7" stroke="#22c55e" stroke-width="3"/><path d="M-12 4v14h20c4 0 7-3 7-7l2-10c0-3-2-5-5-5h-9l2-10c0-3-2-6-5-6l-8 14v10z" fill="#16a34a"/></g>`
    : `<g transform="translate(80,94)"><circle cx="0" cy="0" r="34" fill="#ffe4e6" stroke="#f43f5e" stroke-width="3"/><path d="M0 18 C-24 2 -26 -16 -10 -18 C-3 -19 0 -12 0 -10 C0 -12 3 -19 10 -18 C26 -16 24 2 0 18 Z" fill="#e11d48"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2"/>${sym}</g>`;
}
function said_card(k, spec){
  const [subj, word, lk] = String((spec && spec.value) || "il:bonjour:0").split(":");
  const isF = (subj === "elle");
  const head = isF
    ? `<g transform="translate(52,118)"><circle cx="0" cy="0" r="22" fill="#fed7aa"/><path d="M-22-4q0-24 22-24t22 24v16h-7v-12q-15-9-30 0v12h-7z" fill="#92400e"/><circle cx="-7" cy="-2" r="2.5" fill="#1e293b"/><circle cx="7" cy="-2" r="2.5" fill="#1e293b"/><path d="M-5 8q5 5 10 0" stroke="#9a3412" stroke-width="2" fill="none"/></g>`
    : `<g transform="translate(52,118)"><circle cx="0" cy="0" r="22" fill="#fed7aa"/><path d="M-22-4q0-22 22-22t22 22z" fill="#334155"/><circle cx="-7" cy="-2" r="2.5" fill="#1e293b"/><circle cx="7" cy="-2" r="2.5" fill="#1e293b"/><path d="M-5 8q5 5 10 0" stroke="#9a3412" stroke-width="2" fill="none"/></g>`;
  const icon = word === "merci"
    ? `<path d="M98 48 C90 40 88 32 95 30 C98 29 100 33 100 34 C100 33 102 29 105 30 C112 32 110 40 98 48 Z" fill="#e11d48"/>`
    : word === "salut"
    ? `<path d="M88 52 L100 34 L112 52" stroke="#2563eb" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="100" cy="28" r="4" fill="#2563eb"/>`
    : `<circle cx="100" cy="40" r="11" fill="#f59e0b"/><g stroke="#f59e0b" stroke-width="2.5"><line x1="100" y1="22" x2="100" y2="26"/><line x1="100" y1="54" x2="100" y2="58"/><line x1="82" y1="40" x2="86" y2="40"/><line x1="114" y1="40" x2="118" y2="40"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>`
    + head + `<rect x="68" y="18" width="68" height="46" rx="14" fill="#fff" stroke="#64748b" stroke-width="2.5"/><polygon points="74,64 66,80 86,64" fill="#fff" stroke="#64748b" stroke-width="2"/>${icon}</g>`;
}
function suggest_card(k, spec){
  const [code, lk] = String((spec && spec.value) || "dance:0").split(":");
  const sym = code === "sleep"
    ? `<g transform="translate(80,96)"><path d="M-16-20 A24 24 0 1 0 18 14 A18 18 0 1 1 -16-20 Z" fill="#6366f1"/><circle cx="20" cy="-16" r="4" fill="#f59e0b"/></g>`
    : code === "sing"
    ? `<g transform="translate(80,96)"><circle cx="-12" cy="14" r="9" fill="#ec4899"/><line x1="-3" y1="14" x2="-3" y2="-22" stroke="#ec4899" stroke-width="4"/><path d="M-3-22 L20-16 L20 6" stroke="#ec4899" stroke-width="4" fill="none"/><circle cx="12" cy="8" r="8" fill="#ec4899"/></g>`
    : code === "walk"
    ? `<g transform="translate(80,96)" stroke="#0ea5e9" stroke-width="5" stroke-linecap="round" fill="none"><circle cx="0" cy="-26" r="9" fill="#0ea5e9" stroke="none"/><line x1="0" y1="-16" x2="0" y2="6"/><line x1="0" y1="-8" x2="-16" y2="4"/><line x1="0" y1="-8" x2="16" y2="0"/><line x1="0" y1="6" x2="-14" y2="26"/><line x1="0" y1="6" x2="16" y2="24"/></g>`
    : `<g transform="translate(80,96)" stroke="#8b5cf6" stroke-width="5" stroke-linecap="round" fill="none"><circle cx="0" cy="-26" r="9" fill="#8b5cf6" stroke="none"/><line x1="0" y1="-16" x2="0" y2="6"/><line x1="0" y1="-8" x2="-18" y2="-20"/><line x1="0" y1="-8" x2="18" y2="-20"/><line x1="0" y1="6" x2="-14" y2="26"/><line x1="0" y1="6" x2="14" y2="26"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="#eef2ff" stroke="#a5b4fc" stroke-width="2"/>`
    + `<circle cx="126" cy="30" r="14" fill="#6366f1"/><text x="126" y="36" text-anchor="middle" fill="#fff" font-size="18" font-weight="800">?</text>${sym}</g>`;
}
function fetch_card(k, spec){
  const [mode, en, lk] = String((spec && spec.value) || "fetch:bread:0").split(":");
  const isFetch = (mode === "fetch");
  const m = _miniThing(en, k, spec);
  const badge = isFetch
    ? `<g transform="translate(80,158)"><path d="M-26 0 H22" stroke="#2563eb" stroke-width="4.5" stroke-linecap="round"/><polygon points="26,0 14,-8 14,8" fill="#2563eb"/></g>`
    : `<g transform="translate(80,156)"><circle cx="-4" cy="-4" r="12" fill="none" stroke="#d97706" stroke-width="3.5"/><line x1="5" y1="5" x2="15" y2="15" stroke="#d97706" stroke-width="4" stroke-linecap="round"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${isFetch?'#eff6ff':'#fffbeb'}" stroke="${isFetch?'#93c5fd':'#fcd34d'}" stroke-width="2"/>`
    + `<g transform="translate(26,18) scale(0.66)">${m}</g>${badge}</g>`;
}

function left_count_card(k, spec){
  const [en, cntS, lk] = String((spec && spec.value) || "apple:2:0").split(":");
  const cnt = Math.max(1, Math.min(4, parseInt(cntS || "2", 10)));
  const bg = ["#f0fdf4","#eff6ff","#fefce8","#fdf2f8"][(+lk||0)%4];
  const m = _miniThing(en, k, spec);
  const pos = {
    2: [[22,86],[84,86]],
    3: [[14,104],[54,68],[94,104]],
    4: [[22,68],[84,68],[22,116],[84,116]],
  }[cnt] || [[54,90]];
  const live = pos.map(([x,y]) => `<g transform="translate(${x},${y}) scale(0.34)">${m}</g>`).join("");
  const gone = `<g opacity="0.22" transform="translate(54,14) scale(0.32)">${m}</g><path d="M68 24l24 24m0-24l-24 24" stroke="#64748b" stroke-width="3"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="#cbd5e1" stroke-width="2"/>${gone}${live}</g>`;
}


function snd20_card(k, spec){
  const [code, lk] = String((spec && spec.value) || "pc_dance:0").split(":");
  const isPC = code.startsWith("pc_"), isJump = code.endsWith("jump");
  const bg = isPC ? "#eefaf3" : "#f5f3ff";
  const fig = isJump
    ? `<circle cx="80" cy="52" r="11" fill="#f3c5a2"/><path d="M80 64v26m-18-16l18 6 18-6m-18 20l-14 18m14-18l14 18" stroke="#2563eb" stroke-width="5" fill="none" stroke-linecap="round"/>`
    : `<circle cx="80" cy="54" r="11" fill="#f3c5a2"/><path d="M80 66v26m-18-12l18-6 18-10m-18 28l-16 18m16-18l18 16" stroke="#7c3aed" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  const badge = isPC
    ? `<circle cx="80" cy="154" r="16" fill="#22c55e"/><path d="M72 154l6 6 11-11" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<g transform="translate(80,154)"><circle r="16" fill="#ede9fe" stroke="#7c3aed" stroke-width="2"/><path d="M-4-4a6 6 0 1 1-1 6m-2-6h4v4" fill="none" stroke="#6d28d9" stroke-width="2.2" stroke-linecap="round"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${isPC?'#86efac':'#c4b5fd'}" stroke-width="2"/>${fig}${badge}</g>`;
}


// (.135) Stage 23 SVG cards (F-POSS-04, F-ELI-03, F-FAM-02, F-PC-10, F-OBJ-07, F-ETV-05, F-CLEFT-02, F-IMPV-03)
function poss_qui_card(k, spec){
  const [owner, en, lk] = String((spec && spec.value) || "paul:book:0").split(":");
  const isF = (owner === "julie"), isYou = (owner === "you");
  const bg = isYou ? "#f0fdf4" : isF ? "#fdf2f8" : "#eff6ff";
  const stroke = isYou ? "#86efac" : isF ? "#f9a8d4" : "#93c5fd";
  const m = _miniThing(en, k, spec);
  const head = isYou
    ? `<g transform="translate(44,48)"><circle cx="0" cy="0" r="19" fill="#dcfce7" stroke="#16a34a" stroke-width="2.5"/><path d="M-8 3 L0 -7 L8 3 M0 -7 V10" stroke="#15803d" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`
    : isF
    ? `<g transform="translate(44,48)"><circle cx="0" cy="0" r="18" fill="#fed7aa"/><path d="M-18-4q0-20 18-20t18 20v12h-6v-10q-12-8-24 0v10h-6z" fill="#92400e"/><circle cx="-6" cy="-1" r="2.2" fill="#1e293b"/><circle cx="6" cy="-1" r="2.2" fill="#1e293b"/><path d="M-5 7q5 5 10 0" stroke="#9a3412" stroke-width="2" fill="none"/></g>`
    : `<g transform="translate(44,48)"><circle cx="0" cy="0" r="18" fill="#fed7aa"/><path d="M-18-4q0-18 18-18t18 18z" fill="#334155"/><circle cx="-6" cy="-1" r="2.2" fill="#1e293b"/><circle cx="6" cy="-1" r="2.2" fill="#1e293b"/><path d="M-5 7q5 5 10 0" stroke="#9a3412" stroke-width="2" fill="none"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2"/>`
    + head + `<path d="M98 72 L68 54" stroke="#475569" stroke-width="3" stroke-linecap="round"/><polygon points="66,53 76,53 71,62" fill="#475569"/>`
    + `<g transform="translate(50,66) scale(0.62)">${m}</g></g>`;
}
function liaison_z_card(k, spec){
  const [en, det, lk] = String((spec && spec.value) || "tree:les:0").split(":");
  const isLes = (det === "les");
  const bg = isLes ? "#eff6ff" : "#fefce8", stroke = isLes ? "#93c5fd" : "#fde047";
  const m = _miniThing(en, k, spec);
  const badge = isLes
    ? `<g transform="translate(80,158)"><rect x="-24" y="-12" width="48" height="22" rx="11" fill="#2563eb"/><circle cx="-9" cy="-1" r="3.5" fill="#fff"/><circle cx="0" cy="-1" r="3.5" fill="#fff"/><circle cx="9" cy="-1" r="3.5" fill="#fff"/></g>`
    : `<g transform="translate(80,158)"><rect x="-24" y="-12" width="48" height="22" rx="11" fill="#d97706"/><circle cx="-7" cy="-1" r="3.5" fill="#fff"/><circle cx="7" cy="-1" r="3.5" fill="#fff"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2"/>`
    + `<g transform="translate(8,28) scale(0.46)">${m}</g><g transform="translate(76,28) scale(0.46)">${m}</g>${badge}</g>`;
}
function fam_poss_card(k, spec){
  const [who, rel, lk] = String((spec && spec.value) || "paul:maman:0").split(":");
  const isChildF = (who === "julie"), isMom = (rel === "maman" || rel === "fille");
  const bg = isMom ? "#fdf2f8" : "#eff6ff", stroke = isMom ? "#f9a8d4" : "#93c5fd";
  const child = isChildF
    ? `<g transform="translate(44,126)"><circle cx="0" cy="0" r="15" fill="#fed7aa"/><path d="M-15-3q0-16 15-16t15 16v10h-5v-8q-10-6-20 0v8h-5z" fill="#92400e"/><circle cx="-5" cy="-1" r="2" fill="#1e293b"/><circle cx="5" cy="-1" r="2" fill="#1e293b"/></g>`
    : `<g transform="translate(44,126)"><circle cx="0" cy="0" r="15" fill="#fed7aa"/><path d="M-15-3q0-15 15-15t15 15z" fill="#334155"/><circle cx="-5" cy="-1" r="2" fill="#1e293b"/><circle cx="5" cy="-1" r="2" fill="#1e293b"/></g>`;
  const parent = isMom
    ? `<g transform="translate(104,76)"><circle cx="0" cy="0" r="26" fill="#fed7aa" stroke="#ec4899" stroke-width="3.5"/><path d="M-26-6q0-26 26-26t26 26v18h-8v-14q-18-10-36 0v14h-8z" fill="#78350f"/><circle cx="-8" cy="-2" r="2.8" fill="#1e293b"/><circle cx="8" cy="-2" r="2.8" fill="#1e293b"/><path d="M-7 10q7 6 14 0" stroke="#9a3412" stroke-width="2.4" fill="none"/></g>`
    : `<g transform="translate(104,76)"><circle cx="0" cy="0" r="26" fill="#fed7aa" stroke="#2563eb" stroke-width="3.5"/><path d="M-26-6q0-24 26-24t26 24z" fill="#475569"/><circle cx="-8" cy="-2" r="2.8" fill="#1e293b"/><circle cx="8" cy="-2" r="2.8" fill="#1e293b"/><path d="M-7 10q7 6 14 0" stroke="#9a3412" stroke-width="2.4" fill="none"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2"/>`
    + `<path d="M58 114 L82 96" stroke="#64748b" stroke-width="3" stroke-dasharray="5 3"/>` + child + parent + `</g>`;
}
function seen_card(k, spec){
  const [subj, seen, lk] = String((spec && spec.value) || "il:julie:0").split(":");
  const isF = (subj === "elle");
  const bg = isF ? "#fdf2f8" : "#eff6ff", stroke = isF ? "#f9a8d4" : "#93c5fd";
  const viewer = isF
    ? `<g transform="translate(38,54)"><circle cx="0" cy="0" r="17" fill="#fed7aa"/><path d="M-17-4q0-18 17-18t17 18v10h-5v-8q-12-7-24 0v8h-5z" fill="#92400e"/><circle cx="6" cy="-1" r="2.5" fill="#1e293b"/></g>`
    : `<g transform="translate(38,54)"><circle cx="0" cy="0" r="17" fill="#fed7aa"/><path d="M-17-4q0-17 17-17t17 17z" fill="#334155"/><circle cx="6" cy="-1" r="2.5" fill="#1e293b"/></g>`;
  const target = (seen === "julie")
    ? `<g transform="translate(114,92)"><circle cx="0" cy="0" r="22" fill="#fed7aa"/><path d="M-22-5q0-22 22-22t22 22v14h-6v-11q-16-9-32 0v11h-6z" fill="#92400e"/><circle cx="-7" cy="-1" r="2.4" fill="#1e293b"/><circle cx="7" cy="-1" r="2.4" fill="#1e293b"/><path d="M-5 8q5 5 10 0" stroke="#9a3412" stroke-width="2" fill="none"/></g>`
    : (seen === "paul")
    ? `<g transform="translate(114,92)"><circle cx="0" cy="0" r="22" fill="#fed7aa"/><path d="M-22-5q0-21 22-21t22 21z" fill="#334155"/><circle cx="-7" cy="-1" r="2.4" fill="#1e293b"/><circle cx="7" cy="-1" r="2.4" fill="#1e293b"/><path d="M-5 8q5 5 10 0" stroke="#9a3412" stroke-width="2" fill="none"/></g>`
    : `<g transform="translate(80,53) scale(0.38)">${_miniThing(seen, k, spec)}</g>`;
  const eye = `<g transform="translate(80,154)"><ellipse cx="0" cy="0" rx="18" ry="10" fill="#fff" stroke="#475569" stroke-width="2.5"/><circle cx="0" cy="0" r="5" fill="#2563eb"/><circle cx="0" cy="0" r="2" fill="#0f172a"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2"/>`
    + viewer + `<path d="M58 58 L86 72 M58 64 L84 86" stroke="#60a5fa" stroke-width="2.5" stroke-dasharray="4 3"/>`
    + `<rect x="76" y="48" width="70" height="82" rx="10" fill="#fff" stroke="#cbd5e1" stroke-width="2"/>` + target + eye + `</g>`;
}
function obj_pc_card(k, spec){
  const [partic, en, lk] = String((spec && spec.value) || "pris:bag:0").split(":");
  const m = _miniThing(en, k, spec);
  const badge = (partic === "pris")
    ? `<g transform="translate(80,152)"><circle r="16" fill="#16a34a"/><path d="M-7 0l5 5 9-9" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`
    : `<g transform="translate(80,152)"><ellipse cx="0" cy="0" rx="18" ry="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2.5"/><circle cx="0" cy="0" r="4.5" fill="#15803d"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="#f0fdf4" stroke="#86efac" stroke-width="2"/>`
    + `<g transform="translate(26,18) scale(0.68)">${m}</g>${badge}</g>`;
}
function arrived_card(k, spec){
  const [subj, act, lk] = String((spec && spec.value) || "il:arrive:0").split(":");
  const isF = (subj === "elle"), isArr = (act === "arrive");
  const bg = isArr ? "#f0fdf4" : "#fef2f2", stroke = isArr ? "#86efac" : "#fca5a5";
  const door = `<rect x="20" y="30" width="44" height="106" rx="4" fill="#e2e8f0" stroke="#64748b" stroke-width="2.5"/><circle cx="54" cy="84" r="3" fill="#475569"/>`;
  const fig = isF
    ? `<g transform="translate(${isArr?98:116},84)"><circle cx="0" cy="-24" r="14" fill="#fed7aa"/><path d="M-14-27q0-15 14-15t14 15v8h-4v-6q-10-6-20 0v6h-4z" fill="#92400e"/><path d="M0-10v28m-12-16l12 4 12-4m-12 16l-10 18m10-18l10 18" stroke="#ec4899" stroke-width="5" stroke-linecap="round"/></g>`
    : `<g transform="translate(${isArr?98:116},84)"><circle cx="0" cy="-24" r="14" fill="#fed7aa"/><path d="M-14-27q0-14 14-14t14 14z" fill="#334155"/><path d="M0-10v28m-12-16l12 4 12-4m-12 16l-10 18m10-18l10 18" stroke="#2563eb" stroke-width="5" stroke-linecap="round"/></g>`;
  const arrow = isArr
    ? `<path d="M126 154 H58" stroke="#16a34a" stroke-width="5" stroke-linecap="round"/><polygon points="52,154 66,146 66,162" fill="#16a34a"/>`
    : `<path d="M58 154 H126" stroke="#dc2626" stroke-width="5" stroke-linecap="round"/><polygon points="132,154 118,146 118,162" fill="#dc2626"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2"/>${door}${fig}${arrow}</g>`;
}
function cleft_card(k, spec){
  const [en, verb, lk] = String((spec && spec.value) || "train:aime:0").split(":");
  const m = _miniThing(en, k, spec);
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="#fffbeb" stroke="#f59e0b" stroke-width="3"/>`
    + `<circle cx="80" cy="86" r="56" fill="#fef3c7" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="6 4"/>`
    + `<g transform="translate(26,22) scale(0.68)">${m}</g>`
    + `<polygon points="80,148 70,164 90,164" fill="#f59e0b"/></g>`;
}
function cmd_neg_card(k, spec){
  const [act, pol, lk] = String((spec && spec.value) || "touch:neg:0").split(":");
  const isNeg = (pol !== "pos");
  const bg = isNeg ? "#fef2f2" : "#f0fdf4", stroke = isNeg ? "#fca5a5" : "#86efac";
  const icon = (act === "touch")
    ? `<g transform="translate(80,88)"><circle cx="0" cy="-14" r="18" fill="#fed7aa" stroke="#9a3412" stroke-width="2"/><path d="M-8 0 v24 M0 -4 v28 M8 0 v24" stroke="#9a3412" stroke-width="4" stroke-linecap="round"/></g>`
    : (act === "eat")
    ? `<g transform="translate(28,24) scale(0.66)">${_miniThing("apple", k, spec)}</g>`
    : (act === "jump")
    ? `<g transform="translate(80,84)"><circle cx="0" cy="-26" r="12" fill="#fed7aa"/><path d="M0-14v28m-18-16l18 6 18-6m-18 22l-14 18m14-18l14 18" stroke="#2563eb" stroke-width="5" fill="none" stroke-linecap="round"/></g>`
    : `<g transform="translate(80,84)"><circle cx="0" cy="-24" r="12" fill="#fed7aa"/><path d="M0-12v28m-18-12l18-6 18-10m-18 28l-16 18m16-18l18 16" stroke="#7c3aed" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
  const mark = isNeg
    ? `<g opacity="0.92"><circle cx="80" cy="94" r="54" fill="none" stroke="#dc2626" stroke-width="8"/><line x1="42" y1="56" x2="118" y2="132" stroke="#dc2626" stroke-width="8" stroke-linecap="round"/></g>`
    : `<g transform="translate(128,34)"><circle cx="0" cy="0" r="14" fill="#16a34a"/><path d="M-6 0l4 4 8-9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2"/>${icon}${mark}</g>`;
}


/* (.136) Stage 24 cards (L116-L120) */
function stay_card(k, spec){
  const [who, act, lk] = String((spec && spec.value) || "paul:stay:0").split(":");
  const isF = (who === "julie"), isStay = (act === "stay");
  const bg = isStay ? "#ecfdf5" : "#fff7ed", stroke = isStay ? "#6ee7b7" : "#fdba74";
  const door = `<g transform="translate(106,24)"><rect x="0" y="0" width="34" height="68" rx="4" fill="#cbd5e1" stroke="#64748b" stroke-width="2"/><polygon points="2,2 24,8 24,62 2,66" fill="#94a3b8" stroke="#475569" stroke-width="1.5"/><circle cx="19" cy="36" r="2.2" fill="#f8fafc"/></g>`;
  const person = isF
    ? `<g transform="translate(56,92)"><circle cx="0" cy="-22" r="15" fill="#fed7aa"/><path d="M-15-25q0-16 15-16t15 16v12h-5v-9q-10-6-20 0v9h-5z" fill="#92400e"/><circle cx="-5" cy="-23" r="2" fill="#1e293b"/><circle cx="5" cy="-23" r="2" fill="#1e293b"/><path d="M-4-15q4 4 8 0" stroke="#9a3412" stroke-width="1.8" fill="none"/><path d="M-14-4h28l5 36h-38z" fill="#ec4899"/></g>`
    : `<g transform="translate(56,92)"><circle cx="0" cy="-22" r="15" fill="#fed7aa"/><path d="M-15-25q0-15 15-15t15 15z" fill="#334155"/><circle cx="-5" cy="-23" r="2" fill="#1e293b"/><circle cx="5" cy="-23" r="2" fill="#1e293b"/><path d="M-4-15q4 4 8 0" stroke="#9a3412" stroke-width="1.8" fill="none"/><rect x="-15" y="-5" width="30" height="36" rx="8" fill="#2563eb"/></g>`;
  const cue = isStay
    ? `<g><rect x="20" y="130" width="76" height="8" rx="4" fill="#92400e"/><rect x="26" y="138" width="7" height="24" rx="2" fill="#78350f"/><rect x="83" y="138" width="7" height="24" rx="2" fill="#78350f"/>`
      + `<circle cx="122" cy="144" r="16" fill="#10b981"/><path d="M114 144 l5 6 l11-12" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`
    : (act === "eat")
    ? `<g><ellipse cx="110" cy="146" rx="24" ry="10" fill="#fff" stroke="#cbd5e1" stroke-width="2"/><circle cx="110" cy="142" r="9" fill="#ef4444"/><path d="M110 133q3-6 7-5" stroke="#16a34a" stroke-width="2" fill="none"/></g>`
    : (act === "dance")
    ? `<g><path d="M104 128 v24 M124 122 v24 M104 128 L124 122" stroke="#9333ea" stroke-width="3" fill="none"/><circle cx="99" cy="154" r="5" fill="#9333ea"/><circle cx="119" cy="148" r="5" fill="#9333ea"/></g>`
    : `<g><path d="M36 124 L118 82" stroke="#ea580c" stroke-width="4" stroke-dasharray="7 5" stroke-linecap="round"/><polygon points="122,80 110,79 115,90" fill="#ea580c"/></g>`;
  const clock = `<g transform="translate(26,28)"><circle cx="0" cy="0" r="13" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/><path d="M0-7v7h6" stroke="#1d4ed8" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M-9-7a11 11 0 0 1 14-3" stroke="#2563eb" stroke-width="2" fill="none"/><polygon points="-12,-5 -6,-9 -6,-3" fill="#2563eb"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2"/>`
    + door + (act === "left" ? `<g opacity="0.28">${person}</g>` : person) + cue + clock + `</g>`;
}
function neg_obj_card(k, spec){
  const [verb, obj, pol, lk] = String((spec && spec.value) || "pris:bag:neg:0").split(":");
  const isNeg = (pol === "neg");
  const bg = isNeg ? "#fef2f2" : "#f0fdf4", stroke = isNeg ? "#fca5a5" : "#86efac";
  const m = _miniThing(obj, k, spec);
  const badge = isNeg
    ? `<g transform="translate(120,42)"><circle cx="0" cy="0" r="20" fill="#fff" stroke="#dc2626" stroke-width="4.5"/><line x1="-13" y1="-13" x2="13" y2="13" stroke="#dc2626" stroke-width="4.5" stroke-linecap="round"/></g>`
    : `<g transform="translate(120,42)"><circle cx="0" cy="0" r="20" fill="#16a34a"/><path d="M-9 1 l6 6 l12-13" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const sub = (verb === "aime")
    ? `<g transform="translate(38,42)"><circle cx="0" cy="0" r="17" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/><circle cx="-5" cy="-3" r="2.2" fill="#1e293b"/><circle cx="5" cy="-3" r="2.2" fill="#1e293b"/>`
      + (isNeg ? `<path d="M-6 8q6-5 12 0" stroke="#dc2626" stroke-width="2.4" fill="none"/>` : `<path d="M-6 5q6 6 12 0" stroke="#16a34a" stroke-width="2.4" fill="none"/>`) + `</g>`
    : (verb === "vu")
    ? `<g transform="translate(38,42)"><ellipse cx="0" cy="0" rx="18" ry="11" fill="#fff" stroke="#2563eb" stroke-width="2.5"/><circle cx="0" cy="0" r="5.5" fill="#1d4ed8"/><circle cx="2" cy="-2" r="1.8" fill="#fff"/></g>`
    : `<g transform="translate(38,42)"><circle cx="0" cy="0" r="15" fill="#eff6ff" stroke="#2563eb" stroke-width="2.2"/><path d="M-6 2 L0-6 L6 2 M0-6 V8" stroke="#1d4ed8" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2"/>`
    + sub + badge + `<g transform="translate(26,64) scale(0.66)">${m}</g>`
    + (isNeg ? `<line x1="28" y1="164" x2="132" y2="74" stroke="#dc2626" stroke-width="4" stroke-opacity="0.55" stroke-linecap="round"/>` : ``) + `</g>`;
}
function obj_fem_card(k, spec){
  const [obj, gen, lk] = String((spec && spec.value) || "cup:f:0").split(":");
  const isF = (gen === "f");
  const bg = isF ? "#fdf2f8" : "#eff6ff", stroke = isF ? "#f472b6" : "#60a5fa";
  const m = _miniThing(obj, k, spec);
  const clock = `<g transform="translate(32,34)"><circle cx="0" cy="0" r="14" fill="#fff" stroke="#2563eb" stroke-width="2"/><path d="M0-8v8h6" stroke="#1d4ed8" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
  const ok = `<g transform="translate(126,34)"><circle cx="0" cy="0" r="15" fill="#16a34a"/><path d="M-7 1 l5 5 l9-10" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const hand = `<g transform="translate(80,152)"><path d="M-26 6 Q-12-8 0-8 Q12-8 26 6 Q14 16 0 16 Q-14 16 -26 6 Z" fill="#fed7aa" stroke="#c2410c" stroke-width="2"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/>`
    + clock + ok + `<g transform="translate(26,44) scale(0.66)">${m}</g>` + hand + `</g>`;
}
function gift_pour_card(k, spec){
  const [recip, obj, lk] = String((spec && spec.value) || "paul:book:0").split(":");
  const bg = (recip === "julie") ? "#fdf2f8" : (recip === "you") ? "#fefce8" : "#eff6ff";
  const stroke = (recip === "julie") ? "#f9a8d4" : (recip === "you") ? "#facc15" : "#93c5fd";
  const box = `<g transform="translate(22,80)"><rect x="0" y="14" width="68" height="62" rx="6" fill="#f43f5e" stroke="#be123c" stroke-width="2"/>`
    + `<rect x="-4" y="6" width="76" height="16" rx="4" fill="#fb7185" stroke="#be123c" stroke-width="2"/>`
    + `<rect x="28" y="6" width="12" height="70" fill="#fde047"/><rect x="0" y="38" width="68" height="10" fill="#fde047"/>`
    + `<path d="M34 6 C18-10 10 4 30 8 M34 6 C50-10 58 4 38 8" fill="none" stroke="#eab308" stroke-width="4" stroke-linecap="round"/></g>`;
  const head = (recip === "julie")
    ? `<g transform="translate(114,56)"><circle cx="0" cy="0" r="22" fill="#fed7aa" stroke="#ec4899" stroke-width="3"/><path d="M-22-5q0-22 22-22t22 22v14h-6v-11q-16-8-32 0v11h-6z" fill="#92400e"/><circle cx="-7" cy="-2" r="2.4" fill="#1e293b"/><circle cx="7" cy="-2" r="2.4" fill="#1e293b"/><path d="M-5 8q5 5 10 0" stroke="#9a3412" stroke-width="2" fill="none"/></g>`
    : (recip === "you")
    ? `<g transform="translate(114,56)"><circle cx="0" cy="0" r="24" fill="#fef08a" stroke="#ca8a04" stroke-width="3"/><circle cx="0" cy="-6" r="8" fill="#a16207"/><path d="M-12 14q12-12 24 0" fill="#a16207"/></g>`
    : `<g transform="translate(114,56)"><circle cx="0" cy="0" r="22" fill="#fed7aa" stroke="#2563eb" stroke-width="3"/><path d="M-22-5q0-21 22-21t22 21z" fill="#334155"/><circle cx="-7" cy="-2" r="2.4" fill="#1e293b"/><circle cx="7" cy="-2" r="2.4" fill="#1e293b"/><path d="M-5 8q5 5 10 0" stroke="#9a3412" stroke-width="2" fill="none"/></g>`;
  const arrow = `<path d="M84 96 Q106 94 112 80" stroke="#be123c" stroke-width="3.5" fill="none" stroke-linecap="round"/><polygon points="114,76 105,82 115,86" fill="#be123c"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2"/>`
    + box + head + arrow + `</g>`;
}
function put_mis_card(k, spec){
  const [who, obj, prep, dest, lk] = String((spec && spec.value) || "paul:book:sur:table:0").split(":");
  const isF = (who === "julie");
  const bg = isF ? "#fdf2f8" : "#eff6ff", stroke = isF ? "#f9a8d4" : "#93c5fd";
  const actor = isF
    ? `<g transform="translate(38,44)"><circle cx="0" cy="0" r="17" fill="#fed7aa"/><path d="M-17-4q0-18 17-18t17 18v11h-5v-8q-12-7-24 0v8h-5z" fill="#92400e"/><circle cx="-5" cy="-1" r="2.1" fill="#1e293b"/><circle cx="5" cy="-1" r="2.1" fill="#1e293b"/><path d="M-4 7q4 4 8 0" stroke="#9a3412" stroke-width="1.8" fill="none"/></g>`
    : `<g transform="translate(38,44)"><circle cx="0" cy="0" r="17" fill="#fed7aa"/><path d="M-17-4q0-17 17-17t17 17z" fill="#334155"/><circle cx="-5" cy="-1" r="2.1" fill="#1e293b"/><circle cx="5" cy="-1" r="2.1" fill="#1e293b"/><path d="M-4 7q4 4 8 0" stroke="#9a3412" stroke-width="1.8" fill="none"/></g>`;
  const clock = `<g transform="translate(128,32)"><circle cx="0" cy="0" r="13" fill="#fff" stroke="#2563eb" stroke-width="2"/><path d="M0-7v7h5" stroke="#1d4ed8" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
  const mObj = _miniThing(obj, k, spec);
  const mDest = _miniThing(dest, k, spec);
  const placement = (prep === "dans")
    ? `<g transform="translate(36,84) scale(0.56)">${mDest}</g><g transform="translate(56,56) scale(0.36)">${mObj}</g><path d="M84 54 V84" stroke="#0284c7" stroke-width="3.5" stroke-linecap="round"/><polygon points="84,90 78,80 90,80" fill="#0284c7"/>`
    : `<g transform="translate(34,94) scale(0.56)">${mDest}</g><g transform="translate(52,52) scale(0.40)">${mObj}</g><path d="M56 54 Q76 52 80 76" stroke="#0284c7" stroke-width="3" fill="none" stroke-linecap="round"/><polygon points="81,82 74,73 86,73" fill="#0284c7"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2"/>`
    + actor + clock + placement + `</g>`;
}
function empty_vu_card(k, spec){
  const parts = String((spec && spec.value) || "paul:nothing:0").split(":");
  const who = parts.length >= 3 ? parts[0] : "paul";
  const kind = parts.length >= 3 ? parts[1] : parts[0];
  const isF = (who === "julie");
  const isEmpty = (kind === "nothing" || kind === "nobody");
  const bg = isEmpty ? "#f8fafc" : (isF ? "#fdf2f8" : "#eff6ff");
  const stroke = isEmpty ? "#94a3b8" : (isF ? "#f9a8d4" : "#93c5fd");
  const viewer = isF
    ? `<g transform="translate(38,44)"><circle cx="0" cy="0" r="16" fill="#fed7aa"/><path d="M-16-4q0-17 16-17t16 17v10h-5v-8q-11-6-22 0v8h-5z" fill="#92400e"/><circle cx="5" cy="-1" r="2.3" fill="#1e293b"/></g>`
    : `<g transform="translate(38,44)"><circle cx="0" cy="0" r="16" fill="#fed7aa"/><path d="M-16-4q0-16 16-16t16 16z" fill="#334155"/><circle cx="5" cy="-1" r="2.3" fill="#1e293b"/></g>`;
  const rays = `<path d="M56 44 L86 68 M56 36 L86 44" stroke="#93c5fd" stroke-width="2.2" stroke-dasharray="4 3"/>`;
  let scene = "";
  if (kind === "nothing") {
    scene = `<g transform="translate(56,64)"><rect x="0" y="18" width="76" height="68" rx="8" fill="#e2e8f0" stroke="#64748b" stroke-width="2.5" stroke-dasharray="6 4"/>`
      + `<circle cx="38" cy="52" r="20" fill="none" stroke="#dc2626" stroke-width="4"/><line x1="23" y1="67" x2="53" y2="37" stroke="#dc2626" stroke-width="4" stroke-linecap="round"/></g>`;
  } else if (kind === "nobody") {
    scene = `<g transform="translate(94,104)"><circle cx="0" cy="-24" r="16" fill="none" stroke="#64748b" stroke-width="2.5" stroke-dasharray="5 4"/>`
      + `<path d="M-22 24 q22-24 44 0" fill="none" stroke="#64748b" stroke-width="2.5" stroke-dasharray="5 4"/>`
      + `<circle cx="0" cy="0" r="28" fill="none" stroke="#dc2626" stroke-width="4"/><line x1="-20" y1="20" x2="20" y2="-20" stroke="#dc2626" stroke-width="4" stroke-linecap="round"/></g>`;
  } else if (kind === "paul") {
    scene = `<g transform="translate(98,108)"><circle cx="0" cy="-16" r="20" fill="#fed7aa"/><path d="M-20-20q0-19 20-19t20 19z" fill="#334155"/><circle cx="-6" cy="-17" r="2.3" fill="#1e293b"/><circle cx="6" cy="-17" r="2.3" fill="#1e293b"/><path d="M-5-8q5 4 10 0" stroke="#9a3412" stroke-width="2" fill="none"/><rect x="-16" y="6" width="32" height="34" rx="9" fill="#2563eb"/></g>`;
  } else if (kind === "julie") {
    scene = `<g transform="translate(98,108)"><circle cx="0" cy="-16" r="20" fill="#fed7aa"/><path d="M-20-20q0-20 20-20t20 20v14h-6v-10q-14-8-28 0v10h-6z" fill="#92400e"/><circle cx="-6" cy="-17" r="2.3" fill="#1e293b"/><circle cx="6" cy="-17" r="2.3" fill="#1e293b"/><path d="M-5-8q5 4 10 0" stroke="#9a3412" stroke-width="2" fill="none"/><path d="M-16 6h32l5 34h-42z" fill="#ec4899"/></g>`;
  } else {
    scene = `<g transform="translate(52,60) scale(0.56)">${_miniThing(kind, k, spec)}</g>`;
  }
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2"/>`
    + viewer + rays + scene + `</g>`;
}
function side_gd_card(k, spec){
  const [who, obj, side, lk] = String((spec && spec.value) || "paul:book:left:0").split(":");
  const isF = (who === "julie"), isLeft = (side === "left");
  const bg = isLeft ? "#eff6ff" : "#fef3c7", stroke = isLeft ? "#60a5fa" : "#fbbf24";
  /* Back-view character facing forward so character's left === screen left and right === screen right (zero mirror ambiguity) */
  const hair = isF ? `<path d="M-16-24q0-18 16-18t16 18v20q-16 6-32 0z" fill="#92400e"/>` : `<path d="M-16-24q0-16 16-16t16 16v6q-16 4-32 0z" fill="#334155"/>`;
  const shirt = isF ? "#ec4899" : "#2563eb";
  const arm = isLeft
    ? `<path d="M-15 0 L-38-4" stroke="${shirt}" stroke-width="9" stroke-linecap="round"/><circle cx="-40" cy="-4" r="5" fill="#fed7aa"/>`
    : `<path d="M15 0 L38-4" stroke="${shirt}" stroke-width="9" stroke-linecap="round"/><circle cx="40" cy="-4" r="5" fill="#fed7aa"/>`;
  const person = `<g transform="translate(80,104)"><circle cx="0" cy="-22" r="15" fill="#fed7aa"/>${hair}<rect x="-16" y="-4" width="32" height="44" rx="10" fill="${shirt}"/>${arm}</g>`;
  const m = _miniThing(obj, k, spec);
  const objX = isLeft ? 8 : 96;
  const arr = isLeft
    ? `<path d="M68 38 H26" stroke="#1d4ed8" stroke-width="4" stroke-linecap="round"/><polygon points="20,38 32,31 32,45" fill="#1d4ed8"/>`
    : `<path d="M92 38 H134" stroke="#b45309" stroke-width="4" stroke-linecap="round"/><polygon points="140,38 128,31 128,45" fill="#b45309"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2"/>`
    + arr + person + `<g transform="translate(${objX},64) scale(0.36)">${m}</g></g>`;
}
function mat_en_card(k, spec){
  const [obj, mat, lk] = String((spec && spec.value) || "table:wood:0").split(":");
  const isWood = (mat === "wood");
  const bg = isWood ? "#fef3c7" : "#ecfeff", stroke = isWood ? "#b45309" : "#06b6d4";
  const m = _miniThing(obj, k, spec);
  const badge = isWood
    ? `<g transform="translate(80,152)"><rect x="-44" y="-16" width="88" height="28" rx="10" fill="#92400e" stroke="#78350f" stroke-width="2"/>`
      + `<path d="M-34-6 Q-12-12 8-5 Q24 0 34-6 M-34 4 Q-8 9 14 2 Q26-1 34 4" stroke="#fde68a" stroke-width="2" fill="none" stroke-linecap="round"/></g>`
    : `<g transform="translate(80,152)"><rect x="-44" y="-16" width="88" height="28" rx="10" fill="#cffafe" stroke="#0891b2" stroke-width="2"/>`
      + `<line x1="-26" y1="8" x2="-10" y2="-10" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`
      + `<line x1="-10" y1="8" x2="6" y2="-10" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`
      + `<path d="M22-6 L24 0 L30 2 L24 4 L22 10 L20 4 L14 2 L20 0 Z" fill="#0284c7"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/>`
    + `<g transform="translate(26,22) scale(0.62)">${m}</g>` + badge + `</g>`;
}


/* (.137) Stage 25 cards (L121-L125) */
function rel_qui_card(k, spec){
  const [who, act] = String((spec && spec.value) || "man:dance:0").split(":");
  const isF = (who === "woman");
  const fig = (cx, isFem, doing, hl) => {
    const hair = isFem ? `<path d="M-13-22q0-14 13-14t13 14v12h-4v-8q-9-5-18 0v8h-4z" fill="#7c2d12"/>` : `<path d="M-12-22q0-12 12-12t12 12z" fill="#334155"/>`;
    const body = isFem ? `<path d="M-11-4h22l5 32h-32z" fill="${hl ? '#ec4899' : '#94a3b8'}"/>` : `<rect x="-11" y="-4" width="22" height="32" rx="6" fill="${hl ? '#2563eb' : '#94a3b8'}"/>`;
    const prop = doing === "sing" ? `<line x1="8" y1="-6" x2="18" y2="-16" stroke="#1e293b" stroke-width="2.5"/><circle cx="19" cy="-17" r="3.5" fill="#475569"/><text x="-22" y="-26" font-size="14" fill="#7c3aed">♪</text>`
      : doing === "dance" ? `<path d="M-12 0 L-22 -14 M12 0 L22 -14" stroke="#fed7aa" stroke-width="4" stroke-linecap="round"/><text x="14" y="-22" font-size="12" fill="#f59e0b">✦</text>`
      : doing === "jump" ? `<path d="M-10 -2 L-18 -18 M10 -2 L18 -18" stroke="#fed7aa" stroke-width="4" stroke-linecap="round"/><path d="M-14 42 Q0 34 14 42" stroke="#f59e0b" stroke-width="2.5" fill="none"/>`
      : `<path d="M-8 28 L-16 44 M8 28 L18 42" stroke="#334155" stroke-width="4" stroke-linecap="round"/>`;
    const ring = hl ? `<rect x="-32" y="-44" width="64" height="100" rx="12" fill="#fefce8" stroke="#eab308" stroke-width="3"/>` : `<rect x="-32" y="-44" width="64" height="100" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>`;
    return `<g transform="translate(${cx},98)">${ring}<circle cx="0" cy="-20" r="12" fill="#fed7aa"/>${hair}<circle cx="-4" cy="-21" r="1.7" fill="#1e293b"/><circle cx="4" cy="-21" r="1.7" fill="#1e293b"/>${body}${prop}</g>`;
  };
  const otherAct = act === "dance" ? "walk" : act === "sing" ? "jump" : act === "walk" ? "dance" : "sing";
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>${fig(45, isF, act, true)}${fig(115, isF, otherAct, false)}</g>`;
}
function read_group_card(k, spec){
  const [grp, act] = String((spec && spec.value) || "men:read:0").split(":");
  const isF = (grp === "women");
  const bg = act === "read" ? "#eff6ff" : "#fefce8", stroke = act === "read" ? "#93c5fd" : "#fde047";
  const p = (cx, col) => {
    const hair = isF ? `<path d="M-12-20q0-14 12-14t12 14v12h-4v-8q-8-5-16 0v8h-4z" fill="#7c2d12"/>` : `<path d="M-11-20q0-12 11-12t11 12z" fill="#1e293b"/>`;
    const body = isF ? `<path d="M-11-4h22l4 30h-30z" fill="${col}"/>` : `<rect x="-11" y="-4" width="22" height="30" rx="6" fill="${col}"/>`;
    const prop = act === "read" ? `<path d="M-14 8 L0 12 L14 8 L14 26 L0 30 L-14 26 Z" fill="#dc2626" stroke="#991b1b" stroke-width="1.5"/><line x1="0" y1="12" x2="0" y2="30" stroke="#fef2f2" stroke-width="1.5"/>`
      : act === "eat" ? `<circle cx="0" cy="14" r="9" fill="#22c55e"/><path d="M0 5 L2 1" stroke="#78350f" stroke-width="2"/>`
      : `<path d="M-11 0 L-20 -14 M11 0 L20 -14" stroke="#fed7aa" stroke-width="3.5" stroke-linecap="round"/>`;
    return `<g transform="translate(${cx},98)"><circle cx="0" cy="-18" r="11" fill="#fed7aa"/>${hair}<circle cx="-4" cy="-19" r="1.6" fill="#1e293b"/><circle cx="4" cy="-19" r="1.6" fill="#1e293b"/>${body}${prop}</g>`;
  };
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/>${p(52, isF ? '#ec4899' : '#2563eb')}${p(108, isF ? '#a855f7' : '#0ea5e9')}</g>`;
}

function etv_door_card(k, spec){
  const [who, act] = String((spec && spec.value) || "paul:out:0").split(":");
  const isF = (who === "julie");
  const isOut = (act === "out"), isIn = (act === "in");
  const bg = isOut ? "#fff7ed" : isIn ? "#ecfdf5" : "#eff6ff";
  const stroke = isOut ? "#fb923c" : isIn ? "#34d399" : "#60a5fa";
  const person = (cx, cy) => isF
    ? `<g transform="translate(${cx},${cy})"><circle cx="0" cy="-18" r="12" fill="#fed7aa"/><path d="M-12-20q0-13 12-13t12 13v10h-4v-7q-8-5-16 0v7h-4z" fill="#92400e"/><circle cx="-4" cy="-19" r="1.8" fill="#1e293b"/><circle cx="4" cy="-19" r="1.8" fill="#1e293b"/><path d="M-11-4h22l4 28h-30z" fill="#ec4899"/></g>`
    : `<g transform="translate(${cx},${cy})"><circle cx="0" cy="-18" r="12" fill="#fed7aa"/><path d="M-12-20q0-12 12-12t12 12z" fill="#334155"/><circle cx="-4" cy="-19" r="1.8" fill="#1e293b"/><circle cx="4" cy="-19" r="1.8" fill="#1e293b"/><rect x="-11" y="-4" width="22" height="28" rx="6" fill="#2563eb"/></g>`;
  let scene = "";
  if (isOut || isIn) {
    const door = `<rect x="22" y="42" width="48" height="92" rx="4" fill="#fde68a" stroke="#b45309" stroke-width="2.5"/><rect x="28" y="48" width="36" height="86" fill="${isIn ? '#fef3c7' : '#e2e8f0'}"/><circle cx="60" cy="92" r="3" fill="#92400e"/>`;
    const arrow = isOut
      ? `<path d="M54 146 H124 M114 138 L126 146 L114 154" stroke="#ea580c" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<path d="M124 146 H54 M64 138 L52 146 L64 154" stroke="#16a34a" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    scene = door + person(isOut ? 112 : 86, 102) + arrow + `<circle cx="128" cy="34" r="12" fill="#22c55e"/><path d="M122 34 l4 4.5 l8-9" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  } else if (act === "eat") {
    scene = person(62, 114) + `<circle cx="112" cy="108" r="20" fill="#22c55e"/><path d="M112 88 L116 80" stroke="#78350f" stroke-width="3"/><circle cx="128" cy="34" r="12" fill="#22c55e"/><path d="M122 34 l4 4.5 l8-9" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  } else {
    scene = person(74, 114) + `<text x="108" y="88" font-size="28" fill="#f59e0b">♪</text><text x="30" y="76" font-size="22" fill="#f59e0b">♪</text><circle cx="128" cy="34" r="12" fill="#22c55e"/><path d="M122 34 l4 4.5 l8-9" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  }
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/>${scene}</g>`;
}
function read_pc_card(k, spec){
  const [who, act] = String((spec && spec.value) || "paul:read_le:0").split(":");
  const isF = (who === "julie"), isRead = act.startsWith("read");
  const bg = isRead ? "#fefce8" : "#eff6ff", stroke = isRead ? "#eab308" : "#60a5fa";
  const person = isF
    ? `<g transform="translate(54,114)"><circle cx="0" cy="-18" r="12" fill="#fed7aa"/><path d="M-12-20q0-13 12-13t12 13v10h-4v-7q-8-5-16 0v7h-4z" fill="#92400e"/><circle cx="-4" cy="-19" r="1.8" fill="#1e293b"/><circle cx="4" cy="-19" r="1.8" fill="#1e293b"/><path d="M-11-4h22l4 28h-30z" fill="#ec4899"/></g>`
    : `<g transform="translate(54,114)"><circle cx="0" cy="-18" r="12" fill="#fed7aa"/><path d="M-12-20q0-12 12-12t12 12z" fill="#334155"/><circle cx="-4" cy="-19" r="1.8" fill="#1e293b"/><circle cx="4" cy="-19" r="1.8" fill="#1e293b"/><rect x="-11" y="-4" width="22" height="28" rx="6" fill="#2563eb"/></g>`;
  const prop = isRead
    ? `<g transform="translate(90,74)"><rect x="0" y="0" width="46" height="58" rx="5" fill="${act==='read_le'?'#dc2626':'#2563eb'}" stroke="#1e293b" stroke-width="2"/><line x1="8" y1="0" x2="8" y2="58" stroke="#fef3c7" stroke-width="3"/><rect x="14" y="14" width="24" height="5" rx="2" fill="#fef3c7"/><rect x="14" y="26" width="20" height="4" rx="2" fill="#fef3c7"/></g>`
    : act === "take"
    ? `<g transform="translate(92,82)"><rect x="2" y="12" width="40" height="44" rx="8" fill="#d97706" stroke="#92400e" stroke-width="2"/><path d="M12 12 C12 0 32 0 32 12" fill="none" stroke="#92400e" stroke-width="3.5"/></g>`
    : `<g transform="translate(110,108)"><circle cx="0" cy="0" r="18" fill="#f59e0b"/><polygon points="-14,-10 -6,-26 0,-14" fill="#f59e0b"/><polygon points="14,-10 6,-26 0,-14" fill="#f59e0b"/><circle cx="-6" cy="-2" r="2.2" fill="#1e293b"/><circle cx="6" cy="-2" r="2.2" fill="#1e293b"/></g>`;
  const done = `<circle cx="128" cy="34" r="12" fill="#22c55e"/><path d="M122 34 l4 4.5 l8-9" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/>${person}${prop}${done}</g>`;
}
function hear_card(k, spec){
  const [obj] = String((spec && spec.value) || "dog:0").split(":");
  const bg = "#f0f9ff", stroke = "#38bdf8";
  const ear = `<g transform="translate(38,104)"><path d="M0-24 C16-24 22-8 16 10 C12 22 0 24 -4 14" fill="#fed7aa" stroke="#9a3412" stroke-width="3" stroke-linecap="round"/><path d="M2-12 C10-12 12-2 8 6" fill="none" stroke="#9a3412" stroke-width="2.2" stroke-linecap="round"/><path d="M24-12 Q32 0 24 12 M34-20 Q45 0 34 20" fill="none" stroke="#0284c7" stroke-width="3" stroke-linecap="round"/></g>`;
  const art = obj === "dog"
    ? `<g transform="translate(112,102)"><circle cx="0" cy="0" r="22" fill="#b45309"/><ellipse cx="-18" cy="4" rx="7" ry="14" fill="#78350f"/><ellipse cx="18" cy="4" rx="7" ry="14" fill="#78350f"/><circle cx="-7" cy="-4" r="2.5" fill="#1e293b"/><circle cx="7" cy="-4" r="2.5" fill="#1e293b"/><ellipse cx="0" cy="5" rx="5" ry="3.5" fill="#1e293b"/></g>`
    : obj === "cat"
    ? `<g transform="translate(112,104)"><circle cx="0" cy="0" r="20" fill="#fb923c"/><polygon points="-16,-10 -8,-28 0,-14" fill="#fb923c"/><polygon points="16,-10 8,-28 0,-14" fill="#fb923c"/><circle cx="-6" cy="-3" r="2.4" fill="#1e293b"/><circle cx="6" cy="-3" r="2.4" fill="#1e293b"/><line x1="-24" y1="4" x2="-10" y2="5" stroke="#475569" stroke-width="1.8"/><line x1="10" y1="5" x2="24" y2="4" stroke="#475569" stroke-width="1.8"/></g>`
    : obj === "train"
    ? `<g transform="translate(82,82)"><rect x="0" y="10" width="60" height="30" rx="6" fill="#2563eb"/><rect x="8" y="16" width="14" height="12" rx="2" fill="#bae6fd"/><rect x="28" y="16" width="14" height="12" rx="2" fill="#bae6fd"/><circle cx="14" cy="44" r="6" fill="#334155"/><circle cx="46" cy="44" r="6" fill="#334155"/></g>`
    : `<g transform="translate(82,86)"><rect x="2" y="16" width="58" height="22" rx="7" fill="#ef4444"/><path d="M14 16 L22 4 H44 L50 16 Z" fill="#dc2626"/><circle cx="16" cy="40" r="6" fill="#1e293b"/><circle cx="46" cy="40" r="6" fill="#1e293b"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/>${ear}${art}</g>`;
}
function purpose_card(k, spec){
  const [who, act] = String((spec && spec.value) || "paul:dance:0").split(":");
  const isF = (who === "julie");
  const bg = "#f0fdf4", stroke = "#4ade80";
  const park = `<rect x="16" y="128" width="128" height="44" rx="8" fill="#bbf7d0"/><circle cx="38" cy="122" r="14" fill="#22c55e"/><rect x="35" y="132" width="6" height="18" fill="#92400e"/>`;
  const person = isF
    ? `<g transform="translate(56,128)"><circle cx="0" cy="-16" r="10" fill="#fed7aa"/><path d="M-10-18q0-11 10-11t10 11v8h-3v-6q-7-4-14 0v6h-3z" fill="#92400e"/><path d="M-9-4h18l3 24h-24z" fill="#ec4899"/></g>`
    : `<g transform="translate(56,128)"><circle cx="0" cy="-16" r="10" fill="#fed7aa"/><path d="M-10-18q0-10 10-10t10 10z" fill="#334155"/><rect x="-9" y="-4" width="18" height="24" rx="5" fill="#2563eb"/></g>`;
  const bubble = `<circle cx="78" cy="96" r="5" fill="#fff" stroke="#16a34a" stroke-width="2"/><circle cx="88" cy="84" r="7" fill="#fff" stroke="#16a34a" stroke-width="2"/><rect x="64" y="22" width="78" height="56" rx="18" fill="#ffffff" stroke="#16a34a" stroke-width="2.5"/>`;
  const goal = act === "dance"
    ? `<text x="103" y="60" text-anchor="middle" font-size="30" fill="#f59e0b">♪</text>`
    : act === "eat"
    ? `<circle cx="103" cy="52" r="14" fill="#22c55e"/><path d="M103 38 L107 31" stroke="#78350f" stroke-width="3"/>`
    : act === "read"
    ? `<rect x="85" y="34" width="36" height="32" rx="4" fill="#ef4444"/><line x1="103" y1="34" x2="103" y2="66" stroke="#fff" stroke-width="2.5"/>`
    : `<text x="103" y="59" text-anchor="middle" font-size="24" font-weight="800" fill="#6366f1">Zzz</text>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/>${park}${person}${bubble}${goal}</g>`;
}
function take_group_card(k, spec){
  const [grp, obj] = String((spec && spec.value) || "m_pl:book:0").split(":");
  const isF = grp.startsWith("f"), isPl = grp.endsWith("pl");
  const bg = isF ? "#fdf2f8" : "#eff6ff", stroke = isF ? "#f472b6" : "#60a5fa";
  const p = (cx, col) => {
    const hair = isF ? `<path d="M-10-20q0-12 10-12t10 12v10h-3v-7q-7-4-14 0v7h-3z" fill="#92400e"/>` : `<path d="M-10-20q0-11 10-11t10 11z" fill="#334155"/>`;
    const body = isF ? `<path d="M-9-5h18l3 24h-24z" fill="${col}"/>` : `<rect x="-9" y="-5" width="18" height="24" rx="5" fill="${col}"/>`;
    return `<g transform="translate(${cx},86)"><circle cx="0" cy="-16" r="10" fill="#fed7aa"/>${hair}<circle cx="-3.5" cy="-17" r="1.5" fill="#1e293b"/><circle cx="3.5" cy="-17" r="1.5" fill="#1e293b"/>${body}</g>`;
  };
  const ppl = isPl ? p(54, isF ? "#ec4899" : "#2563eb") + p(106, isF ? "#a855f7" : "#0ea5e9") : p(80, isF ? "#ec4899" : "#2563eb");
  const item = obj === "book"
    ? `<rect x="58" y="122" width="44" height="36" rx="4" fill="#dc2626" stroke="#1e293b" stroke-width="2"/><line x1="80" y1="122" x2="80" y2="158" stroke="#fff" stroke-width="2"/>`
    : obj === "bag"
    ? `<rect x="60" y="124" width="40" height="36" rx="7" fill="#d97706" stroke="#92400e" stroke-width="2"/><path d="M70 124 C70 114 90 114 90 124" fill="none" stroke="#92400e" stroke-width="3"/>`
    : obj === "cup"
    ? `<rect x="64" y="126" width="30" height="30" rx="5" fill="#38bdf8" stroke="#0369a1" stroke-width="2"/><path d="M94 132 C104 132 104 150 94 150" fill="none" stroke="#0369a1" stroke-width="3"/>`
    : `<circle cx="80" cy="142" r="17" fill="#22c55e"/><path d="M80 125 L84 117" stroke="#78350f" stroke-width="3"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/>${ppl}${item}</g>`;
}
function deja_card(k, spec){
  const [who, state] = String((spec && spec.value) || "paul:not_yet:0").split(":");
  const isF = (who === "julie"), gone = (state === "already");
  const bg = gone ? "#ecfdf5" : "#fff7ed", stroke = gone ? "#34d399" : "#fb923c";
  const door = `<rect x="26" y="34" width="54" height="114" rx="4" fill="#fde68a" stroke="#b45309" stroke-width="2.5"/><rect x="32" y="40" width="42" height="108" fill="${gone ? '#e2e8f0' : '#fef3c7'}"/>`;
  const person = isF
    ? `<g transform="translate(106,112)"><circle cx="0" cy="-18" r="12" fill="#fed7aa"/><path d="M-12-20q0-13 12-13t12 13v10h-4v-7q-8-5-16 0v7h-4z" fill="#92400e"/><path d="M-11-4h22l4 30h-30z" fill="#ec4899"/></g>`
    : `<g transform="translate(106,112)"><circle cx="0" cy="-18" r="12" fill="#fed7aa"/><path d="M-12-20q0-12 12-12t12 12z" fill="#334155"/><rect x="-11" y="-4" width="22" height="30" rx="6" fill="#2563eb"/></g>`;
  const cue = gone
    ? `<path d="M62 110 H128 M118 102 L130 110 L118 118" stroke="#16a34a" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="122" cy="48" r="14" fill="#22c55e"/><path d="M115 48 l5 5 l10-10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`
    : person + `<circle cx="122" cy="48" r="14" fill="#ffffff" stroke="#ea580c" stroke-width="3"/><line x1="122" y1="48" x2="122" y2="39" stroke="#ea580c" stroke-width="2.5"/><line x1="122" y1="48" x2="129" y2="48" stroke="#ea580c" stroke-width="2.5"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/>${door}${cue}</g>`;
}
function only_qty_card(k, spec){
  const [who, qty] = String((spec && spec.value) || "paul:2books:0").split(":");
  const isF = (who === "julie"), n = qty.startsWith("3") ? 3 : qty.startsWith("2") ? 2 : 1, isBook = qty.includes("book");
  const bg = "#faf5ff", stroke = "#c084fc";
  const person = isF
    ? `<g transform="translate(42,110)"><circle cx="0" cy="-16" r="11" fill="#fed7aa"/><path d="M-11-18q0-12 11-12t11 12v10h-3v-7q-8-4-16 0v7h-3z" fill="#92400e"/><path d="M-10-4h20l4 26h-28z" fill="#ec4899"/></g>`
    : `<g transform="translate(42,110)"><circle cx="0" cy="-16" r="11" fill="#fed7aa"/><path d="M-11-18q0-11 11-11t11 11z" fill="#334155"/><rect x="-10" y="-4" width="20" height="26" rx="5" fill="#2563eb"/></g>`;
  const oneObj = (cx, cy) => isBook
    ? `<rect x="${cx-10}" y="${cy-13}" width="20" height="26" rx="3" fill="#dc2626" stroke="#1e293b" stroke-width="1.6"/><line x1="${cx}" y1="${cy-13}" x2="${cx}" y2="${cy+13}" stroke="#fff" stroke-width="1.4"/>`
    : `<circle cx="${cx}" cy="${cy}" r="11" fill="#22c55e"/><path d="M${cx} ${cy-11} L${cx+3} ${cy-16}" stroke="#78350f" stroke-width="2.2"/>`;
  const objs = n === 3 ? oneObj(94, 82) + oneObj(124, 82) + oneObj(109, 114)
    : n === 2 ? oneObj(94, 98) + oneObj(124, 98)
    : oneObj(109, 98);
  const ring = `<rect x="74" y="56" width="70" height="82" rx="14" fill="#ffffff" stroke="#9333ea" stroke-width="2.5" stroke-dasharray="6,4"/>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/>${person}${ring}${objs}</g>`;
}

function was_rating_card(k, spec){
  const [topic, val] = String((spec && spec.value) || "park:super:0").split(":");
  const isSuper = (val === "super"), isBien = (val === "bien");
  const bg = isSuper ? "#fefce8" : isBien ? "#ecfdf5" : "#fef2f2";
  const stroke = isSuper ? "#eab308" : isBien ? "#34d399" : "#f87171";
  const topArt = topic === "park" ? `<rect x="42" y="42" width="76" height="44" rx="8" fill="#bbf7d0" opacity="0.7"/><circle cx="62" cy="58" r="12" fill="#22c55e" opacity="0.7"/><rect x="59" y="68" width="6" height="14" fill="#92400e" opacity="0.7"/>`
    : topic === "train" ? `<rect x="40" y="48" width="80" height="32" rx="8" fill="#93c5fd" opacity="0.75"/><circle cx="56" cy="82" r="6" fill="#334155" opacity="0.7"/><circle cx="104" cy="82" r="6" fill="#334155" opacity="0.7"/>`
    : `<rect x="52" y="42" width="56" height="44" rx="6" fill="#fca5a5" opacity="0.75"/><line x1="80" y1="42" x2="80" y2="86" stroke="#fff" stroke-width="2"/>`;
  const face = isSuper
    ? `<g transform="translate(80,132)"><circle r="28" fill="#fef08a" stroke="#eab308" stroke-width="3"/><circle cx="-10" cy="-7" r="3" fill="#1e293b"/><circle cx="10" cy="-7" r="3" fill="#1e293b"/><path d="M-14 5 Q0 23 14 5" stroke="#16a34a" stroke-width="4" fill="none" stroke-linecap="round"/><text x="-44" y="-12" font-size="18" fill="#eab308">★</text><text x="28" y="-12" font-size="18" fill="#eab308">★</text><text x="-6" y="-32" font-size="16" fill="#eab308">★</text></g>`
    : isBien
    ? `<g transform="translate(80,132)"><circle r="26" fill="#dcfce7" stroke="#22c55e" stroke-width="2.5"/><circle cx="-9" cy="-6" r="2.8" fill="#1e293b"/><circle cx="9" cy="-6" r="2.8" fill="#1e293b"/><path d="M-10 6 Q0 14 10 6" stroke="#15803d" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="32" cy="-20" r="11" fill="#22c55e"/><path d="M27 -20 l3.5 4 l7-8" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`
    : `<g transform="translate(80,132)"><circle r="28" fill="#e2e8f0" stroke="#64748b" stroke-width="3"/><circle cx="-10" cy="-7" r="3" fill="#1e293b"/><circle cx="10" cy="-7" r="3" fill="#1e293b"/><path d="M-11 14 Q0 3 11 14" stroke="#dc2626" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M-36 -22 L-22 -8 M-22 -22 L-36 -8" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/>${topArt}${face}</g>`;
}
function learn_fr_card(k, spec){
  const [who, act] = String((spec && spec.value) || "paul:learn:0").split(":");
  const isF = (who === "julie"), isLearn = (act === "learn");
  const bg = isLearn ? "#eff6ff" : "#fff7ed", stroke = isLearn ? "#60a5fa" : "#fdba74";
  const person = isF
    ? `<g transform="translate(56,112)"><circle cx="0" cy="-22" r="14" fill="#fed7aa"/><path d="M-14-24q0-15 14-15t14 15v12h-4v-9q-10-6-20 0v9h-4z" fill="#92400e"/><circle cx="-5" cy="-23" r="2" fill="#1e293b"/><circle cx="5" cy="-23" r="2" fill="#1e293b"/><path d="M-13-4h26l5 34h-36z" fill="#ec4899"/></g>`
    : `<g transform="translate(56,112)"><circle cx="0" cy="-22" r="14" fill="#fed7aa"/><path d="M-14-24q0-14 14-14t14 14z" fill="#334155"/><circle cx="-5" cy="-23" r="2" fill="#1e293b"/><circle cx="5" cy="-23" r="2" fill="#1e293b"/><rect x="-14" y="-4" width="28" height="34" rx="7" fill="#2563eb"/></g>`;
  const cue = isLearn
    ? `<g transform="translate(96,42)"><rect x="0" y="0" width="14" height="30" fill="#2563eb"/><rect x="14" y="0" width="14" height="30" fill="#ffffff"/><rect x="28" y="0" width="14" height="30" fill="#dc2626"/><rect x="0" y="0" width="42" height="30" rx="3" fill="none" stroke="#475569" stroke-width="1.8"/><rect x="-4" y="42" width="50" height="32" rx="4" fill="#fef3c7" stroke="#d97706" stroke-width="2"/><line x1="21" y1="42" x2="21" y2="74" stroke="#d97706" stroke-width="1.8"/><circle cx="21" cy="96" r="13" fill="#22c55e"/><path d="M15 96 l4 5 l9-10" stroke="#fff" stroke-width="2.8" fill="none" stroke-linecap="round"/></g>`
    : act === "eat"
    ? `<g transform="translate(106,96)"><circle cx="0" cy="0" r="18" fill="#22c55e"/><path d="M0-18 L4-26" stroke="#78350f" stroke-width="3"/></g>`
    : `<g transform="translate(106,96)"><text x="-12" y="6" font-size="28" fill="#f59e0b">♪</text></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/>${person}${cue}</g>`;
}
function path_verb_card(k, spec){
  const [who, act] = String((spec && spec.value) || "paul:cross:0").split(":");
  const isF = (who === "julie"), isCross = (act === "cross");
  const bg = isCross ? "#f1f5f9" : "#fefce8", stroke = isCross ? "#64748b" : "#eab308";
  const scene = isCross
    ? `<rect x="16" y="102" width="128" height="62" rx="6" fill="#475569"/><rect x="28" y="114" width="20" height="8" fill="#fff"/><rect x="60" y="114" width="20" height="8" fill="#fff"/><rect x="92" y="114" width="20" height="8" fill="#fff"/><rect x="122" y="114" width="14" height="8" fill="#fff"/><path d="M36 146 H124" stroke="#f59e0b" stroke-width="4"/>`
    : `<g transform="translate(82,42)"><polygon points="0,36 32,12 64,36" fill="#ef4444"/><rect x="6" y="36" width="52" height="72" fill="#fde68a" stroke="#d97706" stroke-width="2"/><rect x="18" y="62" width="26" height="46" rx="3" fill="#92400e"/><path d="M-26 92 H24" stroke="#16a34a" stroke-width="4"/></g>`;
  const person = isF
    ? `<g transform="translate(46,94)"><circle cx="0" cy="-18" r="12" fill="#fed7aa"/><path d="M-12-20q0-13 12-13t12 13v10h-4v-7q-8-5-16 0v7h-4z" fill="#92400e"/><path d="M-10-4h20l4 28h-28z" fill="#ec4899"/></g>`
    : `<g transform="translate(46,94)"><circle cx="0" cy="-18" r="12" fill="#fed7aa"/><path d="M-12-20q0-12 12-12t12 12z" fill="#334155"/><rect x="-10" y="-4" width="20" height="28" rx="6" fill="#2563eb"/></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/>${scene}${person}</g>`;
}
function clock_frac_card(k, spec){
  const _p = String((spec && spec.value) || "3:30:0").split(":");
  const hh = Number(_p[0] || 3), mm = Number(_p[1] || 0);
  const hAng = ((hh % 12) + mm / 60) * 30 - 90;
  const mAng = mm * 6 - 90;
  const hx = 80 + 28 * Math.cos(hAng * Math.PI / 180), hy = 95 + 28 * Math.sin(hAng * Math.PI / 180);
  const mx = 80 + 44 * Math.cos(mAng * Math.PI / 180), my = 95 + 44 * Math.sin(mAng * Math.PI / 180);
  const wedge = mm === 30 ? `<path d="M80 95 L80 45 A50 50 0 0 1 80 145 Z" fill="#bfdbfe" opacity="0.55"/>`
    : mm === 15 ? `<path d="M80 95 L80 45 A50 50 0 0 1 130 95 Z" fill="#bbf7d0" opacity="0.6"/>`
    : `<path d="M80 95 L30 95 A50 50 0 0 1 80 45 Z" fill="#fecaca" opacity="0.6"/>`;
  let ticks = "";
  for (let i = 0; i < 12; i++) {
    const a = i * 30 * Math.PI / 180;
    const x1 = 80 + 46 * Math.sin(a), y1 = 95 - 46 * Math.cos(a);
    const x2 = 80 + 52 * Math.sin(a), y2 = 95 - 52 * Math.cos(a);
    ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#334155" stroke-width="${i % 3 === 0 ? 3 : 1.5}"/>`;
  }
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="#f8fafc" stroke="#94a3b8" stroke-width="2.5"/>`
    + `<circle cx="80" cy="95" r="56" fill="#ffffff" stroke="#334155" stroke-width="3.5"/>${wedge}${ticks}`
    + `<text x="80" y="55" text-anchor="middle" font-size="12" font-weight="700" fill="#1e293b">12</text>`
    + `<text x="122" y="99" text-anchor="middle" font-size="12" font-weight="700" fill="#1e293b">3</text>`
    + `<text x="80" y="143" text-anchor="middle" font-size="12" font-weight="700" fill="#1e293b">6</text>`
    + `<text x="38" y="99" text-anchor="middle" font-size="12" font-weight="700" fill="#1e293b">9</text>`
    + `<line x1="80" y1="95" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"/>`
    + `<line x1="80" y1="95" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#2563eb" stroke-width="3" stroke-linecap="round"/>`
    + `<circle cx="80" cy="95" r="4.5" fill="#dc2626"/></g>`;
}
function cond_unit_card(k, spec){
  const [key] = String((spec && spec.value) || "parc:0").split(":");
  const bg = "#f5f3ff", stroke = "#a78bfa";
  const cloud = `<path d="M36 124 C20 124 18 96 34 90 C32 66 56 50 80 56 C100 44 130 58 128 84 C144 92 142 124 122 124 Z" fill="#ffffff" stroke="#8b5cf6" stroke-width="2.5"/>`;
  const inner = key === "parc" ? `<circle cx="70" cy="84" r="16" fill="#22c55e"/><rect x="67" y="98" width="6" height="16" fill="#92400e"/><rect x="92" y="102" width="22" height="10" rx="2" fill="#d97706"/>`
    : key === "bien" ? `<circle cx="80" cy="92" r="22" fill="#22c55e"/><path d="M70 92 l7 8 l14-16" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`
    : key === "partir" ? `<rect x="64" y="68" width="28" height="44" rx="3" fill="#94a3b8" stroke="#475569" stroke-width="2"/><path d="M94 90 H116 M110 84 L118 90 L110 96" stroke="#ea580c" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
    : `<rect x="48" y="92" width="64" height="16" rx="4" fill="#60a5fa"/><rect x="52" y="84" width="18" height="10" rx="3" fill="#e2e8f0"/><text x="92" y="80" font-size="16" font-weight="700" fill="#6366f1">zZ</text>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/>${cloud}${inner}<circle cx="52" cy="144" r="6" fill="#c4b5fd"/><circle cx="40" cy="158" r="4" fill="#c4b5fd"/></g>`;
}
function react_news_card(k, spec){
  const [react, asker] = String((spec && spec.value) || "ahbon:paul:0").split(":");
  const isF = (asker === "julie");
  const bg = react === "ahbon" ? "#fffbeb" : react === "vrai" ? "#ecfdf5" : "#fdf2f8";
  const stroke = react === "ahbon" ? "#f59e0b" : react === "vrai" ? "#10b981" : "#ec4899";
  const sym = react === "ahbon" ? "!" : react === "vrai" ? "?" : "?!";
  const scol = react === "ahbon" ? "#d97706" : react === "vrai" ? "#059669" : "#db2777";
  const peer = isF
    ? `<g transform="translate(52,126)"><circle cx="0" cy="-20" r="13" fill="#fed7aa"/><path d="M-13-22q0-14 13-14t13 14v12h-4v-8q-9-5-18 0v8h-4z" fill="#92400e"/><path d="M-12-4h24l4 30h-32z" fill="#ec4899"/></g>`
    : `<g transform="translate(52,126)"><circle cx="0" cy="-20" r="13" fill="#fed7aa"/><path d="M-13-22q0-13 13-13t13 13z" fill="#334155"/><rect x="-12" y="-4" width="24" height="30" rx="6" fill="#2563eb"/></g>`;
  const bub = `<g transform="translate(86,44)"><rect x="0" y="0" width="52" height="48" rx="14" fill="#ffffff" stroke="${scol}" stroke-width="3"/><text x="26" y="34" text-anchor="middle" font-size="26" font-weight="800" fill="${scol}">${sym}</text></g>`;
  return `<g><rect x="6" y="6" width="148" height="178" rx="14" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/>${peer}${bub}</g>`;
}

const DRAW = {
  etv_door_card, read_pc_card, hear_card, purpose_card, take_group_card, deja_card, only_qty_card,
  rel_qui_card, read_group_card, was_rating_card, learn_fr_card, path_verb_card, clock_frac_card, cond_unit_card, react_news_card,
  poss_qui_card, liaison_z_card, fam_poss_card, seen_card, obj_pc_card, arrived_card, cleft_card, cmd_neg_card, stay_card, neg_obj_card, obj_fem_card, gift_pour_card, put_mis_card, empty_vu_card, side_gd_card, mat_en_card,
  snd20_card, leave_card, like_kind_card, had_thing_card, took_thing_card, wanted_act_card, past_weather_card, left_count_card,
  poss_owner_card, eli_pasde_card, class_card, agree_card, like_person_card, said_card, suggest_card, fetch_card,
  family_card, eli_un_card, eli_l_card, imp_act_card, drank_card, poss_owner_card, not_now_card, snd27_card, seek_card, like_person_card, class_card,
  person_have_count, was_at_place, come_card, yes_badge, ask_count_card,
  action_group, seq_two, taste_cmp, same_pair, route_card, have_count, same_size_pair, super_trio, have_obj, act_obj, cmp_count, have_group, todo_card, plan_obj, very_card, place_card_go, wheel, juice, crowd_act, curtain_act, near_far, size_pair, place_group, skill_badge, food_amount, near_obj, empty_room, meal_well, meal_lots, mystery_box, quant_set, season_scene, think_act, forest, castle, pool, piano, plant, lion, tv, house, train, book, car, town, restaurant, bus, phone, heart, coffee, door, photo, street, dog, cat, horse, fish, shoe, bread, soup, bottle, table, box, newspaper, radio, computer, leaf, mountain, sea, shop, glass, plate, ball, hat, flower, tomato, cheese, lamp, key, shirt, trousers, dress, chair, bag, tree, bicycle, motorbike, plane, window: windowPic, park, beach, garden, station, kitchen, cake, pizza, banana, apple, pen, letter, metro, flag, "french flag": flag, weather, bridge, bowl, wall, cup, sun, suitcase, knife, truck, watch, skirt, cloud: cloudPic, boat, cow, rabbit, bird, carrot, coat, school, wardrobe, hen, roof, branch, banknote, bedroom, fruit, coin, sofa, pencil, lemon, colour: colourSwatch, gift, guitar, rug, ice_cream, mirror, turtle, basket, feather, arrow_left, arrow_right, calendar, empty_table, bike_rider };
const PLACED = /^(in an open box|on a table|under a table)$/;
const FOOT = { car: 140, book: 152, train: 160, bus: 146, heart: 170, coffee: 160, photo: 168, fish: 100, shoe: 146, bread: 154, soup: 160, box: 160, plate: 150, ball: 166, hat: 150, key: 120, plane: 110, tomato: 160, cheese: 156, cup: 156, boat: 156, cow: 164, rabbit: 164, bird: 160, carrot: 166, coat: 162, school: 164, wardrobe: 166, hen: 166, roof: 166, branch: 164, banknote: 162, bedroom: 170, fruit: 168, coin: 166, sofa: 170, gift: 170, guitar: 170, rug: 164, ice_cream: 170, mirror: 170, turtle: 166, basket: 170, feather: 170, arrow_left: 170, arrow_right: 170, calendar: 170, empty_table: 170, bike_rider: 170, empty_room: 170, meal_well: 170, meal_lots: 170, mystery_box: 170, quant_set: 170, season_scene: 170, think_act: 170, wheel: 166, juice: 166, crowd_act: 170, curtain_act: 170, near_far: 170, size_pair: 166, place_group: 170, skill_badge: 170, food_amount: 162, near_obj: 170, action_group: 170, seq_two: 170, taste_cmp: 170, same_pair: 170, route_card: 170, have_count: 170, same_size_pair: 170, super_trio: 170, have_obj: 170, act_obj: 170, cmp_count: 170, have_group: 170, todo_card: 170, plan_obj: 170, very_card: 170, place_card_go: 170 };      // where each stands in its card (the line a small one shares with a big one)
/* T4: a white animal or a white shirt on the cream card: no outline in this style, so it gets form and contrast instead: a wider, cooler
   shade side (KMUL), and (an animal, when not put on / in something: spec.placed) a patch of lawn to stand on with its cast shadow. */
const PALE = { dog: 1, cat: 1, horse: 1, shirt: 1 };
function paint(f, k, spec, is){
  const pale = PALE[is] && (k.cn === "white" || (is === "dog" || is === "cat") && k.has("spotted"));
  if (!pale) return f(k, spec);
  KMUL = is === "shirt" ? 1.5 : 1.6; let s; try { s = f(k, spec); } finally { KMUL = 1; }
  if (s == null || spec && spec.placed) return s;
  if (is === "shirt") return `<path d="M14 176V92A66 66 0 0 1 146 92V176Z" fill="#E6EDF2"/>` + s;
  const y = is === "horse" ? 170 : 171, G = C.grass;
  return `<path d="M14 ${y}V96A66 66 0 0 1 146 96V${y}Z" fill="#E6EDF2"/><ellipse cx="80" cy="${y + 3}" rx="70" ry="13" fill="${G.s}"/><ellipse cx="80" cy="${y}" rx="70" ry="12" fill="${G.l}"/>` + ground(92, y + 1, 58, 7, 0.3) + s;
}
function one(spec){
  spec = spec || {};
  const is = String(spec.is || "").toLowerCase().trim(), f = DRAW[is];
  if (!f) { if (window.__strict && is && !["boy","girl","baby","foot","hand","head","arm","face","picture card","card"].includes(is)) throw new Error("STRICT unknown THINGS kind: " + is); return null; }
  const looks = (spec.looks || []).map(x => String(x).toLowerCase()), placed = looks.find(x => PLACED.test(x));
  try {
    if (placed){
      /* on / under a table, in a box: the caller places the thing (index.html and people.js strip the look and ask again for the thing
         alone). The one case it did not: a CAR on or under a table was drawn as a car alone, with no table (the car is sent to PICS.car
         before the table is looked at): here the car is placed on the present table like every other thing. */
      if (is !== "car" || placed === "in an open box" || !window.PICS || !PICS.place) return null;
      const rest = looks.filter(x => x !== placed);
      return PICS.place({ thing: { is: "car", looks: rest }, rel: placed === "on a table" ? "on" : "under", ground: { is: "table", looks: ["wooden"] } }, x => one(Object.assign({}, x, { is: "car" })));
    }
    /* "big" / "small" on any kind: the SAME picture at two sizes, standing on the same line (small = 0.55 of big; places 0.72).
       Not for the looks in which small names a picture of its own (the small car, coffee in a small cup) or that are not drawn here. */
    const OWN = { glass: /^small$/, table: /\blow\b/, box: /\b(metal|open|tin)\b/, tree: /\b(young|green)\b/, cat: /\bkitten\b/, dog: /\bpuppy\b/ }, own = OWN[is] && OWN[is].test(looks.join(" "));      // looks in which big / small name a picture of their own (as people.js keeps them)
    const big = looks.indexOf("big") >= 0 && !own, sm = looks.indexOf("small") >= 0 && is !== "car" && is !== "coffee" && !own;
    if (big && is === "door") return null;
    if (big || sm){
      const base = paint(f, lookOf({ looks: looks.filter(x => x !== "big" && x !== "small") }), spec, is); if (base == null) return null;
      const y = FOOT[is] || 174, kx = /^(town|street|restaurant)$/.test(is) ? 0.72 : is === "train" ? 0.7 : 0.55;
      return mk(sm ? `<g transform="translate(80 ${y}) scale(${kx}) translate(-80 ${-y})">${base}</g>` : base);
    }
    const s = paint(f, lookOf(spec), spec, is); return s == null ? null : mk(s);
  } catch (e) { KMUL = 1; return null; }
}
const can = spec => !!one(spec);

/* Until people.js calls THINGS.one itself (it then sets PICS._thingsHook), the pictures asked for by name are taken over here. */
function install(){
  const Pc = window.PICS; if (!Pc || Pc._things) return; Pc._things = 1;
  const t0 = Pc.thing, c0 = Pc.car;
  const whole = (spec, orig, self) => { if (!Pc._thingsHook && spec){ const n = spec.count || 1, g = one(spec); if (g) return n > 1 && Pc.group ? Pc.group(n, () => one(spec)) : g; } return orig.apply(self, [spec]); };
  if (t0) Pc.thing = function(spec){ return whole(spec, t0, this); };
  if (c0) Pc.car = function(spec){ return whole(spec ? Object.assign({}, spec, { is: "car" }) : spec, c0, this); };
  /* PICS.dog and PICS.key (index.html sends a dog and a key to them by name) do not ask THINGS.one in people.js: taken over here until
     people.js sets PICS._thingsDogKey (the hook proposed in THINGS_INVENTORY.md section 8) */
  const own = (name, orig) => { if (orig) Pc[name] = function(spec){ if (!Pc._thingsDogKey && spec){ const s2 = Object.assign({}, spec, { is: name }), n = spec.count || 1, g = one(s2);
    if (g) return n > 1 && Pc.group ? Pc.group(n, () => one(s2)) : g; } return orig.apply(this, [spec]); }; };
  own("dog", Pc.dog); own("key", Pc.key);
  /* the new nouns drawn only here (radio, computer, soup, bottle ...): index.html sends a kind to PICS.thing only when PICS.things lists it */
  if (Array.isArray(Pc.things)) Object.keys(DRAW).forEach(n => { if (Pc.things.indexOf(n) < 0 && !/^(book|apple|pen|shoe|key|dog|car)$/.test(n)) try { Pc.things.push(n); } catch (e) {} });
}
window.THINGS = { one, can, ground: groundOf, kinds: Object.keys(DRAW), install };
install();
})();
