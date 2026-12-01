export type UserRole = "admin" | "student";

export type StudyLevel = "High School" | "Associate" | "Bachelor" | "Master";
export type AcademicTrack =
  | "STEM"
  | "Engineering"
  | "Computer Science"
  | "Business"
  | "Health Sciences"
  | "Humanities";
export type RequestedAidTier = "Full (100%)" | "Half (50%)" | "Partial (25%)" | "None";
export type RegionOption = "Northeast" | "Midwest" | "South" | "West" | "International";
export type ApplicationStatus = "Pending" | "Approved" | "Waitlisted" | "Rejected";

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  full_name: string;
  student_code?: string | null;
}

export interface StudentRecord {
  id: number;
  student_code: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  city_address?: string | null;
  region: RegionOption;
  academic_year: number;
  study_level: StudyLevel;
  academic_track: AcademicTrack;
  requested_aid_tier: RequestedAidTier;
  gpa: number;
  exam_score: number;
  family_income: number;
  dependents: number;
  distance_km: number;
  status: ApplicationStatus;
  decision_notes?: string | null;
  financial_capacity_score?: number | null;
  recommended_scholarship_tier?: string | null;
  recommended_scholarship_pct?: number | null;
  scholarship_confidence?: number | null;
  enrollment_likelihood?: string | null;
  enrollment_confidence?: number | null;
  created_at: string;
  updated_at: string;
}

export interface StudentCreatePayload {
  first_name: string;
  last_name: string;
  email: string;
  password?: string;
  phone?: string;
  city_address?: string;
  region: RegionOption;
  academic_year: number;
  study_level: StudyLevel;
  academic_track: AcademicTrack;
  requested_aid_tier: RequestedAidTier;
  gpa: number;
  exam_score: number;
  family_income: number;
  dependents: number;
  distance_km: number;
}

export interface SimulationInput {
  gpa: number;
  exam_score: number;
  family_income: number;
  dependents: number;
  distance_km: number;
  region: RegionOption;
}

export interface PredictionResult {
  inputs: SimulationInput;
  financial_capacity: {
    score: number;
    band: string;
  };
  scholarship_recommendation: {
    tier_index: number;
    tier_label: string;
    percentage: number;
    description: string;
    confidence: number;
    class_probabilities: Record<string, number>;
  };
  enrollment_likelihood: {
    tier_index: number;
    tier_label: string;
    description: string;
    confidence: number;
    class_probabilities: Record<string, number>;
  };
  factors: Array<{
    factor: string;
    impact: string;
    detail: string;
  }>;
}

export interface QuotaRecord {
  academic_year: number;
  total_slots: number;
  budget_notes?: string | null;
  approved_count: number;
  remaining_slots: number;
  created_at: string;
  updated_at: string;
}

export interface RankedCandidate {
  rank: number;
  within_quota: boolean;
  student_code: string;
  full_name: string;
  email: string;
  academic_track: string;
  study_level: string;
  region: string;
  gpa: number;
  exam_score: number;
  family_income: number;
  dependents: number;
  requested_aid_tier: string;
  financial_capacity_score: number;
  recommended_scholarship_tier: string;
  recommended_scholarship_pct: number;
  scholarship_confidence: number;
  enrollment_likelihood: string;
  enrollment_confidence: number;
  model_votes: number;
  in_lr_top: boolean;
  in_dt_top: boolean;
  in_svm_top: boolean;
  is_consensus: boolean;
  scores: {
    linear_regression: number;
    decision_tree: number;
    svm: number;
    composite: number;
  };
}

export interface RankingResponse {
  academic_year: number;
  total_quota: number;
  approved_count: number;
  remaining_slots: number;
  pending_count: number;
  consensus_count: number;
  consensus_candidates: RankedCandidate[];
  merged_ranking: RankedCandidate[];
  model_rankings: {
    linear_regression: RankedCandidate[];
    decision_tree: RankedCandidate[];
    svm: RankedCandidate[];
  };
}

export interface StatisticsSummary {
  academic_year: number;
  total_students: number;
  reviewed_count: number;
  review_rate: number;
  mean_financial_capacity: number;
  mean_gpa: number;
  mean_family_income: number;
  active_quota: number;
  approved_in_active_year: number;
  remaining_quota: number;
  status_distribution: Record<string, number>;
  scholarship_distribution: Record<string, number>;
  enrollment_distribution: Record<string, number>;
  region_distribution: Record<string, number>;
  track_distribution: Record<string, number>;
}

export interface ModelEvaluationReport {
  trained_at: string;
  dataset: {
    total_rows: number;
    train_rows: number;
    test_rows: number;
    seed: number;
    features: string[];
    gpa_mean: number;
    exam_score_mean: number;
    family_income_median: number;
    scholarship_distribution: Record<string, number>;
    enrollment_distribution: Record<string, number>;
  };
  models: {
    linear_regression: {
      model_key: string;
      display_name: string;
      task_type: string;
      target: string;
      description: string;
      r2: number;
      rmse: number;
      mae: number;
      mean_actual: number;
      mean_predicted: number;
      feature_weights: Array<{ feature: string; weight: number }>;
      role?: string;
      algorithm?: string;
      strengths?: string[];
      tradeoffs?: string[];
    };
    decision_tree: {
      model_key: string;
      display_name: string;
      task_type: string;
      target: string;
      description: string;
      classes: string[];
      accuracy: number;
      precision_weighted: number;
      recall_weighted: number;
      f1_weighted: number;
      confusion_matrix: number[][];
      feature_importances: Array<{ feature: string; importance: number }>;
      role?: string;
      algorithm?: string;
      strengths?: string[];
      tradeoffs?: string[];
    };
    svm: {
      model_key: string;
      display_name: string;
      task_type: string;
      target: string;
      description: string;
      classes: string[];
      accuracy: number;
      precision_weighted: number;
      recall_weighted: number;
      f1_weighted: number;
      confusion_matrix: number[][];
      feature_weights: Array<{ feature: string; importance: number }>;
      role?: string;
      algorithm?: string;
      strengths?: string[];
      tradeoffs?: string[];
    };
  };
}
