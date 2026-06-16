'use client';

import { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useRouter } from 'next/navigation';
import Breadcrumbs from '@/components/Breadcrumbs';
import ScheduleSidenav from '@/components/SideNav';
import { ChevronDown, ChevronUp, ExternalLink, X } from 'lucide-react';
import { repsApi, ReportDetail } from '@/lib/api/reps';

// ============================================================================
// Type Definitions
// ============================================================================

interface Committee {
  id: string;
  name: string;
  address: {
    street1: string;
    street2: string;
    city: string;
    state: string;
    zipCode: string;
  };
}

interface Candidate {
  candidateId: string;
  candidateName: string;
  district?: number;
  electionYear?: string;
  office?: string;
  party?: string;
  state?: string | null;
}

interface Metadata {
  reportId: number;
  formType: string;
  formTitle?: string;
  formSubTitle?: string;
  amendmentIndicator?: string;
  filedDate?: string;
  imageNumber?: number;
}

interface Column {
  key: string;
  label: string;
  type: string;
}

interface SectionLine {
  lineNumber?: string;
  label?: string;
  value?: string | number | null;
  type?: string;
  displayOrder?: number;
  indent?: number;
  isTotal?: boolean;
  calculation?: string;
  hasSchedule?: boolean;
  scheduleType?: string;
  linkTo?: string;
  note?: string;
  columnA?: number | string | null;
  columnB?: number | string | null;
  columnC?: string | null;
  // F2 authorized committee columns (legacy support)
  committeeId?: string | null;
  committeeName?: string | null;
  committeeAddress?: string | null;
  // F1 joint fundraiser columns
  jfCommitteeId?: string | null;
  jfCommitteeName?: string | null;
  jfCommitteeType?: string | null;
  // F1 connected organization columns
  connectedCmteOrgId?: string | null;
  connectedCmteOrgName?: string | null;
  connectedCmteOrgAddress?: string | null;
  connectedCmteOrgRelationship?: string | null;
  // Allow any additional string keys for dynamic columns
  [key: string]: any;
}

interface Section {
  id: string;
  title: string;
  subtitle?: string;
  displayOrder: number;
  columns?: Column[];
  lines: SectionLine[];
}

interface SummaryData {
  metadata: Metadata;
  committee?: Committee;
  candidate?: Candidate;
  sections: Section[];
}

// ============================================================================
// Components
// ============================================================================

const ChevronToggle = ({ isExpanded, onClick }: { isExpanded: boolean; onClick: () => void }) => (
  <button
    onClick={onClick}
    className="p-1 hover:bg-gray-200 rounded transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
    aria-expanded={isExpanded}
    aria-label={isExpanded ? 'Collapse section' : 'Expand section'}
  >
    {isExpanded ? (
      <ChevronUp size={20} className="text-gray-700" />
    ) : (
      <ChevronDown size={20} className="text-gray-700" />
    )}
  </button>
);

// ============================================================================
// Main Component
// ============================================================================

