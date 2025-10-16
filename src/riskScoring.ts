import { Patient, RiskScore, BloodPressureReading } from './types';

/**
 * Parses blood pressure string and returns systolic/diastolic values
 * Handles various formats: "120/80", "150/", "/90", "INVALID", etc.
 */
export function parseBloodPressure(bp: string | null): BloodPressureReading {
  if (!bp || bp.trim() === '') {
    return { systolic: null, diastolic: null, isValid: false };
  }

  const trimmed = bp.trim();
  
  // Check for non-numeric values
  if (trimmed === 'INVALID' || trimmed === 'N/A' || trimmed === 'TEMP_ERROR' || 
      trimmed === 'invalid' || trimmed === 'unknown') {
    return { systolic: null, diastolic: null, isValid: false };
  }

  // Handle formats like "150/" or "/90"
  if (trimmed.endsWith('/')) {
    const systolic = parseInt(trimmed.slice(0, -1));
    return { 
      systolic: isNaN(systolic) ? null : systolic, 
      diastolic: null, 
      isValid: !isNaN(systolic) 
    };
  }
  
  if (trimmed.startsWith('/')) {
    const diastolic = parseInt(trimmed.slice(1));
    return { 
      systolic: null, 
      diastolic: isNaN(diastolic) ? null : diastolic, 
      isValid: !isNaN(diastolic) 
    };
  }

  // Handle normal format "120/80"
  const parts = trimmed.split('/');
  if (parts.length === 2) {
    const systolic = parseInt(parts[0]);
    const diastolic = parseInt(parts[1]);
    
    return {
      systolic: isNaN(systolic) ? null : systolic,
      diastolic: isNaN(diastolic) ? null : diastolic,
      isValid: !isNaN(systolic) && !isNaN(diastolic)
    };
  }

  return { systolic: null, diastolic: null, isValid: false };
}

/**
 * Calculates blood pressure risk score
 * Returns 0-3 points based on hypertension stages
 */
export function calculateBloodPressureScore(patient: Patient): number {
  const bpReading = parseBloodPressure(patient.blood_pressure);
  
  if (!bpReading.isValid || bpReading.systolic === null || bpReading.diastolic === null) {
    return 0; // Invalid/Missing Data
  }

  const systolic = bpReading.systolic;
  const diastolic = bpReading.diastolic;

  // Normal: Systolic <120 AND Diastolic <80 — 0 points
  if (systolic < 120 && diastolic < 80) {
    return 0;
  }

  // Elevated: Systolic 120-129 AND Diastolic <80 — 1 point
  if (systolic >= 120 && systolic <= 129 && diastolic < 80) {
    return 1;
  }

  // Stage 1: Systolic 130-139 OR Diastolic 80-89 — 2 points
  if ((systolic >= 130 && systolic <= 139) || (diastolic >= 80 && diastolic <= 89)) {
    return 2;
  }

  // Stage 2: Systolic ≥140 OR Diastolic ≥90 — 3 points
  if (systolic >= 140 || diastolic >= 90) {
    return 3;
  }

  return 0;
}

/**
 * Calculates temperature risk score
 * Returns 0-2 points based on fever levels
 */
export function calculateTemperatureScore(patient: Patient): number {
  const temp = patient.temperature;
  
  // Check for invalid/missing data
  if (temp === null || temp === undefined || temp === '') {
    return 0;
  }

  // Handle string values
  if (typeof temp === 'string') {
    const trimmed = temp.trim();
    if (trimmed === 'TEMP_ERROR' || trimmed === 'invalid' || trimmed === 'unknown' || 
        trimmed === 'INVALID' || trimmed === 'N/A') {
      return 0;
    }
    
    const numericTemp = parseFloat(trimmed);
    if (isNaN(numericTemp)) {
      return 0;
    }
    
    return calculateTempScoreFromNumber(numericTemp);
  }

  // Handle numeric values
  if (typeof temp === 'number') {
    return calculateTempScoreFromNumber(temp);
  }

  return 0; // Invalid data
}

function calculateTempScoreFromNumber(temp: number): number {
  // Normal: ≤99.5°F — 0 points
  if (temp <= 99.5) {
    return 0;
  }

  // Low Fever: 99.6-100.9°F — 1 point
  if (temp >= 99.6 && temp <= 100.9) {
    return 1;
  }

  // High Fever: ≥101.0°F — 2 points
  if (temp >= 101.0) {
    return 2;
  }

  return 0;
}

/**
 * Calculates age risk score
 * Returns 0-2 points based on age groups
 */
export function calculateAgeScore(patient: Patient): number {
  const age = patient.age;
  
  // Check for invalid/missing data
  if (age === null || age === undefined || age === '') {
    return 0;
  }

  // Handle string values
  if (typeof age === 'string') {
    const trimmed = age.toString().trim();
    if (trimmed === 'unknown' || trimmed === 'INVALID' || trimmed === 'N/A') {
      return 0;
    }
    
    const numericAge = parseInt(trimmed);
    if (isNaN(numericAge)) {
      return 0;
    }
    
    return calculateAgeScoreFromNumber(numericAge);
  }

  // Handle numeric values
  if (typeof age === 'number') {
    return calculateAgeScoreFromNumber(age);
  }

  return 0; // Invalid data
}

function calculateAgeScoreFromNumber(age: number): number {
  // Under 40: (<40 years) — 0 points
  if (age < 40) {
    return 0;
  }

  // 40-65: (40-65 years, inclusive) — 1 point
  if (age >= 40 && age <= 65) {
    return 1;
  }

  // Over 65: (>65 years) — 2 points
  if (age > 65) {
    return 2;
  }

  return 0;
}

/**
 * Checks if patient has data quality issues
 */
export function hasDataQualityIssues(patient: Patient): boolean {
  // Check blood pressure
  const bpReading = parseBloodPressure(patient.blood_pressure);
  if (!bpReading.isValid || bpReading.systolic === null || bpReading.diastolic === null) {
    return true;
  }

  // Check temperature
  const temp = patient.temperature;
  if (temp === null || temp === undefined || temp === '') {
    return true;
  }
  if (typeof temp === 'string') {
    const trimmed = temp.trim();
    if (trimmed === 'TEMP_ERROR' || trimmed === 'invalid' || trimmed === 'unknown' || 
        trimmed === 'INVALID' || trimmed === 'N/A') {
      return true;
    }
    const numericTemp = parseFloat(trimmed);
    if (isNaN(numericTemp)) {
      return true;
    }
  }

  // Check age
  const age = patient.age;
  if (age === null || age === undefined || age === '') {
    return true;
  }
  if (typeof age === 'string') {
    const trimmed = age.toString().trim();
    if (trimmed === 'unknown' || trimmed === 'INVALID' || trimmed === 'N/A') {
      return true;
    }
    const numericAge = parseInt(trimmed);
    if (isNaN(numericAge)) {
      return true;
    }
  }

  return false;
}

/**
 * Calculates complete risk score for a patient
 */
export function calculateRiskScore(patient: Patient): RiskScore {
  const bloodPressureScore = calculateBloodPressureScore(patient);
  const temperatureScore = calculateTemperatureScore(patient);
  const ageScore = calculateAgeScore(patient);
  const totalScore = bloodPressureScore + temperatureScore + ageScore;
  const hasDataQualityIssuesFlag = hasDataQualityIssues(patient);

  return {
    bloodPressureScore,
    temperatureScore,
    ageScore,
    totalScore,
    hasDataQualityIssues: hasDataQualityIssuesFlag
  };
}
