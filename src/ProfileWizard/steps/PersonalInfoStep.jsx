import React, { useEffect, useRef, useState } from 'react';
import { DatePicker, message } from 'antd';
import { CalendarOutlined, CheckCircleFilled, CheckOutlined, LoadingOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useProfile } from '../ProfileContext';
import { updateBasicDetails } from '../../ApiService/action';

const GENDER_OPTIONS = ['Male', 'Female'];

const readStoredLoginDetails = () => {
  try {
    if (typeof window === 'undefined') return {};
    return JSON.parse(localStorage.getItem('loginDetails') || '{}') || {};
  } catch {
    return {};
  }
};

const PersonalInfoStep = ({ onNext, isLastStep = false }) => {
  const { profileData, updateProfileSection } = useProfile();

  const storedLogin = readStoredLoginDetails();
  const initialOtpEmail = String(storedLogin.email || '').trim();
  const isOtpEmailVerified =
    storedLogin.is_email_verified === 1 ||
    storedLogin.is_email_verified === true ||
    profileData?.basic?.isEmailVerified === true ||
    profileData?.basic?.isEmailVerified === 1;

  const initialFullName = [
    profileData?.basic?.firstName || storedLogin.first_name,
    profileData?.basic?.lastName || storedLogin.last_name,
  ]
    .filter(Boolean)
    .join(' ')
    .trim();

  const initialResolvedEmail = String(
    profileData?.basic?.email || initialOtpEmail || ''
  ).trim();

  const [fullName, setFullName] = useState(initialFullName);
  const [dob, setDob] = useState(
    profileData?.basic?.dob ? dayjs(profileData.basic.dob) : null
  );
  const [gender, setGender] = useState(profileData?.basic?.gender || '');
  const [email, setEmail] = useState(initialResolvedEmail);
  const [whatsappUpdates, setWhatsappUpdates] = useState(
    profileData?.basic?.whatsappUpdates !== undefined
      ? Boolean(profileData.basic.whatsappUpdates)
      : true
  );
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  // Track the original account/OTP email so typing a new email always triggers duplicate check
  const originalEmailRef = useRef(initialOtpEmail || initialResolvedEmail);
  const emailInputRef = useRef(null);

  // Sync if profile loads after mount (auto-fills OTP email reliably)
  useEffect(() => {
    const loginDetails = readStoredLoginDetails();
    const loadedName = [profileData?.basic?.firstName, profileData?.basic?.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();
    if (loadedName && !fullName) {
      setFullName(loadedName);
    }
    if (profileData?.basic?.dob && !dob) {
      const parsed = dayjs(profileData.basic.dob);
      if (parsed.isValid()) setDob(parsed);
    }
    if (profileData?.basic?.gender && !gender) {
      setGender(profileData.basic.gender);
    }
    const candidateEmail = String(
      profileData?.basic?.email || loginDetails.email || ''
    ).trim();
    if (candidateEmail && !originalEmailRef.current) {
      originalEmailRef.current = candidateEmail;
    }
    if (candidateEmail && !email) {
      setEmail(candidateEmail);
      if (!profileData?.basic?.email) {
        updateProfileSection('basic', { email: candidateEmail });
      }
    }
  }, [
    profileData?.basic?.firstName,
    profileData?.basic?.lastName,
    profileData?.basic?.dob,
    profileData?.basic?.gender,
    profileData?.basic?.email,
  ]);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const isFormComplete = Boolean(
    fullName.trim() &&
      dob &&
      dob.isValid() &&
      gender &&
      email.trim() &&
      emailRegex.test(email.trim())
  );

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

  const handleDobChange = (date) => {
    setDob(date);
    if (errors.dob && date) {
      setErrors((prev) => ({ ...prev, dob: '' }));
    }
    updateProfileSection('basic', {
      dob: date && date.isValid() ? date.format('YYYY-MM-DD') : null,
    });
  };

  const handleGenderSelect = (option) => {
    setGender(option);
    if (errors.gender) {
      setErrors((prev) => ({ ...prev, gender: '' }));
    }
    updateProfileSection('basic', { gender: option });
  };

  const handleEmailChange = (e) => {
    const value = e.target.value;
    setEmail(value);
    if (errors.email) {
      setErrors((prev) => ({ ...prev, email: '' }));
    }
    updateProfileSection('basic', { email: value });
  };

  const handleResetToOtpEmail = () => {
    const verified = String(originalEmailRef.current || '').trim();
    if (!verified) return;
    setEmail(verified);
    setErrors((prev) => ({ ...prev, email: '' }));
    updateProfileSection('basic', { email: verified });
  };

  const handleWhatsappToggle = (e) => {
    const checked = e.target.checked;
    setWhatsappUpdates(checked);
    updateProfileSection('basic', { whatsappUpdates: checked });
  };

  const handleContinue = async () => {
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const newErrors = {};

    if (!trimmedName) newErrors.fullName = 'Please enter your name';
    if (!dob || !dob.isValid()) newErrors.dob = 'Please select your date of birth';
    if (!gender) newErrors.gender = 'Please select your gender';
    if (!trimmedEmail) {
      newErrors.email = 'Please enter your email address';
    } else if (!emailRegex.test(trimmedEmail)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const nameParts = trimmedName.split(/\s+/);
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';
    const formattedDob = dob.format('YYYY-MM-DD');

    updateProfileSection('basic', {
      firstName,
      lastName,
      dob: formattedDob,
      gender,
      email: trimmedEmail,
      whatsappUpdates,
    });

    try {
      setIsSaving(true);
      const loginDetails = readStoredLoginDetails();
      const userId = loginDetails.id || localStorage.getItem('user_id');

      if (userId) {
        const originalEmail = String(loginDetails.email || originalEmailRef.current || '').trim();
        const payload = {
          first_name: firstName,
          last_name: lastName,
          name: trimmedName,
          dob: formattedDob,
          gender,
          whatsapp_updates: whatsappUpdates ? 1 : 0,
          user_id: userId,
        };
        if (trimmedEmail && trimmedEmail.toLowerCase() !== originalEmail.toLowerCase()) {
          payload.email = trimmedEmail;
        }
        const res = await updateBasicDetails(payload);

        if (res && res.status === 200) {
          originalEmailRef.current = trimmedEmail;
          try {
            const updatedDetails = {
              ...loginDetails,
              first_name: firstName,
              last_name: lastName,
              email: trimmedEmail,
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
        message.success('Personal details saved!');
      }
    } catch (error) {
      console.error('Failed to save personal details:', error);
      const respData = error?.response?.data || {};
      const errMsg = respData.message || 'Failed to save personal details';
      const isEmailExists =
        error?.response?.status === 409 ||
        respData.code === 'EMAIL_EXISTS' ||
        respData.field === 'email' ||
        /email.*already\s+exists/i.test(errMsg);

      if (isEmailExists) {
        setErrors((prev) => ({ ...prev, email: errMsg }));
        emailInputRef.current?.focus();
      }
      message.error(errMsg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      <div className="ob-form-stack">
        {/* Name */}
        <div className="ob-field-compact">
          <label htmlFor="profile-name" className="ob-field-label">
            Name
          </label>
          <input
            id="profile-name"
            type="text"
            value={fullName}
            onChange={handleNameChange}
            placeholder="Enter your name"
            autoComplete="name"
            className={`ob-input${errors.fullName ? ' ob-input--error' : ''}`}
          />
          {errors.fullName && <p className="ob-error">{errors.fullName}</p>}
        </div>

        {/* Date of Birth */}
        <div className="ob-field-compact">
          <label htmlFor="profile-dob" className="ob-field-label">
            Date of Birth (DOB)
          </label>
          <DatePicker
            id="profile-dob"
            value={dob}
            onChange={handleDobChange}
            format="DD/MM/YYYY"
            placeholder="DD/MM/YYYY"
            allowClear={false}
            disabledDate={(current) => current && current > dayjs().endOf('day')}
            suffixIcon={<CalendarOutlined />}
            className={`ob-datepicker${errors.dob ? ' ob-datepicker--error' : ''}`}
          />
          {errors.dob && <p className="ob-error">{errors.dob}</p>}
        </div>

        {/* Gender */}
        <div className="ob-field-compact">
          <p className="ob-field-label">Gender</p>
          <div className="ob-pills" role="radiogroup" aria-label="Gender">
            {GENDER_OPTIONS.map((option) => {
              const isSelected = gender === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleGenderSelect(option)}
                  className={`ob-pill${isSelected ? ' ob-pill--selected' : ''}`}
                >
                  {option}
                </button>
              );
            })}
          </div>
          {errors.gender && <p className="ob-error">{errors.gender}</p>}
        </div>

        {/* Email Address */}
        <div className="ob-field-compact">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <label htmlFor="profile-email" className="ob-field-label" style={{ marginBottom: 0 }}>
              Email Address
            </label>
            {isOtpEmailVerified &&
              originalEmailRef.current &&
              email.trim().toLowerCase() === originalEmailRef.current.toLowerCase() && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    fontSize: 12,
                    fontWeight: 500,
                    color: '#059669',
                  }}
                >
                  <CheckCircleFilled style={{ fontSize: 12 }} />
                  Verified
                </span>
              )}
          </div>
          <input
            ref={emailInputRef}
            id="profile-email"
            type="email"
            value={email}
            onChange={handleEmailChange}
            placeholder="Enter email address"
            autoComplete="email"
            className={`ob-input${errors.email ? ' ob-input--error' : ''}`}
          />
          {errors.email && (
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <p className="ob-error" style={{ margin: 0 }}>{errors.email}</p>
              {isOtpEmailVerified &&
                originalEmailRef.current &&
                email.trim().toLowerCase() !== originalEmailRef.current.toLowerCase() && (
                  <button
                    type="button"
                    onClick={handleResetToOtpEmail}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: '#6800ad',
                      cursor: 'pointer',
                    }}
                  >
                    Use {originalEmailRef.current}
                  </button>
                )}
            </div>
          )}
        </div>

        {/* WhatsApp Updates Checkbox */}
        <label className="ob-checkbox-row">
          <input
            type="checkbox"
            checked={whatsappUpdates}
            onChange={handleWhatsappToggle}
            className="ob-checkbox-input"
          />
          <span className="ob-checkbox-box" aria-hidden="true">
            {whatsappUpdates && <CheckOutlined style={{ fontSize: 11, fontWeight: 700 }} />}
          </span>
          <span className="ob-checkbox-text">
            Send me important job updates on Whatsapp
          </span>
        </label>
      </div>

      {/* Full-width Next Button */}
      <div className="ob-footer-divider">
        <button
          type="button"
          onClick={handleContinue}
          disabled={!isFormComplete || isSaving}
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

export default PersonalInfoStep;
