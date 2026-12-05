# KlaraQA

**Automated QA & EU Accessibility (EAA / WCAG 2.1 AA) pre-launch scanner and client sign-off report generator powered by Playwright.**

Built for **EU & US web agencies, e-commerce teams, and indie SaaS founders** who need to verify websites before client handoff or production launch — catching legal accessibility violations, broken links, console errors, and mobile layout issues in seconds.

---

## What KlaraQA Checks
- **EU Accessibility Act (EAA) / WCAG 2.1 AA:** Powered by `axe-core`, flagging `critical`, `serious`, `moderate`, and `minor` violations with exact DOM selectors and remediation links.
- **Runtime Health:** Uncaught JavaScript exceptions and `console.error` logs.
- **Network & Asset Integrity:** Failed HTTP requests (`4xx` / `5xx`) and broken images.
- **Launch Essentials:** `<title>`, `<meta name="description">`, `<html lang="...">`, and mobile viewport configuration.
- **Visual Proof:** Embedded **Desktop (1440×900)** and **Mobile (390×844)** screenshots.
- **Client Sign-Off Report:** Self-contained, print-to-PDF-ready HTML report with a **0–100 Readiness Score** and **PASS / NEEDS ATTENTION / FAIL** status.

---

## Quick Start

```bash
# 1. Install dependencies
npm install
npx playwright install chromium

# 2. Run a scan and generate a client sign-off report
npx tsx src/cli.ts scan https://example.com --client "Acme GmbH" --out reports/acme-report.html
```

Or build and run via CLI:
```bash
npm run build
node dist/cli.js scan https://example.com --out reports/report.html --json
```

---

## CLI Options

| Flag | Description | Default |
| :--- | :--- | :--- |
| `--out <path>` | Output path for the HTML sign-off report | `reports/klaraqa-report.html` |
| `--client <name>` | Client or project name displayed on the report | URL hostname |
| `--json` | Also save raw audit results as JSON | `false` |
| `--timeout <ms>` | Navigation timeout in milliseconds | `30000` |

---

## Use as a GitHub Action (CI/CD)

Add KlaraQA to any repository to run pre-launch QA & EAA checks automatically:

```yaml
- name: Run KlaraQA Pre-Launch Scan
  uses: Suv3ndupathak/klaraqa@main
  with:
    url: https://your-staging-site.com
    client: "Acme GmbH"
    out: reports/klaraqa-report.html
```

---

## Local Web Studio

```bash
npm run build
npm run serve
# Open http://localhost:3000
```

---

## License
MIT © 2026 Suvendu Pathak
