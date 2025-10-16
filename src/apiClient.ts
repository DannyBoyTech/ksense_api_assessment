import axios, { AxiosResponse } from 'axios';
import { PatientsResponse, SubmissionResponse, Config, Patient } from './types';

export class ApiClient {
  private config: Config;

  constructor(config: Config) {
    this.config = config;
  }

  /**
   * Fetches all patients from the API with retry logic
   * Handles rate limiting (429) and server errors (500/503)
   */
  async fetchAllPatients(): Promise<Patient[]> {
    const allPatients: Patient[] = [];
    let currentPage = 1;
    let hasNext = true;

    console.log('Starting to fetch patient data...');

    while (hasNext) {
      try {
        console.log(`Fetching page ${currentPage}...`);
        
        const response = await this.fetchPatientsWithRetry(currentPage);
        console.log(`Raw response for page ${currentPage}:`, JSON.stringify(response, null, 2));
        
        // Handle different response formats
        let patients: any[];
        let hasNextPage: boolean;
        
        if (response.data) {
          // Standard format: { data: [...], pagination: {...} }
          patients = response.data;
          hasNextPage = response.pagination?.hasNext || false;
        } else if (response.patients) {
          // Alternative format: { patients: [...], current_page: ..., per_page: ... }
          patients = response.patients;
          const currentPageNum = response.current_page || currentPage;
          const totalPages = Math.ceil((response.total_records || 0) / (response.per_page || 5));
          hasNextPage = currentPageNum < totalPages;
        } else {
          throw new Error('Unexpected response format');
        }
        
        console.log(`Page ${currentPage} response:`, {
          patientsCount: patients ? patients.length : 0,
          hasNext: hasNextPage
        });
        
        if (patients && patients.length > 0) {
          allPatients.push(...patients);
        }
        
        hasNext = hasNextPage;
        currentPage++;
        
        // Add delay between requests to avoid rate limiting
        if (hasNext) {
          await this.delay(this.config.rateLimitDelay);
        }
        
      } catch (error) {
        console.error(`Failed to fetch page ${currentPage} after all retries:`, error);
        throw error;
      }
    }

    console.log(`Successfully fetched ${allPatients.length} patients from ${currentPage - 1} pages`);
    return allPatients;
  }

  /**
   * Fetches a single page of patients with retry logic
   */
  private async fetchPatientsWithRetry(page: number): Promise<PatientsResponse> {
    let lastError: Error | null = null;
    
    for (let attempt = 1; attempt <= this.config.maxRetries; attempt++) {
      try {
        const response = await this.fetchPatientsPage(page);
        return response;
      } catch (error) {
        lastError = error as Error;
        
        // Check if it's a rate limit error
        if ((error as Error).message.includes('Rate limit exceeded')) {
          const retryAfterMatch = (error as Error).message.match(/Retry after (\d+) seconds/);
          if (retryAfterMatch) {
            const retryAfterSeconds = parseInt(retryAfterMatch[1]);
            console.log(`Rate limited. Waiting ${retryAfterSeconds} seconds before retry...`);
            await this.delay(retryAfterSeconds * 1000);
            continue; // Don't count this as a failed attempt
          }
        }
        
        if (attempt < this.config.maxRetries) {
          const delay = this.config.retryDelay * attempt; // Exponential backoff
          console.log(`Attempt ${attempt} failed, retrying in ${delay}ms...`);
          await this.delay(delay);
        }
      }
    }
    
    throw lastError || new Error('Failed to fetch patients after all retries');
  }

  /**
   * Fetches a single page of patients
   */
  private async fetchPatientsPage(page: number): Promise<PatientsResponse> {
    const url = `${this.config.baseUrl}/patients`;
    
    try {
      const response: AxiosResponse<PatientsResponse> = await axios.get(url, {
        headers: {
          'x-api-key': this.config.apiKey,
          'Content-Type': 'application/json'
        },
        params: {
          page: page.toString(),
          limit: '5' // Use default limit as per API documentation
        },
        timeout: 30000 // 30 second timeout
      });

      return response.data;
    } catch (error: any) {
      console.error(`API Request failed for page ${page}:`, {
        url,
        headers: { 'x-api-key': this.config.apiKey },
        params: { page: page.toString(), limit: '5' }
      });
      
      if (error.response) {
        const status = error.response.status;
        const message = error.response.data?.message || error.message;
        console.error(`Response error: ${status} - ${message}`);
        console.error('Response data:', error.response.data);
        
        if (status === 429) {
          const retryAfter = error.response.data?.retry_after || 20;
          throw new Error(`Rate limit exceeded: ${message}. Retry after ${retryAfter} seconds.`);
        } else if (status === 500 || status === 503) {
          throw new Error(`Server error (${status}): ${message}`);
        } else {
          throw new Error(`API error (${status}): ${message}`);
        }
      } else if (error.request) {
        console.error('Network error - no response received:', error.request);
        throw new Error('Network error: No response received');
      } else {
        console.error('Request setup error:', error.message);
        throw new Error(`Request error: ${error.message}`);
      }
    }
  }

  /**
   * Submits assessment results to the API
   */
  async submitAssessment(alertLists: {
    high_risk_patients: string[];
    fever_patients: string[];
    data_quality_issues: string[];
  }): Promise<SubmissionResponse> {
    const url = `${this.config.baseUrl}/submit-assessment`;
    
    try {
      const response: AxiosResponse<SubmissionResponse> = await axios.post(url, alertLists, {
        headers: {
          'x-api-key': this.config.apiKey,
          'Content-Type': 'application/json'
        },
        timeout: 30000 // 30 second timeout
      });

      return response.data;
    } catch (error: any) {
      if (error.response) {
        const status = error.response.status;
        const message = error.response.data?.message || error.message;
        
        // Handle specific API error cases
        if (error.response.data?.error === 'Maximum attempts reached. You have completed all 3 allowed attempts.') {
          throw new Error(`Assessment submission limit reached: ${error.response.data.error}`);
        }
        
        throw new Error(`Submission error (${status}): ${message}`);
      } else if (error.request) {
        throw new Error('Network error during submission: No response received');
      } else {
        throw new Error(`Submission request error: ${error.message}`);
      }
    }
  }

  /**
   * Utility method to add delay
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
