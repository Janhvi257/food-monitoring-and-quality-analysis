/*
 * Food Price Monitor – interactive charts
 * Reads the global `D` object from data/site_data.js and draws:
 *   price board, raw-vs-clean demo, quality scorecard, trend explorer,
 *   seasonality heatmap, city comparison and food-basket chart.
 * Plain JavaScript + SVG, no libraries.
 */
const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const fmt = (v, d = 2) => v.toLocaleString('en-IN', {minimumFractionDigits: d, maximumFractionDigits: d});
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dlabel = s => `${Number(s.slice(8))} ${MONTHS[Number(s.slice(5,7)) - 1]} ${s.slice(0,4)}`;
const unit = i => (i === 'Milk' || i === 'Groundnut Oil') ? 'L' : 'kg';
const tip = $('tip');
function showTip(text, ev){ tip.textContent = text; tip.style.opacity = 1; const x = Math.min(ev.clientX + 14, innerWidth - tip.offsetWidth - 8); tip.style.left = x + 'px'; tip.style.top = (ev.clientY + 14) + 'px'; }
function hideTip(){ tip.style.opacity = 0; }
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

let state = { item: 'Tomato', src: {A: true, B: true, C: true}, city: null };

/* ---------- price board ---------- */
function spark(svg, vals){
  const w = 160, h = 34, lo = Math.min(...vals), hi = Math.max(...vals);
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('preserveAspectRatio', 'none');
  const pts = vals.map((v, i) => `${(i / (vals.length - 1) * w).toFixed(1)},${(h - 3 - (v - lo) / (hi - lo || 1) * (h - 6)).toFixed(1)}`).join(' ');
  el('polyline', {points: pts, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'vector-effect': 'non-scaling-stroke'}, svg);
}
function board(){
  const b = $('board');
  D.items.forEach(i => {
    const c = D.change[i], t = document.createElement('button');
    t.className = 'tile'; t.setAttribute('role', 'listitem'); t.dataset.item = i;
    t.setAttribute('aria-label', `${i}: ₹${fmt(c.oct26)} per ${unit(i)}, ${c.yoy > 0 ? 'up' : 'down'} ${Math.abs(c.yoy)}% year on year. Explore.`);
    t.innerHTML = `<span class="nm">${i}</span><span class="pr">₹${fmt(c.oct26)} <small>/${unit(i)}</small></span><span class="chip ${c.yoy >= 0 ? 'up' : 'dn'}">${c.yoy >= 0 ? '▲' : '▼'} ${Math.abs(c.yoy).toFixed(1)}%</span>`;
    const s = document.createElementNS(NS, 'svg'); s.style.color = c.yoy >= 10 ? css('--accent') : css('--muted'); s.setAttribute('aria-hidden', 'true'); spark(s, D.national[i]); t.appendChild(s);
    t.addEventListener('click', () => { setItem(i); $('trends').scrollIntoView(); });
    b.appendChild(t);
  });
}

