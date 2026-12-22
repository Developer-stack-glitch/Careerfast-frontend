import React, { useEffect, useState } from 'react';
import { Select, message } from 'antd';
import { DownOutlined, LoadingOutlined } from '@ant-design/icons';
import { useProfile } from '../ProfileContext';
import { updateBasicDetails } from '../../ApiService/action';

const YEAR_OPTIONS = Array.from({ length: 41 }, (_, i) => ({
  value: String(i),
  label: String(i),
}));

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => ({
  value: String(i),
  label: String(i),
}));

const TotalExperienceStep = ({ onNext, isLastStep = false }) => {
  const { profileData, updateProfileSection } = useProfile();

  const [years, setYears] = useState(
    profileData?.professional?.totalExperience !== undefined &&
      profileData?.professional?.totalExperience !== ''
      ? String(profileData.professional.totalExperience)
      : undefined
  );
  const [months, setMonths] = useState(
    profileData?.professional?.totalMonths !== undefined &&
      profileData?.professional?.totalMonths !== ''
      ? String(profileData.professional.totalMonths)
      : undefined
  );
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (
      years === undefined &&
      profileData?.professional?.totalExperience !== undefined &&
      profileData?.professional?.totalExperience !== ''
    ) {
      setYears(String(profileData.professional.totalExperience));
    }
    if (
      months === undefined &&
      profileData?.professional?.totalMonths !== undefined &&
      profileData?.professional?.totalMonths !== ''
    ) {
      setMonths(String(profileData.professional.totalMonths));
    }
  }, [profileData?.professional?.totalExperience, profileData?.professional?.totalMonths]);

  const handleContinue = async () => {
    if (years === undefined) return;

    const finalMonths = months !== undefined ? months : '0';
    updateProfileSection('experience', { isFresher: false });
    updateProfileSection('professional', {
      totalExperience: years,
      totalMonths: finalMonths,
    });

    try {
      setIsSaving(true);
      const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');
      const userId = loginDetails.id || localStorage.getItem('user_id');

      if (userId) {
        await updateBasicDetails({
          experince_type: 'Experience',
          is_fresher: false,
          total_years: years,
          total_months: finalMonths,
          user_id: userId,
        });
      }

      if (onNext) onNext();
      else if (isLastStep) message.success('Experience details saved!');
    } catch (error) {
      console.error('Failed to save total experience:', error);
      message.error(error?.response?.data?.message || 'Failed to save experience details');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      <h2 className="ob-section-title">Total years of experience</h2>
      <p className="ob-section-sub">Sum all the experiences from your previous jobs</p>

      <p className="ob-field-label" style={{ marginBottom: 10 }}>
        Total Years of Experience
      </p>

      <div className="ob-exp-grid">
        <div>
          <label htmlFor="exp-years" className="ob-exp-sublabel">
            Years
          </label>
          <Select
            id="exp-years"
            value={years}
            onChange={(val) => {
              setYears(val);
              updateProfileSection('professional', { totalExperience: val });
            }}
            options={YEAR_OPTIONS}
            placeholder="0"
            suffixIcon={<DownOutlined />}
            className="ob-select"
            classNames={{ popup: { root: 'ob-select-popup' } }}
          />
        </div>

        <div>
          <label htmlFor="exp-months" className="ob-exp-sublabel">
            Months (Optional)
          </label>
          <Select
            id="exp-months"
            value={months}
            onChange={(val) => {
              setMonths(val);
              updateProfileSection('professional', { totalMonths: val });
            }}
            options={MONTH_OPTIONS}
            placeholder="0"
            suffixIcon={<DownOutlined />}
            className="ob-select"
            classNames={{ popup: { root: 'ob-select-popup' } }}
          />
        </div>
      </div>

      <div className="ob-footer-divider">
        <button
          type="button"
          onClick={handleContinue}
          disabled={years === undefined || isSaving}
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

export default TotalExperienceStep;
