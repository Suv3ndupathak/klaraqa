import { BrowserContext, chromium, Page } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import * as dns from 'dns';
import * as net from 'net';
import {
  AccessibilityViolation,
  BrokenImage,
  BrokenLink,
  EPrivacyChecks,
  ImpactLevel,
  NetworkFailure,
  PageCrawlSummary,
  PreConsentCookie,
  PreConsentTracker,
  RegionCode,
  RegionProfile,
  ScanOptions,
  ScanResult,
  SecurityHeaderChecks,
  SeoAndMetaChecks,
} from './types';

export const REGION_PROFILES: Record<RegionCode, RegionProfile> = {
  EU: {
    code: 'EU',
    name: 'European Union (EU)',
    accessibilityStandard: 'EAA / EN 301 549 (WCAG 2.1 Level AA)',
    axeTags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    privacyStandard: 'ePrivacy Directive (2002/58/EC) & GDPR',
    securityStandard: 'CRA / NIS2 / GDPR Art. 32 Baseline',
    manualPrivacyLabel: 'GDPR & ePrivacy (Consent / Legal Pages / DPIA)',
  },
  DE: {
    code: 'DE',
    name: 'Germany (DE)',
    accessibilityStandard: 'BFSG / BITV 2.0 / EN 301 549 (WCAG 2.1 Level AA)',
    axeTags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    privacyStandard: 'DSGVO (GDPR) & TDDDG (§ 25 Cookie Consent)',
    securityStandard: 'BSI / CRA / DSGVO Art. 32 Baseline',
    manualPrivacyLabel: 'DSGVO, TDDDG & Impressum (German Legal Notice)',
  },
  FR: {
    code: 'FR',
    name: 'France (FR)',
    accessibilityStandard: 'RGAA 4.1 / EAA / EN 301 549 (WCAG 2.1 Level AA)',
    axeTags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    privacyStandard: 'RGPD (GDPR) & CNIL Cookie Guidelines',
    securityStandard: 'ANSSI / CRA / RGPD Art. 32 Baseline',
    manualPrivacyLabel: 'RGPD, CNIL Consent & Mentions Légales',
  },
  UK: {
    code: 'UK',
    name: 'United Kingdom (UK)',
    accessibilityStandard: 'UK Equality Act 2010 / PSBAR (WCAG 2.2 Level AA)',
    axeTags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
    privacyStandard: 'UK GDPR & PECR (Pre-Consent Cookies & Trackers)',
    securityStandard: 'UK GDPR Art. 32 / NCSC Cyber Essentials Baseline',
    manualPrivacyLabel: 'UK GDPR & PECR (ICO Consent / Privacy Notice)',
  },
  US: {
    code: 'US',
    name: 'United States (US)',
    accessibilityStandard: 'ADA Title III & Section 508 (WCAG 2.1 Level AA)',
    axeTags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    privacyStandard: 'CCPA / CPRA (Third-Party Trackers & Opt-Out)',
    securityStandard: 'FTC Safeguards / OWASP Security Headers Baseline',
    manualPrivacyLabel: 'CCPA / CPRA (Do Not Sell / Privacy Policy Review)',
  },
  AU: {
    code: 'AU',
    name: 'Australia (AU)',
    accessibilityStandard: 'Disability Discrimination Act 1992 (WCAG 2.1 Level AA)',
    axeTags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    privacyStandard: 'Privacy Act 1988 & Australian Privacy Principles (APPs)',
    securityStandard: 'ACSC Essential Eight / OWASP Security Headers Baseline',
    manualPrivacyLabel: 'Australian Privacy Principles (APP 1 / APP 5 Notice)',
  },
  CA: {
    code: 'CA',
    name: 'Canada (CA)',
    accessibilityStandard: 'AODA & Accessible Canada Act (WCAG 2.1 Level AA)',
    axeTags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    privacyStandard: 'PIPEDA & Quebec Law 25 (Consent & Trackers)',
    securityStandard: 'CCCS / OWASP Security Headers Baseline',
    manualPrivacyLabel: 'PIPEDA / Quebec Law 25 Privacy & Consent Review',
  },
  JP: {
    code: 'JP',
    name: 'Japan (JP)',
    accessibilityStandard: 'JIS X 8341-3 (WCAG 2.1 Level AA)',
    axeTags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    privacyStandard: 'APPI (Act on the Protection of Personal Information)',
    securityStandard: 'NISC / OWASP Security Headers Baseline',
    manualPrivacyLabel: 'APPI Personal Information & Cookie Disclosure Review',
  },
  SG: {
    code: 'SG',
    name: 'Singapore (SG)',
    accessibilityStandard: 'DSS / WCAG 2.1 Level AA',
    axeTags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    privacyStandard: 'PDPA (Personal Data Protection Act)',
    securityStandard: 'CSA Cyber Essentials / OWASP Security Headers Baseline',
    manualPrivacyLabel: 'PDPA Consent & Data Protection Notice Review',
  },
};