/* ---------- raw vs clean demo ---------- */
const ROWS = [
  {s:'A', raw:['2025-01-06','Rice','Mumbai','55.64 per kg'], clean:['6 Jan 2025','Rice','Mumbai','₹55.64 /kg'], fix:'Already clean'},
  {s:'B', raw:['23/06/2025','<span class="bad">rice (sona masoori)</span>','Mumbai','<span class="bad">₹293.10 for 5 kg</span>'], clean:['23 Jun 2025','Rice','Mumbai','₹58.62 /kg'], fix:'Name mapped, 5 kg pack ÷ 5'},
  {s:'B', raw:['14/04/2025','<span class="bad">Arhar Dal</span>','Mumbai','<span class="bad">₹81.31 for 500 g</span>'], clean:['14 Apr 2025','Tur Dal','Mumbai','₹162.62 /kg'], fix:'Name mapped, 500 g pack ÷ 0.5'},
  {s:'C', raw:['17-Mar-2025','Rice','<span class="bad">DELHI</span>','<span class="bad">Rs. 4800 per quintal</span>'], clean:['17 Mar 2025','Rice','Delhi','₹48.00 /kg'], fix:'Case fixed, quintal ÷ 100'},
  {s:'C', raw:['20-Jan-2025','Rice','<span class="bad">Bombay</span>','Rs. 53 per kg'], clean:['20 Jan 2025','Rice','Mumbai','₹53.00 /kg'], fix:'Old city name mapped'},
  {s:'B', raw:['23/06/2025','<span class="bad">toor dal</span>','Mumbai','<span class="bad">N/A</span>'], clean:['—','—','—','—'], fix:'Removed: no price', drop:true},
  {s:'C', raw:['21-Jul-2025','<span class="bad">Arhar/Tur</span>','Mumbai','<span class="bad">Rs. -180</span>'], clean:['—','—','—','—'], fix:'Removed: negative price', drop:true}
];
const SRC = {A:'Supermarket', B:'Online app', C:'Local market'};
function demo(clean){
  $('btnRaw').setAttribute('aria-pressed', !clean); $('btnClean').setAttribute('aria-pressed', clean);
  $('demo').innerHTML = ROWS.map(r => { const v = clean ? r.clean : r.raw; return `<tr class="${clean && r.drop ? 'drop' : ''}"><td><span class="src s${r.s}">${r.s}</span> ${SRC[r.s]}</td><td class="m">${v[0]}</td><td>${v[1]}</td><td>${v[2]}</td><td class="m">${v[3]}</td><td class="fix">${clean ? r.fix : (r.s === 'A' ? 'CSV row' : r.s === 'B' ? 'JSON record' : 'Excel cell')}</td></tr>`; }).join('');
}
$('btnRaw').onclick = () => demo(false); $('btnClean').onclick = () => demo(true);

/* ---------- scorecard ---------- */
function score(){
  const S = [
    {s:'A', name:'Supermarket', kept:100.0, raw:4608, clean:4608, items:[10,10], cities:[5,5], fixes:0},
    {s:'B', name:'Online app', kept:89.8, raw:4218, clean:3788, items:[34,10], cities:[5,5], fixes:7120},
    {s:'C', name:'Local market', kept:93.2, raw:1680, clean:1566, items:[7,7], cities:[16,5], fixes:1045}
  ];
  $('score').innerHTML = S.map(x => `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><h3>${x.name}</h3><span class="src s${x.s}">${x.s}</span></div>
  <div class="meter"><span>Rows kept</span><span class="bar"><i style="width:${x.kept}%;background:var(--leaf)"></i></span><span class="num">${x.kept}%</span></div>
  <div class="meter"><span>Item names</span><span class="bar"><i style="width:${x.items[0] / 34 * 100}%;background:${x.items[0] > 10 ? 'var(--accent)' : 'var(--muted)'}"></i></span><span class="num">${x.items[0]}→${x.items[1]}</span></div>
  <div class="meter"><span>City names</span><span class="bar"><i style="width:${x.cities[0] / 16 * 100}%;background:${x.cities[0] > 5 ? 'var(--accent)' : 'var(--muted)'}"></i></span><span class="num">${x.cities[0]}→${x.cities[1]}</span></div>
  <p class="muted" style="font-size:14px"><span class="num">${x.raw.toLocaleString('en-IN')}</span> raw → <span class="num">${x.clean.toLocaleString('en-IN')}</span> clean rows · <span class="num">${x.fixes.toLocaleString('en-IN')}</span> fixes logged</p></div>`).join('');
}

/* ---------- line chart helper ---------- */
function axes(svg, X0, X1, Y0, Y1, lo, hi, yfmt, xticks){
  const g = el('g', {}, svg);
  const step = niceStep((hi - lo) / 5);
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step){
    const y = Y1 - (v - lo) / (hi - lo) * (Y1 - Y0);
    el('line', {x1: X0, x2: X1, y1: y, y2: y, stroke: css('--line'), 'stroke-width': 1}, g);
    const t = el('text', {x: X0 - 8, y: y + 4, 'text-anchor': 'end'}, g); t.textContent = yfmt(v);
  }
  xticks.forEach(([x, label]) => { const t = el('text', {x, y: Y1 + 22, 'text-anchor': 'middle'}, g); t.textContent = label; el('line', {x1: x, x2: x, y1: Y1, y2: Y1 + 5, stroke: css('--muted')}, g); });
}
function niceStep(raw){ const p = Math.pow(10, Math.floor(Math.log10(raw))); const n = raw / p; return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * p; }

