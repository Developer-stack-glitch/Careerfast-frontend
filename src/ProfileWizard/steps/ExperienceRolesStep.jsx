import React, { useMemo, useState } from 'react';
import { Select } from 'antd';
import { DownOutlined, PlusOutlined } from '@ant-design/icons';
import { Building2, Sparkles, X } from 'lucide-react';
import { useProfile } from '../ProfileContext';

const MAX_ROLES = 10;

const ROLE_SUGGESTIONS_BY_FIELD = {
  marketing: [
    'Digital Marketing',
    'SEO / SEM',
    'Social Media Management',
    'Content Strategy & Copywriting',
    'Performance Marketing (Ads)',
    'Google & Meta Ads Campaigns',
    'Email Marketing Automation',
    'Lead Generation & Funnels',
    'Analytics & Conversion Tracking',
    'Brand Communications',
  ],
  frontend: [
    'Frontend Development',
    'UI Implementation & Responsive Design',
    'Component Library & State Management',
    'REST / GraphQL API Integration',
    'Performance Optimization',
    'Cross-Browser Testing',
    'Accessibility (WCAG)',
    'Code Reviews & Documentation',
  ],
  backend: [
    'Backend Development',
    'REST / GraphQL API Design',
    'Database Design & Optimization',
    'Authentication & Security',
    'Microservices Architecture',
    'Caching & Performance Tuning',
    'Unit & Integration Testing',
    'Cloud Deployment & CI/CD',
  ],
  qa: [
    'Manual Testing',
    'Automated Testing',
    'Test Case Design & Execution',
    'Regression & Smoke Testing',
    'API Testing (Postman)',
    'Bug Tracking & Reporting',
    'Performance & Load Testing',
    'Quality Assurance Processes',
  ],
  data: [
    'Data Analysis & Reporting',
    'SQL & Database Querying',
    'Dashboard & BI Visualization',
    'Data Cleaning & ETL Pipelines',
    'Statistical Modeling',
    'A/B Testing & Experimentation',
    'KPI Tracking & Insights',
    'Stakeholder Presentations',
  ],
  tech: [
    'Backend Development',
    'Frontend Development',
    'DevOps Engineering',
    'Mobile Development',
    'QA Engineering',
    'Data Engineering',
    'Cloud Infrastructure',
    'Security Engineering',
    'API Design & Integration',
    'System Architecture',
  ],
  design: [
    'UI Design',
    'UX Research',
    'Wireframing & Prototyping',
    'Visual Design',
    'Design Systems',
    'Brand Identity',
    'Graphic Design',
    'Motion Design',
    'Usability Testing',
    'Figma & Design Handoff',
  ],
  sales: [
    'Client Acquisition',
    'B2B Sales',
    'Account Management',
    'Lead Qualification',
    'Sales Presentations & Demos',
    'Negotiation & Closing',
    'CRM Management',
    'Customer Retention',
    'Pipeline Forecasting',
    'Cold Outreach & Follow-ups',
  ],
  finance: [
    'Financial Analysis',
    'Accounting & Bookkeeping',
    'Tax Compliance',
    'Auditing',
    'Budgeting & Forecasting',
    'Payroll Processing',
    'GST & TDS Filing',
    'Reconciliation',
    'MIS Reporting',
    'Accounts Payable & Receivable',
  ],
  hr: [
    'Talent Acquisition',
    'Candidate Screening & Interviews',
    'Employee Onboarding',
    'Payroll & Compliance',
    'Performance Management',
    'Training & Development',
    'Employee Relations',
    'HR Operations',
    'Policy Formulation',
    'Employer Branding',
  ],
  product: [
    'Product Roadmap Planning',
    'Requirements Gathering (PRD)',
    'Agile & Sprint Management',
    'Stakeholder Coordination',
    'User Research & Feedback',
    'Feature Prioritization',
    'Go-To-Market Planning',
    'Product Analytics & Metrics',
  ],
  support: [
    'Customer Support & Resolution',
    'Ticket & CRM Management',
    'Inbound / Outbound Calls',
    'Live Chat & Email Support',
    'Escalation Handling',
    'Customer Onboarding',
    'SLA Compliance',
    'Knowledge Base Documentation',
  ],
  operations: [
    'Operations Management',
    'Process Optimization',
    'Vendor Coordination',
    'Inventory & Supply Chain',
    'Scheduling & Dispatch',
    'Quality Control',
    'MIS & Performance Reporting',
    'Team Supervision',
  ],
  healthcare: [
    'Patient Care & Assessment',
    'Clinical Documentation',
    'Medication Administration',
    'Diagnostic Coordination',
    'Emergency Response',
    'Infection Control',
    'Patient Counseling',
    'Hospital Compliance',
  ],
  education: [
    'Lesson Planning & Delivery',
    'Student Assessment & Grading',
    'Curriculum Development',
    'Classroom Management',
    'Parent & Student Counseling',
    'Online Teaching & LMS',
    'Mentoring & Coaching',
    'Academic Documentation',
  ],
  coreEng: [
    'CAD Design & Drafting',
    'Site Inspection & Supervision',
    'Quality Control & Testing',
    'Preventive Maintenance',
    'Production Planning',
    'Safety & Compliance',
    'Vendor & Material Coordination',
    'Technical Documentation',
  ],
  general: [
    'Project Management',
    'Client Coordination',
    'Process Optimization',
    'Reporting & Analytics',
    'Team Leadership',
    'Documentation',
    'Quality Assurance',
    'Operations Management',
  ],
};

