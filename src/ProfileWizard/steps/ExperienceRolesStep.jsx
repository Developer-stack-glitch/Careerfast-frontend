import React, { useMemo, useState } from 'react';
import { Select } from 'antd';
import { DownOutlined, PlusOutlined } from '@ant-design/icons';
import { Building2, Sparkles, X } from 'lucide-react';
import { useProfile } from '../ProfileContext';

const MAX_ROLES = 10;

const ROLE_SUGGESTIONS_BY_FIELD = {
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
  ],
  marketing: [
    'Digital Marketing',
    'SEO / SEM',
    'Content Strategy',
    'Social Media Management',
    'Performance Marketing',
    'Email Campaigns',
    'Lead Generation',
    'Brand Communications',
  ],
  sales: [
    'Client Acquisition',
    'B2B Sales',
    'Account Management',
    'Lead Qualification',
    'Sales Presentations',
    'Negotiation & Closing',
    'CRM Management',
    'Customer Retention',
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
  ],
  hr: [
    'Talent Acquisition',
    'Employee Onboarding',
    'Payroll & Compliance',
    'Performance Management',
    'Training & Development',
    'Employee Relations',
    'HR Operations',
    'Policy Formulation',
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

const getSuggestedRoles = (jobTitle = '', industry = '') => {
  const text = `${jobTitle} ${industry}`.toLowerCase();
  if (/dev|engineer|software|programmer|tech|it |web|mobile|cloud|data|qa|test|cyber/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.tech;
  }
  if (/design|ui|ux|graphic|creative|video|animator/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.design;
  }
  if (/market|seo|content|brand|social|growth/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.marketing;
  }
  if (/sales|business dev|account|bdm|bde|telesales/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.sales;
  }
  if (/account|finance|audit|tax|bank|chartered/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.finance;
  }
  if (/hr|human resource|recruit|talent|people/.test(text)) {
    return ROLE_SUGGESTIONS_BY_FIELD.hr;
  }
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
          onSelect={(val) => addRole(val)}
          options={dropdownOptions.filter(
            (opt) => !selectedRoles.includes(opt.value)
          )}
          placeholder={`Select up to ${MAX_ROLES} roles for this job`}
          disabled={selectedRoles.length >= MAX_ROLES}
          suffixIcon={<DownOutlined />}
          className="ob-select"
          classNames={{ popup: { root: 'ob-select-popup' } }}
          notFoundContent={
            roleSearch.trim() ? (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => addRole(roleSearch)}
                className="ob-select-add-btn"
              >
                <PlusOutlined />
                <span>Add &ldquo;{roleSearch.trim()}&rdquo;</span>
              </button>
            ) : null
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
