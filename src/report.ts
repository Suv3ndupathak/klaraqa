import { ImpactLevel, ScanResult } from './types';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function mapImpactToSeverity(impact: ImpactLevel): 'BLOCKER' | 'MAJOR' | 'MINOR' {
  if (impact === 'critical') return 'BLOCKER';
  if (impact === 'serious') return 'MAJOR';
  return 'MINOR';
}

function padId(num: number): string {
  return String(num).padStart(3, '0');
}

export function generateHtmlReport(result: ScanResult): string {
  const runtimeErrors = [...result.pageErrors.map((e) => `[Uncaught] ${e}`), ...result.consoleErrors];

  const statusColor =
    result.status === 'PASS'
      ? '#16a34a'
      : result.status === 'NEEDS_ATTENTION'
        ? '#d97706'
        : '#dc2626';

  const statusLabel =
    result.status === 'PASS'
      ? 'READY FOR HUMAN SIGN-OFF'
      : result.status === 'NEEDS_ATTENTION'
        ? 'NEEDS ATTENTION'
        : 'BLOCKED — ACTION REQUIRED';

  const disposition =
    result.status === 'FAIL' ? 'BLOCKED' : 'NEEDS HUMAN REVIEW';

  const violationsHtml =
    result.accessibility.violations.length === 0
      ? `<div class="empty-pass">No automated WCAG 2.1 AA / EAA violations detected on this page. (Manual &amp; assistive-tech review still required for full legal sign-off.)</div>`
      : result.accessibility.violations
          .map((v, idx) => {
            const findingId = `FND-A11Y-${padId(idx + 1)}`;
            const severity = mapImpactToSeverity(v.impact);
            return `
          <div class="violation-card impact-${v.impact}">
            <div class="violation-header">
              <code class="finding-id">${findingId}</code>
              <span class="badge badge-${v.impact}">${severity} (${v.impact.toUpperCase()})</span>
              <strong>${escapeHtml(v.help)}</strong>
              <code class="rule-id">${escapeHtml(v.id)}</code>
            </div>
            <p class="violation-desc">${escapeHtml(v.description)}</p>
            <div class="violation-meta">
              <span><strong>Regulation:</strong> ${escapeHtml(result.region.accessibilityStandard)}</span> &bull;
              <span><strong>Owner:</strong> Frontend / QA</span>
            </div>
            <div class="violation-nodes">
              ${v.nodes
                .map(
                  (n) => `
                <div class="node-item">
                  <div class="node-target">Selector: <code>${escapeHtml(n.target.join(' > '))}</code></div>
                  <pre class="node-html">${escapeHtml(n.html)}</pre>
                </div>`
                )
                .join('')}
            </div>
            <a class="fix-link" href="${escapeHtml(v.helpUrl)}" target="_blank" rel="noopener">Remediation guide &rarr;</a>
          </div>`;
          })
          .join('');

  const networkHtml =
    result.networkFailures.length === 0
      ? `<div class="empty-pass">All network requests succeeded (no 4xx/5xx errors).</div>`
      : `<table class="data-table">
          <thead><tr><th>Finding ID</th><th>Status</th><th>Method</th><th>Type</th><th>URL</th></tr></thead>
          <tbody>
            ${result.networkFailures
              .map(
                (nf, idx) =>
                  `<tr><td><code>FND-NET-${padId(idx + 1)}</code></td><td><span class="badge badge-critical">${nf.status}</span></td><td>${escapeHtml(nf.method)}</td><td>${escapeHtml(nf.resourceType)}</td><td class="break-all">${escapeHtml(nf.url)}</td></tr>`
              )
              .join('')}
          </tbody>
        </table>`;

  const runtimeHtml =
    runtimeErrors.length === 0
      ? `<div class="empty-pass">No JavaScript console errors or uncaught exceptions.</div>`
      : `<ul class="error-list">${runtimeErrors
          .map((e, idx) => `<li><code>FND-RUN-${padId(idx + 1)}</code> &mdash; <code>${escapeHtml(e)}</code></li>`)
          .join('')}</ul>`;

  const brokenLinksHtml =
    result.brokenLinks.length === 0
      ? `<div class="empty-pass">All ${result.linksChecked} checked hyperlink(s) responded cleanly (no dead 4xx/5xx links).</div>`
      : `<table class="data-table">
          <thead><tr><th>Finding ID</th><th>Status</th><th>Link Text</th><th>URL</th></tr></thead>
          <tbody>
            ${result.brokenLinks
              .map(
                (bl, idx) =>
                  `<tr><td><code>FND-LNK-${padId(idx + 1)}</code></td><td><span class="badge badge-critical">${bl.status}</span></td><td>${escapeHtml(bl.text)}</td><td class="break-all">${escapeHtml(bl.url)}</td></tr>`
              )
              .join('')}
          </tbody>
        </table>`;

  const ePrivacyHtml =
    result.ePrivacy.thirdPartyTrackers.length === 0 && result.ePrivacy.cookiesBeforeConsent.length === 0
      ? `<div class="empty-pass">No cookies or known third-party trackers/CDN fonts fired prior to user consent.</div>`
      : `
        ${
          result.ePrivacy.thirdPartyTrackers.length > 0
            ? `<table class="data-table" style="margin-bottom: 14px;">
                <thead><tr><th>Finding ID</th><th>Category</th><th>Host</th><th>Sample Request URL</th></tr></thead>
                <tbody>
                  ${result.ePrivacy.thirdPartyTrackers
                    .map(
                      (t, idx) =>
                        `<tr><td><code>FND-EPRV-${padId(idx + 1)}</code></td><td><span class="badge badge-serious">${escapeHtml(t.category)}</span></td><td>${escapeHtml(t.host)}</td><td class="break-all">${escapeHtml(t.url)}</td></tr>`
                    )
                    .join('')}
                </tbody>
              </table>`
            : `<div class="empty-pass" style="margin-bottom: 12px;">No known third-party analytics/ad trackers or external font CDNs detected before consent.</div>`
        }
        ${
          result.ePrivacy.cookiesBeforeConsent.length > 0
            ? `<table class="data-table">
                <thead><tr><th>Cookie Name (Set Before Consent)</th><th>Domain</th><th>Party</th></tr></thead>
                <tbody>
                  ${result.ePrivacy.cookiesBeforeConsent
                    .map(
                      (c) =>
                        `<tr><td><code>${escapeHtml(c.name)}</code></td><td>${escapeHtml(c.domain)}</td><td><span class="badge ${c.isThirdParty ? 'badge-critical' : 'badge-moderate'}">${c.isThirdParty ? 'THIRD-PARTY' : 'FIRST-PARTY (VERIFY ESSENTIAL)'}</span></td></tr>`
                    )
                    .join('')}
                </tbody>
              </table>`
            : ''
        }`;

  const secHeaders = result.securityHeaders;
  const secHeaderRows = [
    { label: 'HTTPS / TLS Transport', ok: secHeaders.isHttps },
    { label: 'Strict-Transport-Security (HSTS)', ok: secHeaders.hasHsts },
    { label: 'Content-Security-Policy (CSP)', ok: secHeaders.hasCsp },
    { label: 'X-Content-Type-Options', ok: secHeaders.hasXContentTypeOptions },
    { label: 'Clickjacking Protection (X-Frame-Options / CSP frame-ancestors)', ok: secHeaders.hasClickjackingProtection },
    { label: 'Referrer-Policy', ok: secHeaders.hasReferrerPolicy },
  ];
  const securityHeadersHtml = `<table class="data-table">
    <thead><tr><th>Security Control (${escapeHtml(result.region.securityStandard)})</th><th>Status</th></tr></thead>
    <tbody>
      ${secHeaderRows
        .map(
          (r) =>
            `<tr><td>${escapeHtml(r.label)}</td><td><span class="badge ${r.ok ? 'badge-pass' : 'badge-serious'}">${r.ok ? 'PRESENT' : 'MISSING'}</span></td></tr>`
        )
        .join('')}
    </tbody>
  </table>`;

  const metaAllPass =
    result.seoMeta.hasTitle &&
    result.seoMeta.hasMetaDescription &&
    result.seoMeta.hasHtmlLang &&
    result.seoMeta.hasViewportMeta;

  const traceabilityRows = [
    {
      req: 'REQ-A11Y-001',
      tc: 'TC-A11Y-001',
      standard: result.region.accessibilityStandard,
      status: result.accessibility.violationCount === 0 ? 'PASS' : 'FAIL',
      evidence: `${result.accessibility.violationCount} automated violation(s) (${result.accessibility.byImpact.critical} critical, ${result.accessibility.byImpact.serious} serious)`,
    },
    {
      req: 'REQ-SEC-001',
      tc: 'TC-QA-001',
      standard: `Runtime Stability (${result.region.code} Baseline)`,
      status: runtimeErrors.length === 0 ? 'PASS' : 'FAIL',
      evidence: `${result.pageErrors.length} uncaught exception(s), ${result.consoleErrors.length} console error(s)`,
    },
    {
      req: 'REQ-SEC-001',
      tc: 'TC-QA-002',
      standard: 'Network Integrity (HTTP 4xx/5xx)',
      status: result.networkFailures.length === 0 ? 'PASS' : 'FAIL',
      evidence: `${result.networkFailures.length} failed request(s)`,
    },
    {
      req: 'REQ-A11Y-002',
      tc: 'TC-QA-003',
      standard: 'Visual Asset Integrity',
      status: result.brokenImages.length === 0 ? 'PASS' : 'FAIL',
      evidence: `${result.brokenImages.length} broken image(s)`,
    },
    {
      req: 'REQ-SEC-001',
      tc: 'TC-QA-004',
      standard: 'Hyperlink Integrity',
      status: result.brokenLinks.length === 0 ? 'PASS' : 'FAIL',
      evidence: `${result.brokenLinks.length} broken link(s) out of ${result.linksChecked} checked`,
    },
    {
      req: 'REQ-EPRV-001',
      tc: 'TC-EPRV-001',
      standard: result.region.privacyStandard,
      status:
        result.ePrivacy.thirdPartyTrackers.length > 0
          ? 'FAIL'
          : result.ePrivacy.cookiesBeforeConsent.length > 0
            ? 'NEEDS HUMAN REVIEW'
            : 'PASS',
      evidence: `${result.ePrivacy.thirdPartyTrackers.length} pre-consent tracker/CDN host(s), ${result.ePrivacy.cookiesBeforeConsent.length} cookie(s) before consent`,
    },
    {
      req: 'REQ-A11Y-002',
      tc: 'TC-SEO-001',
      standard: 'Document Language & Mobile Viewport',
      status: metaAllPass ? 'PASS' : 'FAIL',
      evidence: `lang="${result.seoMeta.htmlLang || 'missing'}", viewport=${result.seoMeta.hasViewportMeta ? 'present' : 'missing'}`,
    },
    {
      req: 'REQ-SEC-001',
      tc: 'TC-SEC-002',
      standard: `${result.region.securityStandard} (HTTPS & Headers)`,
      status: !secHeaders.isHttps || secHeaders.missingHeaders.length > 0 ? 'FAIL' : 'PASS',
      evidence: `HTTPS=${secHeaders.isHttps ? 'yes' : 'no'}, ${secHeaders.missingHeaders.length} missing header(s)`,
    },
    {
      req: 'REQ-GDPR-001',
      tc: 'MANUAL-PRIVACY',
      standard: result.region.manualPrivacyLabel,
      status: 'NEEDS HUMAN REVIEW',
      evidence: 'Requires legal/human verification (never guessed by automation)',
    },
  ];

  const traceabilityHtml = `<table class="data-table">
    <thead>
      <tr><th>Requirement ID</th><th>Test Case ID</th><th>Regulation / Standard</th><th>Status</th><th>Evidence Summary</th></tr>
    </thead>
    <tbody>
      ${traceabilityRows
        .map((row) => {
          const badgeClass =
            row.status === 'PASS'
              ? 'badge-pass'
              : row.status === 'FAIL'
                ? 'badge-critical'
                : 'badge-moderate';
          return `<tr>
            <td><code>${row.req}</code></td>
            <td><code>${row.tc}</code></td>
            <td>${escapeHtml(row.standard)}</td>
            <td><span class="badge ${badgeClass}">${row.status}</span></td>
            <td>${escapeHtml(row.evidence)}</td>
          </tr>`;
        })
        .join('')}
    </tbody>
  </table>`;

  const multiPageHtml =
    result.pagesScanned.length > 1
      ? `<h2>Multi-Page Crawl Summary (${result.pagesScanned.length} Pages)</h2>
        <table class="data-table">
          <thead><tr><th>Page URL</th><th>HTTP</th><th>EAA/WCAG Violations</th><th>Console Errors</th><th>Network Failures</th></tr></thead>
          <tbody>
            ${result.pagesScanned
              .map(
                (p) =>
                  `<tr><td class="break-all">${escapeHtml(p.url)}</td><td>${p.httpStatus ?? 'ERR'}</td><td>${p.violationCount}</td><td>${p.consoleErrors}</td><td>${p.networkFailures}</td></tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KlaraQA Sign-Off Report — ${escapeHtml(result.clientName)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 32px 16px; line-height: 1.5; }
    .container { max-width: 1024px; margin: 0 auto; background: #ffffff; border-radius: 16px; box-shadow: 0 4px 24px rgba(15, 23, 42, 0.08); overflow: hidden; }
    .header { background: #0f172a; color: #f8fafc; padding: 32px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 20px; }
    .brand { font-size: 13px; text-transform: uppercase; letter-spacing: 0.12em; color: #94a3b8; margin-bottom: 6px; }
    .header h1 { margin: 0; font-size: 26px; }
    .header-meta { color: #cbd5e1; font-size: 14px; margin-top: 6px; }
    .score-box { text-align: center; background: rgba(255,255,255,0.08); padding: 16px 24px; border-radius: 12px; min-width: 190px; }
    .score-value { font-size: 40px; font-weight: 800; color: ${statusColor}; line-height: 1; }
    .score-status { margin-top: 8px; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; padding: 4px 10px; border-radius: 999px; background: ${statusColor}; color: #fff; display: inline-block; }
    .content { padding: 32px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-bottom: 32px; }
    .kpi-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; }
    .kpi-label { font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }
    .kpi-num { font-size: 26px; font-weight: 700; margin-top: 4px; }
    h2 { font-size: 18px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; margin: 32px 0 16px; }
    .empty-pass { background: #f0fdf4; border: 1px solid #bbf7d0; color: #166534; padding: 14px 16px; border-radius: 8px; font-size: 14px; }
    .advisory-banner { background: #fffbeb; border: 1px solid #fcd34d; border-left: 4px solid #d97706; color: #92400e; padding: 14px 16px; border-radius: 8px; font-size: 14px; margin-bottom: 24px; }
    .violation-card { border: 1px solid #e2e8f0; border-left: 4px solid #94a3b8; border-radius: 8px; padding: 16px; margin-bottom: 14px; background: #fff; }
    .violation-card.impact-critical { border-left-color: #dc2626; }
    .violation-card.impact-serious { border-left-color: #ea580c; }
    .violation-card.impact-moderate { border-left-color: #d97706; }
    .violation-card.impact-minor { border-left-color: #2563eb; }
    .violation-header { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .finding-id { font-size: 12px; font-weight: 700; color: #0f172a; background: #e2e8f0; padding: 2px 6px; border-radius: 4px; }
    .badge { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 4px; color: #fff; display: inline-block; }
    .badge-pass { background: #16a34a; }
    .badge-critical { background: #dc2626; }
    .badge-serious { background: #ea580c; }
    .badge-moderate { background: #d97706; }
    .badge-minor { background: #2563eb; }
    .badge-unknown { background: #64748b; }
    .rule-id { font-size: 12px; color: #64748b; background: #f1f5f9; padding: 2px 6px; border-radius: 4px; }
    .violation-desc { font-size: 14px; color: #475569; margin: 8px 0 6px; }
    .violation-meta { font-size: 12px; color: #64748b; margin-bottom: 12px; }
    .node-item { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px; margin-bottom: 8px; }
    .node-target { font-size: 12px; color: #334155; margin-bottom: 4px; }
    .node-html { margin: 0; font-size: 12px; overflow-x: auto; color: #0f172a; }
    .fix-link { font-size: 13px; color: #2563eb; text-decoration: none; font-weight: 600; }
    .data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .data-table th, .data-table td { border: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; vertical-align: top; }
    .data-table th { background: #f8fafc; }
    .break-all { word-break: break-all; }
    .error-list { background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 14px 14px 14px 32px; color: #991b1b; font-size: 13px; }
    .meta-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; font-size: 14px; }
    .meta-item { background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; border-radius: 8px; }
    .screenshots { display: grid; grid-template-columns: 2fr 1fr; gap: 20px; align-items: start; }
    .shot-box { border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; background: #f8fafc; }
    .shot-title { padding: 10px 14px; font-size: 13px; font-weight: 600; border-bottom: 1px solid #e2e8f0; }
    .shot-box img { width: 100%; display: block; }
    .signoff-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 20px; display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; font-size: 14px; }
    .signoff-field strong { display: block; font-size: 12px; text-transform: uppercase; color: #64748b; margin-bottom: 4px; }
    .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 32px; font-size: 13px; color: #64748b; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; }
    .footer a { color: #0f172a; font-weight: 600; text-decoration: none; }
    @media print { body { background: #fff; padding: 0; } .container { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <div class="brand">KlaraQA &bull; Pre-Launch QA &amp; ${escapeHtml(result.region.name)} Compliance Sign-Off</div>
        <h1>${escapeHtml(result.clientName)}</h1>
        <div class="header-meta">
          URL: ${escapeHtml(result.finalUrl)} &bull; HTTP ${result.httpStatus ?? 'N/A'} &bull; Load: ${result.loadTimeMs}ms &bull; Scanned: ${escapeHtml(result.scannedAt)}
        </div>
      </div>
      <div class="score-box">
        <div class="score-value">${result.score}/100</div>
        <div class="score-status">${statusLabel}</div>
      </div>
    </div>

    <div class="content">
      ${result.regionMismatchWarning ? `<div class="advisory-banner"><strong>Regional Advisory:</strong> ${escapeHtml(result.regionMismatchWarning)}</div>` : ''}
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">EAA / WCAG Violations</div>
          <div class="kpi-num">${result.accessibility.violationCount}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Blocker / Major</div>
          <div class="kpi-num">${result.accessibility.byImpact.critical + result.accessibility.byImpact.serious}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Console / JS Errors</div>
          <div class="kpi-num">${runtimeErrors.length}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Failed Requests (4xx/5xx)</div>
          <div class="kpi-num">${result.networkFailures.length}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Broken Images</div>
          <div class="kpi-num">${result.brokenImages.length}</div>
        </div>
      </div>

      <h2>1. Traceability Matrix (Requirement &rarr; Test &rarr; Result)</h2>
      ${traceabilityHtml}
      ${multiPageHtml}

      <h2>2. Accessibility Findings (${escapeHtml(result.region.accessibilityStandard)})</h2>
      ${violationsHtml}

      <h2>3. Runtime &amp; Console Errors</h2>
      ${runtimeHtml}

      <h2>4. Network Failures (4xx / 5xx)</h2>
      ${networkHtml}

      <h2>5. Broken Hyperlinks (${result.linksChecked} Checked)</h2>
      ${brokenLinksHtml}

      <h2>6. Privacy &amp; Pre-Consent Trackers (${escapeHtml(result.region.privacyStandard)})</h2>
      ${ePrivacyHtml}

      <h2>7. Security Headers &amp; TLS Baseline (${escapeHtml(result.region.securityStandard)})</h2>
      ${securityHeadersHtml}

      <h2>8. Launch Essentials (SEO &amp; Mobile Meta)</h2>
      <div class="meta-grid">
        <div class="meta-item"><strong>Title Tag:</strong> ${result.seoMeta.hasTitle ? escapeHtml(result.seoMeta.title) : 'Missing'}</div>
        <div class="meta-item"><strong>Meta Description:</strong> ${result.seoMeta.hasMetaDescription ? 'Present' : 'Missing'}</div>
        <div class="meta-item"><strong>HTML Lang Attribute:</strong> ${result.seoMeta.hasHtmlLang ? escapeHtml(result.seoMeta.htmlLang) : 'Missing (Required for WCAG)'}</div>
        <div class="meta-item"><strong>Mobile Viewport Meta:</strong> ${result.seoMeta.hasViewportMeta ? 'Present' : 'Missing'}</div>
      </div>

      <h2>9. Visual Verification (Desktop &amp; Mobile)</h2>
      <div class="screenshots">
        <div class="shot-box">
          <div class="shot-title">Desktop (1440 &times; 900)</div>
          <img src="data:image/png;base64,${result.screenshots.desktopBase64}" alt="Desktop screenshot" />
        </div>
        <div class="shot-box">
          <div class="shot-title">Mobile (390 &times; 844)</div>
          <img src="data:image/png;base64,${result.screenshots.mobileBase64}" alt="Mobile screenshot" />
        </div>
      </div>

      <h2>10. Formal Sign-Off</h2>
      <div class="signoff-box">
        <div class="signoff-field"><strong>Disposition</strong>${disposition}</div>
        <div class="signoff-field"><strong>Approver</strong>_______________________</div>
        <div class="signoff-field"><strong>Approval Date</strong>_______________________</div>
        <div class="signoff-field"><strong>Tool / Spec Version</strong>KlaraQA v0.1.0 / Spec v1.0.0</div>
      </div>
    </div>

    <div class="footer">
      <span>Verified by <a href="https://github.com/Suv3ndupathak/klaraqa" target="_blank" rel="noopener">KlaraQA</a> &mdash; Automated QA &amp; EU Accessibility Scanner (not legal advice)</span>
      <span>Standard: ${escapeHtml(result.accessibility.standard)}</span>
    </div>
  </div>
</body>
</html>`;
}
