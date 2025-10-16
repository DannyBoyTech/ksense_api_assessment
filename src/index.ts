import { ApiClient } from './apiClient';
import { PatientAnalyzer } from './patientAnalysis';
import { AssessmentSubmitter } from './assessmentSubmitter';
import { Config } from './types';

/**
 * Main execution function for the patient risk assessment
 */
async function runAssessment(): Promise<void> {
  console.log('🏥 Ksense Patient Risk Assessment System');
  console.log('==========================================\n');

  // Configuration
  const config: Config = {
    apiKey: 'ak_ac4eea4b20a5fccbf607f91c11c510996ef865c484d260c2',
    baseUrl: 'https://assessment.ksensetech.com/api',
    maxRetries: 5,
    retryDelay: 2000, // 2 second base delay
    rateLimitDelay: 2000 // 2 seconds between requests to avoid rate limiting
  };

  try {
    // Initialize API client
    const apiClient = new ApiClient(config);
    
    // Step 1: Fetch all patient data
    console.log('📊 Step 1: Fetching patient data...');
    const patients = await apiClient.fetchAllPatients();
    console.log(`✅ Successfully fetched ${patients.length} patients\n`);

    // Step 2: Analyze patients and generate alert lists
    console.log('🔍 Step 2: Analyzing patients and calculating risk scores...');
    const analyzer = new PatientAnalyzer(patients);
    
    // Print detailed analysis report
    analyzer.printAnalysisReport();
    
    // Generate alert lists
    const alertLists = analyzer.generateAlertLists();
    
    console.log('📋 Generated Alert Lists:');
    console.log(`High-risk patients: [${alertLists.high_risk_patients.join(', ')}]`);
    console.log(`Fever patients: [${alertLists.fever_patients.join(', ')}]`);
    console.log(`Data quality issues: [${alertLists.data_quality_issues.join(', ')}]\n`);

    // Step 3: Submit assessment results
    console.log('📤 Step 3: Submitting assessment results...');
    const submitter = new AssessmentSubmitter(apiClient);
    const submissionResponse = await submitter.submitWithRetries(alertLists, 3);
    
    // Final results
    console.log('🎯 FINAL RESULTS:');
    console.log(`Score: ${submissionResponse.results.score} (${submissionResponse.results.percentage}%)`);
    console.log(`Status: ${submissionResponse.results.status}`);
    console.log(`Attempt: ${submissionResponse.results.attempt_number}`);
    console.log(`Remaining attempts: ${submissionResponse.results.remaining_attempts}`);
    
    if (submissionResponse.results.is_personal_best) {
      console.log('🏆 New personal best score!');
    }
    
    if (submissionResponse.results.can_resubmit) {
      console.log('🔄 You can resubmit to improve your score');
    } else {
      console.log('✅ Assessment completed - no more attempts available');
    }

  } catch (error) {
    console.error('❌ Assessment failed:', error);
    process.exit(1);
  }
}

// Run the assessment
if (require.main === module) {
  runAssessment()
    .then(() => {
      console.log('\n🎉 Assessment completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Assessment failed:', error);
      process.exit(1);
    });
}

export { runAssessment };
