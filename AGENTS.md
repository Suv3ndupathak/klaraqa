# KlaraQA — Agent Guardrails & Legal/Engineering Rules

> **Mandatory:** Every agent must read and follow these guardrails — together with [COMPLIANCE_SPEC.md](./COMPLIANCE_SPEC.md) and [registry/id-registry.json](./registry/id-registry.json) — before planning, editing code, running commands, adding dependencies, or pushing changes in this repository.

---

## 1. Core Rule
- Everything must be original or properly licensed. Never copy, clone, or imitate another site.
- If unsure, **stop and flag it as `"needs human review"`**. Never guess.

---

## 2. Trademarks and Names
- No third-party brand names, logos, slogans, product names, or lookalike names (including misspellings) in code, UI, content, file names, folders, variables, domains, or metadata.
- Check every project, product, and feature name against the **EUIPO TMview** database and EU/national registers before it is approved. *(Verified on 2026-12-05: `Klara QA` / `KlaraQA` returned 0 EUIPO matches and 0 Class 9/42 matches in TMview; USPTO check recommended before US commercial launch.)*
- Never use competitors' names in meta tags or keywords.

---

## 3. Copyright and Piracy
- No copied text, images, icons, fonts, videos, audio, UI designs, or layouts from other sites.
- Only use assets that are original, licensed, or under a clear open licence, and record the licence, source, and author.
- No pirated, cracked, or leaked software, assets, datasets, or templates.
- No scraping competitor content or databases (the EU database right applies).

---

## 4. Code and Dependencies
- No code pasted from unknown sources. Open-source use requires a licence check (**MIT** and **Apache-2.0** are fine; **GPL/AGPL/LGPL** require explicit human approval) and proper attribution.
- Maintain an approved-library list and a Software Bill of Materials (**SBOM**).
- Flag any generated code that closely matches known public code.

---

## 5. Links and Third-Party References
- No links to pirated, infringing, or unverified sites.
- External links and embeds must be on an approved list.
- No hotlinking of other sites' images, fonts, or files.

---

## 6. Uniqueness Rules
- Unique names and IDs across the project: no duplicate components, files, routes, pages, or content blocks.
- Check the existing codebase/registry before creating anything new.

---

## 7. EU Legal Requirements
- **Legal pages:** Imprint / legal notice, Privacy Policy, and Terms must be original or lawyer-reviewed — never copied from another site.
- **Attribution:** Include credit attribution wherever licences require it.
- **GDPR & Cookies:** Require consent for any third-party scripts and external fonts (e.g., never load external CDN fonts without consent; prefer system or self-hosted licensed fonts).
- **Accessibility (EAA):** The European Accessibility Act (EN 301 549 / WCAG 2.1 AA) applies to our own UI, content, reports, and assets as well.
- **Honest Compliance Framing:** Never claim automated scanning alone guarantees 100% legal EAA/ADA compliance. Position automated scanning as continuous verification & pre-launch QA, not legal advice.

---

## 8. Agent Behaviour
- Do not browse competitor sites to copy. Use them only for high-level research, and never reproduce their wording or design.
- Keep a source log of where every asset, text, and library came from.
- **Report violations instead of silently fixing them.**

---

## 9. Engineering, Security & Git Guardrails
- **Open-Core Boundary:** Keep the core CLI scanner, GitHub Action, and report generator in the public repo; never commit private SaaS secrets, billing keys, or customer reports.
- **Lean / \$0-First Rule:** Default to free-tier infrastructure unless the user explicitly approves a paid service.
- **Strict TypeScript & Build Check:** Keep `strict: true` and always run `npm run build` (`tsc`) to confirm **0 errors** before finishing or committing.
- **XSS Prevention & Self-Contained Reports:** Always escape untrusted page data before rendering HTML reports. Keep generated reports 100% standalone (inline CSS, base64 screenshots, no external hotlinks or CDN fonts).
- **Clean Commits & Destructive Actions:** Never commit `node_modules/`, `dist/`, `reports/`, or `.env`. Always ask before force-pushing, deleting user files, changing licences, or publishing to `npm`.

---

## 10. Pre-Launch Sign-Off Checklist
Before any public or commercial release, confirm:
- [ ] Trademark search done (EUIPO TMview + national registers)
- [ ] Asset licence register complete (licence, source, author)
- [ ] Dependency licence scan passed & SBOM generated
- [ ] Plagiarism check on all public content & legal copy
- [ ] Reverse image search on key visuals
- [ ] Legal review approved (Imprint, Privacy Policy, Terms, GDPR)
