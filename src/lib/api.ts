import axios, { AxiosInstance, AxiosError } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
const API_KEY = process.env.NEXT_PUBLIC_API_KEY || 'DEMO';

export interface Document {
  id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentsResponse {
  documents: Document[];
  total: number;
  limit: number;
  offset: number;
}

export interface SearchResponse {
  documents: Document[];
  total: number;
  query: string;
}

export interface CreateDocumentRequest {
  title: string;
  content: string;
}

export interface UpdateDocumentRequest {
  title?: string;
  content?: string;
}

export interface HealthResponse {
  status: string;
  database: string;
  timestamp: string;
}

export interface Filing {
  REPID: string;
  FORM: string;
  COMID: string;
  COM_NAME: string;
  FILED_DATE: string | null;
  TIMESTAMP: string | null;
  FROM_DATE: string | null;
  THROUGH_DATE: string | null;
  MD5: string;
  SUPERCEDED: string;
  PREVID: string | null;
  RPTCODE: string;
  EF: string;
  VERSION: string;
  FILED: string;
  RPTNUM: number;
  STARTING: string | null;
  ENDING: string | null;
  USED: string;
  LAST_UPDATE_DATE: string | null;
  CREATE_DT: string | null;
  EXCLUDE_IND: string;
}

export interface FilingsResponse {
  comid: string;
  filings: Filing[];
  total: number;
  limit: number;
  offset: number;
}

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': API_KEY,
      },
    });

    // Response interceptor for rate limit headers
    this.client.interceptors.response.use(
      (response) => {
        // Log rate limit info if available
        const rateLimit = response.headers['x-ratelimit-limit'];
        const rateLimitRemaining = response.headers['x-ratelimit-remaining'];
        
        if (rateLimit && rateLimitRemaining) {
          console.log(`Rate Limit: ${rateLimitRemaining}/${rateLimit}`);
        }
        
        return response;
      },
      (error) => {
        return Promise.reject(error);
      }
    );
  }

  // Health check
  async healthCheck(): Promise<HealthResponse> {
    const response = await this.client.get<HealthResponse>('/health');
    return response.data;
  }

  // Get all documents
  async getDocuments(limit: number = 10, offset: number = 0): Promise<DocumentsResponse> {
    const response = await this.client.get<DocumentsResponse>('/documents', {
      params: { limit, offset },
    });
    return response.data;
  }

  // Get document by ID
  async getDocument(id: number): Promise<Document> {
    const response = await this.client.get<Document>(`/documents/${id}`);
    return response.data;
  }

  // Create document
  async createDocument(data: CreateDocumentRequest): Promise<{ message: string; document_id: number }> {
    const response = await this.client.post('/documents', data);
    return response.data;
  }

  // Update document
  async updateDocument(id: number, data: UpdateDocumentRequest): Promise<{ message: string }> {
    const response = await this.client.put(`/documents/${id}`, data);
    return response.data;
  }

  // Delete document
  async deleteDocument(id: number): Promise<{ message: string }> {
    const response = await this.client.delete(`/documents/${id}`);
    return response.data;
  }

  // Search documents
  async searchDocuments(query: string, limit: number = 10): Promise<SearchResponse> {
    const response = await this.client.get<SearchResponse>('/documents/search', {
      params: { q: query, limit },
    });
    return response.data;
  }

  // NEW: Get filings by COMID
async getFilingsByComid(comid: string, limit: number = 100, offset: number = 0): Promise<FormsResponse> {
  const response = await this.client.get<FormssResponse>(`/forms/${comid}`, {
    params: { limit, offset },
  });
  return response.data;
}

  // Handle API errors
  handleError(error: unknown): string {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<{ error?: string; message?: string }>;
      
      if (axiosError.response) {
        // Server responded with error
        const data = axiosError.response.data;
        return data?.message || data?.error || 'An error occurred';
      } else if (axiosError.request) {
        // Request made but no response
        return 'Unable to connect to the server. Please check if the backend is running.';
      } else {
        // Something else happened
        return axiosError.message;
      }
    }
    
    return 'An unexpected error occurred';
  }
}

export const apiClient = new ApiClient();
