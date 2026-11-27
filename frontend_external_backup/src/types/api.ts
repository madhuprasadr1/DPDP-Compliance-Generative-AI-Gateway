export type SecurityDecision = "PASS" | "FAIL" | "UNKNOWN";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: string;
  org_id: string;
  org_name: string;
  department: string;
  permissions: string[];
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: UserProfile;
}

export interface DetectedEntity {
  entity_type: string;
  category_tier: "mandatory" | "extended";
  start: number;
  end: number;
  confidence: number;
  recognizer: string;
  normalized_value?: string;
  matched_text?: string;
}

export interface AnalyzeResponse {
  request_id: string;
  entity_count: number;
  mandatory_entity_types: string[];
  extended_entity_types: string[];
  detections: DetectedEntity[];
  processing_ms: number;
}

export interface PlaceholderSummary {
  placeholder: string;
  entity_type: string;
  category_tier: "mandatory" | "extended";
  occurrence_count: number;
  confidence: number;
  recognizer: string;
}

export interface RestorationReport {
  restoration_status: string;
  authorized: boolean;
  restored_count: number;
  valid_placeholders_found: string[];
  missing_placeholders: string[];
  unknown_or_forged_placeholders: string[];
  newly_generated_pii_count: number;
  newly_generated_pii_types: string[];
}

export interface ProcessResponse {
  request_id: string;
  status: string;
  document_category: string;
  purpose: string;
  provider: string;
  model: string;
  policy_version: number;
  security_decision: SecurityDecision;
  security_reason: string;
  sanitized_outbound_payload: string;
  outbound_payload_sha256: string;
  placeholders: PlaceholderSummary[];
  detected_entity_counts: Record<string, number>;
  raw_llm_response?: string | null;
  final_response?: string | null;
  restoration?: RestorationReport | null;
  mapping_expires_at?: string | null;
  local_processing_ms: number;
  llm_latency_ms: number;
  total_latency_ms: number;
}

export interface PrivacyPolicy {
  id: string;
  organization_id: string;
  name: string;
  purpose: string;
  version: number;
  is_active: boolean;
  allowed_providers: string[];
  blocked_entities: string[];
  mask_entities: string[];
  allow_restoration_roles: string[];
  retention_days: number;
  mapping_ttl_seconds: number;
  updated_at: string;
}

export interface ProviderStatus {
  name: string;
  configured: boolean;
  allowlisted: boolean;
  default_model: string;
  status: string;
}

export interface AuditSummary {
  request_id: string;
  organization_id: string;
  user_id?: string | null;
  purpose: string;
  document_category: string;
  provider: string;
  model: string;
  status: string;
  security_decision?: string | null;
  detected_entity_count: number;
  detected_entity_types: Record<string, number>;
  local_processing_ms: number;
  total_latency_ms: number;
  created_at: string;
}

export interface AuditDetail extends AuditSummary {
  policy_id?: string | null;
  policy_version: number;
  mapping_expires_at?: string | null;
  outbound_audit?: {
    security_decision: string;
    decision_reason: string;
    sanitized_payload_hash: string;
    sanitized_payload_text: string;
    transmitted: boolean;
    checks_summary: Record<string, boolean>;
  } | null;
  response_audit?: {
    provider_status: string;
    restoration_status: string;
    restored_count: number;
    missing_placeholders: string[];
    unknown_placeholders: string[];
    newly_generated_pii_count: number;
    newly_generated_pii_types: string[];
  } | null;
  detected_entities_metadata: Array<{
    entity_type: string;
    category_tier: string;
    placeholder: string;
    start: number;
    end: number;
    confidence: number;
    recognizer: string;
  }>;
  security_events: Array<{
    id: string;
    event_type: string;
    severity: string;
    outcome: string;
    details: Record<string, unknown>;
    created_at: string;
  }>;
}

export interface SecurityEventItem {
  id: string;
  request_id?: string | null;
  event_type: string;
  severity: string;
  outcome: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface EvaluationReport {
  dataset_version: string;
  detector_version: string;
  total_documents: number;
  total_ground_truth_entities?: number;
  overall_precision: number;
  overall_recall: number;
  overall_f1: number;
  outbound_leakage_count: number;
  reinsertion_accuracy: number;
  p50_latency_ms: number;
  p95_latency_ms: number;
  fail_closed_pass_rate: number;
  entity_metrics?: Record<
    string,
    {
      tier: string;
      tp: number;
      fp: number;
      fn: number;
      precision: number;
      recall: number;
      f1: number;
    }
  >;
  report_payload?: EvaluationReport;
}

export interface MetricsOverview {
  total_requests: number;
  protected_requests: number;
  blocked_requests: number;
  total_entities_detected: number;
  entity_breakdown: Record<string, number>;
  security_events_count: number;
  avg_local_processing_ms: number;
  p95_local_processing_ms: number;
  latest_evaluation?: EvaluationReport | null;
}

export interface DatasetSample {
  doc_id: string;
  category: string;
  purpose: string;
  title: string;
  text: string;
}

export interface HealthStatus {
  status: string;
  environment: string;
  components: {
    database: string;
    redis_vault: string;
    local_pii_detector: string;
  };
}
