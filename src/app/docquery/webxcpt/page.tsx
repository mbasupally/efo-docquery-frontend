'use client';

import React, { useState, useEffect } from 'react';
import { Search, Filter, X, User, Building2, MapPin, Loader2 } from 'lucide-react';
import {
  WebCommitteeSearchParams,
  CommitteeSearchResult,
  WebCommitteeSearchResponse,
  US_STATES,
  PARTY_OPTIONS,
  OFFICE_OPTIONS,
  SEARCH_TYPE_OPTIONS,
  SearchFormState,
} from '@/lib/api/web-committee-search.ts';

export default function WebCommitteeSearchPage() {
  const [searchType, setSearchType] = useState<'advanced' | 'name' | 'state-party' | 'office'>('name');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<CommitteeSearchResult[]>([]);
  const [meta, setMeta] = useState<WebCommitteeSearchResponse['meta'] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [nameSearch, setNameSearch] = useState('');
  const [nameSearchType, setNameSearchType] = useState<'committee' | 'candidate' | 'both'>('both');

  const [statePartyState, setStatePartyState] = useState('');
  const [statePartyParty, setStatePartyParty] = useState('');

  const [officeType, setOfficeType] = useState<'H' | 'S' | 'P'>('H');
  const [officeState, setOfficeState] = useState('');
  const [officeDistrict, setOfficeDistrict] = useState('');
  const [officeParty, setOfficeParty] = useState('');

  const [advancedParams, setAdvancedParams] = useState<WebCommitteeSearchParams>({
    limit: 20,
  });

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000';

  // Handle hash navigation for search type toggle
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash === 'name-search') {
        setSearchType('name');
      } else if (hash === 'state-party') {
        setSearchType('state-party');
      } else if (hash === 'office-search') {
        setSearchType('office');
      } else if (hash === 'advanced-search') {
        setSearchType('advanced');
      }
    };

    // Check hash on initial load
    handleHashChange();

    // Listen for hash changes
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Update hash when searchType changes
  const handleSearchTypeChange = (type: 'advanced' | 'name' | 'state-party' | 'office') => {
    setSearchType(type);
    const hashMap = {
      'name': 'name-search',
      'state-party': 'state-party',
      'office': 'office-search',
      'advanced': 'advanced-search'
    };
    window.location.hash = hashMap[type];
  };

  const handleAdvancedSearch = async () => {
    setLoading(true);
    setError(null);

    try {
      const queryParams = new URLSearchParams();
      Object.entries(advancedParams).forEach(([key, value]) => {
        if (value) {
          queryParams.append(key, String(value));
        }
      });

      const response = await fetch(
        `${API_BASE_URL}/api/v1/web_cmte_search/search?${queryParams.toString()}`,
        {
          headers: {
            'X-API-Key': process.env.NEXT_PUBLIC_API_KEY || '',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Search failed');
      }

      const data: WebCommitteeSearchResponse = await response.json();
      setResults(data.data);
      setMeta(data.meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setResults([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  };

  const handleNameSearch = async () => {
    if (!nameSearch.trim()) {
      setError('Please enter a name to search');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const queryParams = new URLSearchParams({
        name: nameSearch,
        type: nameSearchType,
        limit: '20',
      });

      const response = await fetch(
        `${API_BASE_URL}/api/v1/web_cmte_search/search/by-name?${queryParams.toString()}`,
        {
          headers: {
            'X-API-Key': process.env.NEXT_PUBLIC_API_KEY || '',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Search failed');
      }

      const data: WebCommitteeSearchResponse = await response.json();
      setResults(data.data);
      setMeta(data.meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setResults([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  };

  const handleStatePartySearch = async () => {
    if (!statePartyState || !statePartyParty) {
      setError('Please select both state and party');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const queryParams = new URLSearchParams({
        state: statePartyState,
        party: statePartyParty,
        limit: '20',
      });

      const response = await fetch(
        `${API_BASE_URL}/api/v1/web_cmte_search/search/by-state-party?${queryParams.toString()}`,
        {
          headers: {
            'X-API-Key': process.env.NEXT_PUBLIC_API_KEY || '',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Search failed');
      }

      const data: WebCommitteeSearchResponse = await response.json();
      setResults(data.data);
      setMeta(data.meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setResults([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  };

  const handleOfficeSearch = async () => {
    setLoading(true);
    setError(null);

    try {
      const queryParams = new URLSearchParams({
        office: officeType,
        limit: '20',
      });

      if (officeState) queryParams.append('office_state', officeState);
      if (officeDistrict) queryParams.append('district', officeDistrict);
      if (officeParty) queryParams.append('party', officeParty);

      const response = await fetch(
        `${API_BASE_URL}/api/v1/web_cmte_search/search/by-office?${queryParams.toString()}`,
        {
          headers: {
            'X-API-Key': process.env.NEXT_PUBLIC_API_KEY || '',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Search failed');
      }

      const data: WebCommitteeSearchResponse = await response.json();
      setResults(data.data);
      setMeta(data.meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setResults([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    switch (searchType) {
      case 'name':
        handleNameSearch();
        break;
      case 'state-party':
        handleStatePartySearch();
        break;
      case 'office':
        handleOfficeSearch();
        break;
      case 'advanced':
        handleAdvancedSearch();
        break;
    }
  };

  const clearResults = () => {
    setResults([]);
    setMeta(null);
    setError(null);
  };

  const renderSearchForm = () => {
    switch (searchType) {
      case 'name':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search Name
              </label>
              <input
                type="text"
                value={nameSearch}
                onChange={(e) => setNameSearch(e.target.value)}
                placeholder="Enter committee or candidate name"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search Type
              </label>
              <div className="flex gap-3">
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="both"
                    checked={nameSearchType === 'both'}
                    onChange={(e) => setNameSearchType(e.target.value as 'committee' | 'candidate' | 'both')}
                    className="mr-2"
                  />
                  <span className="text-sm">Both</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="committee"
                    checked={nameSearchType === 'committee'}
                    onChange={(e) => setNameSearchType(e.target.value as 'committee' | 'candidate' | 'both')}
                    className="mr-2"
                  />
                  <span className="text-sm">Committee Only</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="candidate"
                    checked={nameSearchType === 'candidate'}
                    onChange={(e) => setNameSearchType(e.target.value as 'committee' | 'candidate' | 'both')}
                    className="mr-2"
                  />
                  <span className="text-sm">Candidate Only</span>
                </label>
              </div>
            </div>
          </div>
        );

      case 'state-party':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                State
              </label>
              <select
                value={statePartyState}
                onChange={(e) => setStatePartyState(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select State</option>
                {US_STATES.map((state) => (
                  <option key={state.value} value={state.value}>
                    {state.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Party
              </label>
              <select
                value={statePartyParty}
                onChange={(e) => setStatePartyParty(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select Party</option>
                {PARTY_OPTIONS.map((party) => (
                  <option key={party.value} value={party.value}>
                    {party.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        );

      case 'office':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Office Type
                </label>
                <select
                  value={officeType}
                  onChange={(e) => setOfficeType(e.target.value as 'H' | 'S' | 'P')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {OFFICE_OPTIONS.map((office) => (
                    <option key={office.value} value={office.value}>
                      {office.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  State (Optional)
                </label>
                <select
                  value={officeState}
                  onChange={(e) => setOfficeState(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">All States</option>
                  {US_STATES.map((state) => (
                    <option key={state.value} value={state.value}>
                      {state.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  District (Optional)
                </label>
                <input
                  type="text"
                  value={officeDistrict}
                  onChange={(e) => setOfficeDistrict(e.target.value)}
                  placeholder="e.g., 01"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Party (Optional)
                </label>
                <select
                  value={officeParty}
                  onChange={(e) => setOfficeParty(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">All Parties</option>
                  {PARTY_OPTIONS.map((party) => (
                    <option key={party.value} value={party.value}>
                      {party.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        );

      case 'advanced':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Committee Name
                </label>
                <input
                  type="text"
                  value={advancedParams.cmte_name || ''}
                  onChange={(e) =>
                    setAdvancedParams({ ...advancedParams, cmte_name: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Candidate Name
                </label>
                <input
                  type="text"
                  value={advancedParams.cand_name || ''}
                  onChange={(e) =>
                    setAdvancedParams({ ...advancedParams, cand_name: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  State
                </label>
                <select
                  value={advancedParams.state || ''}
                  onChange={(e) =>
                    setAdvancedParams({ ...advancedParams, state: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">All States</option>
                  {US_STATES.map((state) => (
                    <option key={state.value} value={state.value}>
                      {state.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Party
                </label>
                <select
                  value={advancedParams.party || ''}
                  onChange={(e) =>
                    setAdvancedParams({ ...advancedParams, party: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">All Parties</option>
                  {PARTY_OPTIONS.map((party) => (
                    <option key={party.value} value={party.value}>
                      {party.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Office
                </label>
                <select
                  value={advancedParams.office || ''}
                  onChange={(e) =>
                    setAdvancedParams({ ...advancedParams, office: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">All Offices</option>
                  {OFFICE_OPTIONS.map((office) => (
                    <option key={office.value} value={office.value}>
                      {office.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Filer ID
                </label>
                <input
                  type="text"
                  value={advancedParams.filer_id || ''}
                  onChange={(e) =>
                    setAdvancedParams({ ...advancedParams, filer_id: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Candidate ID
                </label>
                <input
                  type="text"
                  value={advancedParams.cand_id || ''}
                  onChange={(e) =>
                    setAdvancedParams({ ...advancedParams, cand_id: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="u-padding--left u-padding--right tab-interface">
        {/* Header */}
        <header className="main">
          <h1 className="entity__name content__section--narrow">
            Committee Search
          </h1>
          <div className="heading--section">
            <span className="t-data t-bold entity__type">
              Search for FEC committees using various criteria
            </span>
          </div>
        </header>

        <div className="data-container__wrapper">
          <nav className="sidebar side-nav-alt">
            <ul className="tablist" role="tablist" data-name="tab">
              <li className="side-nav__item" role="presentation">
                <a className="side-nav__link" role="tab" data-name="search" tabIndex={0} aria-controls="panel1" href="#section-1" aria-selected="true">Search</a>
                <ul>
                  <li><a href="#name-search">Name Search</a></li>
                  <li><a href="#state-party">State & Party</a></li>
                  <li><a href="#office-search">Office Search</a></li>
                  <li><a href="#advanced-search">Advanced Search</a></li>
                  <li><a href="#results-section">Results</a></li>
                </ul>
              </li>
            </ul>
          </nav>

          <section id="section-1">
            {/* Search Section */}
            <div className="slab slab--inline slab--neutral u-padding--left u-padding--right">
              <div className="heading--section heading--with-action">
                <h3 className="heading__left">Search Committees</h3>
              </div>
              <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          {/* Search Type Tabs */}
          <div className="flex flex-wrap gap-2 mb-6">
            <button
              onClick={() => {
                handleSearchTypeChange('name');
                clearResults();
              }}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                searchType === 'name'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <User className="inline-block w-4 h-4 mr-2" />
              Name Search
            </button>
            <button
              onClick={() => {
                handleSearchTypeChange('state-party');
                clearResults();
              }}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                searchType === 'state-party'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <MapPin className="inline-block w-4 h-4 mr-2" />
              State & Party
            </button>
            <button
              onClick={() => {
                handleSearchTypeChange('office');
                clearResults();
              }}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                searchType === 'office'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Building2 className="inline-block w-4 h-4 mr-2" />
              Office Search
            </button>
            <button
              onClick={() => {
                handleSearchTypeChange('advanced');
                clearResults();
              }}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                searchType === 'advanced'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Filter className="inline-block w-4 h-4 mr-2" />
              Advanced Search
            </button>
          </div>

          {/* Search Form */}
          {renderSearchForm()}

          {/* Search Button */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', marginTop: '1.5rem' }}>
            <button
              type="button"
              onClick={handleSearch}
              disabled={loading}
              className="button button--cta"
            >
              {loading ? 'Searching...' : 'Search'}
            </button>
            <button
              type="button"
              onClick={() => {
                clearResults();
                setNameSearch('');
                setNameSearchType('both');
                setStatePartyState('');
                setStatePartyParty('');
                setOfficeType('H');
                setOfficeState('');
                setOfficeDistrict('');
                setOfficeParty('');
                setAdvancedParams({ limit: 20 });
              }}
              className="button button--alt"
            >
              Clear
            </button>
          </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Results Table */}
        {meta && (
          <div id="results-section" className="entity__figure row">
            <div className="heading--section heading--with-action">
              <h3 className="heading__left">Search Results</h3>
              <div className="u-float-right" style={{ marginBottom: '1rem' }}>
                <span className="t-sans">
                  Showing {meta.count} of {meta.total_matches} results
                </span>
              </div>
            </div>

            {results.length === 0 ? (
              <div className="text-center py-12">
                <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No results found</p>
              </div>
            ) : (
              <div id="DataTables_Table_0_wrapper" className="dataTables_wrapper no-footer dataTables_wrapper--panel">
                <div className="panel__main">
                  <table className="data-table data-table--heading-borders data-table--entity u-margin--top dataTable no-footer">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Committee Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Filer ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Candidate ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Party
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Office
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Location
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Treasurer
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {results.map((result, index) => (
                      <tr key={`${result.filer_id}-${index}`} className="hover:bg-gray-50 cursor-pointer transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="text-sm font-medium text-gray-900">{result.committee_name}</div>
                          </div>
                          {result.committee_type && (
                            <div className="text-xs text-gray-500">
                              Type: {result.committee_type}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="text-xs text-gray-500">
                              {result.filer_id}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center text-sm text-gray-900">
                            {result.candidate_id || '-'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {result.party ? (
                            <span
                              className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                result.party === 'DEM'
                                  ? 'bg-blue-100 text-blue-800'
                                  : result.party === 'REP'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}
                            >
                              {result.party}
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {result.office ? (
                            <div>
                              <div>
                                {result.office === 'H'
                                  ? 'House'
                                  : result.office === 'S'
                                  ? 'Senate'
                                  : result.office === 'P'
                                  ? 'President'
                                  : result.office}
                              </div>
                              {result.house_state && result.house_district && (
                                <div className="text-xs text-gray-500 mt-1">
                                  {result.house_state}-{result.house_district}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {result.city || result.state ? (
                            <div>
                              <div>{result.city}</div>
                              <div className="text-xs text-gray-500">{result.state}</div>
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {result.treasurer_name || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            )}
          </div>
        )}
        </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}