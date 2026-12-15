// 大水品牌元素（与片头海报一致，见 scripts/scenes/ep1_v07src/poster.js）：
// 条纹「大水」字标（蓝条纹字 + 错位红条纹字）、红底白字 1.5 L 瓶标、蓝瓶盖、奶白纸色；以及界面用的线性图标（水滴、瓶、电、托盘……）。
export const BRAND = { blue: '#2c6fe6', red: '#ec4a35', paper: '#f2ede2', ink: '#14181c' };

// striped wordmark on a canvas: text drawn twice (red offset behind, blue in front), each filled with horizontal stripes
export function stripedWordmark(text, { size = 220, stripe = 0.072, gap = 0.04, offset = 0.035, pad = 0.12, bg = null } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = `900 ${size}px "Microsoft YaHei"`;
  const w = Math.ceil(g.measureText(text).width + size * (pad * 2 + offset)), h = Math.ceil(size * (1.18 + pad * 2 + offset)); c.width = w; c.height = h;
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  const layer = (color, dx, dy) => { const t = document.createElement('canvas'); t.width = w; t.height = h; const k = t.getContext('2d');
    k.font = `900 ${size}px "Microsoft YaHei"`; k.textBaseline = 'top'; k.fillStyle = '#000'; k.fillText(text, size * pad + dx, size * pad + dy);
    const st = document.createElement('canvas'); st.width = w; st.height = h; const sk = st.getContext('2d'); sk.fillStyle = color; const sp = size * (stripe + gap);
    for (let y = 0; y < h; y += sp) sk.fillRect(0, y, w, size * stripe);
    k.globalCompositeOperation = 'source-in'; k.drawImage(st, 0, 0); g.drawImage(t, 0, 0); };   // one composite of the whole stripe sheet (source-in per rect would erase the rest)
  layer(BRAND.red, size * offset, size * offset); layer(BRAND.blue, 0, 0); return c;
}

// bottle sleeve: red band with two white rules and white "大水 1.5L" (repeated so it reads from any side)
export function sleeveCanvas() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const g = c.getContext('2d');
  g.fillStyle = BRAND.red; g.fillRect(0, 0, 1024, 160); g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(0, 18, 1024, 6); g.fillRect(0, 136, 1024, 6);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const x of [128, 384, 640, 896]) { g.font = '900 64px "Microsoft YaHei"'; g.fillText(x % 512 === 128 ? '大水' : '1.5 L', x, 82); }
  return c;
}
// shrink-film print on a pack: blue wordmark + 6 × 1.5 L, transparent elsewhere
export function filmPrintCanvas() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 256); g.fillStyle = BRAND.blue; g.font = '900 96px "Microsoft YaHei"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('大水', 256, 100);
  g.font = '800 44px Bahnschrift, "Microsoft YaHei"'; g.fillStyle = BRAND.red; g.fillText('6 × 1.5 L', 256, 186); return c;
}

// icons: 24 × 24 line icons, stroke = currentColor
const P = { fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
const svg = body => `<svg viewBox="0 0 24 24" width="1em" height="1em" ${Object.entries(P).map(([k, v]) => `${k}="${v}"`).join(' ')}>${body}</svg>`;
export const ICON = {
  drop: svg('<path d="M12 3c3.5 4.3 6 7.6 6 10.6A6 6 0 0 1 6 13.6C6 10.6 8.5 7.3 12 3z"/><path d="M9.2 14.2a2.8 2.8 0 0 0 2.8 2.8"/>'),
  bottle: svg('<path d="M10 2.5h4v2.2l1.6 2.3c.6.9.9 1.9.9 3V20a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 7.5 20V10c0-1.1.3-2.1.9-3L10 4.7z"/><path d="M7.6 12.5h8.8M7.6 16.5h8.8"/>'),
  gauge: svg('<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/><circle cx="12" cy="17" r="1.2"/>'),
  bolt: svg('<path d="M13 2L5 13h6l-1 9 8-11h-6z"/>'),
  pallet: svg('<rect x="4" y="5" width="7" height="6" rx="1"/><rect x="13" y="5" width="7" height="6" rx="1"/><path d="M3 14h18M5 14v4M12 14v4M19 14v4M3 18h18"/>'),
  pack: svg('<rect x="3.5" y="7" width="17" height="11" rx="2"/><path d="M8 7V5.5M12 7V5.5M16 7V5.5M3.5 12.5h17"/>'),
  reject: svg('<path d="M10 2.5h4v2.2l1.6 2.3c.6.9.9 1.9.9 3V20a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 7.5 20V10c0-1.1.3-2.1.9-3L10 4.7z"/><path d="M4 4l16 16"/>'),
  trend: svg('<path d="M3 17l5-5 4 3 8-8"/><path d="M15 7h5v5"/>'),
  scan: svg('<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M4 12h16"/>'),
};
// favicon: the 1.5 L bottle with the red band
export const FAVICON = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#f2ede2"/><path d="M13 3h6v3l2 3c.7 1 1 2.2 1 3.4V27a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2V12.4c0-1.2.3-2.4 1-3.4l2-3z" fill="#dfeffa" stroke="#2c6fe6" stroke-width="1.6"/><rect x="10" y="15" width="12" height="6" fill="#ec4a35"/><rect x="13" y="2" width="6" height="3" rx="1" fill="#2c6fe6"/></svg>')}`;