const getShortMonth = (m = '') => (m ? m.slice(0, 3) : '');

const matchFieldByText = (raw = '') => {
  const text = String(raw || '').toLowerCase().trim();
  if (!text) return null;

  // Check specific non-tech job domains first so "IT Services" never hijacks them
  if (/market|seo|sem|smm|ppc|content|copywrit|brand|social media|growth|campaign|digital|pr |public relation|advertis/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.marketing;
  }
  if (/sales|business dev|\bbdm\b|\bbde\b|account exec|account manag|telesales|inside sales|field sales|relationship manag/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.sales;
  }
  if (/design|ui\s*\/?\s*ux|\bui\b|\bux\b|graphic|creative|video edit|animator|illustrator|motion/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.design;
  }
  if (/\bhr\b|human resource|recruit|talent|people ops|staffing|payroll/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.hr;
  }
  if (/accountant|accounting|finance|financial|audit|tax|gst|chartered|\bca\b|bookkeep|billing|treasury/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.finance;
  }
  if (/product manag|project manag|scrum|agile|program manag|delivery manag/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.product;
  }
  if (/customer support|customer service|helpdesk|tech support|\bbpo\b|call center|voice process|chat support|client success/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.support;
  }
  if (/operation|supply chain|logistics|procurement|warehouse|inventory|admin|executive assistant/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.operations;
  }
  if (/nurs|doctor|pharmac|medical|clinical|hospital|dentist|physio|health/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.healthcare;
  }
  if (/teach|professor|lecturer|tutor|trainer|faculty|educat|counselor/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.education;
  }
  if (/mechanical|civil|electrical|structural|hvac|manufacturing|production|maintenance|site engineer|cad/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.coreEng;
  }
  if (/data analyst|data scien|business analyst|bi developer|power bi|tableau|analytics/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.data;
  }
  if (/\bqa\b|quality assurance|tester|testing|sdet|automation test/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.qa;
  }
  if (/front\s*-?\s*end|react|angular|vue|next\.?js|web designer/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.frontend;
  }
  if (/back\s*-?\s*end|node|django|spring|laravel|golang|api developer|php developer/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.backend;
  }
  if (/dev|engineer|software|programmer|full\s*-?\s*stack|mobile|android|ios|flutter|cloud|devops|cyber|security|it\b/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.tech;
  }
  return null;
};

