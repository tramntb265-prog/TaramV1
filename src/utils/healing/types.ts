export type CandidateSchemaVersion = 'v2';

export type UiZone =
  | 'form'
  | 'section'
  | 'table'
  | 'navigation'
  | 'dialog'
  | 'toolbar'
  | 'menu'
  | 'list'
  | 'unknown';

export type HealingIntent =
  | 'click'
  | 'fill'
  | 'hover'
  | 'select'
  | 'visibility'
  | 'existence'
  | 'text-match';

export type HealingActionType =
  | 'click'
  | 'fill'
  | 'hover'
  | 'select'
  | 'assertVisible'
  | 'assertHidden'
  | 'assertText';

export type LocatorStrategy =
  | 'testId'
  | 'role'
  | 'label'
  | 'placeholder'
  | 'text'
  | 'css'
  | 'name'
  | 'id';

export interface StructuredLocator {
  strategy: LocatorStrategy;
  value: string;
  options?: {
    name?: string;
    exact?: boolean;
  };
}

export interface FailedElement {
  tag?: string;
  text?: string;
  role?: string;
  action?: HealingActionType;
  intent?: HealingIntent;
  attributes?: Record<string, string>;
  originalLocator?: string;
  structuredLocator?: StructuredLocator;
  hadParentChain?: boolean;
  context?: {
    uiZone?: UiZone;
    section?: string;
    heading?: string;
    dialogTitle?: string;
    hierarchyContext?: CandidateHierarchyContext;
  };
}

export interface CandidateLabelContext {
  text?: string;
  source:
    | 'aria-label'
    | 'for-attribute'
    | 'wrapping-label'
    | 'sibling-text'
    | 'none';
  distance?: number;
}

export interface CandidateFormContext {
  id?: string;
  name?: string;
  method?: string;
  action?: string;
}

export interface CandidateHierarchyContext {
  parentPath: string[];
  landmarks: string[];
  nearestContainer?: string;
}

export interface CandidateContext {
  section?: string;
  heading?: string;
  form?: CandidateFormContext;
  label?: CandidateLabelContext;
  uiZone: UiZone;
  hierarchyContext: CandidateHierarchyContext;
  rowText?: string;
  dialogTitle?: string;
  menuContext?: string;
  nearbyLabels?: string[];
  containerText?: string;
  accessibleName?: string;
}

export interface CandidateScoreBreakdown {
  deterministic: number;
  components?: {
    text: number;
    role: number;
    stableAttr: number;
    context: number;
  };
}

export interface Candidate {
  schemaVersion: CandidateSchemaVersion;
  id: number;
  tag: string;
  text: string;
  score: number;
  playwrightLocator: string;
  structuredLocator: StructuredLocator;
  attributes: Record<string, string>;
  reasons: string[];
  context: CandidateContext;
  scoreBreakdown?: CandidateScoreBreakdown;
}

/** AI returns a single recommendation – not scores for every candidate */
export interface AiHealingDecision {
  candidateId: number;
  confidence: number;
  reason: string[];
}

export type DecisionOutcome =
  | 'ACCEPT'
  | 'REJECT_LOW_EVIDENCE'
  | 'REJECT_AI_CONFLICT'
  | 'REJECT_NO_CANDIDATE'
  | 'ACCEPT_HEURISTIC'
  | 'ACCEPT_CACHE';

export interface HealingResult {
  healed: boolean;
  retrySucceeded: boolean;
  originalLocator?: string;
  selectedCandidate?: Candidate;
  attemptedCandidates: Candidate[];
  scoreBreakdown?: Candidate['scoreBreakdown'];
  confidence?: number;
  reasoning?: string[];
  locatorUsed?: string;
  error?: string;
  fromCache?: boolean;
  decisionOutcome?: DecisionOutcome;
  aiDecision?: AiHealingDecision;
}

export interface RetryPlan {
  threshold: number;
  topCandidates: Candidate[];
  filteredCandidates: Candidate[];
  decisionOutcome: DecisionOutcome;
  decisionReason: string;
  aiDecision?: AiHealingDecision;
}

export interface HealingExecutionReport {
  timestamp: string;
  failedLocator: string;
  intent: HealingIntent;
  domSnapshotRef: string;
  candidateList: Candidate[];
  scoringBreakdown: Array<{
    candidateId: number;
    deterministic: number;
    aiSelected: boolean;
    aiConfidence?: number;
    decision: string;
    reasons: string[];
  }>;
  selectedCandidate?: Candidate;
  aiDecision?: AiHealingDecision;
  decisionOutcome?: DecisionOutcome;
  decisionReason?: string;
  retryResult: {
    success: boolean;
    attempts: number;
    locatorUsed?: string;
    error?: string;
    fromCache?: boolean;
  };
}

export interface ExtractCandidatesRequest {
  failedElement: FailedElement;
  domSnapshot: string;
}

export interface HealingCacheEntry {
  originalLocator: string;
  healedLocator: string;
  structuredLocator?: StructuredLocator;
  confidence: number;
  testName?: string;
  pageUrl?: string;
  timestamp: string;
  hitCount: number;
}
