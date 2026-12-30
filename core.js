"use strict";
/* data, filters, colors, small helpers. Everything else listens to the events "filter", "select", "view", "color". */
const $ = id => document.getElementById(id), D2R = Math.PI / 180;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const BUS = {}, on = (e, f) => (BUS[e] = BUS[e] || []).push(f), emit = (e, x) => (BUS[e] || []).forEach(f => f(x));
const ROWS = LRD.rows, INFO = LRD.info, PAPERS = LRD.papers, BY = {}, OBJ = window.OBJ = window.OBJ || {};
const vec = (ra, de) => [Math.cos(de * D2R) * Math.cos(ra * D2R), Math.cos(de * D2R) * Math.sin(ra * D2R), Math.sin(de * D2R)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sep = (a, b) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; return Math.atan2(Math.hypot(x, y, z), dot(a, b)); };
ROWS.forEach((r, i) => { r.i = i; r.v = vec(r.ra, r.dec); BY[r.id] = r; r.t = (r.nm + " " + r.id + " " + r.al + " " + r.fd + " " + r.tour).toLowerCase().replace(/abell[\s-]*(?=\d)/g, "a"); });
const name = r => r.tour || r.nm || r.id;
const ztxt = r => r.z == null ? "no redshift" : r.zq == "photometric" ? "z ≈ " + r.z.toFixed(1) : "z = " + r.z.toFixed(3);
const mtxt = r => r.m444 == null ? "" : "F444W " + r.m444.toFixed(1);
const img = (k, r, c) => `img/${k}/${r.f}_${c ?? r.c}.webp`;

/* quantities for histograms and plots: title, digits, log scale */
const Q = {
  z: ["Redshift", 2], m444: ["F444W magnitude (AB)", 1], m277: ["F277W magnitude (AB)", 1], m200: ["F200W magnitude (AB)", 1], m770: ["F770W magnitude (AB)", 1],
  c1: ["F115W − F200W", 2], c2: ["F277W − F444W", 2], c3: ["F150W − F444W", 2], c4: ["F444W − F770W", 2], r50: ["Half-light radius (arcsec)", 3], nb: ["Filters with a detection", 0],
  snp: ["Prism S/N per pixel", 1, 1], snl: ["Best line S/N, gratings", 0, 1], tsp: ["NIRSpec time (hours)", 1, 1], fwb: ["Broad Hα FWHM (km/s)", 0, 1], fha: ["Hα flux (10⁻²⁰ erg/s/cm²)", 0, 1], eha: ["Hα equivalent width, rest (Å)", 0, 1], ehb: ["Hβ equivalent width, rest (Å)", 0, 1], eo3: ["[O III] 5008 equivalent width, rest (Å)", 0, 1],
  np: ["Papers", 0, 1], mu: ["Magnification", 2, 1], ra: ["Right ascension (deg)", 2], dec: ["Declination (deg)", 2]
};
const val = (r, k) => { const v = r[k]; return v == null || Q[k][2] && !(v > 0) ? null : v; };

/* colors: three hues that stay apart for color-blind readers, plus greys; one ramp for numbers */
const ZQ = [["secure", "Secure (lines)", "#00a888"], ["published", "Published spectroscopic", "#338ced"], ["tentative", "Tentative", "#e76624"], ["photometric", "Photometric", "#b9bac0"], ["", "No redshift", "#6d6f77"]];
const DATA = [["g", "Grating or IFU spectrum", "#e76624", r => r.ngr + r.nif > 0], ["p", "Prism spectrum only", "#338ced", r => r.npr > 0], ["i", "Imaging only", "#b9bac0", () => true]];
const RAMP = [[107, 47, 28], [184, 72, 38], [255, 122, 77], [255, 196, 168], [255, 240, 232]];
const ramp = t => { t = Math.max(0, Math.min(1, t)) * (RAMP.length - 1); const i = Math.min(RAMP.length - 2, Math.floor(t)), f = t - i; return `rgb(${RAMP[i].map((a, k) => Math.round(a + (RAMP[i + 1][k] - a) * f))})`; };
const span = {}; for (const k in Q) { const v = ROWS.filter(r => r.en == "ok").map(r => val(r, k)).filter(v => v != null).sort((a, b) => a - b); span[k] = [v[Math.floor(.01 * v.length)], v[Math.floor(.99 * (v.length - 1))], v[0], v[v.length - 1], v.length]; }
const COLORS = { zq: "Redshift quality", data: "Spectra available", z: "Redshift", m444: "F444W magnitude", c2: "F277W − F444W", snl: "Best line S/N", fwb: "Broad Hα FWHM", np: "Papers" };
const frac = (k, v) => { const [a, b] = span[k], f = Q[k][2] ? Math.log : x => x; return (f(v) - f(a)) / (f(b) - f(a)); };
function colorOf(r, c) {
  if (c == "zq") return (ZQ.find(q => q[0] == r.zq) || ZQ[4])[2];
  if (c == "data") return DATA.find(d => d[3](r))[2];
  const v = val(r, c); return v == null ? "#6d6f77" : ramp(c == "m444" ? 1 - frac(c, v) : frac(c, v));
}
function legend(box, c) {
  box.textContent = ""; const row = (col, t) => { const d = el("div"), i = el("i"); i.style.background = col; d.append(i, el("span", "", t)); box.append(d); };
  if (c == "zq") return ZQ.forEach(q => row(q[2], q[1])); if (c == "data") return DATA.forEach(q => row(q[2], q[1]));
  const d = el("div", "ramp"), e = el("div", "ends"), flip = c == "m444", s = span[c].slice(0, 2); if (flip) s.reverse(); d.style.background = `linear-gradient(90deg,${[0, .25, .5, .75, 1].map(ramp)})`; e.append(el("span", "", s[0].toFixed(Q[c][1])), el("span", "", s[1].toFixed(Q[c][1]))); box.append(d, e); row("#6d6f77", "Not measured");
}

