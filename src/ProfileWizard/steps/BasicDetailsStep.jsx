import React, { useEffect, useRef, useState } from 'react';
import { message } from 'antd';
import { LoadingOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { Camera, User } from 'lucide-react';
import { useProfile } from '../ProfileContext';
import { updateBasicDetails, updateProfileImage } from '../../ApiService/action';

const EDUCATION_LEVELS = [
  '10th or Below 10th',
  '12th Pass',
  'Diploma',
  'ITI',
  'Graduate',
  'Post Graduate',
];

const BasicDetailsStep = ({ onNext, isLastStep = false }) => {
  const { profileData, updateProfileSection } = useProfile();

  const initialFullName = [profileData?.basic?.firstName, profileData?.basic?.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();

  const [fullName, setFullName] = useState(initialFullName);
  const [highestEducation, setHighestEducation] = useState(
    profileData?.basic?.highestEducation || ''
  );
  const [photoPreview, setPhotoPreview] = useState(profileData?.basic?.profilePhoto || '');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef(null);

  // Hydrate when profile loads asynchronously (only if user hasn't typed yet)
  useEffect(() => {
    const loadedName = [profileData?.basic?.firstName, profileData?.basic?.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();
    if (loadedName && !fullName) {
      setFullName(loadedName);
    }
    if (profileData?.basic?.highestEducation && !highestEducation) {
      setHighestEducation(profileData.basic.highestEducation);
    }
    if (profileData?.basic?.profilePhoto && !photoPreview) {
      setPhotoPreview(profileData.basic.profilePhoto);
    }
  }, [
    profileData?.basic?.firstName,
    profileData?.basic?.lastName,
    profileData?.basic?.highestEducation,
    profileData?.basic?.profilePhoto,
  ]);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      message.error('Please upload a JPG, PNG, or WebP image.');
      return;
    }

    if (file.size / 1024 / 1024 > 5) {
      message.error('Image must be smaller than 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      try {
        setIsUploadingPhoto(true);
        const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');
        const userId = loginDetails.id || localStorage.getItem('user_id');

        const formData = new FormData();
        formData.append('profile_image', file);
        if (userId) formData.append('user_id', userId);

        const res = await updateProfileImage(formData);
        if (res && res.status === 200) {
          setPhotoPreview(dataUrl);
          updateProfileSection('basic', { profilePhoto: dataUrl });
          try {
            const updatedDetails = { ...loginDetails, profile_image: dataUrl };
            localStorage.setItem('loginDetails', JSON.stringify(updatedDetails));
          } catch {}
          message.success('Profile photo updated!');
        } else {
          message.error('Failed to upload profile photo.');
        }
      } catch (err) {
        console.error('Profile photo upload error:', err);
        message.error(err?.response?.data?.message || 'Failed to upload profile photo.');
      } finally {
        setIsUploadingPhoto(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleNameChange = (e) => {
    const value = e.target.value;
    setFullName(value);
    if (errors.fullName && value.trim()) {
      setErrors((prev) => ({ ...prev, fullName: '' }));
    }

    const parts = value.trim().split(/\s+/);
    updateProfileSection('basic', {
      firstName: parts[0] || '',
      lastName: parts.slice(1).join(' ') || '',
    });
  };

  const handleEducationSelect = (level) => {
    setHighestEducation(level);
    if (errors.highestEducation) {
      setErrors((prev) => ({ ...prev, highestEducation: '' }));
    }
    updateProfileSection('basic', {
      highestEducation: level,
    });
  };

  const handleContinue = async () => {
    const trimmedName = fullName.trim();
    const newErrors = {};

    if (!trimmedName) {
      newErrors.fullName = 'Please enter your full name';
    }
    if (!highestEducation) {
      newErrors.highestEducation = 'Please select your highest level of education';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const nameParts = trimmedName.split(/\s+/);
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    updateProfileSection('basic', {
      firstName,
      lastName,
      highestEducation,
    });

    try {
      setIsSaving(true);
      const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');
      const userId = loginDetails.id || localStorage.getItem('user_id');

      if (userId) {
        const res = await updateBasicDetails({
          first_name: firstName,
          last_name: lastName,
          name: trimmedName,
          highest_education: highestEducation,
          user_id: userId,
        });

        if (res && res.status === 200) {
          try {
            const updatedDetails = {
              ...loginDetails,
              first_name: firstName,
              last_name: lastName,
            };
            localStorage.setItem('loginDetails', JSON.stringify(updatedDetails));
            document.cookie = `loginDetails=${encodeURIComponent(
              JSON.stringify(updatedDetails)
            )}; path=/; max-age=2592000; SameSite=Lax`;
          } catch {}
        }
      }

      if (onNext) {
        onNext();
      } else if (isLastStep) {
        message.success('Basic details saved!');
      }
    } catch (error) {
      console.error('Failed to save basic details:', error);
      message.error(error?.response?.data?.message || 'Failed to save basic details');
    } finally {
      setIsSaving(false);
    }
  };

  const canContinue = Boolean(fullName.trim() && highestEducation);

  return (
    <div>
      {/* Compact Profile Photo Upload */}
      <div className="ob-photo-row">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          style={{ display: 'none' }}
          onChange={handlePhotoChange}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploadingPhoto}
          className={`ob-photo-avatar-btn${photoPreview ? ' ob-photo-avatar-btn--has-img' : ''}`}
          aria-label={photoPreview ? 'Change profile photo' : 'Upload profile photo'}
        >
          {isUploadingPhoto ? (
            <LoadingOutlined style={{ fontSize: 22 }} />
          ) : photoPreview ? (
            <img src={photoPreview} alt="Profile preview" className="ob-photo-img" />
          ) : (
            <User size={28} strokeWidth={1.7} />
          )}

          <span className="ob-photo-cam-badge" aria-hidden="true">
            <Camera size={12} />
          </span>
        </button>

        <div className="ob-photo-meta">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingPhoto}
            className="ob-photo-link-btn"
          >
            {isUploadingPhoto
              ? 'Uploading...'
              : photoPreview
              ? 'Change photo'
              : 'Add profile photo'}
          </button>
          <p className="ob-photo-hint">Optional &middot; JPG, PNG or WebP (max 5 MB)</p>
        </div>
      </div>

      {/* Full Name Question */}
      <div className="ob-field-group">
        <label htmlFor="profile-full-name" className="ob-question">
          Tell us your full name
        </label>
        <input
          id="profile-full-name"
          type="text"
          value={fullName}
          onChange={handleNameChange}
          placeholder="Enter full name"
          autoComplete="name"
          className={`ob-input${errors.fullName ? ' ob-input--error' : ''}`}
        />
        {errors.fullName && <p className="ob-error">{errors.fullName}</p>}
      </div>

      {/* Highest Education Level Question */}
      <div className="ob-field-group">
        <p className="ob-label">What is your highest level of education?</p>
        <p className="ob-helper">Select highest education level even if not completed</p>

        <div
          className="ob-pills"
          role="radiogroup"
          aria-label="Highest level of education"
        >
          {EDUCATION_LEVELS.map((level) => {
            const isSelected = highestEducation === level;
            return (
              <button
                key={level}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleEducationSelect(level)}
                className={`ob-pill${isSelected ? ' ob-pill--selected' : ''}`}
              >
                {level}
              </button>
            );
          })}
        </div>

        {errors.highestEducation && (
          <p className="ob-error">{errors.highestEducation}</p>
        )}
      </div>

      {/* Action Button (shown once both fields are filled or while saving) */}
      {(canContinue || isSaving) && (
        <div className="ob-actions">
          <button
            type="button"
            onClick={handleContinue}
            disabled={isSaving}
            className="ob-btn-primary ob-btn-full"
          >
            {isSaving ? (
              <>
                <LoadingOutlined />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <span>{isLastStep ? 'Save & Continue' : 'Next'}</span>
                <ArrowRightOutlined style={{ fontSize: 12 }} />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default BasicDetailsStep;
