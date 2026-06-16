'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Breadcrumbs from '@/components/Breadcrumbs';
import {
  FileText,
  Download,
  Calendar,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Building2,
  MapPin,
  User,
  Info,
} from 'lucide-react';
import { committeeApi, CommitteeDetail } from '@/lib/api/committee';
import { candidateApi, CandidateDetail } from '@/lib/api/candidate';

interface Form {
  repid: string;
  form: string;
  comid: string;
  com_name: string;
  filed_date: string | null;
  timestamp: string | null;
  from_date: string | null;
  through_date: string | null;
  md5: string;
  superceded: string | null;
  previd: string | null;
  rptcode: string;
  ef: string;
  version: string;
  filed: string;
  rptnum: string;
  starting: number | null;
  ending: number | null;
  used: string;
  last_update_date: string | null;
  create_dt: string | null;
  exclude_ind: string | null;
}

interface Committee {
  filerid: string;
  comnam: string;
  comtrs: string;
  comst1: string;
  comst2: string;
  comct: string;
  comst: string;
  comzip: string;
  comdes: string;
  comtype: string;
  compar: string;
  comff: string;
  comsig2: string;
  comsponsor: string;
  comcan: string;
  maxyear: string;
  hst: string;
  hido: string;
  table_ver: string | null;
  cand_election_yr: number | null;
}

interface FormsResponse {
  data: Form[];
  meta: {
    comid: string;
    count: number;
    limit: number;
    offset: number;
  };
}

interface CommitteeResponse {
  data: Committee;
}

