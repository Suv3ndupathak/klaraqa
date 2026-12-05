import * as http from 'http';
import { REGION_PROFILES, runScan } from './scanner';
import { generateHtmlReport } from './report';
import { RegionCode } from './types';

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const MAX_BODY_BYTES = 16 * 1024;
const MAX_CONCURRENT_SCANS = 2;
let activeScans = 0;

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-src 'self' data: blob:; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'self'",
};

const LANDING_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KlaraQA — Pre-Launch QA &amp; Global Compliance Scanner</title>
  <style>
    :root {
      --bg: #0b1120;
      --bg-glow: radial-gradient(ellipse 80% 45% at 50% -10%, rgba(79, 70, 229, 0.22), transparent);
      --surface: #111827;
      --surface-2: #0f172a;
      --border: #1f2937;
      --input-border: #334155;
      --text: #f8fafc;
      --text-muted: #cbd5e1;
      --text-subtle: #94a3b8;
      --accent: linear-gradient(135deg, #4f46e5 0%, #0284c7 100%);
      --accent-solid: #4f46e5;
      --status: #38bdf8;
      --btn-sec: #1e293b;
      --btn-sec-hover: #334155;
      --btn-sec-text: #f8fafc;
      --chip-bg: #1e293b;
      --card-shadow: 0 4px 24px rgba(0, 0, 0, 0.25);
      --check-bg: rgba(16, 185, 129, 0.08);
      --check-border: rgba(16, 185, 129, 0.25);
      --check-text: #6ee7b7;
    }
    body.light {
      --bg: #f8fafc;
      --bg-glow: radial-gradient(ellipse 80% 45% at 50% -10%, rgba(79, 70, 229, 0.09), transparent);
      --surface: #ffffff;
      --surface-2: #f8fafc;
      --border: #e2e8f0;
      --input-border: #cbd5e1;
      --text: #0f172a;
      --text-muted: #475569;
      --text-subtle: #64748b;
      --accent: linear-gradient(135deg, #4f46e5 0%, #0284c7 100%);
      --accent-solid: #4f46e5;
      --status: #4338ca;
      --btn-sec: #f1f5f9;
      --btn-sec-hover: #e2e8f0;
      --btn-sec-text: #0f172a;
      --chip-bg: #f8fafc;
      --card-shadow: 0 1px 3px rgba(15, 23, 42, 0.04), 0 10px 28px rgba(15, 23, 42, 0.04);
      --check-bg: #f0fdf4;
      --check-border: #bbf7d0;
      --check-text: #166534;
    }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background-color: var(--bg); background-image: var(--bg-glow); background-repeat: no-repeat; color: var(--text); margin: 0; min-height: 100vh; display: flex; flex-direction: column; transition: background-color 0.2s ease, color 0.2s ease; }
    header { padding: 14px 32px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; background: var(--surface); }
    .logo { display: inline-flex; align-items: center; gap: 9px; font-weight: 800; font-size: 19px; letter-spacing: -0.025em; color: var(--text); text-decoration: none; }
    .logo span { color: #4f46e5; }
    nav { display: flex; align-items: center; gap: 24px; }
    nav a { font-size: 14px; font-weight: 600; color: var(--text-muted); text-decoration: none; transition: color 0.15s ease; }
    nav a:hover { color: var(--accent-solid); }
    .header-right { display: flex; align-items: center; gap: 10px; }
    .badge { display: inline-flex; align-items: center; height: 30px; font-size: 12px; line-height: 1; background: var(--surface-2); color: var(--text-subtle); padding: 0 12px; border-radius: 999px; border: 1px solid var(--border); }
    .theme-toggle { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 30px; width: auto; padding: 0 12px; font-size: 12px; line-height: 1; font-weight: 600; border-radius: 999px; background: var(--surface-2); color: var(--text); border: 1px solid var(--border); cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease; }
    .theme-toggle:hover { background: var(--btn-sec-hover); border-color: var(--input-border); }
    main { flex: 1; max-width: 1200px; width: 100%; margin: 0 auto; padding: 40px 24px 56px; }
    .hero { margin-bottom: 28px; }
    h1 { font-size: 32px; font-weight: 800; letter-spacing: -0.025em; line-height: 1.2; margin: 0 0 8px; }
    .subtitle { color: var(--text-muted); font-size: 15px; margin: 0; max-width: 720px; line-height: 1.55; }
    .workspace { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 24px; align-items: start; }
    @media (max-width: 900px) { .workspace { grid-template-columns: 1fr; } nav { display: none; } }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 24px; box-shadow: var(--card-shadow); }
    .card + .card { margin-top: 20px; }
    .card-title { font-size: 15px; font-weight: 700; margin: 0 0 14px; display: flex; justify-content: space-between; align-items: center; }
    .field { margin-bottom: 16px; }
    label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; color: var(--text); }
    input, select { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid var(--input-border); background: var(--surface-2); color: var(--text); font-size: 14px; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
    input:focus, select:focus { outline: none; border-color: var(--accent-solid); box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.18); }
    .demo-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; font-size: 12px; color: var(--text-subtle); }
    .chip { background: var(--chip-bg); color: var(--text-muted); border: 1px solid var(--border); border-radius: 999px; padding: 4px 11px; font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.15s ease; }
    .chip:hover { border-color: var(--accent-solid); color: var(--accent-solid); transform: translateY(-1px); }
    button[type="submit"] { width: 100%; padding: 13px; border: none; border-radius: 10px; background: var(--accent); color: #ffffff; font-size: 15px; font-weight: 700; cursor: pointer; transition: opacity 0.15s ease, transform 0.15s ease; }
    button[type="submit"]:hover { opacity: 0.94; transform: translateY(-1px); }
    button:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }
    .progress-wrap { display: none; height: 6px; width: 100%; background: var(--surface-2); border-radius: 999px; overflow: hidden; margin-top: 14px; border: 1px solid var(--border); }
    .progress-wrap.active { display: block; }
    .progress-bar { height: 100%; width: 42%; background: var(--accent); border-radius: 999px; animation: klara-slide 1.2s ease-in-out infinite; }
    @keyframes klara-slide { 0% { transform: translateX(-100%); } 100% { transform: translateX(260%); } }
    .status { margin-top: 12px; font-size: 13px; color: var(--status); min-height: 20px; line-height: 1.5; }
    .error { color: #dc2626; }
    .report-actions { display: none; margin-top: 16px; gap: 12px; flex-wrap: wrap; }
    .report-actions.visible { display: flex; }
    .btn-secondary { width: auto; flex: 1; background: var(--btn-sec); color: var(--btn-sec-text); border: 1px solid var(--border); border-radius: 10px; font-size: 13px; font-weight: 700; padding: 10px 14px; cursor: pointer; transition: background 0.15s ease; }
    .btn-secondary:hover { background: var(--btn-sec-hover); }
    .rule-item { padding: 11px 13px; border-radius: 10px; background: var(--surface-2); border: 1px solid var(--border); margin-bottom: 10px; font-size: 13px; }
    .rule-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-subtle); font-weight: 700; margin-bottom: 3px; }
    .checks-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 12px; }
    .check-pill { font-size: 12px; font-weight: 500; padding: 7px 10px; border-radius: 8px; background: var(--check-bg); border: 1px solid var(--check-border); color: var(--check-text); }
    .recent-list { list-style: none; padding: 0; margin: 0; }
    .recent-item { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface-2); margin-bottom: 8px; font-size: 13px; cursor: pointer; transition: border-color 0.15s ease, transform 0.15s ease; }
    .recent-item:hover { border-color: var(--accent-solid); transform: translateY(-1px); }
    .recent-url { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text); font-weight: 600; }
    .recent-meta { font-size: 11px; color: var(--text-subtle); white-space: nowrap; }
    .score-pill { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; color: #fff; background: #16a34a; }
    .score-pill.warn { background: #d97706; }
    .score-pill.fail { background: #dc2626; }
    .empty-recent { font-size: 13px; color: var(--text-subtle); margin: 0; }
    .disclaimer { margin-top: 16px; font-size: 12px; color: var(--text-subtle); line-height: 1.5; }
    iframe { width: 100%; height: 820px; border: 1px solid var(--border); border-radius: 16px; margin-top: 28px; background: #ffffff; display: none; box-shadow: var(--card-shadow); }
    iframe.visible { display: block; }
    footer { padding: 18px 32px; border-top: 1px solid var(--border); background: var(--surface); font-size: 12px; color: var(--text-subtle); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
    .modal-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.72); display: none; align-items: center; justify-content: center; padding: 20px; z-index: 100; }
    .modal-backdrop.open { display: flex; }
    .modal { background: var(--surface); color: var(--text); border: 1px solid var(--border); border-radius: 16px; max-width: 980px; width: 100%; max-height: 85vh; overflow: auto; padding: 24px; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35); }
    .modal-header { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px; }
    .modal-header h2 { margin: 0; font-size: 20px; }
    .modal-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .modal-table th, .modal-table td { border: 1px solid var(--border); padding: 9px 10px; text-align: left; vertical-align: top; }
    .modal-table th { background: var(--surface-2); font-size: 12px; color: var(--text-subtle); text-transform: uppercase; letter-spacing: 0.04em; }
  </style>
</head>
<body>
  <header>
    <a class="logo" href="/">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 2L4 5.5V11.5C4 16.8 7.4 21.4 12 22.8C16.6 21.4 20 16.8 20 11.5V5.5L12 2Z" fill="url(#klaraGrad)" />
        <path d="M8.5 12.2L10.8 14.5L15.8 9.5" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
        <defs>
          <linearGradient id="klaraGrad" x1="4" y1="2" x2="20" y2="22.8" gradientUnits="userSpaceOnUse">
            <stop stop-color="#4f46e5" />
            <stop offset="1" stop-color="#0284c7" />
          </linearGradient>
        </defs>
      </svg>
      <span>Klara<strong style="color: var(--text);">QA</strong></span>
    </a>
    <nav aria-label="Primary navigation">
      <a href="#scanner">Scanner</a>
      <a href="#active-rules" id="openRulesModal">Active Rules</a>
      <a href="#recent-scans">Recent Scans</a>
      <a href="https://github.com/Suv3ndupathak/klaraqa" target="_blank" rel="noopener">GitHub &nearr;</a>
    </nav>
    <div class="header-right">
      <div class="badge">Local Studio &bull; v0.1.0 &bull; Global</div>
      <button id="themeToggle" type="button" class="theme-toggle" aria-pressed="false">☀ Light</button>
    </div>
  </header>

  <main>
    <div class="hero">
      <h1>Pre-Launch QA &amp; Compliance Scanner</h1>
      <p class="subtitle">Deterministic Playwright + axe-core verification across 9 global markets — accessibility, pre-consent trackers, security headers, broken links, and visual sign-off reports.</p>
    </div>

    <div class="workspace">
      <div id="scanner">
        <form id="scanForm" class="card" aria-label="Website scan form">
          <div class="field">
            <label for="urlInput">Target Website URL</label>
            <input id="urlInput" name="url" type="url" required placeholder="https://example.com" value="https://example.com" />
          </div>
          <div class="demo-row">
            <span>Quick demo:</span>
            <button type="button" class="chip" data-url="https://european-union.europa.eu/index_en" data-region="EU">europa.eu (EU)</button>
            <button type="button" class="chip" data-url="https://www.gov.uk/" data-region="UK">gov.uk (UK)</button>
            <button type="button" class="chip" data-url="https://example.com" data-region="US">example.com (US)</button>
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
          <div id="progressWrap" class="progress-wrap" aria-hidden="true"><div class="progress-bar"></div></div>
          <div id="statusMsg" class="status" role="status" aria-live="polite"></div>

          <div id="reportActions" class="report-actions">
            <button id="downloadBtn" type="button" class="btn-secondary">Download HTML Report</button>
            <button id="openNewTabBtn" type="button" class="btn-secondary">Open Report in New Tab</button>
          </div>
        </form>

        <section id="recent-scans" class="card" aria-label="Recent scans">
          <div class="card-title">
            <span>Recent Scans</span>
            <button id="clearHistoryBtn" type="button" class="chip">Clear</button>
          </div>
          <ul id="recentList" class="recent-list"></ul>
          <p id="emptyRecent" class="empty-recent">No scans yet in this browser. Run your first scan above.</p>
        </section>
      </div>

      <aside id="active-rules">
        <section class="card" aria-label="Active compliance profile">
          <div class="card-title">
            <span id="profileTitle">Active Profile: European Union (EU)</span>
          </div>
          <div class="rule-item">
            <div class="rule-label">Accessibility Standard</div>
            <div id="ruleA11y">EAA / EN 301 549 (WCAG 2.1 Level AA)</div>
          </div>
          <div class="rule-item">
            <div class="rule-label">Privacy &amp; Cookie Rules</div>
            <div id="rulePrivacy">ePrivacy Directive (2002/58/EC) &amp; GDPR</div>
          </div>
          <div class="rule-item">
            <div class="rule-label">Security Baseline</div>
            <div id="ruleSecurity">CRA / NIS2 / GDPR Art. 32 Baseline</div>
          </div>

          <div class="card-title" style="margin-top: 18px; margin-bottom: 6px;">
            <span>7 Automated Checks Included</span>
          </div>
          <div class="checks-grid">
            <div class="check-pill">✓ WCAG / Accessibility</div>
            <div class="check-pill">✓ Pre-Consent Trackers</div>
            <div class="check-pill">✓ HTTPS &amp; Security Headers</div>
            <div class="check-pill">✓ Broken Hyperlinks</div>
            <div class="check-pill">✓ Console &amp; JS Errors</div>
            <div class="check-pill">✓ HTTP 4xx/5xx Failures</div>
            <div class="check-pill">✓ Desktop &amp; Mobile Shots</div>
            <div class="check-pill">✓ Traceability &amp; Sign-Off</div>
          </div>

          <p class="disclaimer">
            <strong>Compliance Note:</strong> Automated scanning catches structural WCAG and runtime issues (~30–40% of accessibility criteria) with 100% deterministic browser evidence. It does not constitute legal advice or replace manual assistive-technology testing.
          </p>
        </section>
      </aside>
    </div>

    <iframe id="reportFrame" sandbox="allow-popups allow-same-origin" title="KlaraQA Sign-Off Report Preview"></iframe>
  </main>

  <footer>
    <span>KlaraQA v0.1.0 &bull; 100% Deterministic Playwright + axe-core Engine</span>
    <span>Zero External Fonts &bull; MIT Open-Source</span>
  </footer>

  <div id="rulesModalBackdrop" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="rulesModalTitle">
    <div class="modal">
      <div class="modal-header">
        <h2 id="rulesModalTitle">Global Compliance Rules Matrix (9 Markets)</h2>
        <button id="closeRulesModal" type="button" class="chip">Close &times;</button>
      </div>
      <table class="modal-table">
        <thead>
          <tr>
            <th>Market</th>
            <th>Accessibility Standard</th>
            <th>Privacy &amp; Cookies</th>
            <th>Security Baseline</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody id="rulesModalBody"></tbody>
      </table>
    </div>
  </div>

  <script>
    const PROFILES = ${JSON.stringify(REGION_PROFILES).replace(/</g, '\\u003c')};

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

    const regionInput = document.getElementById('regionInput');
    const urlInput = document.getElementById('urlInput');
    function updateProfilePanel(code) {
      const p = PROFILES[code] || PROFILES.EU;
      document.getElementById('profileTitle').textContent = 'Active Profile: ' + p.name;
      document.getElementById('ruleA11y').textContent = p.accessibilityStandard;
      document.getElementById('rulePrivacy').textContent = p.privacyStandard;
      document.getElementById('ruleSecurity').textContent = p.securityStandard;
    }
    regionInput.addEventListener('change', () => updateProfilePanel(regionInput.value));
    updateProfilePanel(regionInput.value);

    const rulesModalBackdrop = document.getElementById('rulesModalBackdrop');
    const rulesModalBody = document.getElementById('rulesModalBody');
    Object.values(PROFILES).forEach((p) => {
      const tr = document.createElement('tr');
      tr.innerHTML =
        '<td><strong>' + p.name + '</strong></td>' +
        '<td>' + p.accessibilityStandard + '</td>' +
        '<td>' + p.privacyStandard + '</td>' +
        '<td>' + p.securityStandard + '</td>' +
        '<td><button type="button" class="chip" data-select-region="' + p.code + '">Select</button></td>';
      rulesModalBody.appendChild(tr);
    });
    rulesModalBody.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-select-region]');
      if (!btn) return;
      const code = btn.getAttribute('data-select-region');
      regionInput.value = code;
      updateProfilePanel(code);
      rulesModalBackdrop.classList.remove('open');
    });
    document.getElementById('openRulesModal').addEventListener('click', (e) => {
      e.preventDefault();
      rulesModalBackdrop.classList.add('open');
    });
    document.getElementById('closeRulesModal').addEventListener('click', () => {
      rulesModalBackdrop.classList.remove('open');
    });
    rulesModalBackdrop.addEventListener('click', (e) => {
      if (e.target === rulesModalBackdrop) rulesModalBackdrop.classList.remove('open');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') rulesModalBackdrop.classList.remove('open');
    });

    document.querySelectorAll('.chip[data-url]').forEach((btn) => {
      btn.addEventListener('click', () => {
        urlInput.value = btn.getAttribute('data-url');
        const reg = btn.getAttribute('data-region');
        if (reg) {
          regionInput.value = reg;
          updateProfilePanel(reg);
        }
      });
    });

    const recentList = document.getElementById('recentList');
    const emptyRecent = document.getElementById('emptyRecent');
    function renderHistory() {
      const items = JSON.parse(localStorage.getItem('klaraqa-history') || '[]');
      recentList.innerHTML = '';
      emptyRecent.style.display = items.length ? 'none' : 'block';
      items.forEach((item) => {
        const li = document.createElement('li');
        li.className = 'recent-item';
        const urlSpan = document.createElement('span');
        urlSpan.className = 'recent-url';
        urlSpan.textContent = item.url;

        const metaSpan = document.createElement('span');
        metaSpan.className = 'recent-meta';
        metaSpan.textContent = item.region + ' • ';

        const scoreSpan = document.createElement('span');
        const pillClass = item.score >= 85 ? '' : item.score >= 60 ? 'warn' : 'fail';
        scoreSpan.className = 'score-pill' + (pillClass ? ' ' + pillClass : '');
        scoreSpan.textContent = item.score + '/100';

        metaSpan.appendChild(scoreSpan);
        li.appendChild(urlSpan);
        li.appendChild(metaSpan);
        li.addEventListener('click', () => {
          urlInput.value = item.url;
          regionInput.value = item.region;
          updateProfilePanel(item.region);
        });
        recentList.appendChild(li);
      });
    }
    document.getElementById('clearHistoryBtn').addEventListener('click', () => {
      localStorage.removeItem('klaraqa-history');
      renderHistory();
    });
    renderHistory();

    const form = document.getElementById('scanForm');
    const scanBtn = document.getElementById('scanBtn');
    const progressWrap = document.getElementById('progressWrap');
    const statusMsg = document.getElementById('statusMsg');
    const reportFrame = document.getElementById('reportFrame');
    const reportActions = document.getElementById('reportActions');
    const downloadBtn = document.getElementById('downloadBtn');
    const openNewTabBtn = document.getElementById('openNewTabBtn');

    let latestHtml = '';
    let latestBlobUrl = '';
    let latestFilename = 'klaraqa-report.html';

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const url = urlInput.value.trim();
      const clientName = document.getElementById('clientInput').value.trim();
      const region = regionInput.value;
      const maxPages = Number(document.getElementById('maxPagesInput').value) || 1;

      scanBtn.disabled = true;
      progressWrap.classList.add('active');
      statusMsg.className = 'status';
      statusMsg.textContent = 'Launching headless Chromium, running axe-core, and capturing desktop + mobile screenshots...';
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

        const history = JSON.parse(localStorage.getItem('klaraqa-history') || '[]');
        history.unshift({ url, region, score: data.score });
        localStorage.setItem('klaraqa-history', JSON.stringify(history.slice(0, 6)));
        renderHistory();

        if (latestBlobUrl) URL.revokeObjectURL(latestBlobUrl);
        latestBlobUrl = URL.createObjectURL(new Blob([latestHtml], { type: 'text/html' }));
        reportFrame.srcdoc = latestHtml;
        reportFrame.classList.add('visible');
        reportActions.classList.add('visible');
      } catch (err) {
        statusMsg.className = 'status error';
        statusMsg.textContent = 'Error: ' + (err.message || 'Scan failed');
      } finally {
        scanBtn.disabled = false;
        progressWrap.classList.remove('active');
      }
    });

    downloadBtn.addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = latestBlobUrl || URL.createObjectURL(new Blob([latestHtml], { type: 'text/html' }));
      a.download = latestFilename;
      a.click();
    });

    openNewTabBtn.addEventListener('click', () => {
      const blobUrl = latestBlobUrl || URL.createObjectURL(new Blob([latestHtml], { type: 'text/html' }));
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
    });
  </script>