const TRACKER_PATTERNS: { pattern: RegExp; category: PreConsentTracker['category'] }[] = [
  { pattern: /google-analytics\.com|googletagmanager\.com|doubleclick\.net|googlesyndication\.com/i, category: 'Analytics / Ads' },
  { pattern: /hotjar\.com|clarity\.ms|segment\.io|mixpanel\.com|amplitude\.com|plausible\.io/i, category: 'Analytics / Ads' },
  { pattern: /connect\.facebook\.net|facebook\.com\/tr|snap\.licdn\.com|analytics\.tiktok\.com/i, category: 'Social / Pixel' },
  { pattern: /fonts\.googleapis\.com|fonts\.gstatic\.com|use\.typekit\.net/i, category: 'External Font CDN' },
];

function getRootDomain(hostname: string): string {
  const parts = hostname.toLowerCase().split('.');
  return parts.length >= 2 ? parts.slice(-2).join('.') : hostname.toLowerCase();
}

const EU_TLDS = new Set([
  'eu', 'de', 'fr', 'nl', 'es', 'it', 'se', 'pl', 'ie', 'be', 'at', 'dk', 'fi', 'pt',
  'cz', 'gr', 'hu', 'ro', 'sk', 'bg', 'hr', 'lt', 'lv', 'ee', 'si', 'lu', 'cy', 'mt',
]);

export function detectDomainRegionMismatch(hostname: string, selected: RegionCode): string | undefined {
  const lower = hostname.toLowerCase();
  const tld = lower.split('.').pop() || '';
  let detected: RegionCode | null = null;

  if (lower.endsWith('.uk') || tld === 'uk') {
    detected = 'UK';
  } else if (tld === 'de') {
    detected = 'DE';
  } else if (tld === 'fr') {
    detected = 'FR';
  } else if (tld === 'au') {
    detected = 'AU';
  } else if (tld === 'ca') {
    detected = 'CA';
  } else if (tld === 'jp') {
    detected = 'JP';
  } else if (tld === 'sg') {
    detected = 'SG';
  } else if (EU_TLDS.has(tld)) {
    detected = 'EU';
  } else if (tld === 'us' || (tld === 'gov' && !lower.endsWith('.gov.uk') && !lower.endsWith('.gov.au'))) {
    detected = 'US';
  }

  // Selecting EU for Germany/France (or DE/FR for .eu) is not a mismatch
  const euCompatible =
    (selected === 'EU' && (detected === 'DE' || detected === 'FR')) ||
    ((selected === 'DE' || selected === 'FR') && detected === 'EU');

  if (detected && detected !== selected && !euCompatible) {
    return `Domain "${hostname}" appears to be ${detected}-specific, while the selected compliance profile is ${selected}. Cross-border scans are valid when targeting ${selected} users, but verify the selected profile matches your target audience. Note: geo-targeted cookie banners may vary depending on visitor region.`;
  }
  return undefined;
}

async function checkBrokenLinks(
  links: { url: string; text: string }[]
): Promise<{ brokenLinks: BrokenLink[]; linksChecked: number }> {
  const uniqueMap = new Map<string, string>();
  for (const link of links) {
    if (!uniqueMap.has(link.url) && uniqueMap.size < 25) {
      uniqueMap.set(link.url, link.text);
    }
  }

  const entries = Array.from(uniqueMap.entries());
  const brokenLinks: BrokenLink[] = [];

  await Promise.all(
    entries.map(async ([url, text]) => {
      try {
        await assertSafePublicUrl(url);
      } catch {
        return; // skip internal/private links safely
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        let res = await fetch(url, { method: 'HEAD', redirect: 'manual', signal: controller.signal });
        if (res.status === 405 || res.status === 403) {
          res = await fetch(url, { method: 'GET', redirect: 'manual', signal: controller.signal });
        }
        if (res.status >= 400) {
          brokenLinks.push({ url, text, status: res.status });
        }
      } catch {
        brokenLinks.push({ url, text, status: 'TIMEOUT_OR_ERROR' });
      } finally {
        clearTimeout(timer);
      }
    })
  );

  return { brokenLinks, linksChecked: entries.length };
}

