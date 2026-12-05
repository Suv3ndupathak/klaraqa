import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import {
  AccessibilityViolation,
  BrokenImage,
  ImpactLevel,
  NetworkFailure,
  ScanOptions,
  ScanResult,
  SeoAndMetaChecks,
} from './types';

function computeScore(params: {
  critical: number;
  serious: number;
  moderate: number;
  minor: number;
  consoleErrors: number;
  pageErrors: number;
  networkFailures: number;
  brokenImages: number;
  seoMeta: SeoAndMetaChecks;
}): { score: number; status: 'PASS' | 'NEEDS_ATTENTION' | 'FAIL' } {
  let score = 100;

  score -= params.critical * 15;
  score -= params.serious * 8;
  score -= params.moderate * 3;
  score -= params.minor * 1;
  score -= params.pageErrors * 10;
  score -= params.consoleErrors * 4;
  score -= params.networkFailures * 5;
  score -= params.brokenImages * 4;

  if (!params.seoMeta.hasTitle) score -= 5;
  if (!params.seoMeta.hasMetaDescription) score -= 3;
  if (!params.seoMeta.hasHtmlLang) score -= 5;
  if (!params.seoMeta.hasViewportMeta) score -= 5;

  score = Math.max(0, Math.min(100, score));

  let status: 'PASS' | 'NEEDS_ATTENTION' | 'FAIL' = 'PASS';
  if (score < 60 || params.critical > 0 || params.pageErrors > 0) {
    status = 'FAIL';
  } else if (score < 85 || params.serious > 0 || params.networkFailures > 0) {
    status = 'NEEDS_ATTENTION';
  }

  return { score, status };
}

export async function runScan(options: ScanOptions): Promise<ScanResult> {
  const timeoutMs = options.timeoutMs ?? 30000;
  const parsedUrl = new URL(options.url);
  const clientName = options.clientName?.trim() || parsedUrl.hostname;

  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const networkFailures: NetworkFailure[] = [];

  const browser = await chromium.launch({ headless: true });

  try {
    // 1. Desktop context (1440x900)
    const desktopContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await desktopContext.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    page.on('response', (res) => {
      if (res.status() >= 400) {
        networkFailures.push({
          url: res.url(),
          status: res.status(),
          method: res.request().method(),
          resourceType: res.request().resourceType(),
        });
      }
    });

    const startTime = Date.now();
    const response = await page.goto(options.url, {
      waitUntil: 'networkidle',
      timeout: timeoutMs,
    });
    const loadTimeMs = Date.now() - startTime;
    const finalUrl = page.url();
    const httpStatus = response ? response.status() : null;

    // 2. Run axe-core for EU Accessibility Act (EN 301 549 / WCAG 2.1 AA)
    const axeResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const byImpact = { critical: 0, serious: 0, moderate: 0, minor: 0 };
    const violations: AccessibilityViolation[] = axeResults.violations.map((v) => {
      const impact = (v.impact ?? 'unknown') as ImpactLevel;
      if (impact === 'critical' || impact === 'serious' || impact === 'moderate' || impact === 'minor') {
        byImpact[impact] += 1;
      }
      return {
        id: v.id,
        impact,
        description: v.description,
        help: v.help,
        helpUrl: v.helpUrl,
        tags: v.tags,
        nodes: v.nodes.slice(0, 5).map((n) => ({
          target: n.target.map(String),
          html: n.html,
          failureSummary: n.failureSummary,
        })),
      };
    });

    // 3. Broken images & SEO/Meta checks
    const brokenImages: BrokenImage[] = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => ({
          src: img.currentSrc || img.getAttribute('src') || '(empty src)',
          alt: img.getAttribute('alt') || '',
        }));
    });

    const seoMeta: SeoAndMetaChecks = await page.evaluate(() => {
      const title = document.title?.trim() || '';
      const metaDescEl = document.querySelector('meta[name="description"]');
      const metaDescription = metaDescEl?.getAttribute('content')?.trim() || '';
      const htmlLang = document.documentElement.getAttribute('lang')?.trim() || '';
      const hasViewportMeta = Boolean(document.querySelector('meta[name="viewport"]'));
      return {
        title,
        hasTitle: title.length > 0,
        metaDescription,
        hasMetaDescription: metaDescription.length > 0,
        htmlLang,
        hasHtmlLang: htmlLang.length > 0,
        hasViewportMeta,
      };
    });

    // 4. Desktop screenshot
    const desktopBuffer = await page.screenshot({ fullPage: false, type: 'png' });
    const desktopBase64 = desktopBuffer.toString('base64');
    await desktopContext.close();

    // 5. Mobile context (390x844 — iPhone 14 viewport)
    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const mobilePage = await mobileContext.newPage();
    await mobilePage.goto(finalUrl, { waitUntil: 'networkidle', timeout: timeoutMs });
    const mobileBuffer = await mobilePage.screenshot({ fullPage: false, type: 'png' });
    const mobileBase64 = mobileBuffer.toString('base64');
    await mobileContext.close();

    const { score, status } = computeScore({
      critical: byImpact.critical,
      serious: byImpact.serious,
      moderate: byImpact.moderate,
      minor: byImpact.minor,
      consoleErrors: consoleErrors.length,
      pageErrors: pageErrors.length,
      networkFailures: networkFailures.length,
      brokenImages: brokenImages.length,
      seoMeta,
    });

    return {
      url: options.url,
      finalUrl,
      clientName,
      scannedAt: new Date().toISOString(),
      loadTimeMs,
      httpStatus,
      score,
      status,
      accessibility: {
        standard: 'EAA / EN 301 549 (WCAG 2.1 Level AA)',
        violationCount: violations.length,
        byImpact,
        violations,
      },
      consoleErrors,
      pageErrors,
      networkFailures,
      brokenImages,
      seoMeta,
      screenshots: {
        desktopBase64,
        mobileBase64,
      },
    };
  } finally {
    await browser.close();
  }
}
