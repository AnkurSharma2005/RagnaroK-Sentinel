export interface VerificationResult {
  regulatory_verdict?: string;
  operational_verdict?: string;
  final_verdict?: string;
  regulatory_rationale?: string;
  operational_rationale?: string;
  final_rationale?: string;
}

export interface MapItem {
  id: number;
  circular_id: string;
  requirement: string;
  original_department?: string;
  due_date?: string;
  verification_criteria?: string;
  assigned_departments?: string[];
  routing_reasoning?: string;
  execution_proposals?: unknown[];
  verification_result?: VerificationResult;
  status: string;
  clause_reference?: string;
  action_type?: string;
  success_metric?: string;
  evidence_type?: string;
}

export interface Circular {
  circular_id: string;
  ref_num: string;
  date?: string;
  url?: string;
  status?: string;
  maps?: MapItem[];
}

export interface DashboardStats {
  total_circulars?: number;
  total_maps?: number;
  map_status_breakdown?: Record<string, number>;
  pending_tasks?: number;
  verified_maps?: number;
  departments_active?: number;
}

export interface AuditLog {
  id: number;
  actor: string;
  action: string;
  target_type: string;
  target_id?: string;
  details?: VerificationResult & Record<string, unknown>;
  timestamp: string;
}

export interface Department {
  name: string;
  role?: string;
  description?: string;
  [key: string]: unknown;
}

export interface ReadinessEntry {
  department: string;
  score: number;
  overdue_count?: number;
  [key: string]: unknown;
}

export interface RagWeights {
  dense: number;
  sparse: number;
  graph: number;
  metadata: number;
}

export interface RagResultChunk {
  text: string;
  score: number;
  source_file: string;
  page_number?: number | null;
  sources?: string[];
  retriever_scores?: Record<string, number>;
}

export interface RagQueryResponse {
  query: string;
  answer: string;
  results: RagResultChunk[];
  context: string;
  top_k: number;
  weights: RagWeights;
}