/* state and filters */
const S = { view: "sky", sel: null, color: "zq", sort: "z", dir: -1, rings: 1, names: 0, grid: 1, tour: -1 };
const F = { r: {}, zq: new Set(), fd: new Set(), has: new Set(), all: 0, box: null };
const HAS = { prism: ["Prism", r => r.npr > 0], grating: ["Grating", r => r.ngr > 0], ifu: ["IFU", r => r.nif > 0], miri: ["MIRI detection", r => r.nmi > 0], muse: ["MUSE", r => r.nmu > 0], hst: ["HST detection", r => r.hs == 2], xray: ["X-ray detection", r => r.xr == 2], alma: ["ALMA detection", r => r.al_ == 2], radio: ["Radio detection", r => r.ra_ == 2], broad: ["Broad Hα", r => r.fwb != null], abs: ["Hα absorption", r => r.abs > 0], lens: ["Magnified > 1.5×", r => r.mu > 1.5], comp: ["Several images or parts", r => r.ncomp > 1] };
const TEST = {
  en: r => F.all || r.en == "ok", zq: r => !F.zq.size || F.zq.has(r.zq), fd: r => !F.fd.size || F.fd.has(r.fd), has: r => [...F.has].every(k => HAS[k][1](r)), box: r => !F.box || F.box.has(r.id)
};
let ON = new Uint8Array(ROWS.length), WHY = new Array(ROWS.length), LIST = [];
function apply() {      /* WHY = the only filter an object fails, so that each histogram can ignore its own */
  ROWS.forEach((r, i) => { let n = 0, w = ""; for (const k in TEST) if (!TEST[k](r)) { n++; w = k; } for (const k in F.r) { const v = val(r, k), [a, b] = F.r[k]; if (v == null || v < a || v > b) { n++; w = "r:" + k; } } ON[i] = n == 0; WHY[i] = n == 1 ? w : n ? "*" : ""; });
  order(); emit("filter");
}
function order() { const k = S.sort, d = S.dir; LIST = ROWS.filter(r => ON[r.i]); LIST.sort((a, b) => { if (k == "name") return d * name(a).localeCompare(name(b)); const x = val(a, k), y = val(b, k); return x == null ? (y == null ? a.ra - b.ra : 1) : y == null ? -1 : d * (x - y) || a.ra - b.ra; }); }
const filtered = () => Object.keys(F.r).length + F.zq.size + F.fd.size + F.has.size + (F.box ? 1 : 0) > 0;
function select(r, fly) { S.sel = r ? r.id : null; emit("select", { r, fly }); hash(); }
function view(v) { S.view = v; document.querySelectorAll(".view").forEach(e => e.hidden = e.id != "v-" + v); document.querySelectorAll("#tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.v == v)); emit("view", v); hash(); }
function step(k) { if (!LIST.length) return; const i = LIST.findIndex(r => r.id == S.sel); select(LIST[(i + k + LIST.length) % LIST.length], S.view == "sky"); }

/* the address keeps the state, so a copied link opens the same view */
let hashT; const HX = { get: () => ({}), set: () => {} };
function hash() { clearTimeout(hashT); hashT = setTimeout(() => { const p = new URLSearchParams(HX.get()); if (S.view != "sky") p.set("v", S.view); if (S.sel) p.set("o", S.sel); if (S.color != "zq") p.set("c", S.color); for (const k of ["zq", "fd", "has"]) if (F[k].size) p.set(k, [...F[k]].join("~")); for (const k in F.r) p.set("r." + k, F.r[k].map(v => +v.toPrecision(5)).join("~")); if (F.all) p.set("all", 1); try { history.replaceState(null, "", "#" + p); } catch (e) { } }, 250); }
function unhash() { const p = new URLSearchParams(location.hash.slice(1)); for (const k of ["zq", "fd", "has"]) if (p.has(k)) F[k] = new Set(p.get(k).split("~")); for (const [k, v] of p) if (k.startsWith("r.") && Q[k.slice(2)]) F.r[k.slice(2)] = v.split("~").map(Number); if (p.get("all")) F.all = 1; if (COLORS[p.get("c")]) S.color = p.get("c"); return p; }

/* tooltip */
function tip(x, y, h) { const t = $("tip"); if (!h) { t.hidden = true; return; } t.innerHTML = h; t.hidden = false; const w = t.offsetWidth, g = t.offsetHeight; t.style.left = Math.max(4, x + 16 + w > innerWidth ? x - w - 12 : x + 16) + "px"; t.style.top = Math.max(4, Math.min(innerHeight - g - 6, y + 12)) + "px"; }
const card = r => (r.rgb ? `<img src="${img("rgb", r)}" alt="">` : "") + `<b>${esc(name(r))}</b><span>${[ztxt(r), mtxt(r)].filter(Boolean).join(", ")}${r.en != "ok" ? "<br>" + esc(r.en) : ""}</span>`;

/* data of one LRD, loaded when needed */
const WAIT = {};
function load(r, f) { if (OBJ[r.f]) return f(OBJ[r.f]); if (WAIT[r.f]) return WAIT[r.f].push(f); WAIT[r.f] = [f]; const s = el("script"); s.src = `data/obj/${r.f}.js`; s.onload = () => { WAIT[r.f].forEach(g => OBJ[r.f] && g(OBJ[r.f])); delete WAIT[r.f]; }; s.onerror = () => { delete WAIT[r.f]; }; document.head.append(s); }

/* canvas and axes */
function canvas(c, h) { const d = devicePixelRatio || 1; if (h) c.style.height = h + "px"; const W = c.clientWidth, H = c.clientHeight; c.width = Math.round(W * d); c.height = Math.round(H * d); const g = c.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.font = "11.5px " + css("--f"); return [g, W, H]; }
const ticks = (a, b, n) => { const r = (b - a) / n, p = 10 ** Math.floor(Math.log10(r)), q = [1, 2, 2.5, 5, 10].find(x => x * p >= r * .999) * p, o = []; for (let v = Math.ceil(a / q - 1e-9) * q; v <= b + 1e-9 * q; v += q) o.push(Math.abs(v) < q / 1e6 ? 0 : v); return o; };
const lticks = (a, b, few) => { const o = []; for (let e = Math.floor(Math.log10(a)); e <= Math.ceil(Math.log10(b)); e++) for (const m of few ? [1] : [1, 2, 5]) { const v = m * 10 ** e; if (v >= a * .999 && v <= b * 1.001) o.push(v); } return o; };
const tl = v => { const a = Math.abs(v); return a >= 1e5 || a && a < 1e-3 ? "10" + String(Math.round(Math.log10(a))).replace(/./g, c => ({ "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" }[c])) : String(+v.toPrecision(4)); };
const sxg = (v, h) => { const k = 10 ** h, t = Math.round(v * 3600 * k), a = Math.floor(t / 3600 / k), m = Math.floor(t / 60 / k) % 60, s = (t - (a * 60 + m) * 60 * k) / k; return [String(a).padStart(2, 0), String(m).padStart(2, 0), s.toFixed(h).padStart(h ? 3 + h : 2, 0)]; };
const sx = (ra, h) => { const q = sxg(((ra % 360) + 360) % 360 / 15, h); return `${q[0] == "24" ? "00" : q[0]}ʰ${q[1]}ᵐ${q[2]}ˢ`; };
const sd = (d, h) => { const q = sxg(Math.abs(d), h); return `${d < 0 ? "−" : "+"}${q[0]}°${q[1]}′${q[2]}″`; };
