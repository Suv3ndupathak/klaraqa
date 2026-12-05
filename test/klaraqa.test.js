const test = require('node:test');
const assert = require('node:assert/strict');
const {
  assertSafePublicUrl,
  computeScore,
  detectDomainRegionMismatch,
  REGION_PROFILES,
} = require('../dist/scanner');
const { generateHtmlReport } = require('../dist/report');

test('SSRF protection blocks localhost, loopback, private LAN, metadata, and file://', async () => {
  const blocked = [
    'http://localhost:3000',
    'http://127.0.0.1/admin',
    'http://169.254.169.254/latest/meta-data/',
    'http://192.168.1.1/',
    'http://10.0.0.1/',
    'file:///etc/passwd',
  ];
  for (const url of blocked) {
    await assert.rejects(() => assertSafePublicUrl(url), /Blocked|Invalid/);
  }
});

test('computeScore enforces PASS, NEEDS_ATTENTION, and FAIL sign-off gates', () => {
  const cleanMeta = {
    title: 'Demo',
    hasTitle: true,
    metaDescription: 'Desc',
    hasMetaDescription: true,
    htmlLang: 'en',
    hasHtmlLang: true,
    hasViewportMeta: true,
  };

  const pass = computeScore({
    critical: 0, serious: 0, moderate: 0, minor: 0,
    consoleErrors: 0, pageErrors: 0, networkFailures: 0,
    brokenImages: 0, brokenLinks: 0, preConsentTrackers: 0,
    missingSecurityHeaders: 0, isHttps: true, seoMeta: cleanMeta,
  });
  assert.equal(pass.score, 100);
  assert.equal(pass.status, 'PASS');

  const warn = computeScore({
    critical: 0, serious: 1, moderate: 0, minor: 0,
    consoleErrors: 0, pageErrors: 0, networkFailures: 0,
    brokenImages: 0, brokenLinks: 0, preConsentTrackers: 0,
    missingSecurityHeaders: 0, isHttps: true, seoMeta: cleanMeta,
  });
  assert.equal(warn.status, 'NEEDS_ATTENTION');

  const fail = computeScore({
    critical: 1, serious: 0, moderate: 0, minor: 0,
    consoleErrors: 0, pageErrors: 0, networkFailures: 0,
    brokenImages: 0, brokenLinks: 0, preConsentTrackers: 0,
    missingSecurityHeaders: 0, isHttps: true, seoMeta: cleanMeta,
  });
  assert.equal(fail.status, 'FAIL');
});

test('detectDomainRegionMismatch handles EU compatibility and cross-region warnings', () => {
  assert.equal(detectDomainRegionMismatch('shop.de', 'EU'), undefined);
  assert.equal(detectDomainRegionMismatch('site.fr', 'EU'), undefined);
  assert.match(detectDomainRegionMismatch('www.gov.uk', 'US') || '', /UK-specific/);
  assert.match(detectDomainRegionMismatch('example.com.au', 'EU') || '', /AU-specific/);
});

test('generateHtmlReport escapes untrusted XSS payloads', () => {
  const html = generateHtmlReport({
    url: 'https://example.com',
    finalUrl: 'https://example.com',
    clientName: '<script>alert("xss")</script>',
    region: REGION_PROFILES.EU,
    scannedAt: '2026-12-05T00:00:00Z',
    loadTimeMs: 500,
    httpStatus: 200,
    score: 100,
    status: 'PASS',
    accessibility: {
      standard: REGION_PROFILES.EU.accessibilityStandard,
      violationCount: 0,
      byImpact: { critical: 0, serious: 0, moderate: 0, minor: 0 },
      violations: [],
    },
    consoleErrors: [],
    pageErrors: [],
    networkFailures: [],
    brokenImages: [],
    brokenLinks: [],
    linksChecked: 0,
    ePrivacy: { cookiesBeforeConsent: [], thirdPartyTrackers: [] },
    securityHeaders: {
      isHttps: true, hasHsts: true, hasCsp: true,
      hasXContentTypeOptions: true, hasClickjackingProtection: true,
      hasReferrerPolicy: true, missingHeaders: [],
    },
    seoMeta: {
      title: 'Safe', hasTitle: true, metaDescription: 'Safe', hasMetaDescription: true,
      htmlLang: 'en', hasHtmlLang: true, hasViewportMeta: true,
    },
    pagesScanned: [],
    screenshots: { desktopBase64: '', mobileBase64: '' },
  });

  assert.ok(!html.includes('<script>alert("xss")</script>'));
  assert.ok(html.includes('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'));
});
