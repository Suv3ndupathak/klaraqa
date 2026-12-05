export type ImpactLevel = 'critical' | 'serious' | 'moderate' | 'minor' | 'unknown';

export type RegionCode = 'EU' | 'DE' | 'FR' | 'UK' | 'US' | 'AU' | 'CA' | 'JP' | 'SG';

export interface RegionProfile {
  code: RegionCode;
  name: string;
  accessibilityStandard: string;
  axeTags: string[];
  privacyStandard: string;
  securityStandard: string;
  manualPrivacyLabel: string;
}

export interface AccessibilityViolation {
  id: string;
  impact: ImpactLevel;
  description: string;
  help: string;
  helpUrl: string;
  tags: string[];
  nodes: {
    target: string[];
    html: string;
    failureSummary?: string;
  }[];
}

export interface NetworkFailure {
  url: string;
  status: number;
  method: string;
  resourceType: string;
}

export interface BrokenImage {
  src: string;
  alt: string;
}

export interface BrokenLink {
  url: string;
  text: string;
  status: number | 'TIMEOUT_OR_ERROR';
}

export interface PreConsentCookie {
  name: string;
  domain: string;
  isThirdParty: boolean;
}

export interface PreConsentTracker {
  category: 'Analytics / Ads' | 'External Font CDN' | 'Social / Pixel';
  host: string;
  url: string;
}

export interface EPrivacyChecks {
  cookiesBeforeConsent: PreConsentCookie[];
  thirdPartyTrackers: PreConsentTracker[];
}

export interface SecurityHeaderChecks {
  isHttps: boolean;
  hasHsts: boolean;
  hasCsp: boolean;
  hasXContentTypeOptions: boolean;
  hasClickjackingProtection: boolean;
  hasReferrerPolicy: boolean;
  missingHeaders: string[];
}

export interface SeoAndMetaChecks {
  title: string;
  hasTitle: boolean;
  metaDescription: string;
  hasMetaDescription: boolean;
  htmlLang: string;
  hasHtmlLang: boolean;
  hasViewportMeta: boolean;
}

export interface ScanOptions {
  url: string;
  clientName?: string;
  region?: RegionCode;
  timeoutMs?: number;
  maxPages?: number;
}

export interface PageCrawlSummary {
  url: string;
  httpStatus: number | null;
  violationCount: number;
  consoleErrors: number;
  networkFailures: number;
}

export interface ScanResult {
  url: string;
  finalUrl: string;
  clientName: string;
  region: RegionProfile;
  regionMismatchWarning?: string;
  scannedAt: string;
  loadTimeMs: number;
  httpStatus: number | null;
  score: number;
  status: 'PASS' | 'NEEDS_ATTENTION' | 'FAIL';
  accessibility: {
    standard: string;
    violationCount: number;
    byImpact: Record<'critical' | 'serious' | 'moderate' | 'minor', number>;
    violations: AccessibilityViolation[];
  };
  consoleErrors: string[];
  pageErrors: string[];
  networkFailures: NetworkFailure[];
  brokenImages: BrokenImage[];
  brokenLinks: BrokenLink[];
  linksChecked: number;
  ePrivacy: EPrivacyChecks;
  securityHeaders: SecurityHeaderChecks;
  seoMeta: SeoAndMetaChecks;
  pagesScanned: PageCrawlSummary[];
  screenshots: {
    desktopBase64: string;
    mobileBase64: string;
  };
}
