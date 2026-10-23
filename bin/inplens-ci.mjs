#!/usr/bin/env node

import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { evaluateBudgets, formatBudgetMarkdown } from '../dist/inplens.js';

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  console.log(`
INPLens CI Budget Evaluator
Usage:
  inplens-ci <session-file.json> [options]

Options:
  --max-inp <ms>       Maximum allowable INP in ms (default: 200)
  --max-reflows <n>    Maximum allowable layout reflows (default: 0)
  --max-p95 <ms>       Maximum allowable p95 interaction latency (default: 150)
  --output <file.md>   Write markdown audit report to file
`);
  process.exit(0);
}

const sessionPath = resolve(process.cwd(), args[0]);
if (!existsSync(sessionPath)) {
  console.error(`[INPLens CI] Error: Session file not found: ${sessionPath}`);
  process.exit(1);
}

try {
  const content = readFileSync(sessionPath, 'utf8');
  const session = JSON.parse(content);

  const budgetConfig = {};
  for (let i = 1; i < args.length; i++) {
    if (args[i] === '--max-inp' && args[i + 1]) budgetConfig.maxInpMs = Number(args[i + 1]);
    if (args[i] === '--max-reflows' && args[i + 1]) budgetConfig.maxReflows = Number(args[i + 1]);
    if (args[i] === '--max-p95' && args[i + 1]) budgetConfig.maxP95Ms = Number(args[i + 1]);
  }

  const result = evaluateBudgets(
    session.stats,
    session.reflows || [],
    session.loafs || [],
    budgetConfig
  );

  console.log(formatBudgetMarkdown(result));

  if (!result.passed) {
    console.error('\n[INPLens CI] FAILED: Performance budget violations detected.');
    process.exit(1);
  } else {
    console.log('\n[INPLens CI] SUCCESS: All performance budgets met.');
    process.exit(0);
  }
} catch (err) {
  console.error('[INPLens CI] Failed to evaluate session:', err.message);
  process.exit(1);
}