export function computeScore(params: {
  critical: number;
  serious: number;
  moderate: number;
  minor: number;
  consoleErrors: number;
  pageErrors: number;
  networkFailures: number;
  brokenImages: number;
  brokenLinks: number;
  preConsentTrackers: number;
  missingSecurityHeaders: number;
  isHttps: boolean;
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
  score -= params.brokenLinks * 4;
  score -= Math.min(params.preConsentTrackers * 5, 15);
  if (!params.isHttps) score -= 15;
  score -= Math.min(params.missingSecurityHeaders * 2, 10);

  if (!params.seoMeta.hasTitle) score -= 5;
  if (!params.seoMeta.hasMetaDescription) score -= 3;
  if (!params.seoMeta.hasHtmlLang) score -= 5;
  if (!params.seoMeta.hasViewportMeta) score -= 5;

  score = Math.max(0, Math.min(100, score));

  let status: 'PASS' | 'NEEDS_ATTENTION' | 'FAIL' = 'PASS';
  if (score < 60 || params.critical > 0 || params.pageErrors > 0) {
    status = 'FAIL';
  } else if (
    score < 85 ||
    params.serious > 0 ||
    params.networkFailures > 0 ||
    params.brokenLinks > 0 ||
    params.preConsentTrackers > 0
  ) {
    status = 'NEEDS_ATTENTION';
  }

  return { score, status };
}

function isPrivateOrBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10) return true; // 10.0.0.0/8
    if (parts[0] === 127) return true; // 127.0.0.0/8 loopback
    if (parts[0] === 0) return true; // 0.0.0.0/8
    if (parts[0] === 169 && parts[1] === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true; // 172.16.0.0/12
    if (parts[0] === 192 && parts[1] === 168) return true; // 192.168.0.0/16
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) return true;
    if (lower.startsWith('::ffff:')) return isPrivateOrBlockedIp(lower.slice(7));
    return false;
  }
  return true;
}

export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Blocked URL protocol: only http:// and https:// are allowed.');
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Blocked target host: local/internal hostnames are not permitted.');
  }
  if (net.isIP(host)) {
    if (isPrivateOrBlockedIp(host)) {
      throw new Error('Blocked target IP: private, loopback, or metadata IPs are not permitted.');
    }
    return parsed;
  }
  const records = await dns.promises.lookup(host, { all: true });
  for (const rec of records) {
    if (isPrivateOrBlockedIp(rec.address)) {
      throw new Error('Blocked target host: resolves to a private, loopback, or metadata IP.');
    }
  }
  return parsed;
}

async function attachSsrfRouteGuard(context: BrowserContext): Promise<void> {
  await context.route('**/*', (route) => {
    const reqUrl = route.request().url();
    if (reqUrl.startsWith('data:') || reqUrl.startsWith('blob:') || reqUrl.startsWith('about:')) {
      return route.continue();
    }
    try {
      const parsed = new URL(reqUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return route.abort('blockedbyclient');
      }
      const host = parsed.hostname.toLowerCase();
      if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
        return route.abort('blockedbyclient');
      }
      if (net.isIP(host) && isPrivateOrBlockedIp(host)) {
        return route.abort('blockedbyclient');
      }
    } catch {
      return route.abort('blockedbyclient');
    }
    return route.continue();
  });
}

async function navigateWithFallback(page: Page, url: string, timeoutMs: number) {
  try {
    return await page.goto(url, {
      waitUntil: 'networkidle',
      timeout: Math.min(timeoutMs, 15000),
    });
  } catch {
    const res = await page.goto(url, {
      waitUntil: 'domcontentloaded',
      timeout: timeoutMs,
    });
    await page.waitForTimeout(1500);
    return res;
  }
}