/* ---------- trend explorer ---------- */
function chips(id){
  const c = $(id); c.innerHTML = '';
  D.items.forEach(i => { const b = document.createElement('button'); b.textContent = i; b.setAttribute('aria-pressed', i === state.item); b.onclick = () => setItem(i); c.appendChild(b); });
}
function srcLegend(){
  const L = $('srcLegend'); L.innerHTML = `<label><span class="sw" style="background:var(--ink);height:4px"></span>Consolidated</label>` +
    ['A','B','C'].map(s => `<label><input type="checkbox" id="chk${s}" ${state.src[s] ? 'checked' : ''}><span class="sw" style="background:var(--s${s})"></span>${s} · ${SRC[s]}</label>`).join('');
  ['A','B','C'].forEach(s => $('chk' + s).onchange = e => { state.src[s] = e.target.checked; trend(); });
}
function trend(){
  const i = state.item, svg = $('trendChart'); svg.innerHTML = '';
  const X0 = 56, X1 = 744, Y0 = 16, Y1 = 316, n = D.dates.length;
  const series = D.national[i], srcs = D.bySource[i];
  const all = [...series]; ['A','B','C'].forEach(s => { if (state.src[s]) srcs[s].forEach(v => v != null && all.push(v)); });
  let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
  const X = k => X0 + k / (n - 1) * (X1 - X0), Y = v => Y1 - (v - lo) / (hi - lo) * (Y1 - Y0);
  const xt = []; D.dates.forEach((d, k) => { if (d.slice(8) <= '07' && ['01','04','07','10'].includes(d.slice(5,7))) xt.push([X(k), `${MONTHS[Number(d.slice(5,7)) - 1]} ${d.slice(2,4)}`]); });
  axes(svg, X0, X1, Y0, Y1, lo, hi, v => '₹' + Math.round(v), xt);
  ['A','B','C'].forEach(s => {
    if (!state.src[s]) return;
    let d = '', pen = false; srcs[s].forEach((v, k) => { if (v == null){ pen = false; return; } d += (pen ? 'L' : 'M') + X(k).toFixed(1) + ' ' + Y(v).toFixed(1); pen = true; });
    el('path', {d, fill: 'none', stroke: css('--s' + s), 'stroke-width': 1.2, 'stroke-opacity': .75}, svg);
  });
  el('path', {d: series.map((v, k) => (k ? 'L' : 'M') + X(k).toFixed(1) + ' ' + Y(v).toFixed(1)).join(''), fill: 'none', stroke: css('--ink'), 'stroke-width': 2.6, 'stroke-linejoin': 'round'}, svg);
  const last = series.length - 1; el('circle', {cx: X(last), cy: Y(series[last]), r: 4.5, fill: css('--accent')}, svg);
  const cross = el('line', {y1: Y0, y2: Y1, stroke: css('--muted'), 'stroke-dasharray': '3 3', opacity: 0}, svg);
  const dot = el('circle', {r: 4, fill: css('--ink'), opacity: 0}, svg);
  const hit = el('rect', {x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0, fill: 'transparent'}, svg);
  hit.addEventListener('mousemove', ev => {
    const r = svg.getBoundingClientRect(), sx = (ev.clientX - r.left) / r.width * 760;
    const k = Math.max(0, Math.min(n - 1, Math.round((sx - X0) / (X1 - X0) * (n - 1))));
    cross.setAttribute('x1', X(k)); cross.setAttribute('x2', X(k)); cross.setAttribute('opacity', 1);
    dot.setAttribute('cx', X(k)); dot.setAttribute('cy', Y(series[k])); dot.setAttribute('opacity', 1);
    let t = `${dlabel(D.dates[k])}\nConsolidated  ₹${fmt(series[k])}`;
    ['A','B','C'].forEach(s => { const v = srcs[s][k]; if (state.src[s]) t += `\n${s} ${SRC[s].padEnd(13)}${v == null ? '—' : '₹' + fmt(v)}`; });
    showTip(t, ev);
  });
  hit.addEventListener('mouseleave', () => { cross.setAttribute('opacity', 0); dot.setAttribute('opacity', 0); hideTip(); });
  const c = D.change[i], vv = D.vol[i], si = D.season[i], pk = si.indexOf(Math.max(...si)), lw = si.indexOf(Math.min(...si));
  $('trendTitle').textContent = `${i}: ₹${fmt(c.oct26)} per ${unit(i)} in Oct 2026`;
  $('trendSide').innerHTML = `
    <div><div class="k ${c.yoy >= 0 ? '' : ''}" style="color:${c.yoy >= 10 ? 'var(--accent)' : 'var(--ink)'}">${c.yoy >= 0 ? '+' : ''}${c.yoy.toFixed(1)}%</div><div class="l">Year on year, Oct 2025 (₹${fmt(c.oct25)}) to Oct 2026</div></div>
    <div><div class="k">${vv.cv.toFixed(1)}%</div><div class="l">Volatility (coefficient of variation). Largest weekly jump ${vv.jump.toFixed(1)}%</div></div>
    <div><div class="k">${MONTHS[pk]}</div><div class="l">Dearest month (index ${si[pk]}); cheapest is ${MONTHS[lw]} (${si[lw]})</div></div>`;
}

