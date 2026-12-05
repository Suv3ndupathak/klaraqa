import { ScanResult } from './types';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function generateHtmlReport(result: ScanResult): string {
  const statusColor =
    result.status === 'PASS'
      ? '#16a34a'
      : result.status === 'NEEDS_ATTENTION'
        ? '#d97706'
        : '#dc2626';

  const statusLabel =
    result.status === 'PASS'
      ? 'READY FOR LAUNCH'
      : result.status === 'NEEDS_ATTENTION'
        ? 'NEEDS ATTENTION'
        : 'ACTION REQUIRED';

  const violationsHtml =
    result.accessibility.violations.length === 0
      ? `<div class="empty-pass">No automated WCAG 2.1 AA / EAA violations detected on this page.</div>`
      : result.accessibility.violations
          .map(
            (v) => `
          <div class="violation-card impact-${v.impact}">
            <div class="violation-header">
              <span class="badge badge-${v.impact}">${v.impact.toUpperCase()}</span>
              <strong>${escapeHtml(v.help)}</strong>
              <code class="rule-id">${escapeHtml(v.id)}</code>
            </div>
            <p class="violation-desc">${escapeHtml(v.description)}</p>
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
            <a class="fix-link" href="${escapeHtml(v.helpUrl)}" target="_blank" rel="noopener">How to fix this violation &rarr;</a>
          </div>`
          )
          .join('');

  const networkHtml =
    result.networkFailures.length === 0
      ? `<div class="empty-pass">All network requests succeeded (no 4xx/5xx errors).</div>`
      : `<table class="data-table">
          <thead><tr><th>Status</th><th>Method</th><th>Type</th><th>URL</th></tr></thead>
          <tbody>
            ${result.networkFailures
              .map(
                (nf) =>
                  `<tr><td><span class="badge badge-critical">${nf.status}</span></td><td>${escapeHtml(nf.method)}</td><td>${escapeHtml(nf.resourceType)}</td><td class="break-all">${escapeHtml(nf.url)}</td></tr>`
              )
              .join('')}
          </tbody>
        </table>`;

  const runtimeErrors = [...result.pageErrors.map((e) => `[Uncaught] ${e}`), ...result.consoleErrors];
  const runtimeHtml =
    runtimeErrors.length === 0
      ? `<div class="empty-pass">No JavaScript console errors or uncaught exceptions.</div>`
      : `<ul class="error-list">${runtimeErrors.map((e) => `<li><code>${escapeHtml(e)}</code></li>`).join('')}</ul>`;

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
    .score-box { text-align: center; background: rgba(255,255,255,0.08); padding: 16px 24px; border-radius: 12px; min-width: 170px; }
    .score-value { font-size: 40px; font-weight: 800; color: ${statusColor}; line-height: 1; }
    .score-status { margin-top: 8px; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; padding: 4px 10px; border-radius: 999px; background: ${statusColor}; color: #fff; display: inline-block; }
    .content { padding: 32px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-bottom: 32px; }
    .kpi-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; }
    .kpi-label { font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }
    .kpi-num { font-size: 26px; font-weight: 700; margin-top: 4px; }
    h2 { font-size: 18px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; margin: 32px 0 16px; }
    .empty-pass { background: #f0fdf4; border: 1px solid #bbf7d0; color: #166534; padding: 14px 16px; border-radius: 8px; font-size: 14px; }
    .violation-card { border: 1px solid #e2e8f0; border-left: 4px solid #94a3b8; border-radius: 8px; padding: 16px; margin-bottom: 14px; background: #fff; }
    .violation-card.impact-critical { border-left-color: #dc2626; }
    .violation-card.impact-serious { border-left-color: #ea580c; }
    .violation-card.impact-moderate { border-left-color: #d97706; }
    .violation-card.impact-minor { border-left-color: #2563eb; }
    .violation-header { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .badge { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 4px; color: #fff; }
    .badge-critical { background: #dc2626; }
    .badge-serious { background: #ea580c; }
    .badge-moderate { background: #d97706; }
    .badge-minor { background: #2563eb; }
    .badge-unknown { background: #64748b; }
    .rule-id { font-size: 12px; color: #64748b; background: #f1f5f9; padding: 2px 6px; border-radius: 4px; }
    .violation-desc { font-size: 14px; color: #475569; margin: 8px 0 12px; }
    .node-item { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px; margin-bottom: 8px; }
    .node-target { font-size: 12px; color: #334155; margin-bottom: 4px; }
    .node-html { margin: 0; font-size: 12px; overflow-x: auto; color: #0f172a; }
    .fix-link { font-size: 13px; color: #2563eb; text-decoration: none; font-weight: 600; }
    .data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .data-table th, .data-table td { border: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; }
    .data-table th { background: #f8fafc; }
    .break-all { word-break: break-all; }
    .error-list { background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 14px 14px 14px 32px; color: #991b1b; font-size: 13px; }
    .meta-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; font-size: 14px; }
    .meta-item { background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; border-radius: 8px; }
    .screenshots { display: grid; grid-template-columns: 2fr 1fr; gap: 20px; align-items: start; }
    .shot-box { border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; background: #f8fafc; }
    .shot-title { padding: 10px 14px; font-size: 13px; font-weight: 600; border-bottom: 1px solid #e2e8f0; }
    .shot-box img { width: 100%; display: block; }
    .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 32px; font-size: 13px; color: #64748b; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; }
    .footer a { color: #0f172a; font-weight: 600; text-decoration: none; }
    @media print { body { background: #fff; padding: 0; } .container { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <div class="brand">KlaraQA &bull; Pre-Launch QA &amp; EAA Compliance Sign-Off</div>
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
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">EAA / WCAG Violations</div>
          <div class="kpi-num">${result.accessibility.violationCount}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Critical / Serious</div>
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

      <h2>1. EU Accessibility Act (EN 301 549 / WCAG 2.1 AA)</h2>
      ${violationsHtml}

      <h2>2. Runtime &amp; Console Errors</h2>
      ${runtimeHtml}

      <h2>3. Network Failures (4xx / 5xx)</h2>
      ${networkHtml}

      <h2>4. Launch Essentials (SEO &amp; Mobile Meta)</h2>
      <div class="meta-grid">
        <div class="meta-item"><strong>Title Tag:</strong> ${result.seoMeta.hasTitle ? escapeHtml(result.seoMeta.title) : 'Missing'}</div>
        <div class="meta-item"><strong>Meta Description:</strong> ${result.seoMeta.hasMetaDescription ? 'Present' : 'Missing'}</div>
        <div class="meta-item"><strong>HTML Lang Attribute:</strong> ${result.seoMeta.hasHtmlLang ? escapeHtml(result.seoMeta.htmlLang) : 'Missing (Required for WCAG)'}</div>
        <div class="meta-item"><strong>Mobile Viewport Meta:</strong> ${result.seoMeta.hasViewportMeta ? 'Present' : 'Missing'}</div>
      </div>

      <h2>5. Visual Verification (Desktop &amp; Mobile)</h2>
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
    </div>

    <div class="footer">
      <span>Verified by <a href="https://github.com/Suv3ndupathak/klaraqa" target="_blank" rel="noopener">KlaraQA</a> &mdash; Open-Source QA &amp; EU Accessibility Scanner</span>
      <span>Standard: ${escapeHtml(result.accessibility.standard)}</span>
    </div>
  </div>
</body>
</html>`;
}
