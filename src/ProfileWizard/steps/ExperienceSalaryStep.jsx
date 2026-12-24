import React, { useState } from 'react';
import { Slider, message } from 'antd';
import { LoadingOutlined } from '@ant-design/icons';
import { Building2, TrendingUp } from 'lucide-react';
import { useProfile } from '../ProfileContext';
import { insertExperience, updateBasicDetails, updateExperience } from '../../ApiService/action';

const MONTH_INDEX = {
  January: '01',
  February: '02',
  March: '03',
  April: '04',
  May: '05',
  June: '06',
  July: '07',
  August: '08',
  September: '09',
  October: '10',
  November: '11',
  December: '12',
};

const SALARY_SLIDER_MAX = 5000000; // ₹50,00,000 (50 LPA)
const SALARY_SLIDER_STEP = 10000;  // ₹10,000 increments

const SALARY_MARKS = {
  0: '₹0',
  500000: '₹5L',
  1000000: '₹10L',
  2000000: '₹20L',
  3500000: '₹35L',
  5000000: '₹50L+',
};

const formatLpaLabel = (amount) => {
  const num = Number(amount) || 0;
  if (num <= 0) return '';
  if (num < 100000) return `₹${num.toLocaleString('en-IN')} / yr`;
  const lakhs = num / 100000;
  return `${Number.isInteger(lakhs) ? lakhs : lakhs.toFixed(1)} LPA`;
};

const getShortMonth = (m = '') => (m ? m.slice(0, 3) : '');