</body>
</html>`;

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'text/html; charset=utf-8' });
    res.end(LANDING_HTML);
    return;
  }

  if (req.method === 'POST' && req.url === '/api/scan') {
    if (activeScans >= MAX_CONCURRENT_SCANS) {
      res.writeHead(429, { ...SECURITY_HEADERS, 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Scanner is busy. Please wait a moment and try again.' }));
      return;
    }

    let body = '';
    let bodyTooLarge = false;
    req.on('data', (chunk) => {
      body += chunk.toString();
      if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) {
        bodyTooLarge = true;
        req.destroy();
      }
    });
    req.on('end', async () => {
      if (bodyTooLarge) {
        res.writeHead(413, { ...SECURITY_HEADERS, 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Request body too large.' }));
        return;
      }
      activeScans += 1;
      try {
        const parsed = JSON.parse(body || '{}') as { url?: string; clientName?: string; region?: string; maxPages?: number };
        if (!parsed.url) {
          res.writeHead(400, { ...SECURITY_HEADERS, 'Content-Type': 'application/json' });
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

        res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'application/json' });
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
        const msg = err instanceof Error ? err.message : 'Scan failed';
        const statusCode = msg.startsWith('Blocked ') || msg.startsWith('Invalid ') ? 400 : 500;
        res.writeHead(statusCode, { ...SECURITY_HEADERS, 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: msg }));
      } finally {
        activeScans -= 1;
      }
    });
    return;
  }

  res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

server.listen(PORT, HOST, () => {
  console.log(`[KlaraQA] Local web studio running at http://${HOST}:${PORT}`);
});
