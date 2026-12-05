import * as http from 'http';
import { REGION_PROFILES, runScan } from './scanner';
import { generateHtmlReport } from './report';
import { RegionCode } from './types';

const PORT = Number(process.env.PORT) || 3000;

const LANDING_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KlaraQA — Pre-Launch QA &amp; EU Accessibility Scanner</title>
  <style>
    :root {
      --bg: #0f172a;
      --surface: #1e293b;
      --surface-2: #0f172a;
      --border: #334155;
      --input-border: #475569;
      --text: #f8fafc;
      --text-muted: #cbd5e1;
      --text-subtle: #94a3b8;
      --accent: #0284c7;
      --accent-hover: #0369a1;
      --status: #38bdf8;
      --btn-sec: #334155;
      --btn-sec-hover: #475569;
      --btn-sec-text: #ffffff;
    }
    body.light {
      --bg: #f8fafc;
      --surface: #ffffff;
      --surface-2: #f1f5f9;
      --border: #e2e8f0;
      --input-border: #cbd5e1;
      --text: #0f172a;
      --text-muted: #334155;
      --text-subtle: #64748b;
      --accent: #0284c7;
      --accent-hover: #0369a1;
      --status: #0369a1;
      --btn-sec: #e2e8f0;
      --btn-sec-hover: #cbd5e1;
      --btn-sec-text: #0f172a;
    }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); margin: 0; min-height: 100vh; display: flex; flex-direction: column; transition: background 0.15s ease, color 0.15s ease; }
    header { padding: 20px 32px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .header-right { display: flex; align-items: center; gap: 10px; }
    .logo { font-weight: 800; font-size: 20px; letter-spacing: -0.02em; color: var(--text); }
    .logo span { color: #0284c7; }
    .badge { display: inline-flex; align-items: center; height: 30px; font-size: 12px; line-height: 1; background: var(--surface); color: var(--text-subtle); padding: 0 12px; border-radius: 999px; border: 1px solid var(--border); }
    .theme-toggle { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 30px; width: auto; padding: 0 12px; font-size: 12px; line-height: 1; font-weight: 600; border-radius: 999px; background: var(--surface); color: var(--text); border: 1px solid var(--border); cursor: pointer; }
    .theme-toggle:hover { background: var(--btn-sec-hover); }
    main { flex: 1; max-width: 760px; width: 100%; margin: 0 auto; padding: 56px 20px; }
    h1 { font-size: 36px; line-height: 1.2; margin: 0 0 12px; }
    .subtitle { color: var(--text-muted); font-size: 16px; margin: 0 0 32px; }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 28px; }
    .field { margin-bottom: 18px; }
    label { display: block; font-size: 14px; font-weight: 600; margin-bottom: 6px; color: var(--text); }
    input, select { width: 100%; padding: 12px 14px; border-radius: 8px; border: 1px solid var(--input-border); background: var(--surface-2); color: var(--text); font-size: 15px; }
    input:focus, select:focus { outline: 2px solid #0284c7; outline-offset: 1px; border-color: #0284c7; }
    button[type="submit"] { width: 100%; padding: 14px; border: none; border-radius: 8px; background: var(--accent); color: #ffffff; font-size: 16px; font-weight: 700; cursor: pointer; }
    button[type="submit"]:hover { background: var(--accent-hover); }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    .status { margin-top: 16px; font-size: 14px; color: var(--status); min-height: 22px; }
    .error { color: #dc2626; }
    .disclaimer { margin-top: 24px; font-size: 13px; color: var(--text-subtle); line-height: 1.5; }
    .report-actions { display: none; margin-top: 20px; gap: 12px; flex-wrap: wrap; }
    .report-actions.visible { display: flex; }
    .btn-secondary { width: auto; flex: 1; background: var(--btn-sec); color: var(--btn-sec-text); border: none; border-radius: 8px; font-size: 14px; font-weight: 700; padding: 10px 16px; cursor: pointer; }
    .btn-secondary:hover { background: var(--btn-sec-hover); }
    iframe { width: 100%; height: 780px; border: 1px solid var(--border); border-radius: 12px; margin-top: 24px; background: #ffffff; display: none; }
    iframe.visible { display: block; }
  </style>
</head>
<body>
  <header>
    <div class="logo">Klara<span>QA</span></div>
    <div class="header-right">
      <div class="badge">Local Studio &bull; v0.1.0 &bull; Global</div>
      <button id="themeToggle" type="button" class="theme-toggle" aria-pressed="false">☀ Light</button>
    </div>
  </header>
  <main>
    <h1>Pre-Launch QA &amp; Compliance Scanner</h1>
    <p class="subtitle">Select your target market (EU, UK, or US) to run an automated accessibility, privacy/cookie, security header, runtime, and desktop/mobile visual audit.</p>

    <form id="scanForm" class="card" aria-label="Website scan form">
      <div class="field">
        <label for="urlInput">Target Website URL</label>
        <input id="urlInput" name="url" type="url" required placeholder="https://example.com" value="https://example.com" />
      </div>
      <div class="field">
        <label for="clientInput">Client / Project Name (optional)</label>
        <input id="clientInput" name="clientName" type="text" placeholder="e.g. Acme GmbH" />
      </div>
      <div class="field">
        <label for="regionInput">Target Region / Compliance Rules</label>
        <select id="regionInput" name="region">
          <option value="EU" selected>EU — EAA (EN 301 549 / WCAG 2.1 AA), GDPR, ePrivacy &amp; CRA</option>
          <option value="DE">Germany (DE) — BFSG / BITV 2.0 (WCAG 2.1 AA), DSGVO &amp; TDDDG</option>
          <option value="FR">France (FR) — RGAA 4.1 (WCAG 2.1 AA), RGPD &amp; CNIL</option>
          <option value="UK">United Kingdom (UK) — Equality Act / PSBAR (WCAG 2.2 AA), UK GDPR &amp; PECR</option>
          <option value="US">United States (US) — ADA Title III / Section 508 (WCAG 2.1 AA) &amp; CCPA/CPRA</option>
          <option value="AU">Australia (AU) — DDA 1992 (WCAG 2.1 AA), Privacy Act (APPs) &amp; ACSC</option>
          <option value="CA">Canada (CA) — AODA / ACA (WCAG 2.1 AA), PIPEDA &amp; Quebec Law 25</option>
          <option value="JP">Japan (JP) — JIS X 8341-3 (WCAG 2.1 AA) &amp; APPI</option>
          <option value="SG">Singapore (SG) — DSS (WCAG 2.1 AA), PDPA &amp; CSA</option>
        </select>
      </div>
      <div class="field">
        <label for="maxPagesInput">Pages to Scan</label>
        <select id="maxPagesInput" name="maxPages">
          <option value="1" selected>1 page (Fast single-URL scan)</option>
          <option value="3">Up to 3 internal pages</option>
          <option value="5">Up to 5 internal pages</option>
        </select>
      </div>
      <button id="scanBtn" type="submit">Run Pre-Launch Scan</button>
      <div id="statusMsg" class="status" role="status" aria-live="polite"></div>

      <div id="reportActions" class="report-actions">
        <button id="downloadBtn" type="button" class="btn-secondary">Download HTML Report</button>
        <button id="openNewTabBtn" type="button" class="btn-secondary">Open Report in New Tab</button>
      </div>
    </form>

    <iframe id="reportFrame" title="KlaraQA Sign-Off Report Preview"></iframe>

    <p class="disclaimer">
      <strong>Compliance Note:</strong> Automated scanning catches structural WCAG 2.1 AA and runtime issues (~30–40% of accessibility criteria) and provides continuous pre-launch verification. It does not constitute legal advice or replace manual assistive-technology testing.
    </p>
  </main>

  <script>
    const themeToggle = document.getElementById('themeToggle');
    function applyTheme(theme) {
      const isLight = theme === 'light';
      document.body.classList.toggle('light', isLight);
      themeToggle.textContent = isLight ? '🌙 Dark' : '☀ Light';
      themeToggle.setAttribute('aria-pressed', String(isLight));
      localStorage.setItem('klaraqa-theme', theme);
    }
    applyTheme(localStorage.getItem('klaraqa-theme') || 'dark');
    themeToggle.addEventListener('click', () => {
      applyTheme(document.body.classList.contains('light') ? 'dark' : 'light');
    });

    const form = document.getElementById('scanForm');
    const scanBtn = document.getElementById('scanBtn');
    const statusMsg = document.getElementById('statusMsg');
    const reportFrame = document.getElementById('reportFrame');
    const reportActions = document.getElementById('reportActions');
    const downloadBtn = document.getElementById('downloadBtn');
    const openNewTabBtn = document.getElementById('openNewTabBtn');

    let latestHtml = '';
    let latestFilename = 'klaraqa-report.html';

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const url = document.getElementById('urlInput').value.trim();
      const clientName = document.getElementById('clientInput').value.trim();
      const region = document.getElementById('regionInput').value;
      const maxPages = Number(document.getElementById('maxPagesInput').value) || 1;

      scanBtn.disabled = true;
      statusMsg.className = 'status';
      statusMsg.textContent = 'Launching headless Chromium, running axe-core (WCAG 2.1 AA), and capturing desktop + mobile screenshots...';
      reportActions.classList.remove('visible');
      reportFrame.classList.remove('visible');

      try {
        const res = await fetch('/api/scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url, clientName, region, maxPages })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Scan failed');

        latestHtml = data.html;
        latestFilename = (clientName || 'klaraqa').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-report.html';
        statusMsg.textContent = 'Scan complete! Score: ' + data.score + '/100 (' + data.status + ') — ' + data.violationCount + ' violation(s).' + (data.regionMismatchWarning ? ' ⚠ Advisory: ' + data.regionMismatchWarning : '');

        reportFrame.srcdoc = latestHtml;
        reportFrame.classList.add('visible');
        reportActions.classList.add('visible');
      } catch (err) {
        statusMsg.className = 'status error';
        statusMsg.textContent = 'Error: ' + (err.message || 'Scan failed');
      } finally {
        scanBtn.disabled = false;
      }
    });

    downloadBtn.addEventListener('click', () => {
      const blob = new Blob([latestHtml], { type: 'text/html' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = latestFilename;
      a.click();
    });

    openNewTabBtn.addEventListener('click', () => {
      const win = window.open('', '_blank');
      if (win) {
        win.document.open();
        win.document.write(latestHtml);
        win.document.close();
      }
    });
  </script>
</body>
</html>`;

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(LANDING_HTML);
    return;
  }

  if (req.method === 'POST' && req.url === '/api/scan') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', async () => {
      try {
        const parsed = JSON.parse(body || '{}') as { url?: string; clientName?: string; region?: string; maxPages?: number };
        if (!parsed.url) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Missing required field: url' }));
          return;
        }
        const normalizedUrl = /^https?:\/\//i.test(parsed.url) ? parsed.url : `https://${parsed.url}`;
        const regCandidate = (parsed.region || 'EU').toUpperCase() as RegionCode;
        const reg: RegionCode = regCandidate in REGION_PROFILES ? regCandidate : 'EU';
        const result = await runScan({
          url: normalizedUrl,
          clientName: parsed.clientName,
          region: reg,
          maxPages: parsed.maxPages,
        });
        const html = generateHtmlReport(result);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            score: result.score,
            status: result.status,
            violationCount: result.accessibility.violationCount,
            regionMismatchWarning: result.regionMismatchWarning,
            html,
          })
        );
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Scan failed' }));
      }
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

server.listen(PORT, () => {
  console.log(`[KlaraQA] Local web studio running at http://localhost:${PORT}`);
});
