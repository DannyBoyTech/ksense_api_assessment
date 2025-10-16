import { ApiClient } from './apiClient';
import { AlertLists, SubmissionResponse } from './types';

/**
 * Handles submission of assessment results with retry logic
 */
export class AssessmentSubmitter {
  private apiClient: ApiClient;

  constructor(apiClient: ApiClient) {
    this.apiClient = apiClient;
  }

  /**
   * Submits assessment results with retry logic
   */
  async submitAssessment(alertLists: AlertLists): Promise<SubmissionResponse> {
    console.log('Submitting assessment results...');
    console.log('Alert lists to submit:');
    console.log(`- High-risk patients: ${alertLists.high_risk_patients.length}`);
    console.log(`- Fever patients: ${alertLists.fever_patients.length}`);
    console.log(`- Data quality issues: ${alertLists.data_quality_issues.length}`);

    try {
      const response = await this.apiClient.submitAssessment(alertLists);
      
      console.log('\n=== SUBMISSION RESULTS ===');
      console.log(`Success: ${response.success}`);
      console.log(`Message: ${response.message}`);
      console.log(`Overall Score: ${response.results.score} (${response.results.percentage}%)`);
      console.log(`Status: ${response.results.status}`);
      console.log(`Attempt: ${response.results.attempt_number}/${response.results.attempt_number + response.results.remaining_attempts}`);
      
      console.log('\nScore Breakdown:');
      console.log(`- High-risk: ${response.results.breakdown.high_risk.score}/${response.results.breakdown.high_risk.max} (${response.results.breakdown.high_risk.correct}/${response.results.breakdown.high_risk.submitted} correct)`);
      console.log(`- Fever: ${response.results.breakdown.fever.score}/${response.results.breakdown.fever.max} (${response.results.breakdown.fever.correct}/${response.results.breakdown.fever.submitted} correct)`);
      console.log(`- Data Quality: ${response.results.breakdown.data_quality.score}/${response.results.breakdown.data_quality.max} (${response.results.breakdown.data_quality.correct}/${response.results.breakdown.data_quality.submitted} correct)`);
      
      if (response.results.feedback.strengths.length > 0) {
        console.log('\nStrengths:');
        response.results.feedback.strengths.forEach(strength => console.log(`  ${strength}`));
      }
      
      if (response.results.feedback.issues.length > 0) {
        console.log('\nIssues:');
        response.results.feedback.issues.forEach(issue => console.log(`  ${issue}`));
      }
      
      console.log(`\nCan resubmit: ${response.results.can_resubmit}`);
      console.log(`Is personal best: ${response.results.is_personal_best}`);
      console.log('========================\n');
      
      return response;
    } catch (error) {
      console.error('Failed to submit assessment:', error);
      throw error;
    }
  }

  /**
   * Submits assessment with multiple attempts if needed
   */
  async submitWithRetries(alertLists: AlertLists, maxAttempts: number = 3): Promise<SubmissionResponse> {
    let lastError: Error | null = null;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        console.log(`\n--- Submission Attempt ${attempt}/${maxAttempts} ---`);
        const response = await this.submitAssessment(alertLists);
        
        // If successful, return the response
        if (response.success) {
          return response;
        }
        
        // If not successful but we can resubmit, continue to next attempt
        if (response.results.can_resubmit && attempt < maxAttempts) {
          console.log('Assessment not successful, but can resubmit. Trying again...');
          continue;
        }
        
        // If we can't resubmit, return the response
        return response;
        
      } catch (error) {
        lastError = error as Error;
        console.error(`Attempt ${attempt} failed:`, error);
        
        if (attempt < maxAttempts) {
          console.log('Retrying submission...');
          await this.delay(2000); // Wait 2 seconds before retry
        }
      }
    }
    
    throw lastError || new Error('Failed to submit assessment after all attempts');
  }

  /**
   * Utility method to add delay
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
