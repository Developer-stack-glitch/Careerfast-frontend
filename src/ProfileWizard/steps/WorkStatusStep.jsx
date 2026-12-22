import React, { useEffect, useState } from 'react';
import { message } from 'antd';
import { LoadingOutlined } from '@ant-design/icons';
import { Briefcase, User } from 'lucide-react';
import { useProfile } from '../ProfileContext';
import { updateBasicDetails } from '../../ApiService/action';

const STATUS_OPTIONS = [
  {
    value: 'Experience',
    title: 'I’m working/ I have work experience',
    subtitle: 'excluding internships',
    icon: Briefcase,
  },
  {
    value: 'Fresher',
    title: 'I am a fresher / student / Intern',
    subtitle: 'haven’t worked after graduation.',
    icon: User,
  },
];

const WorkStatusStep = ({ onSelectStatus, onNext, isLastStep = false }) => {
  const { profileData, updateProfileSection } = useProfile();

  const deriveInitial = () => {
    if (profileData?.experience?.isFresher === true) return 'Fresher';
    if (profileData?.professional?.careerLevel === 'Fresher') return 'Fresher';
    if (profileData?.professional?.totalExperience) return 'Experience';
    return '';
  };

  const [workStatus, setWorkStatus] = useState(deriveInitial);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!workStatus) {
      const derived = deriveInitial();
      if (derived) setWorkStatus(derived);
    }
  }, [
    profileData?.experience?.isFresher,
    profileData?.professional?.careerLevel,
    profileData?.professional?.totalExperience,
  ]);

  const handleSelect = (value) => {
    setWorkStatus(value);
    const isFresher = value === 'Fresher';
    updateProfileSection('experience', { isFresher });
    updateProfileSection('professional', {
      careerLevel: isFresher ? 'Fresher' : profileData?.professional?.careerLevel === 'Fresher' ? null : profileData?.professional?.careerLevel,
      ...(isFresher ? { totalExperience: '0', totalMonths: '0' } : {}),
    });
    if (onSelectStatus) onSelectStatus(value);
  };

  const handleContinue = async () => {
    if (!workStatus) return;

    const isFresher = workStatus === 'Fresher';
    try {
      setIsSaving(true);
      const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');
      const userId = loginDetails.id || localStorage.getItem('user_id');

      if (userId) {
        await updateBasicDetails({
          experince_type: workStatus,
          is_fresher: isFresher,
          ...(isFresher ? { total_years: '0', total_months: '0' } : {}),
          user_id: userId,
        });
      }

      if (onNext) onNext(workStatus);
      else if (isLastStep) message.success('Work status saved!');
    } catch (error) {
      console.error('Failed to save work status:', error);
      message.error(error?.response?.data?.message || 'Failed to save work status');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      <h2 className="ob-section-title">Confirm your work status</h2>
      <p className="ob-section-sub">
        Choose your current work status to personalize your job search
      </p>

      <div
        className="ob-status-cards"
        role="radiogroup"
        aria-label="Work status"
      >
        {STATUS_OPTIONS.map((option) => {
          const isSelected = workStatus === option.value;
          const IconComponent = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => handleSelect(option.value)}
              className={`ob-status-card${isSelected ? ' ob-status-card--selected' : ''}`}
            >
              <div className="ob-status-card-top">
                <span className="ob-status-icon">
                  <IconComponent size={19} strokeWidth={1.8} />
                </span>
                <span className="ob-radio-outer" aria-hidden="true">
                  {isSelected && <span className="ob-radio-inner" />}
                </span>
              </div>
              <p className="ob-status-card-title">{option.title}</p>
              <p className="ob-status-card-sub">{option.subtitle}</p>
            </button>
          );
        })}
      </div>

      <div className="ob-footer-divider">
        <button
          type="button"
          onClick={handleContinue}
          disabled={!workStatus || isSaving}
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

export default WorkStatusStep;
