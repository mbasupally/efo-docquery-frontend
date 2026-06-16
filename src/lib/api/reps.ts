import { apiClient } from './client';

export interface Report {
  report_id: string;
  form_type: string;
  committee_id: string;
  committee_name: string;
  filed_date: string;
  coverage_from_date: string;
  coverage_through_date: string;
  report_code: string;
  superceded: string;
  version?: string;
}

export interface ReportDetail extends Report {
  amendment_ind: string;
  timestamp: string;
  report_type: string;
  report_number: string;
  starting_image_number: string;
  ending_image_number: string;
  md5_hash: string;
  previous_report_id: string;
  exclude_indicator: string;
}

export interface SummaryLine {
  line_number: string | null;
  description: string;
  column_a: number | string | null;
  column_b: number | string | null;
  line_order?: number;
}

export interface CategoryColumns {
  column_a: string;
  column_b: string;
}

export interface CategorySection {
  header: string;
  subheader?: string;
  columns: CategoryColumns;
  lines: SummaryLine[];
}

export interface FormDetails {
  committeeDetails: {
    committeeId: string;
    committeeName: string;
  };
  committeeName: string;
  street1: string;
  street2: string;
  city: string;
  state: string;
  zip: string;
  committeeId: string;
  multiCandidateInfo?: string;
  reportType: string;
  amendmentInd: string;
  filedDate: string;
  summaryPage: string;
  coveragePeriod: string;
  treasurer: string;
  signDate: string;
  formType: string;
  formInfo: string;
  reportId: number;
  electionDate?: string;
  electionState?: string;
}

export interface CategorizedSummary {
  FORM_DETAILS: FormDetails;
  RECEIPTS: CategorySection;
  DISBURSEMENTS: CategorySection;
  CONTRIBUTION_EXPENDITURES: CategorySection;
  SUMMARY: CategorySection;
}

export interface SummaryResponse {
  data: CategorizedSummary;
  meta: {
    report_id: string;
    count: number;
    categories: {
      RECEIPTS: number;
      DISBURSEMENTS: number;
      CONTRIBUTION_EXPENDITURES: number;
      SUMMARY: number;
    };
  };
}

export interface SearchRepsParams {
  query: string;
  form?: string;
  limit?: number;
  offset?: number;
}

export interface GetRepsByCommitteeParams {
  form?: string;
  limit?: number;
  offset?: number;
}

export const repsApi = {
  searchReps: async (params: SearchRepsParams) => {
    const response = await apiClient.get('/reps/search', { params });
    return response.data;
  },

  getRepById: async (repid: string) => {
    const response = await apiClient.get(`/reps/${repid}`);
    return response.data;
  },

  getRepsByCommittee: async (comid: string, params?: GetRepsByCommitteeParams) => {
    const response = await apiClient.get(`/reps/committee/${comid}`, { params });
    return response.data;
  },

  getSummaryLines: async (repid: string): Promise<SummaryResponse> => {
    const response = await apiClient.get(`/reps/summary/${repid}`);
    return response.data;
  },
};