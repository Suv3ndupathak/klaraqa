export type ImpactLevel = 'critical' | 'serious' | 'moderate' | 'minor' | 'unknown';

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
  timeoutMs?: number;
}

export interface ScanResult {
  url: string;
  finalUrl: string;
  clientName: string;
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
  seoMeta: SeoAndMetaChecks;
  screenshots: {
    desktopBase64: string;
    mobileBase64: string;
  };
}