/* ---------- seasonality heatmap ---------- */
function heat(){
  const h = $('heat'); let html = '<div class="ch"></div>' + MONTHS.map(m => `<div class="ch">${m}</div>`).join('');
  D.items.forEach(i => {
    html += `<div class="rh">${i}</div>`;
    D.season[i].forEach((v, m) => { const d = Math.min(Math.abs(v - 100) / 45, 1); const col = v >= 100 ? 'var(--accent)' : 'var(--leaf)';
      html += `<div tabindex="0" data-t="${i}, ${MONTHS[m]}: index ${v} (${v >= 100 ? '+' : ''}${v - 100}% vs yearly average)" style="background:color-mix(in srgb, ${col} ${Math.round(d * 70)}%, var(--surface))">${v}</div>`; });
  });
  h.innerHTML = html;
  h.querySelectorAll('[data-t]').forEach(c => { c.onmousemove = e => showTip(c.dataset.t, e); c.onmouseleave = hideTip; });
}

/* ---------- city comparison ---------- */
function cityChart(){
  const i = state.item, svg = $('cityChart'); svg.innerHTML = '';
  const vals = D.city[i], avg = D.cities.reduce((s, c) => s + vals[c], 0) / D.cities.length;
  const rows = D.cities.map(c => ({c, p: vals[c], d: (vals[c] / avg - 1) * 100})).sort((a, b) => a.d - b.d);
  const m = Math.max(10, ...rows.map(r => Math.abs(r.d))) * 1.15, X0 = 140, X1 = 640, mid = (X0 + X1) / 2, X = d => mid + d / m * (X1 - mid);
  el('line', {x1: mid, x2: mid, y1: 10, y2: 236, stroke: css('--muted')}, svg);
  const t0 = el('text', {x: mid, y: 254, 'text-anchor': 'middle'}, svg); t0.textContent = `5-city average ₹${fmt(avg)}/${unit(i)}`;
  rows.forEach((r, k) => {
    const y = 24 + k * 44, col = r.d >= 0 ? css('--accent') : css('--leaf');
    const nm = el('text', {x: X0 - 12, y: y + 14, 'text-anchor': 'end', style: 'fill:var(--ink);font-family:var(--body);font-size:14px'}, svg); nm.textContent = r.c;
    const bar = el('rect', {x: Math.min(mid, X(r.d)), y, width: Math.abs(X(r.d) - mid), height: 20, rx: 3, fill: col, 'fill-opacity': .85}, svg);
    bar.onmousemove = e => showTip(`${r.c}: ₹${fmt(r.p)}/${unit(i)} (${r.d >= 0 ? '+' : ''}${r.d.toFixed(1)}%)`, e); bar.onmouseleave = hideTip;
    const inside = r.d < 0 && (mid - X(r.d)) > 150;
    const lab = el('text', {x: inside ? X(r.d) + 8 : (r.d >= 0 ? X(r.d) + 8 : X(r.d) - 8), y: y + 14, 'text-anchor': (inside || r.d >= 0) ? 'start' : 'end', style: inside ? 'fill:#fff;font-weight:600' : 'fill:var(--ink)'}, svg);
    lab.textContent = `${r.d >= 0 ? '+' : '−'}${Math.abs(r.d).toFixed(1)}%  ₹${fmt(r.p)}`;
  });
  const lo = rows.at(0), hi = rows.at(-1);
  $('cityTitle').textContent = `${i}: ${lo.c} cheapest, ${hi.c} dearest`;
}