export async function runScan(options: ScanOptions): Promise<ScanResult> {
  const timeoutMs = options.timeoutMs ?? 30000;
  const regionCode: RegionCode =
    options.region && options.region in REGION_PROFILES ? options.region : 'EU';
  const region = REGION_PROFILES[regionCode];
  const parsedUrl = await assertSafePublicUrl(options.url);
  const clientName = options.clientName?.trim() || parsedUrl.hostname;
  const siteRootDomain = getRootDomain(parsedUrl.hostname);
  const regionMismatchWarning = detectDomainRegionMismatch(parsedUrl.hostname, regionCode);

  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const networkFailures: NetworkFailure[] = [];
  const trackerMap = new Map<string, PreConsentTracker>();

  const browser = await chromium.launch({ headless: true });

  try {
    // 1. Desktop context (1440x900) — fresh profile with zero prior consent
    const desktopContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    await attachSsrfRouteGuard(desktopContext);
    const page = await desktopContext.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    page.on('request', (req) => {
      const reqUrl = req.url();
      for (const { pattern, category } of TRACKER_PATTERNS) {
        if (pattern.test(reqUrl)) {
          try {
            const host = new URL(reqUrl).hostname;
            if (!trackerMap.has(host)) {
              trackerMap.set(host, { category, host, url: reqUrl });
            }
          } catch {
            // ignore malformed URL
          }
          break;
        }
      }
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
    const response = await navigateWithFallback(page, options.url, timeoutMs);
    const loadTimeMs = Date.now() - startTime;
    const finalUrl = page.url();
    const httpStatus = response ? response.status() : null;

    // 1b. Security Headers & HTTPS baseline (TC-SEC-002 — CRA / GDPR Art. 32)
    const headers = response ? response.headers() : {};
    const isHttps = finalUrl.startsWith('https://');
    const hasHsts = Boolean(headers['strict-transport-security']);
    const cspVal = headers['content-security-policy'] || '';
    const hasCsp = cspVal.length > 0;
    const hasXContentTypeOptions = Boolean(headers['x-content-type-options']);
    const hasClickjackingProtection =
      Boolean(headers['x-frame-options']) || /frame-ancestors/i.test(cspVal);
    const hasReferrerPolicy = Boolean(headers['referrer-policy']);

    const missingHeaders: string[] = [];
    if (!hasHsts) missingHeaders.push('Strict-Transport-Security (HSTS)');
    if (!hasCsp) missingHeaders.push('Content-Security-Policy (CSP)');
    if (!hasXContentTypeOptions) missingHeaders.push('X-Content-Type-Options');
    if (!hasClickjackingProtection) missingHeaders.push('X-Frame-Options / CSP frame-ancestors');
    if (!hasReferrerPolicy) missingHeaders.push('Referrer-Policy');

    const securityHeaders: SecurityHeaderChecks = {
      isHttps,
      hasHsts,
      hasCsp,
      hasXContentTypeOptions,
      hasClickjackingProtection,
      hasReferrerPolicy,
      missingHeaders,
    };

    // 2. ePrivacy check: cookies set BEFORE any user consent click
    const rawCookies = await desktopContext.cookies();
    const cookiesBeforeConsent: PreConsentCookie[] = rawCookies.map((c) => {
      const cleanDomain = c.domain.replace(/^\./, '');
      return {
        name: c.name,
        domain: cleanDomain,
        isThirdParty: getRootDomain(cleanDomain) !== siteRootDomain,
      };
    });

    const ePrivacy: EPrivacyChecks = {
      cookiesBeforeConsent,
      thirdPartyTrackers: Array.from(trackerMap.values()),
    };

    // 3. Run axe-core with regional WCAG tags (e.g., WCAG 2.2 AA for UK, WCAG 2.1 AA for EU/US)
    const axeResults = await new AxeBuilder({ page })
      .withTags(region.axeTags)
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

    // 4. Broken images, hyperlinks & SEO/Meta checks
    const brokenImages: BrokenImage[] = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return imgs
        .filter((img) => {
          const hasSrc = Boolean(img.currentSrc || img.getAttribute('src'));
          if (!hasSrc) return true;
          // Skip below-the-fold lazy images that the browser has not requested yet
          if (img.loading === 'lazy' && !img.complete) return false;
          return img.complete && img.naturalWidth === 0;
        })
        .map((img) => ({
          src: img.currentSrc || img.getAttribute('src') || '(empty src)',
          alt: img.getAttribute('alt') || '',
        }));
    });

    const pageLinks: { url: string; text: string }[] = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('a[href]'))
        .map((a) => ({
          url: (a as HTMLAnchorElement).href,
          text: (a.textContent || '').trim().slice(0, 60) || '(no text)',
        }))
        .filter((l) => /^https?:\/\//i.test(l.url));
    });

    const { brokenLinks, linksChecked } = await checkBrokenLinks(pageLinks);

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

    // 5. Desktop screenshot
    const desktopBuffer = await page.screenshot({ fullPage: false, type: 'png' });
    const desktopBase64 = desktopBuffer.toString('base64');

    // 5b. Optional multi-page crawl (up to maxPages, capped at 5)
    const maxPages = Math.max(1, Math.min(options.maxPages ?? 1, 5));
    const pagesScanned: PageCrawlSummary[] = [
      {
        url: finalUrl,
        httpStatus,
        violationCount: violations.length,
        consoleErrors: consoleErrors.length,
        networkFailures: networkFailures.length,
      },
    ];

    if (maxPages > 1) {
      const origin = new URL(finalUrl).origin;
      const candidateUrls = Array.from(
        new Set(
          pageLinks
            .map((l) => l.url.split('#')[0])
            .filter(
              (u) =>
                u.startsWith(origin) &&
                u !== finalUrl &&
                !/\.(pdf|zip|png|jpe?g|gif|svg|webp|mp4)$/i.test(u)
            )
        )
      ).slice(0, maxPages - 1);

      for (const subUrl of candidateUrls) {
        let subConsoleErrs = 0;
        let subNetFails = 0;
        const subPage = await desktopContext.newPage();
        subPage.on('console', (msg) => {
          if (msg.type() === 'error') {
            subConsoleErrs += 1;
            consoleErrors.push(`[${subUrl}] ${msg.text()}`);
          }
        });
        subPage.on('pageerror', (err) => {
          subConsoleErrs += 1;
          pageErrors.push(`[${subUrl}] ${err.message}`);
        });
        subPage.on('response', (res) => {
          if (res.status() >= 400) {
            subNetFails += 1;
            networkFailures.push({
              url: res.url(),
              status: res.status(),
              method: res.request().method(),
              resourceType: res.request().resourceType(),
            });
          }
        });

        try {
          const subRes = await navigateWithFallback(subPage, subUrl, timeoutMs);
          const subAxe = await new AxeBuilder({ page: subPage })
            .withTags(region.axeTags)
            .analyze();

          pagesScanned.push({
            url: subUrl,
            httpStatus: subRes ? subRes.status() : null,
            violationCount: subAxe.violations.length,
            consoleErrors: subConsoleErrs,
            networkFailures: subNetFails,
          });
        } catch {
          pagesScanned.push({
            url: subUrl,
            httpStatus: null,
            violationCount: 0,
            consoleErrors: subConsoleErrs,
            networkFailures: subNetFails + 1,
          });
        } finally {
          await subPage.close();
        }
      }
    }

    await desktopContext.close();

    // 6. Mobile context (390x844)
    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    await attachSsrfRouteGuard(mobileContext);
    const mobilePage = await mobileContext.newPage();
    await navigateWithFallback(mobilePage, finalUrl, timeoutMs);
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
      brokenLinks: brokenLinks.length,
      preConsentTrackers: ePrivacy.thirdPartyTrackers.length,
      missingSecurityHeaders: securityHeaders.missingHeaders.length,
      isHttps: securityHeaders.isHttps,
      seoMeta,
    });

    return {
      url: options.url,
      finalUrl,
      clientName,
      region,
      regionMismatchWarning,
      scannedAt: new Date().toISOString(),
      loadTimeMs,
      httpStatus,
      score,
      status,
      accessibility: {
        standard: region.accessibilityStandard,
        violationCount: violations.length,
        byImpact,
        violations,
      },
      consoleErrors,
      pageErrors,
      networkFailures,
      brokenImages,
      brokenLinks,
      linksChecked,
      ePrivacy,
      securityHeaders,
      seoMeta,
      pagesScanned,
      screenshots: {
        desktopBase64,
        mobileBase64,
      },
    };
  } finally {
    await browser.close();
  }
}
