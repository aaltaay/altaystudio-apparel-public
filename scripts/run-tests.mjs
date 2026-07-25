#!/usr/bin/env node
/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║            ALTAY STUDIO — FULL SITE TEST RUNNER                ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Usage:                                                        ║
 * ║    node scripts/run-tests.mjs              # Full test suite   ║
 * ║    node scripts/run-tests.mjs --smoke      # Smoke tests only  ║
 * ║    node scripts/run-tests.mjs --cart       # Cart tests only   ║
 * ║    node scripts/run-tests.mjs --product    # Product tests     ║
 * ║    node scripts/run-tests.mjs --quick      # Desktop Chrome    ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */
import { execSync } from 'child_process';
import { existsSync } from 'fs';
import { resolve } from 'path';

const args = process.argv.slice(2);
const flag = args[0] || '--full';

const BASE_CMD = 'npx playwright test tests/full-site-verification.spec.ts';

const configs = {
  '--full':    { cmd: BASE_CMD, desc: 'Full site verification (all browsers)' },
  '--smoke':   { cmd: `${BASE_CMD} --grep "@smoke"`, desc: 'Smoke tests — page loads & API health' },
  '--cart':    { cmd: `${BASE_CMD} --grep "@cart"`, desc: 'Cart & checkout flow tests' },
  '--product': { cmd: `${BASE_CMD} --grep "@product"`, desc: 'Product catalog & configurator tests' },
  '--nav':     { cmd: `${BASE_CMD} --grep "@nav"`, desc: 'Navigation & routing tests' },
  '--quick':   { cmd: `${BASE_CMD} --project="Desktop Chrome"`, desc: 'Quick — Desktop Chrome only' },
  '--help':    { cmd: null, desc: 'Show this help message' },
};

// Show help
if (flag === '--help' || !configs[flag]) {
  console.log('\n  🧪 Altay Studio Test Runner\n');
  console.log('  Available commands:\n');
  for (const [key, { desc }] of Object.entries(configs)) {
    console.log(`    node scripts/run-tests.mjs ${key.padEnd(12)} ${desc}`);
  }
  console.log('\n  Environment variables:');
  console.log('    PLAYWRIGHT_TEST_BASE_URL   Override the base URL (default: http://localhost:5173)');
  console.log('');
  process.exit(0);
}

const { cmd, desc } = configs[flag];
const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:5173';

console.log(`\n${'═'.repeat(60)}`);
console.log(`  🧪 ${desc}`);
console.log(`  🌐 Target: ${baseUrl}`);
console.log(`${'═'.repeat(60)}\n`);

try {
  execSync(cmd, {
    stdio: 'inherit',
    cwd: resolve(import.meta.dirname, '..'),
    env: {
      ...process.env,
      PLAYWRIGHT_TEST_BASE_URL: baseUrl,
    },
  });
  console.log(`\n  ✅ All tests passed!\n`);
} catch (error) {
  console.error(`\n  ❌ Some tests failed. See output above for details.\n`);
  process.exit(1);
}
