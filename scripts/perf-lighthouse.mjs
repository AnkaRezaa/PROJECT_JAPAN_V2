import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';

const require = createRequire(resolve(process.env.PERF_TOOLS || '.', 'package.json'));
const { default: lighthouse } = await import(pathToFileURL(require.resolve('lighthouse')));
const puppeteer = require('puppeteer-core');
const origin = 'http://127.0.0.1:18941';
const server = spawn('php', ['-S', origin.slice(7), '-t', 'public', 'scripts/perf-router.php'], {
    stdio: ['ignore', 'ignore', 'pipe'],
    env: { ...process.env, APP_ENV: 'testing', APP_DEBUG: 'false', APP_URL: origin,
        DB_CONNECTION: 'mysql', DB_URL: '', DB_DATABASE: 'Project_japan_test',
        CACHE_STORE: 'array', SESSION_DRIVER: 'file', BETA_PRELAUNCH_ENABLED: 'false' },
});
let lastError = '';
server.stderr.on('data', chunk => { lastError = (lastError + chunk).slice(-500); });
const baseline = 'docs/lighthouse-baseline.json';
const old = existsSync(baseline) ? JSON.parse(readFileSync(baseline)) : {};
const results = {};
const metrics = ['largest-contentful-paint','first-contentful-paint','cumulative-layout-shift','total-blocking-time','server-response-time','total-byte-weight','network-requests'];
try {
    await wait(1500);
    if (server.exitCode !== null) throw Error('Local test server failed to start: ' + lastError);
    for (const path of (process.env.PERF_PATHS || '/,/release-soon').split(',')) {
        if (!path.startsWith('/') || new URL(path, origin).origin !== origin) throw Error('Expected a local path');
        const response = await fetch(origin + path, {redirect:'error'});
        const html = await response.text();
        if (!response.ok || !html.includes('/build/assets/') || html.includes('@vite/client')) throw Error('Check build and test database: '+response.status);
        console.log(path, response.headers.get('server-timing'), 'HTML bytes', Buffer.byteLength(html));
        for (const mode of ['mobile','desktop']) {
            const samples = [];
            for (let run = 0; run < 3; run++) {
                const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
                try {
                    const page = await browser.newPage();
                    const {lhr} = await lighthouse(origin + path, {
                        port: Number(new URL(browser.wsEndpoint()).port), logLevel: 'error',
                        onlyCategories: ['performance','accessibility','best-practices','seo'],
                    }, mode === 'mobile' ? undefined : (await import(pathToFileURL(require.resolve('lighthouse/core/config/desktop-config.js')))).default, page);
                    if (lhr.runtimeError || lhr.categories.performance.score == null) throw Error(lhr.runtimeError?.message || 'No score');
                    if (page.url() !== origin + path || !await page.evaluate(() => document.querySelector('#app')?.innerText.trim().length > 0)) {
                        throw Error('Missing rendered Inertia page: ' + path);
                    }
                    if (run === 0) {
                        console.log('Failed accessibility checks:', lhr.categories.accessibility.auditRefs
                            .filter(ref => lhr.audits[ref.id]?.score === 0).map(ref => ref.id));
                    }
                    samples.push({
                        ...Object.fromEntries(Object.entries(lhr.categories).map(([k,c])=>[k, Math.round(c.score*100)])),
                        ...Object.fromEntries(metrics.map(k=>[k, k === 'network-requests' ? lhr.audits[k].details.items.length : lhr.audits[k].numericValue])),
                    });
                    console.log(path, mode, run+1, samples.at(-1).performance);
                } finally { await browser.close(); }
            }
            const key = mode+':'+path;
            results[key] = Object.fromEntries(Object.keys(samples[0]).map(k=>[k,samples.map(s=>s[k]).sort((a,b)=>a-b)[1]]));
            console.log(key, results[key]);
            if (old[key]?.performance - results[key].performance > 5) console.warn('::warning::Performance turun >5 poin: '+key);
            writeFileSync('storage/logs/perf-lighthouse.json',JSON.stringify(results,null,2)+'\n');
        }
    }
    if (process.argv.includes('--baseline')) writeFileSync(baseline, JSON.stringify(results,null,2)+'\n');
} finally { server.kill(); }
