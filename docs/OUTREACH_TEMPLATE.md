# KlaraQA — EU & US Agency "Audit-First" Outreach Templates

> **Rule:** Always run KlaraQA on a public URL first, verify the findings are real, and attach or link the actual report. Never exaggerate compliance claims or claim automated scans replace legal review.

---

## Template 1: EU Web / E-Commerce Agency (EAA + ePrivacy Angle)

**Subject:** Quick EAA & pre-launch QA check on [Client / Agency Site]

Hi [First Name],

I saw your recent build for **[Client Name]** — clean design.

I built an open-source Playwright + axe-core pre-launch QA tool (**KlaraQA**) focused on EU Accessibility (EN 301 549 / WCAG 2.1 AA), ePrivacy pre-consent trackers, and security headers. I ran a quick automated check on `[URL]` and noticed:
- **[X] WCAG 2.1 AA violations** (including `[1 specific example, e.g., missing form label / contrast]`)
- **[Y] third-party trackers/fonts firing before cookie consent**
- **[Z] missing HTTP security headers**

I attached the standalone HTML Sign-Off Report (with exact DOM selectors and desktop/mobile screenshots) — totally free, no strings attached.

If your team wants to run this automatically before client handoffs or in GitHub CI, happy to share the repo or set up a quick demo.

Best,
Suvendu Pathak
KlaraQA — https://github.com/Suv3ndupathak/klaraqa

---

## Template 2: US Web Agency / Indie SaaS Founder (Pre-Launch QA + ADA Angle)

**Subject:** Spotted [X] quick QA & accessibility fixes on [Site Name]

Hi [First Name],

Loved the layout on **[Site Name]**.

I ran a quick automated pre-launch QA scan using my open-source Playwright tool (**KlaraQA**) and caught a few small items before users do:
- **[X] WCAG 2.1 AA accessibility issues** (`[e.g., low contrast on primary CTA]`)
- **[Y] broken links / console errors**

Attached is the self-contained HTML report with exact selectors and screenshots so your dev team can fix them in 10 minutes.

If you'd like to automate pre-launch QA sign-off reports for your agency clients, I'd love your feedback on KlaraQA: https://github.com/Suv3ndupathak/klaraqa

Best,
Suvendu Pathak
