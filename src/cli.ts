#!/usr/bin/env node
import { Command } from 'commander';
import * as fs from 'fs';
import * as path from 'path';
import { REGION_PROFILES, runScan } from './scanner';
import { generateHtmlReport } from './report';
import { RegionCode } from './types';

const program = new Command();

program
  .name('klaraqa')
  .description('Automated QA & EU Accessibility (EAA / WCAG 2.1 AA) pre-launch scanner')
  .version('0.1.0');

program
  .command('scan <url>')
  .description('Scan a URL and generate a QA & EAA Compliance Sign-Off Report')
  .option('-o, --out <path>', 'Output HTML report file path', 'reports/klaraqa-report.html')
  .option('-c, --client <name>', 'Client or project name shown on the report')
  .option('-r, --region <code>', 'Target compliance region (EU, DE, FR, UK, US, AU, CA, JP, SG)', 'EU')
  .option('--json', 'Also save raw JSON results alongside the HTML report', false)
  .option('-p, --max-pages <n>', 'Maximum internal pages to crawl (1-5)', '1')
  .option('--fail-on <blocker|major|never>', 'CI exit code failure threshold', 'blocker')
  .option('-t, --timeout <ms>', 'Navigation timeout in milliseconds', '30000')
  .action(async (url: string, opts: { out: string; client?: string; region: string; json: boolean; maxPages: string; failOn: string; timeout: string }) => {
    try {
      const normalizedUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;
      const regionUpper = opts.region.toUpperCase() as RegionCode;
      const region: RegionCode = regionUpper in REGION_PROFILES ? regionUpper : 'EU';
      console.log(`\n[KlaraQA] Scanning ${normalizedUrl} (Region: ${region})...`);

      const result = await runScan({
        url: normalizedUrl,
        clientName: opts.client,
        region,
        maxPages: Number(opts.maxPages) || 1,
        timeoutMs: Number(opts.timeout) || 30000,
      });

      const outPath = path.resolve(opts.out);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, generateHtmlReport(result), 'utf-8');

      if (opts.json) {
        const jsonPath = outPath.replace(/\.html?$/i, '.json');
        const { screenshots, ...withoutScreenshots } = result;
        fs.writeFileSync(jsonPath, JSON.stringify(withoutScreenshots, null, 2), 'utf-8');
        console.log(`[KlaraQA] JSON report saved: ${jsonPath}`);
      }

      console.log(`\n[KlaraQA] Score: ${result.score}/100 (${result.status})`);
      console.log(`  - EAA/WCAG Violations: ${result.accessibility.violationCount} (Critical: ${result.accessibility.byImpact.critical}, Serious: ${result.accessibility.byImpact.serious})`);
      console.log(`  - Console/JS Errors:   ${result.consoleErrors.length + result.pageErrors.length}`);
      console.log(`  - Network Failures:    ${result.networkFailures.length}`);
      console.log(`  - Broken Images:       ${result.brokenImages.length}`);
      console.log(`\n[KlaraQA] HTML Sign-Off Report saved: ${outPath}\n`);

      const failOn = opts.failOn.toLowerCase();
      if (failOn === 'blocker' && result.status === 'FAIL') {
        process.exitCode = 1;
      } else if (failOn === 'major' && (result.status === 'FAIL' || result.status === 'NEEDS_ATTENTION')) {
        process.exitCode = 1;
      }
    } catch (err) {
      console.error('[KlaraQA] Scan failed:', err instanceof Error ? err.message : err);
      process.exitCode = 1;
    }
  });

program.parse(process.argv);
