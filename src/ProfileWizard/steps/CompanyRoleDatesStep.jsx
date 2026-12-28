import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Select } from 'antd';
import { DownOutlined, PlusOutlined } from '@ant-design/icons';
import { Building2 } from 'lucide-react';
import { useProfile } from '../ProfileContext';
import { fetchWorldwideJobRoles, getInitialJobRoles } from '../../Common/worldwideDataService';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const CompanyRoleDatesStep = ({ onNext }) => {
  const { profileData, updateProfileSection } = useProfile();
  const draft = profileData?.experience?.draft || {};

  const [jobTitle, setJobTitle] = useState(draft.jobTitle || '');
  const [roleSuggestions, setRoleSuggestions] = useState([]);
  const [isRoleOpen, setIsRoleOpen] = useState(false);

  const [startMonth, setStartMonth] = useState(draft.startMonth || undefined);
  const [startYear, setStartYear] = useState(draft.startYear || undefined);
  const [currentlyWorking, setCurrentlyWorking] = useState(draft.currentlyWorking || '');
  const [endMonth, setEndMonth] = useState(draft.endMonth || undefined);
  const [endYear, setEndYear] = useState(draft.endYear || undefined);

  const roleWrapRef = useRef(null);

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const list = [];
    for (let y = currentYear; y >= 1970; y--) {
      list.push({ value: String(y), label: String(y) });
    }
    return list;
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (roleWrapRef.current && !roleWrapRef.current.contains(e.target)) {
        setIsRoleOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = jobTitle.trim();
    if (!isRoleOpen) {
      return;
    }
    if (!trimmed) {
      setRoleSuggestions(getInitialJobRoles());
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const results = await fetchWorldwideJobRoles(trimmed);
        if (cancelled) return;
        const names = (Array.isArray(results) ? results : [])
          .map((item) => (typeof item === 'string' ? item : item?.label || item?.value || item?.name || ''))
          .map((s) => s.trim())
          .filter(Boolean);
        setRoleSuggestions(Array.from(new Set(names)));
      } catch {
        if (!cancelled) setRoleSuggestions([]);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [jobTitle, isRoleOpen]);

  const syncDraft = (patch) => {
    updateProfileSection('experience', {
      draft: {
        ...(profileData?.experience?.draft || {}),
        ...patch,
      },
    });
  };

  const canProceed = Boolean(
    jobTitle.trim() &&
      startMonth &&
      startYear &&
      currentlyWorking &&
      (currentlyWorking === 'Yes' || (endMonth && endYear))
  );

  const handleContinue = () => {
    if (!canProceed) return;
    syncDraft({
      jobTitle: jobTitle.trim(),
      startMonth,
      startYear,
      currentlyWorking,
      endMonth: currentlyWorking === 'Yes' ? '' : endMonth,
      endYear: currentlyWorking === 'Yes' ? '' : endYear,
    });
    if (onNext) onNext();
  };

  return (
    <div>
      <h2 className="ob-section-title" style={{ marginBottom: 18 }}>
        Confirm your most recent company details?
      </h2>

      {/* Summary Card */}
      <div className="ob-exp-summary">
        <div className="ob-exp-summary-head">
          <span className="ob-company-icon-box ob-company-icon-box--sm">
            <Building2 size={14} color="#6800ad" />
          </span>
          <p className="ob-exp-summary-company" style={{ margin: 0, fontWeight: 600, color: '#18181b' }}>
            {draft.companyName || 'Your Company'}
          </p>
        </div>

        {draft.industry && (
          <div className="ob-exp-meta-block">
            <p className="ob-exp-meta-label">Industry</p>
            <p className="ob-exp-meta-val">{draft.industry}</p>
          </div>
        )}
      </div>

      <div className="ob-form-stack">
        {/* Job Title */}
        <div className="ob-field-compact" ref={roleWrapRef}>
          <label htmlFor="exp-job-title" className="ob-field-label">
            Job Title
          </label>
          <div className="ob-autocomplete">
            <input
              id="exp-job-title"
              type="text"
              value={jobTitle}
              onFocus={() => {
                if (!jobTitle.trim()) setRoleSuggestions(getInitialJobRoles());
                setIsRoleOpen(true);
              }}
              onChange={(e) => {
                const val = e.target.value;
                setJobTitle(val);
                setIsRoleOpen(true);
                syncDraft({ jobTitle: val });
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && jobTitle.trim()) {
                  e.preventDefault();
                  const trimmed = jobTitle.trim();
                  const exact = roleSuggestions.find(
                    (r) => String(r || '').trim().toLowerCase() === trimmed.toLowerCase()
                  );
                  const chosen = exact || trimmed;
                  setJobTitle(chosen);
                  setIsRoleOpen(false);
                  syncDraft({ jobTitle: chosen });
                }
              }}
              placeholder="e.g. Software Developer"
              autoComplete="off"
              className="ob-input"
            />

            {isRoleOpen && (jobTitle.trim() || roleSuggestions.length > 0) && (
              <div className="ob-autocomplete-dropdown" role="listbox" aria-label="Job title suggestions">
                {jobTitle.trim() &&
                  !roleSuggestions.some(
                    (r) => String(r || '').trim().toLowerCase() === jobTitle.trim().toLowerCase()
                  ) && (
                  <button
                    type="button"
                    role="option"
                    onClick={() => {
                      const chosen = jobTitle.trim();
                      setJobTitle(chosen);
                      setIsRoleOpen(false);
                      syncDraft({ jobTitle: chosen });
                    }}
                    className={`ob-autocomplete-custom${
                      roleSuggestions.length > 0 ? ' ob-autocomplete-custom--divided-bottom' : ''
                    }`}
                  >
                    <span className="ob-autocomplete-custom-icon" aria-hidden="true">
                      <PlusOutlined />
                    </span>
                    <span className="ob-autocomplete-custom-text">
                      <span className="ob-autocomplete-custom-title">
                        Add &ldquo;{jobTitle.trim()}&rdquo;
                      </span>
                      <span className="ob-autocomplete-custom-sub">
                        {roleSuggestions.length === 0
                          ? 'No matching job title · Use as custom job title'
                          : 'Not in list · Use as custom job title'}
                      </span>
                    </span>
                  </button>
                )}

                {roleSuggestions.map((role) => (
                  <button
                    key={role}
                    type="button"
                    role="option"
                    onClick={() => {
                      setJobTitle(role);
                      setIsRoleOpen(false);
                      syncDraft({ jobTitle: role });
                    }}
                    className="ob-autocomplete-option"
                  >
                    <span className="ob-autocomplete-option-name">{role}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Start Date */}
        <div className="ob-field-compact">
          <p className="ob-field-label">Start Date</p>
          <div className="ob-two-col">
            <Select
              aria-label="Start month"
              value={startMonth}
              onChange={(val) => {
                setStartMonth(val);
                syncDraft({ startMonth: val });
              }}
              options={MONTHS.map((m) => ({ value: m, label: m }))}
              placeholder="Month"
              suffixIcon={<DownOutlined />}
              className="ob-select"
              classNames={{ popup: { root: 'ob-select-popup' } }}
            />
            <Select
              aria-label="Start year"
              value={startYear}
              onChange={(val) => {
                setStartYear(val);
                syncDraft({ startYear: val });
              }}
              options={yearOptions}
              placeholder="Year"
              suffixIcon={<DownOutlined />}
              className="ob-select"
              classNames={{ popup: { root: 'ob-select-popup' } }}
            />
          </div>
        </div>

        {/* Currently Working */}
        <div className="ob-field-compact">
          <p className="ob-field-label" style={{ marginBottom: 10 }}>
            Are you currently working in this company?
          </p>
          <div className="ob-pills" role="radiogroup" aria-label="Currently working in this company">
            {['Yes', 'No'].map((choice) => {
              const isSelected = currentlyWorking === choice;
              return (
                <button
                  key={choice}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => {
                    setCurrentlyWorking(choice);
                    if (choice === 'Yes') {
                      setEndMonth(undefined);
                      setEndYear(undefined);
                      syncDraft({ currentlyWorking: choice, endMonth: '', endYear: '' });
                    } else {
                      syncDraft({ currentlyWorking: choice });
                    }
                  }}
                  className={`ob-pill${isSelected ? ' ob-pill--selected' : ''}`}
                >
                  {choice}
                </button>
              );
            })}
          </div>
        </div>

        {/* End Date (when Not currently working) */}
        {currentlyWorking === 'No' && (
          <div className="ob-field-compact">
            <p className="ob-field-label">End Date</p>
            <div className="ob-two-col">
              <Select
                aria-label="End month"
                value={endMonth}
                onChange={(val) => {
                  setEndMonth(val);
                  syncDraft({ endMonth: val });
                }}
                options={MONTHS.map((m) => ({ value: m, label: m }))}
                placeholder="Month"
                suffixIcon={<DownOutlined />}
                className="ob-select"
                classNames={{ popup: { root: 'ob-select-popup' } }}
              />
              <Select
                aria-label="End year"
                value={endYear}
                onChange={(val) => {
                  setEndYear(val);
                  syncDraft({ endYear: val });
                }}
                options={yearOptions}
                placeholder="Year"
                suffixIcon={<DownOutlined />}
                className="ob-select"
                classNames={{ popup: { root: 'ob-select-popup' } }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="ob-footer-divider">
        <button
          type="button"
          onClick={handleContinue}
          disabled={!canProceed}
          className="ob-btn-primary ob-btn-full"
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default CompanyRoleDatesStep;
