# KlaraQA — Core Compliance & QA Specification

- **Version:** `1.0.0`
- **Effective Date:** `2026-12-05`
- **Review Cycle:** Quarterly (or immediately upon EU regulatory updates)
- **Status:** Mandatory — overrides agent assumptions

> **Note on Regulation Dates:** EU regulations such as the **AI Act** and **Cyber Resilience Act (CRA)** have phased enforcement deadlines. Always verify current effective dates with legal counsel before relying on them for formal compliance sign-off.

---

## 1. Purpose and Scope
- **What KlaraQA Does:** Automated pre-sign-off technical QA and EU/US regulatory readiness scanning, evidence collection, traceability reporting, and sign-off documentation.
- **In-Scope Clients & Markets:**
  - **Primary:** EU and US web agencies, e-commerce merchants, SaaS startups, and digital service providers selling to EU/US consumers.
  - **Application Types:** Public websites, web applications, e-commerce storefronts, checkout/onboarding flows, and staging/pre-launch builds.
- **Authority:** Every agent and contributor must treat this specification as mandatory. It overrides any default assumptions.

---

## 2. Uniqueness and Naming Rules
- **Mandatory Unique IDs:** Every requirement, test case, finding, file, module, API endpoint, and agent name must have a unique ID following one consistent convention:
  - Format: `<PREFIX>-<DOMAIN>-<NNN>` (uppercase prefix & domain, hyphen-separated, 3-digit zero-padded sequence).
  - Standard prefixes:
    - `REQ-` (Requirement, e.g. `REQ-GDPR-001`)
    - `TC-` (Test Case, e.g. `TC-A11Y-001`)
    - `FND-` (Finding, e.g. `FND-A11Y-001`)
    - `MOD-` (Code Module, e.g. `MOD-SCAN-001`)
    - `API-` (API Endpoint, e.g. `API-SCAN-001`)
    - `AGT-` (Agent Name, e.g. `AGT-SCAN-001`)
- **Single Source of Truth:** Check `registry/id-registry.json` before creating any new ID.
- **No ID Reuse:** Retired IDs are permanently locked in `registry/id-registry.json` and must **never** be reused.
- **No Duplicates:** Never create duplicate test cases, findings, or report entries. Merge duplicates and cross-reference by ID instead.

---

## 3. Applicable Regulations (Checklist Sections)

### 3.1 GDPR (Regulation (EU) 2016/679)
- [ ] Lawful basis documented (`REQ-GDPR-001`)
- [ ] Explicit, granular consent where required (`REQ-GDPR-002`)
- [ ] Data minimisation enforced (`REQ-GDPR-003`)
- [ ] Retention periods defined & enforced (`REQ-GDPR-004`)
- [ ] DSAR (Data Subject Access Request) workflow available (`REQ-GDPR-005`)
- [ ] DPIA completed for high-risk processing (`REQ-GDPR-006`)
- [ ] Breach notification readiness (72-hour rule) (`REQ-GDPR-007`)
- [ ] Cross-border data transfer safeguards (`REQ-GDPR-008`)

### 3.2 ePrivacy Directive (2002/58/EC)
- [ ] Prior consent for non-essential cookies and trackers (`REQ-EPRV-001`)
- [ ] No pre-ticked consent boxes; equal-prominence reject option (`REQ-EPRV-002`)

### 3.3 European Accessibility Act (Directive (EU) 2019/882)
- [ ] Conformance with **EN 301 549** and **WCAG 2.1 Level AA** (`REQ-A11Y-001`)
- [ ] Keyboard navigation, screen-reader semantics, color contrast, and form labels verified (`REQ-A11Y-002`)

### 3.4 NIS2 Directive & Cyber Resilience Act (CRA)
- [ ] Security-by-design controls applied (`REQ-SEC-001`)
- [ ] Vulnerability handling & disclosure process (`REQ-SEC-002`)
- [ ] Software Bill of Materials (**SBOM**) maintained (`REQ-SEC-003`)

### 3.5 EU AI Act *(Applicable only if the application uses AI)*
- [ ] AI system risk classification documented (`REQ-AI-001`)
- [ ] Transparency & user disclosure obligations met (`REQ-AI-002`)
- [ ] Human oversight controls in place (`REQ-AI-003`)

### 3.6 Sector-Specific EU Laws *(Only if relevant to the client)*
- [ ] **DSA** (Digital Services Act) — intermediaries/platforms
- [ ] **Data Act** — connected products / cloud switching
- [ ] **PSD2** — payment / financial services

---

## 4. Test Rules
- **Regulatory Mapping:** Every test case must map to a specific regulation article, directive, or technical standard (e.g., `EAA / EN 301 549 / WCAG 2.1 AA`).
- **Evidence Required:** Every `PASS`, `FAIL`, or `N/A` result must attach verifiable evidence (screenshot, console/network log, or raw scan output).
- **Severity Levels & Sign-Off Gates:**
  - **`BLOCKER`**: Critical accessibility barrier, uncaught runtime crash, broken core flow, or clear legal violation — **blocks sign-off**.
  - **`MAJOR`**: Serious accessibility issue, failed network asset (`4xx`/`5xx`), or missing required metadata — **requires remediation or documented waiver**.
  - **`MINOR`**: Moderate/minor accessibility or polish issue — logged for follow-up, does not block sign-off.
- **Synthetic Data Only:** Never use real personal data (PII) in test environments, fixtures, or demo scans. Use synthetic data only.

---

## 5. Agent Behaviour
- **Never Guess Compliance:** If a check cannot be deterministically verified by automation, mark it **`needs human review`**.
- **Report-Only Default:** Do not modify target application code unless explicitly asked; default to scanning and reporting only.
- **Audit Trail:** Log every scan action, timestamp, target URL, and version for auditability.
- **Legal Escalation:** Stop and escalate to a human / legal reviewer on any legal-interpretation question.

---

## 6. Standard Output Format
Every KlaraQA sign-off report must include:
1. **Standard Finding Fields:** `ID`, `Regulation Reference`, `Status` (`PASS` / `FAIL` / `N/A` / `NEEDS_HUMAN_REVIEW`), `Severity` (`BLOCKER` / `MAJOR` / `MINOR`), `Evidence`, `Remediation`, `Owner`.
2. **Traceability Matrix:** Explicit mapping of `Requirement ID → Test Case ID → Result & Evidence`.
3. **Sign-Off Section:** `Approver`, `Date`, `Tool/Spec Version`, and `Final Disposition` (`APPROVED` / `BLOCKED` / `NEEDS HUMAN REVIEW`).

---

## 7. Maintenance
- Update **Version** and **Effective Date** at the top of this file on every change.
- Review quarterly against EUIPO, European Commission, and national enforcement updates.
- Verify phased deadlines (especially **AI Act** and **CRA**) with legal counsel before relying on them in client reports.