const ExperienceSalaryStep = ({ onNext, isLastStep = false }) => {
  const { profileData, updateProfileSection, updateProfileField } = useProfile();
  const draft = profileData?.experience?.draft || {};

  const [salary, setSalary] = useState(
    draft.currentSalary || profileData?.jobPreferences?.currentSalary || ''
  );
  const [isSaving, setIsSaving] = useState(false);

  const dateLabel = (() => {
    const start = [getShortMonth(draft.startMonth), draft.startYear].filter(Boolean).join(' ');
    const end =
      draft.currentlyWorking === 'Yes'
        ? 'Present'
        : [getShortMonth(draft.endMonth), draft.endYear].filter(Boolean).join(' ');
    if (!start) return '';
    return end ? `${start} - ${end}` : start;
  })();

  const rolesList = Array.isArray(draft.roles) ? draft.roles : [];
  const skillsList = Array.isArray(profileData?.skills)
    ? profileData.skills.map((s) => (typeof s === 'string' ? s.split(' | ')[0] : s?.name || '')).filter(Boolean)
    : [];

  const applySalaryValue = (digitsOnly) => {
    const formatted = digitsOnly ? Number(digitsOnly).toLocaleString('en-IN') : '';
    setSalary(formatted);
    updateProfileSection('experience', {
      draft: {
        ...(profileData?.experience?.draft || {}),
        currentSalary: formatted,
      },
    });
    updateProfileSection('jobPreferences', { currentSalary: formatted });
  };

  const handleSalaryChange = (e) => {
    const digitsOnly = e.target.value.replace(/[^\d]/g, '').slice(0, 9);
    applySalaryValue(digitsOnly);
  };

  const handleSalarySliderChange = (val) => {
    const num = Number(val) || 0;
    applySalaryValue(num > 0 ? String(num) : '');
  };

  const numericSalaryValue = Number(salary.replace(/[^\d]/g, '')) || 0;
  const sliderValue = Math.min(SALARY_SLIDER_MAX, Math.max(0, numericSalaryValue));
  const lpaLabel = formatLpaLabel(numericSalaryValue);

  const toIsoDate = (monthName, yearVal) => {
    if (!yearVal) return null;
    const mm = MONTH_INDEX[monthName] || '01';
    return `${yearVal}-${mm}-01`;
  };

  const handleContinue = async () => {
    const numericSalary = salary.replace(/[^\d]/g, '');
    if (!numericSalary) return;

    try {
      setIsSaving(true);
      const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');
      const userId = loginDetails.id || localStorage.getItem('user_id');

      const expData = {
        job_title: draft.jobTitle || '',
        company_name: draft.companyName || '',
        designation: draft.industry || '',
        industry: draft.industry || '',
        start_date: toIsoDate(draft.startMonth, draft.startYear),
        end_date:
          draft.currentlyWorking === 'Yes'
            ? null
            : toIsoDate(draft.endMonth, draft.endYear),
        currently_working: draft.currentlyWorking === 'Yes' ? 1 : 0,
        location: profileData?.basic?.city || '',
        description: rolesList.join(', '),
        skills: skillsList,
      };

      updateProfileSection('professional', {
        jobTitle: draft.jobTitle || profileData?.professional?.jobTitle || '',
      });
      updateProfileSection('jobPreferences', {
        currentSalary: salary,
      });

      if (userId) {
        const existingList = Array.isArray(profileData?.experience?.list)
          ? profileData.experience.list
          : [];
        const firstExisting = existingList[0];

        if (firstExisting && (firstExisting.id || firstExisting._id)) {
          const id = firstExisting.id || firstExisting._id;
          await updateExperience({ ...expData, user_id: userId, id });
          const nextList = [{ ...firstExisting, ...expData, id }, ...existingList.slice(1)];
          updateProfileField('experience', 'list', nextList);
        } else if (expData.company_name && expData.job_title) {
          const res = await insertExperience({
            user_id: userId,
            experiences: [expData],
          });
          const insertedId = res?.data?.id || res?.data?.data?.[0] || Date.now();
          updateProfileField('experience', 'list', [{ ...expData, id: insertedId }, ...existingList]);
        }

        await updateBasicDetails({
          job_title: draft.jobTitle || undefined,
          experince_type: 'Experience',
          is_fresher: false,
          current_salary: numericSalary,
          user_id: userId,
        });
      }

      if (onNext) onNext();
      else if (isLastStep) message.success('Experience details saved!');
    } catch (error) {
      console.error('Failed to save experience details:', error);
      message.error(error?.response?.data?.message || 'Failed to save experience details');
    } finally {
      setIsSaving(false);
    }
  };

  const hasSalary = Boolean(salary.replace(/[^\d]/g, ''));

  return (
    <div>
      <h2 className="ob-section-title" style={{ marginBottom: 18 }}>
        Add more details about your latest experience
      </h2>

      {/* Summary Card */}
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

        {rolesList.length > 0 && (
          <div className="ob-exp-meta-block">
            <p className="ob-exp-meta-label">Roles and responsibilities</p>
            <p className="ob-exp-meta-val">{rolesList.join(', ')}</p>
          </div>
        )}

        {skillsList.length > 0 && (
          <div className="ob-exp-meta-block">
            <p className="ob-exp-meta-label">Skills</p>
            <p className="ob-exp-meta-val">{skillsList.join(' · ')}</p>
          </div>
        )}
      </div>

      {/* Annual Salary (CTC) Input + Slider */}
      <div className="ob-field-compact">
        <div style={{ marginBottom: 10 }} className="ob-salary-label-row">
          <label htmlFor="exp-ctc" className="ob-field-label" style={{ marginBottom: 0 }}>
            Current annual salary (CTC)
          </label>
          {lpaLabel && <span className="ob-salary-lpa-badge">{lpaLabel}</span>}
        </div>
        <div className="ob-input-with-prefix">
          <span className="ob-input-prefix-icon" style={{ left: 16 }}>
            ₹
          </span>
          <input
            id="exp-ctc"
            type="text"
            inputMode="numeric"
            value={salary}
            onChange={handleSalaryChange}
            placeholder="Amount"
            className="ob-input ob-input--prefixed"
            style={{ paddingLeft: 34 }}
          />
        </div>

        <div className="ob-salary-slider-wrap">
          <Slider
            min={0}
            max={SALARY_SLIDER_MAX}
            step={SALARY_SLIDER_STEP}
            marks={SALARY_MARKS}
            value={sliderValue}
            onChange={handleSalarySliderChange}
            tooltip={{
              formatter: (v) => formatLpaLabel(v) || '₹0',
            }}
          />
        </div>

        <div className="ob-info-banner">
          <TrendingUp size={16} style={{ flexShrink: 0 }} />
          <span>Your salary detail will help us to improve your job recommendations.</span>
        </div>
      </div>

      <div className="ob-footer-divider">
        <button
          type="button"
          onClick={handleContinue}
          disabled={!hasSalary || isSaving}
          className="ob-btn-primary ob-btn-full"
        >
          {isSaving ? (
            <>
              <LoadingOutlined />
              <span>Saving...</span>
            </>
          ) : (
            <span>Next</span>
          )}
        </button>
      </div>
    </div>
  );
};

export default ExperienceSalaryStep;