export default function CommitteeFormsPage() {
  const router = useRouter();
  const params = useParams();
  const cand_cmte_id = params.cand_cmte_id as string;

  const [forms, setForms] = useState<Form[]>([]);
  const [committee, setCommittee] = useState<Committee | null>(null);
  const [committeeDetail, setCommitteeDetail] = useState<CommitteeDetail | null>(null);
  const [candidateDetail, setCandidateDetail] = useState<CandidateDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [committeeLoading, setCommitteeLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [showCommitteeDetails, setShowCommitteeDetails] = useState(false);
  const pageSize = 25;

  const isCommittee = cand_cmte_id?.startsWith('C') || false;

  useEffect(() => {
    if (cand_cmte_id) {
      fetchCommittee();
      fetchForms();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cand_cmte_id, currentPage]);

  const fetchCommittee = async () => {
    setCommitteeLoading(true);
    try {
      if (isCommittee) {
        const result = await committeeApi.getCommitteeById(cand_cmte_id);
        setCommitteeDetail(result);
        setCommittee({
          filerid: result.committee_id,
          comnam: result.committee_name,
          comtrs: result.treasurer_name || '',
          comst1: result.street_1 || '',
          comst2: result.street_2 || '',
          comct: result.city || '',
          comst: result.state || '',
          comzip: result.zip || '',
          comdes: result.committee_designation || '',
          comtype: result.committee_type || '',
          compar: '',
          comff: result.committee_filing_frequency || '',
          comsig2: '',
          comsponsor: '',
          comcan: '',
          maxyear: '',
          hst: '',
          hido: '',
          table_ver: null,
          cand_election_yr: null,
        });
      } else {
        const result = await candidateApi.getCandidateById(cand_cmte_id);
        setCandidateDetail(result);
        setCommittee({
          filerid: result.candidate_id,
          comnam: result.candidate_name,
          comtrs: result.candidate_district || '',
          comst1: result.street_1 || '',
          comst2: result.street_2 || '',
          comct: result.city || '',
          comst: result.state || '',
          comzip: result.zip || '',
          comdes: '',
          comtype: '',
          compar: '',
          comff: '',
          comsig2: '',
          comsponsor: '',
          comcan: '',
          maxyear: '',
          hst: result.candidate_office_state || '',
          hido: '',
          table_ver: null,
          cand_election_yr: result.cand_election_yr || null,
        });
      }
    } catch (err) {
      console.warn('Error fetching details:', err);
    } finally {
      setCommitteeLoading(false);
    }
  };

  const fetchForms = async () => {
    setLoading(true);
    setError(null);

    try {
      const offset = (currentPage - 1) * pageSize;
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/forms/${cand_cmte_id}?limit=${pageSize}&offset=${offset}`,
        {
          headers: {
            'X-API-Key': process.env.NEXT_PUBLIC_API_KEY || 'DEMO',
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch forms');
      }

      const data: FormsResponse = await response.json();
      setForms(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

const formatDate = (dateString: string | null): string => {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'N/A';

    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const year = date.getFullYear();

    return `${month}/${day}/${year}`;
  } catch {
    return 'N/A';
  }
};




  const getCommitteeTypeName = (type: string): string => {
    const types: { [key: string]: string } = {
      'H': 'House',
      'S': 'Senate',
      'P': 'Presidential',
      'N': 'PAC - Nonqualified',
      'Q': 'PAC - Qualified',
      'I': 'Independent Expenditure',
      'O': 'Super PAC',
      'U': 'Single Candidate Independent Expenditure',
      'V': 'PAC with Non-Contribution Account - Nonqualified',
      'W': 'PAC with Non-Contribution Account - Qualified',
      'X': 'Party - Nonqualified',
      'Y': 'Party - Qualified',
      'Z': 'National Party Nonfederal Account'
    };
    return types[type] || type;
  };

  const getPartyName = (code: string): string => {
    const parties: { [key: string]: string } = {
      'DEM': 'Democratic',
      'REP': 'Republican',
      'IND': 'Independent',
      'LIB': 'Libertarian',
      'GRE': 'Green',
      'UNK': 'Unknown'
    };
    return parties[code] || code;
  };

  const getFilingFrequency = (code: string): string => {
    const frequency: { [key: string]: string } = {
      'Q': 'Quarterly',
      'M': 'Monthly',
      'A': 'Terminated',
      'T': 'Terminated',
    };
    return frequency[code] || code;
  };

  const handleFormClick = (repid: string) => {
    router.push(`/docquery/forms/${cand_cmte_id}/${repid}`);
  };

  const committeeName = committee?.comnam || forms[0]?.com_name || cand_cmte_id;

  const breadcrumbItems = [
    { label: 'Home', href: 'https://www.fec.gov' },
    { label: 'Campaign finance data', href: 'https://www.fec.gov/data/' },
    { label: 'Committee profiles', href: '/docquery' },
    { label: committeeName, href: `/docquery/forms/${cand_cmte_id}` },
  ];



  return (
    <>
     <Breadcrumbs items={breadcrumbItems} />
      <div className="u-padding--left u-padding--right tab-interface">
          <header className="main">
            <h1 className="entity__name content__section--narrow">{committeeName}</h1>
                <div className="heading--section">
                  {isCommittee && committeeDetail?.committee_filing_frequency && (
                    <>
                      <span className="t-data t-bold entity__type">
                        <span className={
                          committeeDetail.committee_filing_frequency === 'M' || committeeDetail.committee_filing_frequency === 'Q'
                            ? 'is-active-status'
                            : 'is-terminated-status'
                        }>
                          {committeeDetail.committee_filing_frequency === 'M' || committeeDetail.committee_filing_frequency === 'Q'
                            ? 'Active'
                            : 'Terminated'}
                          {' - '}
                          {getFilingFrequency(committeeDetail.committee_filing_frequency)}
                        </span>
                      </span>
                      {committeeDetail.committee_type && (
                          <span className="t-data t-bold entity__type">
                            {getCommitteeTypeName(committeeDetail.committee_type)}
                          </span>
                      )}
                    </>
                  )}

                  {!isCommittee && candidateDetail && (
                    <>
                      {candidateDetail.candidate_district && (
                        <span className="t-data t-bold entity__type">
                          District: {candidateDetail.candidate_district}
                        </span>
                      )}
                      {candidateDetail.candidate_office_state && (
                        <>
                          {candidateDetail.candidate_district && ' | '}
                          <span className="t-data t-bold entity__type">
                            Office State: {candidateDetail.candidate_office_state}
                          </span>
                        </>
                      )}
                    </>
                  )}
                  <span className="t-data t-bold entity__type">ID: {cand_cmte_id}</span>
                </div>
          </header>

        <div className="data-container__wrapper">
            <nav class="sidebar side-nav-alt">
              <ul class="tablist" role="tablist" data-name="tab">
                <li class="side-nav__item" role="presentation">
                  <a class="side-nav__link" role="tab" data-name="filings" tabindex="0" aria-controls="panel1" href="#section-1" aria-selected="true">Filings</a>
                    <ul>
                        <li><a href="#reports">Regularly filed reports</a></li>
                        <li><a href="#notices">24- and 48-hour reports</a></li>
                        <li><a href="#statements">Statements of organization</a></li>
                        <li><a href="#other">Other documents</a></li>

                    </ul>
                </li>
              </ul>
            </nav>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6">
              <div className="flex items-center">
                <AlertCircle className="w-6 h-6 text-red-600 mr-3" />
                <div>
                  <h3 className="text-lg font-semibold text-red-900">Error Loading Forms</h3>
                  <p className="text-sm text-red-700 mt-1">{error}</p>
                </div>
              </div>
            </div>
          )}

          {loading && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12">
              <div className="flex flex-col items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mb-4"></div>
                <p className="text-gray-600">Loading forms...</p>
              </div>
            </div>
          )}

          {!loading && !error && forms.length === 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12">
              <div className="text-center">
                <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Forms Found</h3>
                <p className="text-gray-600">
                  No forms are available for committee {cand_cmte_id}
                </p>
              </div>
            </div>
          )}

          {!loading && !error && forms.length > 0 && (
            <>
              <section id="section-1">
                  <h2 id="section-1-heading" className="text-lg font-semibold text-gray-900">Electronic Filings</h2>
                  <p className="text-sm text-gray-500 mt-1">
                    Complete electronic filing history for this committee
                  </p>
                <div className="slab slab--inline slab--neutral u-padding--left u-padding--right">
                 <div id="reports" className="entity__figure row">
                  <div className="heading--section heading--with-action">
                  <h3 class="heading__left">Regularly filed reports</h3>
                  </div>
                  <div id="DataTables_Table_0_wrapper" className="dataTables_wrapper no-footer dataTables_wrapper--panel">
                    <div className="panel__main">
                      <table className="data-table data-table--heading-borders data-table--entity u-margin--top dataTable no-footer">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Form Type
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              FEC ID
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Filed Date
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Coverage Start Date
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Coverage End Date
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Report Type
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Image Number
                            </th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {forms.map((form) => (
                            <tr
                              key={form.repid}
                              className="hover:bg-gray-50 cursor-pointer transition-colors"
                              onClick={() => handleFormClick(form.repid)}
                            >
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center">
                                    <div className="text-sm font-medium text-gray-900">
                                      {form.form}
                                    </div>
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center">
                                    <div className="text-xs text-gray-500">
                                      {form.repid}
                                    </div>
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center text-sm text-gray-900">
                                  {formatDate(form.filed_date)}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {form.from_date ? (
                                    <div>{formatDate(form.from_date)}</div>
                                ) : (
                                  'N/A'
                                )}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {form.through_date ? (
                                  <div>
                                     {formatDate(form.through_date)}
                                  </div>
                                ) : (
                                  'N/A'
                                )}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className="text-sm font-mono text-gray-900">
                                  {form.rptcode || 'N/A'}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex flex-col gap-1">
                                  {form.ef === 'Y' && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                                      E-Filed
                                    </span>
                                  )}
                                  {form.superceded && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                                      Superseded
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleFormClick(form.repid);
                                  }}
                                  className="text-primary-600 hover:text-primary-900 inline-flex items-center"
                                >
                                  View Details
                                  <Download className="w-4 h-4 ml-1" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="results-info">
                        <div class="dataTables_length" id="DataTables_Table_0_length"><label>Results per page: <select name="DataTables_Table_0_length" aria-controls="DataTables_Table_0" class=""><option value="100">100</option><option value="10">10</option></select></label></div>
                        <div className="dataTables_paginate paging_simple">
                            <div className="dataTables_info">
                              Showing page <span className="font-semibold">{currentPage}</span>
                              {' '}- <span className="font-semibold">{forms.length}</span> forms
                            </div>
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                              >
                                <ChevronLeft className="w-4 h-4 mr-1" />
                                Previous
                              </button>
                              <span className="px-4 py-2 text-sm text-gray-700">
                                Page {currentPage}
                              </span>
                              <button
                                onClick={() => setCurrentPage((p) => p + 1)}
                                disabled={forms.length < pageSize}
                                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                              >
                                Next
                                <ChevronRight className="w-4 h-4 ml-1" />
                              </button>
                            </div>
                          </div>
                    </div>
                  </div>

                </div>
                <div id= "notices" className="entity__figure row">
                <h3 class="heading__left">24- and 48-hour reports</h3>
                </div>
                <div id= "statements" className="entity__figure row">
                <h3 class="heading__left">Statements of organization </h3>
                </div>
                <div id= "other" className="entity__figure row">
                <h3 class="heading__left">Other</h3>
                </div>


                </div>
              </section>


            </>
          )}
      </div>


      <footer className="mt-16 bg-white border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-sm text-gray-500">
            EFO DocQuery - Federal Election Commission
          </p>
        </div>
      </footer>
  </div>
    </>
  );
}