export default function ReportDetailPage() {
  const router = useRouter();
  const params = useParams();
  const repId = params.rep_id as string;

  const [report, setReport] = useState<ReportDetail | null>(null);
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [messageModal, setMessageModal] = useState<{ isOpen: boolean; title: string; content: string }>({
    isOpen: false,
    title: '',
    content: ''
  });

  useEffect(() => {
    const fetchReportData = async () => {
      try {
        setLoading(true);
        setError(null);

        const reportResponse = await repsApi.getRepById(repId);
        setReport(reportResponse.data);

        try {
          const summaryResponse = await repsApi.getSummaryLines(repId);
          const summaryData = summaryResponse.data || summaryResponse;
          setSummary(summaryData);

          // Initialize all sections as expanded
          if (summaryData?.sections) {
            const expanded: Record<string, boolean> = {};
            summaryData.sections.forEach((section: Section) => {
              expanded[section.id] = true;
            });
            setExpandedSections(expanded);
          }
        } catch (summaryError) {
          console.error('Error fetching summary:', summaryError);
        }
      } catch (err) {
        console.error('Error fetching report:', err);
        setError(err instanceof Error ? err.message : 'Failed to load report');
      } finally {
        setLoading(false);
      }
    };

    if (repId) {
      fetchReportData();
    }
  }, [repId]);

  useEffect(() => {
    const name = summary?.candidate?.candidateName || summary?.committee?.name || report?.committeeName;
    document.title = name ? `${name} - EFO DocQuery` : 'EFO DocQuery';
    return () => { document.title = 'EFO DocQuery'; };
  }, [summary?.candidate?.candidateName, summary?.committee?.name, report?.committeeName]);

  // ============================================================================
  // Helpers
  // ============================================================================

  const formatCurrency = (value: number | null | undefined | string): string => {
    if (value === null || value === undefined || value === '') return '-';
    if (typeof value === 'string') return value;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  const handleExportJson = () => {
    if (!summary) return;
    const jsonString = JSON.stringify({ exportDate: new Date().toISOString(), ...summary }, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `FEC-${summary.metadata?.reportId || repId}-summary.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getIndentPadding = (indent?: number): string => {
    if (!indent) return '';
    return '\u00A0\u00A0\u00A0\u00A0'.repeat(indent);
  };

  const stripHtml = (html: string | undefined | null): string => {
    if (!html) return '';
    return html.replace(/<[^>]*>/g, '').trim();
  };

  const replaceYearPlaceholder = (text: string, year: number | string): string => {
    return text.replace('{REPLACE_YEAR}', String(year));
  };

  const truncateText = (text: string, maxLength: number = 150): { truncated: string; isTruncated: boolean } => {
    if (!text || text.length <= maxLength) {
      return { truncated: text || '', isTruncated: false };
    }
    return { truncated: text.substring(0, maxLength) + '...', isTruncated: true };
  };

  const openMessageModal = (title: string, content: string) => {
    setMessageModal({ isOpen: true, title, content });
  };

  const closeMessageModal = () => {
    setMessageModal({ isOpen: false, title: '', content: '' });
  };

  // Extract coverage year from report data
  const coverageYear = report?.coverageThroughDate
    ? new Date(report.coverageThroughDate).getFullYear()
    : new Date().getFullYear();

  // Generate a valid HTML id from line number (e.g., "11(a)(i)" -> "line-11-a-i")
  const getLineId = (lineNumber?: string): string | undefined => {
    if (!lineNumber) return undefined;
    // Replace parentheses and special chars with dashes, clean up
    return `line-${lineNumber.replace(/[()]/g, '-').replace(/--+/g, '-').replace(/-$/, '')}`;
  };

  // Scroll to a target - can be a section id or line id
  const scrollToTarget = (target: string) => {
    // First check if it's a section id
    const section = summary?.sections?.find(s => s.id === target);
    if (section) {
      // Expand the section first
      setExpandedSections(prev => ({ ...prev, [target]: true }));
    }

    setTimeout(() => {
      // Try to find element by id directly (for sections)
      let element = document.getElementById(target);

      // If not found, try as a line id
      if (!element) {
        element = document.getElementById(`line-${target.replace(/[()]/g, '-').replace(/--+/g, '-').replace(/-$/, '')}`);
      }

      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        // Add highlight effect
        element.style.backgroundColor = '#fef3c7';
        setTimeout(() => {
          element!.style.backgroundColor = '';
        }, 2000);
      }
    }, 100);
  };

  // Helper to get line value - handles both 'value' property and columnA/columnB
  const getLineValue = (line: SectionLine, columnKey?: string): number | string | null | undefined => {
    if (columnKey === 'columnA') return line.columnA;
    if (columnKey === 'columnB') return line.columnB;
    if (columnKey === 'value' || !columnKey) return line.value;
    // Fallback: try value first, then columnA
    return line.value ?? line.columnA;
  };

  // Render linkTo button
  const renderLinkToButton = (linkTo?: string) => {
    if (!linkTo) return null;
    return (
      <button
        onClick={() => scrollToTarget(linkTo)}
        className="ml-2 text-blue-600 hover:text-blue-800"
        title={`Go to ${linkTo}`}
      >
        <ExternalLink size={14} className="inline" />
      </button>
    );
  };

  // ============================================================================
  // Section Renderers
  // ============================================================================

  // Form Details - key/value pairs (no currency formatting)
  const renderFormDetailsSection = (section: Section) => {
    const isExpanded = expandedSections[section.id] ?? true;

    const renderValue = (line: SectionLine) => {
      const value = line.value?.toString() || '';

      // Handle message type with truncation and "View Full Message" button
      if (line.type === 'message' && value) {
        const { truncated, isTruncated } = truncateText(value, 150);
        return (
          <div>
            <span style={{ whiteSpace: 'pre-wrap' }}>{truncated}</span>
            {isTruncated && (
              <button
                onClick={() => openMessageModal(line.label, value)}
                style={{
                  marginLeft: '8px',
                  padding: '4px 12px',
                  backgroundColor: '#164f85',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#1a6bb5'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#164f85'}
              >
                View Full Message
              </button>
            )}
          </div>
        );
      }

      return value;
    };

    return (
      <table key={section.id} id={section.id} style={{ width: '100%' }}
        className="data-table data-table--heading-borders data-table--entity u-margin--top dataTable no-footer">
        <thead>
          <tr style={{ textAlign: 'left', backgroundColor: '#aeb0b5' }}>
            <th colSpan={3}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <ChevronToggle isExpanded={isExpanded} onClick={() => toggleSection(section.id)} />
                {section.title?.toUpperCase()}
              </span>
            </th>
          </tr>
          {section.subtitle && (
            <tr style={{ textAlign: 'left', backgroundColor: '#d6d7d9' }}>
              <th colSpan={3} style={{ textAlign: 'left', fontStyle: 'italic', padding: '8px' }}>
                {section.subtitle}
              </th>
            </tr>
          )}
          <tr style={{ textAlign: 'left', backgroundColor: '#d6d7d9' }}>
            <th style={{ width: '10%' }}>Line #</th>
            <th style={{ width: '40%' }}>Description</th>
            <th style={{ width: '50%' }}>Value</th>
          </tr>
        </thead>
        <tbody style={{ display: isExpanded ? '' : 'none' }}>
          {section.lines?.map((line, index) => {
            if (line.type === 'subtitle') {
              return (
                <tr key={index}>
                  <th colSpan={3} style={{ textAlign: 'center', fontStyle: 'italic', backgroundColor: '#d6d7d9' }}>
                    {replaceYearPlaceholder(stripHtml(line.label), coverageYear)}
                  </th>
                </tr>
              );
            }

            if (line.type?.startsWith('mergetd')) {
              return (
                <tr key={index} id={getLineId(line.lineNumber)}>
                  <td style={{ textAlign: 'left', fontWeight: 'bold' }}>{line.lineNumber || ''}</td>
                  <td colSpan={2} style={{ textAlign: 'left', fontWeight: 'bold' }}>
                    {getIndentPadding(line.indent)}{replaceYearPlaceholder(stripHtml(line.label), coverageYear)}
                  </td>
                </tr>
              );
            }

            return (
              <tr key={index} id={getLineId(line.lineNumber)}>
                <td style={{ textAlign: 'left', fontWeight: line.lineNumber ? 'bold' : 'normal' }}>{line.lineNumber || ''}</td>
                <td style={{ textAlign: 'left' }}>{line.label}</td>
                <td style={{ textAlign: 'left' }}>{renderValue(line)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  };

  // Single-column summary (F3P summary with 'value' property)
  const renderSingleColumnSection = (section: Section) => {
    const isExpanded = expandedSections[section.id] ?? true;
    const column = section.columns?.[0];
    const columnKey = column?.key || 'value';
    const columnLabel = column?.label;

    return (
      <table key={section.id} id={section.id} style={{ width: '100%' }}
        className="data-table data-table--heading-borders data-table--entity u-margin--top dataTable no-footer">
        <thead>
          <tr style={{ textAlign: 'left', backgroundColor: '#aeb0b5' }}>
            <th colSpan={3}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <ChevronToggle isExpanded={isExpanded} onClick={() => toggleSection(section.id)} />
                {section.title?.toUpperCase()}
              </span>
            </th>
          </tr>
          {/*section.subtitle && (
            <tr><th colSpan={3} style={{ textAlign: 'center', fontStyle: 'italic', backgroundColor: '#d6d7d9' ,  textTransform: 'uppercase'}}>{section.subtitle}</th></tr>
          )*/}
          <tr style={{ textAlign: 'left', backgroundColor: '#d6d7d9' }}>
            <th style={{ width: '10%' }}>Line #</th>
            <th style={{ width: '60%' }}>{section.subtitle}</th>
            <th style={{ width: '30%', textAlign: 'right' }}>{columnLabel}</th>
          </tr>
        </thead>
        <tbody style={{ display: isExpanded ? '' : 'none' }}>
          {section.lines?.map((line, index) => {
            if (line.type === 'subtitle') {
              return (
                <tr key={index}>
                  <th colSpan={3} style={{ textAlign: 'center', fontStyle: 'italic', backgroundColor: '#d6d7d9' }}>
                    {replaceYearPlaceholder(stripHtml(line.label), coverageYear)}
                  </th>
                </tr>
              );
            }

            if (line.type?.startsWith('mergetd')) {
              return (
                <tr key={index} id={getLineId(line.lineNumber)} style={line.isTotal ? { backgroundColor: '#f3f4f6', fontWeight: 600 } : {}}>
                  <td style={{ textAlign: 'left', fontWeight: 'bold' }}>{line.lineNumber || ''}</td>
                  <td colSpan={2} style={{ textAlign: 'left', fontWeight: 'bold' }}>
                    {getIndentPadding(line.indent)}{replaceYearPlaceholder(stripHtml(line.label), coverageYear)}
                  </td>
                </tr>
              );
            }

            const lineValue = getLineValue(line, columnKey);
            return (
              <tr
                key={index}
                id={getLineId(line.lineNumber)}
                style={line.isTotal ? { backgroundColor: '#f3f4f6', fontWeight: 600 } : {}}
              >
                <td style={{ textAlign: 'left', fontWeight: 'bold' }}>{line.lineNumber || ''}</td>
                <td style={{ textAlign: 'left' }}>
                  {getIndentPadding(line.indent)}{replaceYearPlaceholder(stripHtml(line.label), coverageYear)}
                  {renderLinkToButton(line.linkTo)}
                  {line.calculation && <><br />{getIndentPadding(line.indent)}<span style={{ fontSize: '0.85em', color: '#6b7280' }}>({line.calculation})</span></>}
                  {line.note && <><br />{getIndentPadding(line.indent)}<span style={{ fontSize: '0.85em', color: '#6b7280' }}>({line.note})</span></>}
                </td>
                <td style={{ textAlign: 'left' }}>
                  {line.type !== 'header' ? formatCurrency(lineValue as number) : ''}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  };

  // Two-column sections (Receipts, Disbursements, Summary with columnA/B)
  const renderTwoColumnSection = (section: Section) => {
    const isExpanded = expandedSections[section.id] ?? true;
    const columnALabel = section.columns?.[0]?.label || 'This Period';
    const columnBLabel = section.columns?.[1]?.label || 'Election Cycle-To-Date';

    return (
      <table key={section.id} id={section.id} style={{ width: '100%' }}
        className="data-table data-table--heading-borders data-table--entity u-margin--top dataTable no-footer">
        <thead>
          <tr style={{ textAlign: 'left', backgroundColor: '#aeb0b5' }}>
            <th colSpan={4}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <ChevronToggle isExpanded={isExpanded} onClick={() => toggleSection(section.id)} />
                {section.title?.toUpperCase()}
              </span>
            </th>
          </tr>
          {/*section.subtitle && (
            <tr><th colSpan={4} style={{ textAlign: 'center', fontStyle: 'italic', backgroundColor: '#d6d7d9', textTransform: 'uppercase'}}>{section.subtitle}</th></tr>
          )*/}
          <tr style={{ textAlign: 'left', backgroundColor: '#d6d7d9' }}>
            <th style={{ width: '10%' }}>Line #</th>
            <th style={{ width: '50%' }}>{section.subtitle}</th>
            <th style={{ width: '20%', textAlign: 'center', whiteSpace: 'pre-line' }}>{columnALabel}</th>
            <th style={{ width: '20%', textAlign: 'center', whiteSpace: 'pre-line' }}>{columnBLabel}</th>
          </tr>
        </thead>
            <tbody style={{ display: isExpanded ? '' : 'none' }}>
              {section.lines?.map((line, index) => {
                const isHeader = line.type === 'header';
                const rowStyle = line.isTotal ? { backgroundColor: '#f3f4f6', fontWeight: 600 } : {};

                if (line.type === 'subtitle') {
                  return (
                    <tr key={index}>
                      <th colSpan={4} style={{ textAlign: 'center', fontStyle: 'italic', backgroundColor: '#d6d7d9' }}>
                        {replaceYearPlaceholder(stripHtml(line.label), coverageYear)}
                      </th>
                    </tr>
                  );
                }

                if (line.type?.startsWith('mergetd')) {
                  return (
                    <tr key={index} id={getLineId(line.lineNumber)} style={rowStyle}>
                      <td style={{ textAlign: 'left', fontWeight: 'bold' }}>{line.lineNumber || ''}</td>
                      <td colSpan={3} style={{ textAlign: 'left',fontWeight: 'bold' }}>
                        {getIndentPadding(line.indent)}{replaceYearPlaceholder(stripHtml(line.label), coverageYear)}
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={index} id={getLineId(line.lineNumber)} style={rowStyle}>
                    <td style={{ textAlign: 'left', fontWeight: 'bold' }}>{line.lineNumber || ''}</td>
                    <td style={{ textAlign: 'left', fontStyle: line.indent ? 'italic' : 'normal', fontWeight: isHeader ? 600 : 'normal' }}>
                      {getIndentPadding(line.indent)}{replaceYearPlaceholder(stripHtml(line.label), coverageYear)}
                      {/*line.hasSchedule && line.scheduleType && (
                        <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded cursor-pointer hover:bg-blue-200" title={`View Schedule ${line.scheduleType}`}>
                          {line.scheduleType}
                        </span>
                      )*/}
                      {renderLinkToButton(line.linkTo)}
                      {line.calculation && <><br />{getIndentPadding(line.indent)}<span style={{ fontSize: '0.85em', color: '#6b7280' }}>({line.calculation})</span></>}
                      {line.note && <><br />{getIndentPadding(line.indent)}<span style={{ fontSize: '0.85em', color: '#6b7280' }}>({line.note})</span></>}
                    </td>
                    <td style={{ textAlign: 'right' }}>{!isHeader && line.columnA != null ? formatCurrency(line.columnA) : ''}</td>
                    <td style={{ textAlign: 'right' }}>{!isHeader && line.columnB != null ? formatCurrency(line.columnB) : ''}</td>
                  </tr>
                );
              })}
            </tbody>
      </table>
    );
  };

  // Cash Summary section (F3) - single column using columnA
  const renderCashSummarySection = (section: Section) => {
    const isExpanded = expandedSections[section.id] ?? true;
    const columnLabel = section.columns?.[0]?.label || 'Amount2';

    return (
      <table key={section.id} id={section.id} style={{ width: '100%' }}
        className="data-table data-table--heading-borders data-table--entity u-margin--top dataTable no-footer">
        <thead>
          <tr style={{ textAlign: 'left', backgroundColor: '#aeb0b5' }}>
            <th colSpan={3}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <ChevronToggle isExpanded={isExpanded} onClick={() => toggleSection(section.id)} />
                {section.title?.toUpperCase()}
              </span>
            </th>
          </tr>
          {/*section.subtitle && (
            <tr><th colSpan={3} style={{ textAlign: 'center', fontStyle: 'italic', backgroundColor: '#d6d7d9', textTransform: 'uppercase' }}>{section.subtitle}</th></tr>
          )*/}
          <tr style={{ textAlign: 'left', backgroundColor: '#d6d7d9' }}>
            <th style={{ width: '10%' }}>Line #</th>
            <th style={{ width: '60%' }}>{section.subtitle}</th>
            <th style={{ width: '300%', textAlign: 'right' }}>{columnLabel}</th>
          </tr>
        </thead>
        <tbody style={{ display: isExpanded ? '' : 'none' }}>
          {section.lines?.map((line, index) => {
            if (line.type === 'subtitle') {
              return (
                <tr key={index}>
                  <th colSpan={3} style={{ textAlign: 'center', fontStyle: 'italic', backgroundColor: '#d6d7d9' }}>
                    {replaceYearPlaceholder(stripHtml(line.label), coverageYear)}
                  </th>
                </tr>
              );
            }

            if (line.type?.startsWith('mergetd')) {
              return (
                <tr key={index} id={getLineId(line.lineNumber)} style={line.isTotal ? { backgroundColor: '#f3f4f6', fontWeight: 600 } : {}}>
                  <td style={{ textAlign: 'left', fontWeight: 'bold' }}>{line.lineNumber || ''}</td>
                  <td colSpan={2} style={{ textAlign: 'left', fontWeight: 'bold' }}>
                    {getIndentPadding(line.indent)}{replaceYearPlaceholder(stripHtml(line.label), coverageYear)}
                  </td>
                </tr>
              );
            }

            // Cash summary uses columnA for values
            const value = line.columnA ?? line.value;

            return (
              <tr
                key={index}
                id={getLineId(line.lineNumber)}
                style={line.isTotal ? { backgroundColor: '#f3f4f6', fontWeight: 600 } : {}}
              >
                <td style={{ textAlign: 'left', fontWeight: 'bold' }}>{line.lineNumber || ''}</td>
                <td style={{ textAlign: 'left' }}>
                  {getIndentPadding(line.indent)}{replaceYearPlaceholder(stripHtml(line.label), coverageYear)}
                  {renderLinkToButton(line.linkTo)}
                  {line.calculation && <><br />{getIndentPadding(line.indent)}<span style={{ fontSize: '0.85em', color: '#6b7280' }}>({line.calculation})</span></>}
                  {line.note && <><br />{getIndentPadding(line.indent)}<span style={{ fontSize: '0.85em', color: '#6b7280' }}>({line.note})</span></>}
                </td>
                <td style={{ textAlign: 'right' }}>
                  {line.type !== 'header' ? formatCurrency(value as number) : ''}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  };

  // Allocation section with committee header and states (F3P only)
  const renderAllocationSection = (section: Section) => {
    const isExpanded = expandedSections[section.id] ?? true;
    const columnALabel = section.columns?.[0]?.label || 'This Period';
    const columnBLabel = section.columns?.[1]?.label || 'Total To Date';
    const committee = summary?.committee;

    return (
      <div key={section.id}>
        {/* Committee Details Header */}
        {committee && (
          <table id={`${section.id}-header`} style={{ width: '100%' }}
            className="data-table data-table--heading-borders data-table--entity u-margin--top dataTable no-footer">
            <thead>
              <tr style={{ textAlign: 'left', backgroundColor: '#aeb0b5' }}>
                <th colSpan={3} style={{ width: '100%' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <ChevronToggle isExpanded={isExpanded} onClick={() => toggleSection(section.id)} />
                    {section.title?.toUpperCase()}
                  </span>
                </th>
              </tr>
              {/*section.subtitle && (
                <tr><th colSpan={3} style={{ textAlign: 'center', fontStyle: 'italic', backgroundColor: '#d6d7d9' , textTransform: 'uppercase'}}>{section.subtitle}</th></tr>
              )*/}
            </thead>
            <tbody style={{ display: isExpanded ? '' : 'none' }}>
              <tr>
                <td style={{ textAlign: 'left' }}><strong>Committee Name:</strong></td>
                <td colSpan={2} style={{ textAlign: 'left' }}>{committee.name}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left' }}><strong>Committee ID:</strong></td>
                <td colSpan={2} style={{ textAlign: 'left' }}>{committee.id}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left' }}><strong>Address:</strong></td>
                <td colSpan={2} style={{ textAlign: 'left' }}>
                  {committee.address?.street1}{committee.address?.street2 && `, ${committee.address.street2}`}
                </td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left' }}></td>
                <td colSpan={2} style={{ textAlign: 'left' }}>
                  {committee.address?.city}{committee.address?.state && `, ${committee.address.state}`}{committee.address?.zipCode && ` ${committee.address.zipCode}`}
                </td>
              </tr>
            </tbody>
          </table>
        )}

        {/* States Table */}
        {section.lines && section.lines.length > 0 && (
          <table id={section.id} style={{ width: '100%' }}
            className="data-table data-table--heading-borders data-table--entity u-margin--top dataTable no-footer">
            <thead>
              <tr style={{ textAlign: 'left', backgroundColor: '#aeb0b5' }}>
                <th colSpan={3}>STATES</th>
              </tr>
              <tr style={{ textAlign: 'left', backgroundColor: '#d6d7d9' }}>
                <th style={{ width: '40%' }}>State</th>
                <th style={{ width: '30%', textAlign: 'right', whiteSpace: 'pre-line' }}>{columnALabel}</th>
                <th style={{ width: '30%', textAlign: 'right', whiteSpace: 'pre-line' }}>{columnBLabel}</th>
              </tr>
            </thead>
            <tbody style={{ display: isExpanded ? '' : 'none' }}>
              {section.lines.map((line, index) => {
                if (line.type === 'subtitle') {
                  return (
                    <tr key={index}>
                      <th colSpan={3} style={{ textAlign: 'left', fontStyle: 'italic', backgroundColor: '#d6d7d9' }}>
                        {replaceYearPlaceholder(stripHtml(line.label), coverageYear)}
                      </th>
                    </tr>
                  );
                }

                if (line.type?.startsWith('mergetd')) {
                  const isTotal = line.isTotal || stripHtml(line.label).toLowerCase().includes('total');
                  return (
                    <tr key={index} id={getLineId(line.lineNumber)} style={isTotal ? { backgroundColor: '#e5e7eb', fontWeight: 'bold' } : {}}>
                      <td colSpan={3} style={{ textAlign: 'left', fontWeight: 'bold' }}>
                        {getIndentPadding(line.indent)}{replaceYearPlaceholder(stripHtml(line.label), coverageYear)}
                      </td>
                    </tr>
                  );
                }

                const isTotal = line.isTotal || stripHtml(line.label).toLowerCase().includes('total');
                return (
                  <tr
                    key={index}
                    id={getLineId(line.lineNumber)}
                    style={isTotal ? { backgroundColor: '#e5e7eb', fontWeight: 'bold' } : {}}
                  >
                    <td style={{ textAlign: 'left' }}>{replaceYearPlaceholder(stripHtml(line.label), coverageYear)}</td>
                    <td style={{ textAlign: 'right' }}>{line.columnA != null ? formatCurrency(line.columnA) : ''}</td>
                    <td style={{ textAlign: 'right' }}>{line.columnB != null ? formatCurrency(line.columnB) : ''}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    );
  };

  // Dynamic multi-column section renderer (supports 3+ columns)

  // Dynamic two-column section renderer (similar to renderThreeColumnSection but for 2 columns)
  const renderDynamicTwoColumnSection = (section: Section) => {
    const isExpanded = expandedSections[section.id] ?? true;
    const columns = section.columns || [];

    // Calculate column widths for two columns
    const getColumnWidth = (columnIndex: number): string => {
      // Default: 50% each for two columns
      // Can be customized based on specific needs
      if (columnIndex === 0) return '50%';
      return '50%';
    };

    return (
      <table key={section.id} id={section.id} style={{ width: '100%' }}
        className="data-table data-table--heading-borders data-table--entity u-margin--top dataTable no-footer">
        <thead>
          <tr style={{ textAlign: 'left', backgroundColor: '#aeb0b5' }}>
            <th colSpan={columns.length}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <ChevronToggle isExpanded={isExpanded} onClick={() => toggleSection(section.id)} />
                {section.title?.toUpperCase()}
              </span>
            </th>
          </tr>
          {section.subtitle && (
            <tr style={{ textAlign: 'left', backgroundColor: '#d6d7d9' }}>
              <th colSpan={columns.length} style={{ textAlign: 'left', fontStyle: 'italic', padding: '8px' }}>
                {section.subtitle}
              </th>
            </tr>
          )}
          <tr style={{ textAlign: 'left', backgroundColor: '#d6d7d9' }}>
            {columns.map((col, idx) => (
              <th key={idx} style={{ width: getColumnWidth(idx), textAlign: 'left' }}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody style={{ display: isExpanded ? '' : 'none' }}>
          {section.lines?.map((line, index) => {
            // Handle mergetd type - spans columns intelligently
            if (line.type?.startsWith('mergetd')) {
              let mergedText = line.label || '';

              // If no label, try to find text in one of the column fields
              if (!mergedText) {
                for (const col of columns) {
                  if (col.key !== 'lineNumber' && (line as any)[col.key]) {
                    mergedText = (line as any)[col.key];
                    break;
                  }
                }
              }

              // Check if first column is lineNumber
              const hasLineNumberColumn = columns[0]?.key === 'lineNumber';

              if (hasLineNumberColumn) {
                // Show line number in first column, merge rest
                return (
                  <tr key={index} id={getLineId(line.lineNumber)}>
                    <td style={{ textAlign: 'left', fontWeight: 'bold' }}>{line.lineNumber || ''}</td>
                    <td colSpan={columns.length - 1} style={{ textAlign: 'left', fontWeight: 'bold' }}>
                      {getIndentPadding(line.indent)}{replaceYearPlaceholder(stripHtml(mergedText), coverageYear)}
                    </td>
                  </tr>
                );
              } else {
                // No line number column, span all columns
                return (
                  <tr key={index} id={getLineId(line.lineNumber)}>
                    <td colSpan={columns.length} style={{ textAlign: 'left', fontWeight: 'bold' }}>
                      {getIndentPadding(line.indent)}{replaceYearPlaceholder(stripHtml(mergedText), coverageYear)}
                    </td>
                  </tr>
                );
              }
            }

            // Handle subtitle type
            if (line.type === 'subtitle') {
              return (
                <tr key={index}>
                  <th colSpan={columns.length} style={{ textAlign: 'left', fontStyle: 'italic', backgroundColor: '#d6d7d9' }}>
                    {replaceYearPlaceholder(stripHtml(line.label || ''), coverageYear)}
                  </th>
                </tr>
              );
            }

            // Handle header type
            if (line.type === 'header') {
              return (
                <tr key={index} id={getLineId(line.lineNumber)}>
                  <td colSpan={columns.length} style={{ textAlign: 'left', fontWeight: 'bold' }}>
                    {getIndentPadding(line.indent)}{replaceYearPlaceholder(stripHtml(line.label || ''), coverageYear)}
                  </td>
                </tr>
              );
            }

            // Skip non-row type lines that aren't handled above
            if (line.type !== 'row') return null;

            return (
              <tr key={index} id={getLineId(line.lineNumber)}>
                {columns.map((col, colIdx) => {
                  // Get value from line using the column key
                  const value = (line as any)[col.key];
                  const displayValue = value !== null && value !== undefined ? value : '';

                  return (
                    <td key={colIdx} style={{ textAlign: 'left' }}>
                      {displayValue}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  };

  // Dynamic three-column section renderer
  const renderDynamicThreeColumnSection = (section: Section) => {
    const isExpanded = expandedSections[section.id] ?? true;
    const columns = section.columns || [];

    // Calculate column widths for three columns
    const getColumnWidth = (columnIndex: number): string => {
      // Default: distribute evenly for three columns
      // Can be customized based on specific needs
      // Common pattern: 33.33% each or custom widths like 20%, 40%, 40%
      if (columnIndex === 0) return '15%';
      if (columnIndex === 1) return '35%';
      return '50%';
    };

    return (
      <table key={section.id} id={section.id} style={{ width: '100%' }}
        className="data-table data-table--heading-borders data-table--entity u-margin--top dataTable no-footer">
        <thead>
          <tr style={{ textAlign: 'left', backgroundColor: '#aeb0b5' }}>
            <th colSpan={columns.length}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <ChevronToggle isExpanded={isExpanded} onClick={() => toggleSection(section.id)} />
                {section.title?.toUpperCase()}
              </span>
            </th>
          </tr>
          {section.subtitle && (
            <tr style={{ textAlign: 'left', backgroundColor: '#d6d7d9' }}>
              <th colSpan={columns.length} style={{ textAlign: 'left', fontStyle: 'italic', padding: '8px' }}>
                {section.subtitle}
              </th>
            </tr>
          )}
          <tr style={{ textAlign: 'left', backgroundColor: '#d6d7d9' }}>
            {columns.map((col, idx) => (
              <th key={idx} style={{ width: getColumnWidth(idx), textAlign: 'left' }}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody style={{ display: isExpanded ? '' : 'none' }}>
          {section.lines?.map((line, index) => {
            // Handle mergetd type - spans columns intelligently
            if (line.type?.startsWith('mergetd')) {
              let mergedText = line.label || '';

              // If no label, try to find text in one of the column fields
              if (!mergedText) {
                for (const col of columns) {
                  if (col.key !== 'lineNumber' && (line as any)[col.key]) {
                    mergedText = (line as any)[col.key];
                    break;
                  }
                }
              }

              // Check if first column is lineNumber
              const hasLineNumberColumn = columns[0]?.key === 'lineNumber';

              if (hasLineNumberColumn) {
                // Show line number in first column, merge rest
                return (
                  <tr key={index} id={getLineId(line.lineNumber)}>
                    <td style={{ textAlign: 'left', fontWeight: 'bold' }}>{line.lineNumber || ''}</td>
                    <td colSpan={columns.length - 1} style={{ textAlign: 'left', fontWeight: 'bold' }}>
                      {getIndentPadding(line.indent)}{replaceYearPlaceholder(stripHtml(mergedText), coverageYear)}
                    </td>
                  </tr>
                );
              } else {
                // No line number column, span all columns
                return (
                  <tr key={index} id={getLineId(line.lineNumber)}>
                    <td colSpan={columns.length} style={{ textAlign: 'left', fontWeight: 'bold' }}>
                      {getIndentPadding(line.indent)}{replaceYearPlaceholder(stripHtml(mergedText), coverageYear)}
                    </td>
                  </tr>
                );
              }
            }

            // Handle subtitle type
            if (line.type === 'subtitle') {
              return (
                <tr key={index}>
                  <th colSpan={columns.length} style={{ textAlign: 'left', fontStyle: 'italic', backgroundColor: '#d6d7d9' }}>
                    {replaceYearPlaceholder(stripHtml(line.label || ''), coverageYear)}
                  </th>
                </tr>
              );
            }

            // Handle header type
            if (line.type === 'header') {
              return (
                <tr key={index} id={getLineId(line.lineNumber)}>
                  <td colSpan={columns.length} style={{ textAlign: 'left', fontWeight: 'bold' }}>
                    {getIndentPadding(line.indent)}{replaceYearPlaceholder(stripHtml(line.label || ''), coverageYear)}
                  </td>
                </tr>
              );
            }

            // Skip non-row type lines that aren't handled above
            if (line.type !== 'row') return null;

            return (
              <tr key={index} id={getLineId(line.lineNumber)}>
                {columns.map((col, colIdx) => {
                  // Get value from line using the column key
                  const value = (line as any)[col.key];
                  const displayValue = value !== null && value !== undefined ? value : '';

                  return (
                    <td key={colIdx} style={{ textAlign: 'left' }}>
                      {displayValue}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  };

  // Dynamic multi-column section renderer (supports 3+ columns)
  const renderThreeColumnSection = (section: Section) => {
    const isExpanded = expandedSections[section.id] ?? true;
    const columns = section.columns || [];

    // Calculate column widths dynamically based on number of columns
    const getColumnWidth = (columnIndex: number, totalColumns: number): string => {
      if (totalColumns === 4) {
        // 4 columns: Line#, ID, Name, Type
        if (columnIndex === 0) return '10%';  // Line #
        if (columnIndex === 1) return '15%';  // ID
        if (columnIndex === 2) return '50%';  // Name
        return '25%';  // Type
      } else if (totalColumns === 5) {
        // 5 columns: Line#, ID, Name, Address, Relationship
        if (columnIndex === 0) return '8%';   // Line #
        if (columnIndex === 1) return '12%';  // ID
        if (columnIndex === 2) return '25%';  // Name
        if (columnIndex === 3) return '35%';  // Address
        return '20%';  // Relationship
      } else {
        // For other column counts, distribute evenly
        return `${100 / totalColumns}%`;
      }
    };

    return (
      <table key={section.id} id={section.id} style={{ width: '100%' }}
        className="data-table data-table--heading-borders data-table--entity u-margin--top dataTable no-footer">
        <thead>
          <tr style={{ textAlign: 'left', backgroundColor: '#aeb0b5' }}>
            <th colSpan={columns.length}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <ChevronToggle isExpanded={isExpanded} onClick={() => toggleSection(section.id)} />
                {section.title?.toUpperCase()}
              </span>
            </th>
          </tr>
          {section.subtitle && (
            <tr style={{ textAlign: 'left', backgroundColor: '#d6d7d9' }}>
              <th colSpan={columns.length} style={{ textAlign: 'left', fontStyle: 'italic', padding: '8px' }}>
                {section.subtitle}
              </th>
            </tr>
          )}
          <tr style={{ textAlign: 'left', backgroundColor: '#d6d7d9' }}>
            {columns.map((col, idx) => (
              <th key={idx} style={{ width: getColumnWidth(idx, columns.length), textAlign: 'left' }}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody style={{ display: isExpanded ? '' : 'none' }}>
          {section.lines?.map((line, index) => {
            // Handle mergetd type - spans all columns except line number
            if (line.type?.startsWith('mergetd')) {
              // For mergetd rows, find the text from either line.label or any of the data columns
              let mergedText = line.label || '';

              // If no label, try to find text in one of the column fields
              if (!mergedText) {
                for (const col of columns) {
                  if (col.key !== 'lineNumber' && (line as any)[col.key]) {
                    mergedText = (line as any)[col.key];
                    break;
                  }
                }
              }

              return (
                <tr key={index} id={getLineId(line.lineNumber)}>
                  <td style={{ textAlign: 'left', fontWeight: 'bold' }}>{line.lineNumber || ''}</td>
                  <td colSpan={columns.length - 1} style={{ textAlign: 'left', fontWeight: 'bold' }}>
                    {getIndentPadding(line.indent)}{replaceYearPlaceholder(stripHtml(mergedText), coverageYear)}
                  </td>
                </tr>
              );
            }

            // Handle subtitle type
            if (line.type === 'subtitle') {
              return (
                <tr key={index}>
                  <th colSpan={columns.length} style={{ textAlign: 'left', fontStyle: 'italic', backgroundColor: '#d6d7d9' }}>
                    {replaceYearPlaceholder(stripHtml(line.label || ''), coverageYear)}
                  </th>
                </tr>
              );
            }

            // Handle header type
            if (line.type === 'header') {
              return (
                <tr key={index} id={getLineId(line.lineNumber)}>
                  <td colSpan={columns.length} style={{ textAlign: 'left', fontWeight: 'bold' }}>
                    {getIndentPadding(line.indent)}{replaceYearPlaceholder(stripHtml(line.label || ''), coverageYear)}
                  </td>
                </tr>
              );
            }

            // Skip non-row type lines that aren't handled above
            if (line.type !== 'row') return null;

            return (
              <tr key={index} id={getLineId(line.lineNumber)}>
                {columns.map((col, colIdx) => {
                  // Get value from line using the column key
                  const value = (line as any)[col.key];
                  const displayValue = value !== null && value !== undefined ? value : '';

                  // Line number column should be bold
                  const isLineNumberColumn = col.key === 'lineNumber';

                  return (
                    <td key={colIdx} style={{ textAlign: 'left', fontWeight: isLineNumberColumn ? 'bold' : 'normal' }}>
                      {displayValue}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  };

  // Determine section type based on data structure
  const getSectionType = (section: Section): 'form_details' | 'single_column' | 'two_column' | 'dynamic_two_column' | 'dynamic_three_column' | 'cash_summary' | 'allocation' | 'three_column' => {
    // Check columns definition first for decision-making
    const numColumns = section.columns?.length || 0;
    const hasRowType = section.lines?.some(line => line.type === 'row');

    // Explicit section IDs for form details (F2 sections and F3X formDetails)
    // Note: Some sections can use dynamic rendering when they have columns defined
    if (section.id === 'form_details' || section.id === 'formDetails' ||
        section.id === 'personal_funds_declaration') {
      return 'form_details';
    }

    // These sections only use form_details if they don't have columns defined
    // If they have columns, they'll fall through to dynamic rendering
    if ((section.id === 'signature' || section.id === 'candidate_info' ||
         section.id === 'principal_committee') && numColumns === 0) {
      return 'form_details';
    }

    if (section.id === 'allocation') return 'allocation';
    if (section.id === 'cash_summary') return 'cash_summary';

    // Check if lines have columnA and columnB data
    const hasColumnA = section.lines?.some(line => line.columnA !== undefined);
    const hasColumnB = section.lines?.some(line => line.columnB !== undefined);
    const hasColumnC = section.lines?.some(line => line.columnC !== undefined);
    const hasValue = section.lines?.some(line => line.value !== undefined);

    // Check columns definition
    const firstColumnKey = section.columns?.[0]?.key;

    // Dynamic three-column sections (has exactly 3 columns defined and row type data)
    // This uses the new renderDynamicThreeColumnSection with dynamic column mapping
    if (numColumns === 3 && hasRowType) {
      return 'dynamic_three_column';
    }

    // Three+ column sections (any section with columns array and row type data)
    // Check if columns array exists with 4+ columns and has row type data
    if (numColumns >= 4 && hasRowType) {
      return 'three_column';
    }

    // Dynamic two-column sections (has exactly 2 columns defined and row type data)
    // This uses the new renderDynamicTwoColumnSection with dynamic column mapping
    if (numColumns === 2 && hasRowType) {
      return 'dynamic_two_column';
    }

    // Two columns defined with columnA/columnB data
    if (numColumns === 2 && hasColumnA && hasColumnB) {
      return 'two_column';
    }

    // Summary section with 'value' property (F3P style)
    if (section.id === 'summary' && hasValue && !hasColumnA) {
      return 'single_column';
    }

    // Summary section with columnA/columnB (F3X style)
    if (section.id === 'summary' && hasColumnA && hasColumnB) {
      return 'two_column';
    }

    // Single column defined with columnB key but data in columnA (F3 cash_summary quirk)
    if (numColumns === 1 && firstColumnKey === 'columnB' && hasColumnA && !hasColumnB) {
      return 'cash_summary';
    }

    // Default: if has both columns, use two-column; otherwise single
    if (hasColumnA && hasColumnB) {
      return 'two_column';
    }

    if (hasValue) {
      return 'single_column';
    }

    // Fallback to two-column for receipts, disbursements, etc.
    return 'two_column';
  };

  // Main section renderer
  const renderSection = (section: Section) => {
    if (!section?.id) return null;

    const sectionType = getSectionType(section);

    switch (sectionType) {
      case 'form_details':
        return renderFormDetailsSection(section);
      case 'single_column':
        return renderSingleColumnSection(section);
      case 'cash_summary':
        return renderCashSummarySection(section);
      case 'allocation':
        return renderAllocationSection(section);
      case 'three_column':
        return renderThreeColumnSection(section);
      case 'dynamic_three_column':
        return renderDynamicThreeColumnSection(section);
      case 'dynamic_two_column':
        return renderDynamicTwoColumnSection(section);
      case 'two_column':
      default:
        return renderTwoColumnSection(section);
    }
  };

  // ============================================================================
  // Render
  // ============================================================================

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800">{error || 'Report not found'}</p>
          </div>
        </div>
      </div>
    );
  }

  const metadata = summary?.metadata;
  const committee = summary?.committee;
  const candidate = summary?.candidate;

  // Support both committee and candidate forms
  const displayName = candidate?.candidateName || committee?.name || report?.committeeName || '';
  const displayId = candidate?.candidateId || committee?.id || report?.committeeId || '';
  const reportId = metadata?.reportId || report?.repId;

  const breadcrumbItems = [
    { label: 'Home', href: 'https://www.fec.gov' },
    { label: 'Campaign finance data', href: 'https://www.fec.gov/data/' },
    { label: committee ? 'Committee profile' : 'Candidate profile',
      href: committee ? `https://www.fec.gov/data/committee/${displayId}/?tab=about-committee` : `https://www.fec.gov/data/candidate/${displayId}/` },
    { label: displayName, href: `/docquery/forms/${displayId}` },
    { label: 'Summary', href: `/docquery/forms/${displayId}/${repId}` },
  ];

  return (
    <>
      <Breadcrumbs items={breadcrumbItems} />
      <div className="u-padding--left u-padding--right tab-interface">
        <header className="main">
          <h1 className="entity__name content__section--narrow">{displayName}</h1>
          <div className="heading--section">
            <span className="t-data t-bold entity__type">ID: {displayId}</span>
            <span className="t-data t-bold entity__type">Report ID: FEC-{reportId}</span>
          </div>
        </header>

        <div className="data-container__wrapper">
          {reportId && <ScheduleSidenav reportId={reportId} />}

          <section id="section-1" className="tab-content" role="tabpanel">
            <h2 id="section-1-heading">{metadata?.formType || 'FORM'} (FEC-{reportId})</h2>
            <div className="slab slab--inline slab--neutral u-padding--left u-padding--right">
              <div className="row content__section">
                <div id="report" className="entity__figure row">
                  <div className="u-float-right">
                    <button type="button" id="exportJson" className="js-export button button--cta button--export" onClick={handleExportJson}>
                      Export
                    </button>
                  </div>
                  <div className="heading--section heading--with-action">
                    <h3 className="entity__title">{metadata?.formTitle || 'Report of Receipts and Disbursements'}</h3>
                    <h3 className="entity__title">{metadata?.formSubTitle || ''}</h3>
                  </div>

                  <div id="summary" className="entity__figure entity__figure--narrow">
                    {summary?.sections && summary.sections.length > 0 ? (
                      summary.sections
                        .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))
                        .map((section) => (
                          <div key={section.id}>
                            {renderSection(section)}
                            <br />
                          </div>
                        ))
                    ) : (
                      <div className="slab slab--neutral u-padding--left u-padding--right">
                        <p className="text-gray-500 text-center py-8">No summary data available for this report.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <footer className="mt-16 bg-white border-t border-gray-200"></footer>
      </div>

      {/* Message Modal using Portal */}
      {messageModal.isOpen && typeof document !== 'undefined' && createPortal(
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Background overlay */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.6)',
            }}
            onClick={closeMessageModal}
          ></div>

          {/* Modal panel */}
          <div
            style={{
              position: 'relative',
              backgroundColor: 'white',
              borderRadius: '8px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              width: '90%',
              maxWidth: '800px',
              maxHeight: '80vh',
              display: 'flex',
              flexDirection: 'column',
              zIndex: 100000,
            }}
          >
            {/* Header */}
            <div style={{
              padding: '16px 24px',
              borderBottom: '1px solid #e5e7eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#111827' }}>
                {messageModal.title}
              </h3>
              <button
                onClick={closeMessageModal}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '4px',
                  color: '#6b7280',
                }}
              >
                <X size={24} />
              </button>
            </div>

            {/* Content */}
            <div style={{
              padding: '24px',
              overflowY: 'auto',
              flex: 1,
            }}>
              <div
                style={{
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  fontSize: '14px',
                  lineHeight: '1.6',
                  color: '#374151',
                  backgroundColor: '#f9fafb',
                  padding: '16px',
                  borderRadius: '6px',
                  border: '1px solid #e5e7eb',
                }}
              >
                {messageModal.content}
              </div>
            </div>

            {/* Footer */}
            <div style={{
              padding: '16px 24px',
              borderTop: '1px solid #e5e7eb',
              display: 'flex',
              justifyContent: 'flex-end',
            }}>
              <button
                type="button"
                onClick={closeMessageModal}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#164f85',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 500,
                }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#1a6bb5'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#164f85'}
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}