/* ---------- basket ---------- */
const CC = ['--sA','--accent','--muted','--leaf','--turmeric'];
function basket(){
  const svg = $('basketChart'); svg.innerHTML = '';
  const M = D.basketMonths, n = M.length, X0 = 64, X1 = 690, Y0 = 16, Y1 = 296;
  const all = D.cities.flatMap(c => D.basket[c]); let lo = Math.min(...all) * 0.97, hi = Math.max(...all) * 1.02;
  const X = k => X0 + k / (n - 1) * (X1 - X0), Y = v => Y1 - (v - lo) / (hi - lo) * (Y1 - Y0);
  const xt = M.map((m, k) => [m, k]).filter(([m]) => ['01','04','07','10'].includes(m.slice(5))).map(([m, k]) => [X(k), `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(2,4)}`]);
  axes(svg, X0, X1, Y0, Y1, lo, hi, v => '₹' + Math.round(v).toLocaleString('en-IN'), xt);
  D.cities.forEach((c, ci) => {
    const on = !state.city || state.city === c, v = D.basket[c];
    el('path', {d: v.map((y, k) => (k ? 'L' : 'M') + X(k).toFixed(1) + ' ' + Y(y).toFixed(1)).join(''), fill: 'none', stroke: css(CC[ci]), 'stroke-width': state.city === c ? 3 : 2, 'stroke-opacity': on ? 1 : .18}, svg);
    if (on){ const t = el('text', {x: X1 + 8, y: Y(v.at(-1)) + 4, style: `fill:${css(CC[ci])};font-weight:600`}, svg); t.textContent = c.slice(0, 9); }
    v.forEach((y, k) => { const p = el('circle', {cx: X(k), cy: Y(y), r: 6, fill: 'transparent'}, svg); p.onmousemove = e => showTip(`${c}, ${MONTHS[Number(M[k].slice(5)) - 1]} ${M[k].slice(0,4)}\n₹${y.toLocaleString('en-IN')} a month`, e); p.onmouseleave = hideTip; });
  });
  $('cityLegend').innerHTML = `<div class="toggle" role="group" aria-label="Highlight city"><button aria-pressed="${!state.city}" data-c="">All</button>` + D.cities.map((c, ci) => `<button aria-pressed="${state.city === c}" data-c="${c}"><span class="sw" style="background:var(${CC[ci]});margin-right:6px;vertical-align:middle"></span>${c}</button>`).join('') + '</div>';
  $('cityLegend').querySelectorAll('button').forEach(b => b.onclick = () => { state.city = b.dataset.c || null; basket(); });
}

function setItem(i){ state.item = i; chips('itemChips'); chips('itemChips2'); trend(); cityChart(); }

board(); demo(false); score(); srcLegend(); setItem(state.item); heat(); basket();
const mq = matchMedia('(prefers-color-scheme: dark)'); const redraw = () => { trend(); cityChart(); basket(); };
mq.addEventListener?.('change', redraw);
new MutationObserver(redraw).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
