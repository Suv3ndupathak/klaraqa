import * as http from 'http';
import { runScan } from './scanner';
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
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; min-height: 100vh; display: flex; flex-direction: column; }
    header { padding: 20px 32px; border-bottom: 1px solid #1e293b; display: flex; justify-content: space-between; align-items: center; }
    .logo { font-weight: 800; font-size: 20px; letter-spacing: -0.02em; color: #ffffff; }
    .logo span { color: #38bdf8; }
    .badge { font-size: 12px; background: #1e293b; color: #94a3b8; padding: 4px 10px; border-radius: 999px; border: 1px solid #334155; }
    main { flex: 1; max-width: 760px; width: 100%; margin: 0 auto; padding: 56px 20px; }
    h1 { font-size: 36px; line-height: 1.2; margin: 0 0 12px; }
    .subtitle { color: #cbd5e1; font-size: 16px; margin: 0 0 32px; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 14px; padding: 28px; }
    .field { margin-bottom: 18px; }
    label { display: block; font-size: 14px; font-weight: 600; margin-bottom: 6px; color: #e2e8f0; }
    input, select { width: 100%; padding: 12px 14px; border-radius: 8px; border: 1px solid #475569; background: #0f172a; color: #f8fafc; font-size: 15px; }
    input:focus, select:focus { outline: 2px solid #38bdf8; outline-offset: 1px; border-color: #38bdf8; }
    button { width: 100%; padding: 14px; border: none; border-radius: 8px; background: #0284c7; color: #ffffff; font-size: 16px; font-weight: 700; cursor: pointer; }
    button:hover { background: #0369a1; }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    .status { margin-top: 16px; font-size: 14px; color: #38bdf8; min-height: 22px; }
    .error { color: #f87171; }
    .disclaimer { margin-top: 24px; font-size: 13px; color: #94a3b8; line-height: 1.5; }
    .report-actions { display: none; margin-top: 20px; gap: 12px; flex-wrap: wrap; }
    .report-actions.visible { display: flex; }
    .btn-secondary { width: auto; flex: 1; background: #334155; font-size: 14px; padding: 10px 16px; }
    .btn-secondary:hover { background: #475569; }
    iframe { width: 100%; height: 780px; border: 1px solid #334155; border-radius: 12px; margin-top: 24px; background: #ffffff; display: none; }
    iframe.visible { display: block; }
  </style>
</head>
<body>
  <header>
    <div class="logo">Klara<span>QA</span></div>
    <div class="badge">Local Studio &bull; v0.1.0 &bull; EU / UK / US</div>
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
          <option value="UK">UK — Equality Act / PSBAR (WCAG 2.2 AA), UK GDPR &amp; PECR</option>
          <option value="US">US — ADA Title III / Section 508 (WCAG 2.1 AA) &amp; CCPA/CPRA</option>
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
        const reg = parsed.region === 'UK' || parsed.region === 'US' ? (parsed.region as RegionCode) : 'EU';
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
