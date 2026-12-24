import React, { useEffect, useState } from 'react';
import { message } from 'antd';
import { CheckOutlined, LoadingOutlined } from '@ant-design/icons';
import { Briefcase, Clock, FileText, GraduationCap, Laptop } from 'lucide-react';
import { useProfile } from '../ProfileContext';
import { updateBasicDetails } from '../../ApiService/action';

const JOB_TYPE_OPTIONS = [
  {
    value: 'Full Time',
    label: 'Full Time',
    desc: 'Permanent full-time roles',
    Icon: Briefcase,
  },
  {
    value: 'Part Time',
    label: 'Part Time',
    desc: 'Flexible part-time hours',
    Icon: Clock,
  },
  {
    value: 'Contract',
    label: 'Contract',
    desc: 'Fixed-term contract roles',
    Icon: FileText,
  },
  {
    value: 'Internship',
    label: 'Internship',
    desc: 'Learning & early-career roles',
    Icon: GraduationCap,
  },
  {
    value: 'Freelance',
    label: 'Freelance',
    desc: 'Project-based independent work',
    Icon: Laptop,
  },
];

const parseJobTypes = (raw) => {
  if (Array.isArray(raw)) {
    return raw.map((s) => String(s || '').trim()).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

const PreferredJobTypesStep = ({ onNext, isLastStep = false }) => {
  const { profileData, updateProfileSection } = useProfile();

  const [selectedTypes, setSelectedTypes] = useState(() =>
    parseJobTypes(profileData?.jobPreferences?.jobType)
  );
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const incoming = parseJobTypes(profileData?.jobPreferences?.jobType);
    if (incoming.length > 0 && selectedTypes.length === 0) {
      setSelectedTypes(incoming);
    }
  }, [profileData?.jobPreferences?.jobType]);

  const toggleType = (value) => {
    const next = selectedTypes.includes(value)
      ? selectedTypes.filter((item) => item !== value)
      : [...selectedTypes, value];
    setSelectedTypes(next);
    updateProfileSection('jobPreferences', { jobType: next });
  };

  const handleContinue = async () => {
    if (selectedTypes.length === 0) return;

    try {
      setIsSaving(true);
      updateProfileSection('jobPreferences', { jobType: selectedTypes });
      const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');
      const userId = loginDetails.id || localStorage.getItem('user_id');

      if (userId) {
        const prefs = profileData?.jobPreferences || {};
        await updateBasicDetails({
          preferred_roles: prefs.preferredRoles || [],
          preferred_locations: prefs.preferredLocations || [],
          work_mode: prefs.workMode || [],
          job_type: selectedTypes,
          expected_salary: prefs.expectedSalary || '',
          notice_period: prefs.noticePeriod || null,
          relocation: prefs.relocation || null,
          user_id: userId,
        });
      }

      if (onNext) onNext();
      else if (isLastStep) message.success('Preferred job types saved!');
    } catch (error) {
      console.error('Failed to save preferred job types:', error);
      message.error(error?.response?.data?.message || 'Failed to save preferred job types');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      <h2 className="ob-section-title">Preferred Job Types</h2>
      <p className="ob-section-sub">
        Select one or more job types to get better matching opportunities
      </p>

      <div className="ob-jobtype-grid" role="group" aria-label="Preferred job types">
        {JOB_TYPE_OPTIONS.map(({ value, label, desc, Icon }) => {
          const isSelected = selectedTypes.includes(value);
          return (
            <button
              key={value}
              type="button"
              onClick={() => toggleType(value)}
              aria-pressed={isSelected}
              className={`ob-jobtype-card${isSelected ? ' ob-jobtype-card--selected' : ''}`}
            >
              <span className="ob-jobtype-icon" aria-hidden="true">
                <Icon size={18} />
              </span>
              <span className="ob-jobtype-text">
                <span className="ob-jobtype-title">{label}</span>
                <span className="ob-jobtype-desc">{desc}</span>
              </span>
              <span className="ob-jobtype-check" aria-hidden="true">
                {isSelected && <CheckOutlined style={{ fontSize: 11, fontWeight: 700 }} />}
              </span>
            </button>
          );
        })}
      </div>

      <div className="ob-footer-divider">
        <button
          type="button"
          onClick={handleContinue}
          disabled={selectedTypes.length === 0 || isSaving}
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

export default PreferredJobTypesStep;
