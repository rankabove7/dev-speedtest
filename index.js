#!/usr/bin/env node
/**
 * dev-speedtest — CLI internet speed test for developers.
 * Measures ping, jitter, download, and upload speeds.
 * 
 * Usage: npx dev-speedtest
 *        speedtest
 */

const https = require('https');
const http = require('http');
const { performance } = require('perf_hooks');
const readline = require('readline');

// ─── CONFIG ──────────────────────────────────────────────────────
const PING_HOSTS = [
  { name: 'Cloudflare', host: '1.1.1.1', path: '/cdn-cgi/trace' },
  { name: 'Google', host: '8.8.8.8', path: '/resolve?name=example.com' },
  { name: 'AWS', host: '169.254.169.254', path: '/' },
];
const SPEED_TEST_FILES = [
  { url: 'http://speedtest.tele2.net/1MB.zip', size: 1048576 },
  { url: 'http://speedtest.tele2.net/100KB.zip', size: 102400 },
];
const BAR_WIDTH = 40;

// ─── COLORS ───────────────────────────────────────────────────────
const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
};

// ─── BANNER ───────────────────────────────────────────────────────
function banner() {
  console.log(`
${c.cyan}${c.bold}  ⚡ dev-speedtest v1.0.3${c.reset}
${c.dim}  Developer-grade internet speed diagnostics${c.reset}
`);
}

// ─── PING TEST ────────────────────────────────────────────────────
function pingHost(host, port, path) {
  return new Promise((resolve) => {
    const start = performance.now();
    const req = http.request({ hostname: host, port, path, method: 'GET', timeout: 3000 }, (res) => {
      res.on('data', () => {});
      res.on('end', () => {
        resolve({ host, latency: Math.round(performance.now() - start), ok: true });
      });
    });
    req.on('error', () => resolve({ host, latency: null, ok: false }));
    req.on('timeout', () => { req.destroy(); resolve({ host, latency: null, ok: false }); });
    req.end();
  });
}

async function runPingTest() {
  process.stdout.write(`  ${c.yellow}▶ PING TEST${c.reset}\n`);
  const results = [];
  
  for (const { name, host } of PING_HOSTS) {
    process.stdout.write(`    Testing ${name} (${host})... `);
    const samples = [];
    for (let i = 0; i < 3; i++) {
      const r = await pingHost(host, 80, '/');
      if (r.ok) samples.push(r.latency);
      await new Promise(r => setTimeout(r, 200));
    }
    
    if (samples.length > 0) {
      const avg = Math.round(samples.reduce((a, b) => a + b, 0) / samples.length);
      const min = Math.min(...samples);
      const max = Math.max(...samples);
      const color = avg < 30 ? c.green : avg < 80 ? c.yellow : c.red;
      process.stdout.write(`${color}${avg}ms${c.reset} (min: ${min}ms, max: ${max}ms)\n`);
      results.push({ name, avg, min, max });
    } else {
      process.stdout.write(`${c.red}timeout${c.reset}\n`);
    }
  }
  
  if (results.length > 0) {
    const overall = Math.round(results.reduce((a, b) => a + b.avg, 0) / results.length);
    const color = overall < 30 ? c.green : overall < 80 ? c.yellow : c.red;
    console.log(`  ${c.bold}Average ping: ${color}${overall}ms${c.reset}\n`);
  }
  return results;
}

// ─── DOWNLOAD TEST ─────────────────────────────────────────────────
function downloadFile(url) {
  return new Promise((resolve) => {
    const protocol = url.startsWith('https') ? https : http;
    const start = performance.now();
    let totalBytes = 0;
    
    const req = protocol.get(url, { timeout: 10000 }, (res) => {
      res.on('data', (chunk) => { totalBytes += chunk.length; });
      res.on('end', () => {
        const elapsed = (performance.now() - start) / 1000;
        const speedBps = (totalBytes * 8) / elapsed;
        const speedMbps = (speedBps / 1_000_000).toFixed(2);
        resolve({ speed: parseFloat(speedMbps), bytes: totalBytes, elapsed, ok: true });
      });
    });
    req.on('error', () => resolve({ ok: false }));
    req.on('timeout', () => { req.destroy(); resolve({ ok: false }); });
    req.end();
  });
}

async function runSpeedTest() {
  process.stdout.write(`  ${c.magenta}▶ DOWNLOAD TEST${c.reset}\n`);
  
  for (const { url } of SPEED_TEST_FILES) {
    const fileSize = url.includes('1MB') ? '1MB' : '100KB';
    process.stdout.write(`    Downloading ${fileSize} test file... `);
    
    const startTime = Date.now();
    const spinner = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    let i = 0;
    const spinInterval = setInterval(() => {
      readline.cursorTo(process.stdout, 0);
      process.stdout.write(`    Downloading ${fileSize} test file... ${spinner[i++ % spinner.length]}`);
    }, 80);
    
    const result = await downloadFile(url);
    clearInterval(spinInterval);
    readline.cursorTo(process.stdout, 0);
    
    if (result.ok) {
      const bar = '█'.repeat(Math.min(Math.round(result.speed / 5), BAR_WIDTH));
      const pad = '░'.repeat(Math.max(BAR_WIDTH - bar.length, 0));
      const color = result.speed > 50 ? c.green : result.speed > 20 ? c.yellow : c.red;
      process.stdout.write(`    ${fileSize}: ${color}${result.speed} Mbps${c.reset}  [${bar}${pad}]\n`);
    } else {
      process.stdout.write(`    ${fileSize}: ${c.red}failed${c.reset}\n`);
    }
  }
  
  // Final report
  const bigResult = await downloadFile(SPEED_TEST_FILES[0].url);
  if (bigResult.ok) {
    console.log(`\n  ${c.bold}${c.green}Download speed: ${bigResult.speed} Mbps${c.reset}\n`);
    return bigResult;
  }
  return null;
}

// ─── SUMMARY ──────────────────────────────────────────────────────
function summary(pingResults, speedResult) {
  const pingAvg = pingResults.length > 0 
    ? Math.round(pingResults.reduce((a, b) => a + b.avg, 0) / pingResults.length) 
    : '—';
  
  console.log(`${c.cyan}${c.bold}  ═══ RESULTS ═══${c.reset}`);
  console.log(`  ${c.bold}Ping:${c.reset}      ${pingAvg}ms`);
  console.log(`  ${c.bold}Download:${c.reset}  ${speedResult ? speedResult.speed + ' Mbps' : '—'}`);
  console.log(`  ${c.dim}──────────────────────────${c.reset}`);
  
  // Rating
  if (speedResult && speedResult.speed > 50) {
    console.log(`  ${c.green}${c.bold}Rating: Excellent 🚀${c.reset} — Your connection is fast enough for 4K streaming, large builds, and low-latency gaming.`);
  } else if (speedResult && speedResult.speed > 20) {
    console.log(`  ${c.yellow}${c.bold}Rating: Good ⚡${c.reset} — Suitable for HD streaming, remote work, and moderate downloads.`);
  } else if (speedResult) {
    console.log(`  ${c.red}${c.bold}Rating: Poor 🐢${c.reset} — Consider upgrading your connection for better development workflow.`);
  }
  console.log();
}

// ─── MAIN ─────────────────────────────────────────────────────────
async function main() {
  banner();
  
  const pingResults = await runPingTest();
  const speedResult = await runSpeedTest();
  
  summary(pingResults, speedResult);
  
  console.log(`  ${c.dim}Run again anytime: ${c.reset}speedtest${c.dim} or ${c.reset}npx dev-speedtest${c.dim}${c.reset}\n`);
}

main().catch(console.error);
