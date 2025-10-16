import { Patient, AlertLists } from './types';
import { calculateRiskScore, hasDataQualityIssues } from './riskScoring';

/**
 * Analyzes patients and generates alert lists based on risk criteria
 */
export class PatientAnalyzer {
  private patients: Patient[];

  constructor(patients: Patient[]) {
    this.patients = patients;
  }

  /**
   * Generates all alert lists for submission
   */
  generateAlertLists(): AlertLists {
    const highRiskPatients = this.getHighRiskPatients();
    const feverPatients = this.getFeverPatients();
    const dataQualityIssues = this.getDataQualityIssues();

    console.log(`Analysis Results:`);
    console.log(`- High-risk patients (score ≥4): ${highRiskPatients.length}`);
    console.log(`- Fever patients (temp ≥99.6°F): ${feverPatients.length}`);
    console.log(`- Data quality issues: ${dataQualityIssues.length}`);

    return {
      high_risk_patients: highRiskPatients,
      fever_patients: feverPatients,
      data_quality_issues: dataQualityIssues
    };
  }

  /**
   * Gets patients with total risk score ≥ 4
   */
  private getHighRiskPatients(): string[] {
    const highRiskPatients: string[] = [];

    for (const patient of this.patients) {
      const riskScore = calculateRiskScore(patient);
      
      if (riskScore.totalScore >= 4) {
        highRiskPatients.push(patient.patient_id);
        console.log(`High-risk patient: ${patient.patient_id} (score: ${riskScore.totalScore})`);
      }
    }

    return highRiskPatients;
  }

  /**
   * Gets patients with temperature ≥ 99.6°F
   */
  private getFeverPatients(): string[] {
    const feverPatients: string[] = [];

    for (const patient of this.patients) {
      if (this.hasFever(patient)) {
        feverPatients.push(patient.patient_id);
        console.log(`Fever patient: ${patient.patient_id} (temp: ${patient.temperature}°F)`);
      }
    }

    return feverPatients;
  }

  /**
   * Gets patients with data quality issues
   */
  private getDataQualityIssues(): string[] {
    const dataQualityIssues: string[] = [];

    for (const patient of this.patients) {
      if (hasDataQualityIssues(patient)) {
        dataQualityIssues.push(patient.patient_id);
        console.log(`Data quality issue: ${patient.patient_id}`);
      }
    }

    return dataQualityIssues;
  }

  /**
   * Checks if a patient has fever (temperature ≥ 99.6°F)
   */
  private hasFever(patient: Patient): boolean {
    const temp = patient.temperature;
    
    // Handle invalid/missing data
    if (temp === null || temp === undefined || temp === '') {
      return false;
    }

    // Handle string values
    if (typeof temp === 'string') {
      const trimmed = temp.trim();
      if (trimmed === 'TEMP_ERROR' || trimmed === 'invalid' || trimmed === 'unknown' || 
          trimmed === 'INVALID' || trimmed === 'N/A') {
        return false;
      }
      
      const numericTemp = parseFloat(trimmed);
      if (isNaN(numericTemp)) {
        return false;
      }
      
      return numericTemp >= 99.6;
    }

    // Handle numeric values
    if (typeof temp === 'number') {
      return temp >= 99.6;
    }

    return false;
  }

  /**
   * Generates detailed analysis report
   */
  generateAnalysisReport(): {
    totalPatients: number;
    highRiskCount: number;
    feverCount: number;
    dataQualityIssuesCount: number;
    riskScoreDistribution: { [score: number]: number };
  } {
    const riskScoreDistribution: { [score: number]: number } = {};
    let highRiskCount = 0;
    let feverCount = 0;
    let dataQualityIssuesCount = 0;

    for (const patient of this.patients) {
      const riskScore = calculateRiskScore(patient);
      
      // Count risk score distribution
      riskScoreDistribution[riskScore.totalScore] = 
        (riskScoreDistribution[riskScore.totalScore] || 0) + 1;
      
      // Count high-risk patients
      if (riskScore.totalScore >= 4) {
        highRiskCount++;
      }
      
      // Count fever patients
      if (this.hasFever(patient)) {
        feverCount++;
      }
      
      // Count data quality issues
      if (hasDataQualityIssues(patient)) {
        dataQualityIssuesCount++;
      }
    }

    return {
      totalPatients: this.patients.length,
      highRiskCount,
      feverCount,
      dataQualityIssuesCount,
      riskScoreDistribution
    };
  }

  /**
   * Prints detailed analysis report to console
   */
  printAnalysisReport(): void {
    const report = this.generateAnalysisReport();
    
    console.log('\n=== PATIENT ANALYSIS REPORT ===');
    console.log(`Total patients analyzed: ${report.totalPatients}`);
    console.log(`High-risk patients (score ≥4): ${report.highRiskCount}`);
    console.log(`Fever patients (temp ≥99.6°F): ${report.feverCount}`);
    console.log(`Data quality issues: ${report.dataQualityIssuesCount}`);
    
    console.log('\nRisk Score Distribution:');
    Object.entries(report.riskScoreDistribution)
      .sort(([a], [b]) => parseInt(a) - parseInt(b))
      .forEach(([score, count]) => {
        console.log(`  Score ${score}: ${count} patients`);
      });
    
    console.log('===============================\n');
  }
}
