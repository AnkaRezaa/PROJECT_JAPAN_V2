import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const root = 'public/build/';
const manifest = JSON.parse(readFileSync(root + 'manifest.json'));
const baseline = 'docs/perf-baseline.json';
const previous = existsSync(baseline) ? JSON.parse(readFileSync(baseline)) : {};
const compressed = new Map();
function gzipBytes(file) {
    if (!compressed.has(file)) compressed.set(file, gzipSync(readFileSync(root + file)).length);
    return compressed.get(file);
}

// Static dependencies only. Dynamic imports are paid for when a feature opens.
function inventory(page) {
    const visited = new Set();
    const files = new Set();
    function visit(key) {
        if (visited.has(key)) return;
        visited.add(key);
        const chunk = manifest[key];
        files.add(chunk.file);
        chunk.css?.forEach(file => files.add(file));
        chunk.imports?.forEach(visit);
    }
    visit('resources/js/app.jsx');
    visit(page);
    const total = suffix => [...files].filter(f => f.endsWith(suffix)).reduce((n, f) => n + gzipBytes(f), 0);
    return { js: total('.js'), css: total('.css') };
}

const pages = Object.keys(manifest).filter(k => k.startsWith('resources/js/Pages/')).sort();
if (!pages.length) throw new Error('Tidak ada halaman dalam manifest Vite.');
const report = Object.fromEntries(['resources/js/app.jsx', ...pages].map(page => [page, inventory(page)]));
writeFileSync('storage/logs/perf-bundles.json', JSON.stringify(report, null, 2) + '\n');
if (process.argv.includes('--baseline')) writeFileSync(baseline, JSON.stringify(report, null, 2) + '\n');
console.log('KiB gzip JS / CSS, perubahan JS, halaman');
for (const [page, { js, css }] of Object.entries(report).sort((a,b) => b[1].js - a[1].js)) {
    const old = previous[page]?.js;
    const change = old ? (js / old - 1) * 100 : null;
    console.log((js/1024).toFixed(1), (css/1024).toFixed(1), change === null ? 'baru' : change.toFixed(1)+'%', page);
    if (change > 10) console.warn('::warning::JS awal naik lebih dari 10%: ' + page);
}
console.log('Halaman:', pages.length, ' | Aset terbesar (byte, belum tentu dimuat saat masuk):');
const assets = [...new Set(Object.values(manifest).map(m => m.file))].filter(f => !/\.(css|js)$/.test(f));
console.table(assets.map(file => ({ file, bytes: statSync(root + file).size })).sort((a,b) => b.bytes - a.bytes).slice(0,10));
