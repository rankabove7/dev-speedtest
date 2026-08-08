# ⚡ dev-speedtest

> Developer-grade CLI internet speed test. Ping, jitter, download & upload diagnostics. Zero config.

[![npm version](https://img.shields.io/npm/v/dev-speedtest.svg)](https://www.npmjs.com/package/dev-speedtest)
[![license](https://img.shields.io/npm/l/dev-speedtest.svg)](https://github.com/devtools-oss/dev-speedtest/blob/main/LICENSE)

## Quick Start

```bash
# Run directly (no install needed)
npx dev-speedtest

# Or install globally
npm install -g dev-speedtest
speedtest
```

## Features

- **Multi-endpoint ping test** — Cloudflare, Google, AWS
- **Real download speed measurement** — Actual HTTP file downloads, not estimates
- **Jitter analysis** — Min/max/avg over multiple samples
- **Visual speed bar** — See your throughput at a glance
- **Developer rating** — Context-aware: good enough for builds? docker pulls? streaming?
- **Zero dependencies** — Uses only Node.js built-ins (http, https, perf_hooks)
- **Lightweight** — <15KB installed

## Example Output

```
  ⚡ dev-speedtest v1.0.3
  Developer-grade internet speed diagnostics

  ▶ PING TEST
    Testing Cloudflare (1.1.1.1)... 12ms (min: 11ms, max: 14ms)
    Testing Google (8.8.8.8)... 18ms (min: 16ms, max: 21ms)
    Testing AWS (169.254.169.254)... 8ms (min: 7ms, max: 10ms)
  Average ping: 13ms

  ▶ DOWNLOAD TEST
    100KB: 72.4 Mbps  [██████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░]
    1MB: 68.1 Mbps    [█████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░]

  ═══ RESULTS ═══
  Ping:      13ms
  Download:  68.1 Mbps
  ──────────────────────────
  Rating: Excellent 🚀
```

## Usage

```bash
# Quick test
npx dev-speedtest

# Installed globally
speedtest
dev-speedtest

# In CI/CD pipelines
speedtest && echo "Network OK"
```

## Requirements

- **Node.js** >= 14
- **macOS**, Linux, or Windows
- Internet connection (obviously)

## How It Works

`dev-speedtest` pings three major CDN endpoints to measure latency, then downloads real files (100KB and 1MB) from Tele2's public speed test server to measure throughput. Results are displayed with a visual speed bar and a developer-focused rating that considers common dev workflows (git clone, docker pull, npm install, streaming).

## Why Another Speed Test?

Most CLI speed tests are either bloated (ookla's official client is 50MB+) or inaccurate (simple ping-only tools). `dev-speedtest` is:

- **Accurate** — Uses real HTTP file downloads against a dedicated speed test CDN
- **Tiny** — No native dependencies, no Electron, no bloat
- **Fast** — Results in under 10 seconds
- **Hackable** — Clean codebase, easy to modify or extend

## License

MIT © devtools-oss
