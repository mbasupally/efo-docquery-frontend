/**
 * Shared types and interfaces for FEC DocQuery API
 */

// Committee details interface - used across all schedule types
export interface CommitteeDetails {
  candidateFirstName: string | null;
  candidateLastName: string | null;
  candidateMiddleName: string | null;
  candidatePrefixName: string | null;
  candidateSuffixName: string | null;
  city: string;
  committeeId: string;
  committeeName: string;
  entity: string;
  filingType: string;
  formType: string;
  reportId: number;
  state: string;
  streetAddress1: string;
  streetAddress2: string | null;
  zipCode: string;
}

// Pagination metadata interface - used across all schedule types
export interface PaginationMeta {
  page: number;
  perPage: number;
  totalRecords: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// Column metadata interface - used across all schedule types
export interface ScheduleColumn {
  apiFieldName: string;
  description: string;
  position: number;
}

// Error response interface - used across all API endpoints
export interface ErrorResponse {
  error: string;
  message?: string;
  details?: {
    owner?: string;
    tableName?: string;
    lineNumber?: string;
  };
}

// Query parameters for pagination - used across all schedule types
export interface PaginationParams {
  page?: number;
  perPage?: number;
}
