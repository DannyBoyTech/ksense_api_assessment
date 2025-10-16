// Patient data structure from API
export interface Patient {
  patient_id: string;
  name: string;
  age: number | string | null;
  gender: string;
  blood_pressure: string | null;
  temperature: number | string | null;
  visit_date: string;
  diagnosis: string;
  medications: string;
}

// API response structure - handles both formats
export interface PatientsResponse {
  data?: Patient[];
  patients?: Patient[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
  current_page?: number;
  per_page?: number;
  total_records?: number;
  count?: number;
  metadata?: {
    timestamp: string;
    version: string;
    requestId: string;
  };
}

// Risk scoring results
export interface RiskScore {
  bloodPressureScore: number;
  temperatureScore: number;
  ageScore: number;
  totalScore: number;
  hasDataQualityIssues: boolean;
}

// Alert lists for submission
export interface AlertLists {
  high_risk_patients: string[];
  fever_patients: string[];
  data_quality_issues: string[];
}

// Submission response
export interface SubmissionResponse {
  success: boolean;
  message: string;
  results: {
    score: number;
    percentage: number;
    status: string;
    breakdown: {
      high_risk: {
        score: number;
        max: number;
        correct: number;
        submitted: number;
        matches: number;
      };
      fever: {
        score: number;
        max: number;
        correct: number;
        submitted: number;
        matches: number;
      };
      data_quality: {
        score: number;
        max: number;
        correct: number;
        submitted: number;
        matches: number;
      };
    };
    feedback: {
      strengths: string[];
      issues: string[];
    };
    attempt_number: number;
    remaining_attempts: number;
    is_personal_best: boolean;
    can_resubmit: boolean;
  };
}

// Blood pressure parsing result
export interface BloodPressureReading {
  systolic: number | null;
  diastolic: number | null;
  isValid: boolean;
}

// Configuration
export interface Config {
  apiKey: string;
  baseUrl: string;
  maxRetries: number;
  retryDelay: number;
  rateLimitDelay: number;
}