const getSuggestedRoles = (jobTitle = '', industry = '') => {
  // Always prioritize the selected Job Title over Industry
  const byJobTitle = matchFieldByText(jobTitle);
  if (byJobTitle) return byJobTitle;

  const byIndustry = matchFieldByText(industry);
  if (byIndustry) return byIndustry;

  return ROLE_SUGGESTIONS_BY_FIELD.general;
};

const ExperienceRolesStep = ({ onNext }) => {
  const { profileData, updateProfileSection } = useProfile();
  const draft = profileData?.experience?.draft || {};

  const [selectedRoles, setSelectedRoles] = useState(
    Array.isArray(draft.roles) ? draft.roles : []
  );
  const [roleSearch, setRoleSearch] = useState('');

  const syncDraft = (roles) => {
    updateProfileSection('experience', {
      draft: {
        ...(profileData?.experience?.draft || {}),
        roles,
      },
    });
  };

  const baseSuggestions = useMemo(
    () => getSuggestedRoles(draft.jobTitle, draft.industry),
    [draft.jobTitle, draft.industry]
  );

  const availableSuggestions = useMemo(
    () =>
      baseSuggestions.filter(
        (role) => !selectedRoles.some((r) => r.toLowerCase() === role.toLowerCase())
      ),
    [baseSuggestions, selectedRoles]
  );

  const dropdownOptions = useMemo(() => {
    const all = Array.from(new Set([...baseSuggestions, ...selectedRoles]));
    return all.map((r) => ({ value: r, label: r }));
  }, [baseSuggestions, selectedRoles]);

  const addRole = (role) => {
    const clean = String(role || '').trim();
    if (!clean) return;
    if (selectedRoles.some((r) => r.toLowerCase() === clean.toLowerCase())) return;
    if (selectedRoles.length >= MAX_ROLES) return;
    const next = [...selectedRoles, clean];
    setSelectedRoles(next);
    setRoleSearch('');
    syncDraft(next);
  };

  const removeRole = (role) => {
    const next = selectedRoles.filter((r) => r !== role);
    setSelectedRoles(next);
    syncDraft(next);
  };

  const dateLabel = (() => {
    const start = [getShortMonth(draft.startMonth), draft.startYear].filter(Boolean).join(' ');
    const end =
      draft.currentlyWorking === 'Yes'
        ? 'Present'
        : [getShortMonth(draft.endMonth), draft.endYear].filter(Boolean).join(' ');
    if (!start) return '';
    return end ? `${start} - ${end}` : start;
  })();

  const handleContinue = () => {
    if (selectedRoles.length === 0) return;
    syncDraft(selectedRoles);
    if (onNext) onNext();
  };

  return (
    <div>
      <h2 className="ob-section-title" style={{ marginBottom: 18 }}>
        Add more details about your latest experience
      </h2>

      {/* Experience Summary Card */}
      <div className="ob-exp-summary">
        <div className="ob-exp-summary-head">
          <span className="ob-company-icon-box">
            <Building2 size={17} color="#6800ad" />
          </span>
          <div>
            <p className="ob-exp-summary-title">{draft.jobTitle || 'Role'}</p>
            <p className="ob-exp-summary-company">{draft.companyName || 'Company'}</p>
          </div>
        </div>

        {dateLabel && <span className="ob-exp-date-pill">{dateLabel}</span>}

        {draft.industry && (
          <div className="ob-exp-meta-block">
            <p className="ob-exp-meta-label">Industry</p>
            <p className="ob-exp-meta-val">{draft.industry}</p>
          </div>
        )}
      </div>

      {/* Roles Multi-Select */}
      <div className="ob-field-compact">
        <p className="ob-field-label">
          What type of work you did at {draft.companyName || 'this company'}?
        </p>

        <Select
          showSearch
          value={undefined}
          onSearch={setRoleSearch}
          onInputKeyDown={(e) => {
            if (e.key === 'Enter' && roleSearch.trim()) {
              e.preventDefault();
              e.stopPropagation();
              const trimmed = roleSearch.trim();
              const availableOpts = dropdownOptions.filter(
                (opt) => !selectedRoles.includes(opt.value)
              );
              const exact = availableOpts.find(
                (o) => String(o.label || '').trim().toLowerCase() === trimmed.toLowerCase()
              );
              addRole(exact ? exact.value : trimmed);
            }
          }}
          onSelect={(val) => addRole(val)}
          options={dropdownOptions.filter(
            (opt) => !selectedRoles.includes(opt.value)
          )}
          placeholder={`Select up to ${MAX_ROLES} roles for this job`}
          disabled={selectedRoles.length >= MAX_ROLES}
          suffixIcon={<DownOutlined />}
          className="ob-select"
          classNames={{ popup: { root: 'ob-select-popup' } }}
          popupRender={(menu) => {
            const trimmed = roleSearch.trim();
            const availableOpts = dropdownOptions.filter(
              (opt) => !selectedRoles.includes(opt.value)
            );
            const exactMatch =
              trimmed &&
              availableOpts.some(
                (o) => String(o.label || '').trim().toLowerCase() === trimmed.toLowerCase()
              );
            const hasMatches =
              !trimmed ||
              availableOpts.some((o) =>
                String(o.label || '').toLowerCase().includes(trimmed.toLowerCase())
              );
            if (!trimmed || exactMatch || !hasMatches) return menu;
            return (
              <>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => addRole(trimmed)}
                  className="ob-autocomplete-custom ob-autocomplete-custom--divided-bottom"
                >
                  <span className="ob-autocomplete-custom-icon" aria-hidden="true">
                    <PlusOutlined />
                  </span>
                  <span className="ob-autocomplete-custom-text">
                    <span className="ob-autocomplete-custom-title">
                      Add &ldquo;{trimmed}&rdquo;
                    </span>
                    <span className="ob-autocomplete-custom-sub">
                      Not in list · Use as custom role
                    </span>
                  </span>
                </button>
                {menu}
              </>
            );
          }}
          notFoundContent={
            roleSearch.trim() ? (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => addRole(roleSearch)}
                className="ob-autocomplete-custom"
              >
                <span className="ob-autocomplete-custom-icon" aria-hidden="true">
                  <PlusOutlined />
                </span>
                <span className="ob-autocomplete-custom-text">
                  <span className="ob-autocomplete-custom-title">
                    Add &ldquo;{roleSearch.trim()}&rdquo;
                  </span>
                  <span className="ob-autocomplete-custom-sub">
                    No matching role found · Use as custom role
                  </span>
                </span>
              </button>
            ) : (
              <div className="ob-autocomplete-status">No options</div>
            )
          }
        />

        {selectedRoles.length > 0 && (
          <div className="ob-selected-skills">
            {selectedRoles.map((role) => (
              <span key={role} className="ob-pref-chip">
                <span>{role}</span>
                <button
                  type="button"
                  onClick={() => removeRole(role)}
                  className="ob-pref-chip-remove"
                  aria-label={`Remove ${role}`}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* AI Suggested Roles & Responsibilities */}
      {availableSuggestions.length > 0 && selectedRoles.length < MAX_ROLES && (
        <div className="ob-ai-panel ob-ai-panel--purple">
          <div className="ob-ai-header">
            <Sparkles size={15} />
            <span>AI suggested roles and responsibilities</span>
          </div>
          <div className="ob-ai-pills">
            {availableSuggestions.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => addRole(role)}
                className="ob-ai-pill"
              >
                <span>{role}</span>
                <PlusOutlined style={{ fontSize: 10 }} />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="ob-footer-divider">
        <button
          type="button"
          onClick={handleContinue}
          disabled={selectedRoles.length === 0}
          className="ob-btn-primary ob-btn-full"
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default ExperienceRolesStep;
