// 入口：按模块分发。?m=city 或 capture/shot.json 里 "module":"city" → 门店与城市；否则灌装车间（app.js，保持原行为）
let shot = null; try { const r = await fetch('./capture/shot.json', { cache: 'no-store' }); if (r.ok) shot = await r.json(); } catch (e) { }
const m = shot?.module || new URLSearchParams(location.search).get('m') || 'factory';
if (m === 'city') { const { startCity } = await import('./modules/city/app.js'); await startCity(shot); }
else if (m === 'source') { const { startSource } = await import('./modules/source/app.js'); await startSource(shot); }
else await import('./app.js');
