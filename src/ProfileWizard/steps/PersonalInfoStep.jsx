import React, { useEffect, useRef, useState } from 'react';
import { DatePicker, Select, message } from 'antd';
import { CalendarOutlined, CheckCircleFilled, CheckOutlined, DownOutlined, LoadingOutlined } from '@ant-design/icons';
import { Country } from 'country-state-city';
import dayjs from 'dayjs';
import { useProfile } from '../ProfileContext';
import { updateBasicDetails } from '../../ApiService/action';

const GENDER_OPTIONS = ['Male', 'Female', 'Others'];

const readStoredLoginDetails = () => {
  try {
    if (typeof window === 'undefined') return {};
    return JSON.parse(localStorage.getItem('loginDetails') || '{}') || {};
  } catch {
    return {};
  }
};

const formatPhoneCode = (raw = '') => {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return '+91';
  const digits = cleaned.replace(/\D/g, '');
  if (!digits) return '+91';
  return `+${digits.slice(0, 6)}`;
};

const COUNTRY_CODE_OPTIONS = (() => {
  try {
    const all = Country.getAllCountries() || [];
    const mapped = all
      .filter((c) => c?.phonecode)
      .map((c) => {
        const dialDigits = String(c.phonecode).split(',')[0].replace(/\D/g, '');
        if (!dialDigits) return null;
        const code = `+${dialDigits}`;
        return {
          value: `${c.isoCode}|${code}`,
          isoCode: c.isoCode,
          name: c.name,
          flag: c.flag || '',
          code,
          searchText: `${c.name} ${c.isoCode} ${code}`.toLowerCase(),
        };
      })
      .filter(Boolean);

    // Pin India first, then sort alphabetically by country name
    mapped.sort((a, b) => {
      if (a.isoCode === 'IN') return -1;
      if (b.isoCode === 'IN') return 1;
      return a.name.localeCompare(b.name);
    });
    return mapped;
  } catch {
    return [{ value: 'IN|+91', isoCode: 'IN', name: 'India', flag: '🇮🇳', code: '+91', searchText: 'india in +91' }];
  }
})();

const resolveCountryValue = (dialCode = '+91') => {
  const normalized = formatPhoneCode(dialCode);
  const match =
    (normalized === '+91' && COUNTRY_CODE_OPTIONS.find((c) => c.isoCode === 'IN')) ||
    COUNTRY_CODE_OPTIONS.find((c) => c.code === normalized);
  return match ? match.value : 'IN|+91';
};

const extractDialCode = (countryVal = 'IN|+91') => {
  const parts = String(countryVal || '').split('|');
  return formatPhoneCode(parts[1] || parts[0] || '+91');
};

const normalizeMobile = (val = '', dialCode = '+91') => {
  const digits = String(val || '').replace(/\D/g, '');
  if (formatPhoneCode(dialCode) === '+91') {
    return digits.length > 10 ? digits.slice(-10) : digits;
  }
  return digits.slice(0, 15);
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

  const initialDialCode = formatPhoneCode(
    profileData?.basic?.phoneCode || storedLogin.phone_code || '+91'
  );
  const initialResolvedMobile = normalizeMobile(
    profileData?.basic?.mobile || storedLogin.phone || '',
    initialDialCode
  );

  const [fullName, setFullName] = useState(initialFullName);
  const [dob, setDob] = useState(
    profileData?.basic?.dob ? dayjs(profileData.basic.dob) : null
  );
  const [gender, setGender] = useState(profileData?.basic?.gender || '');
  const [email, setEmail] = useState(initialResolvedEmail);
  const [countryValue, setCountryValue] = useState(() => resolveCountryValue(initialDialCode));
  const [mobile, setMobile] = useState(initialResolvedMobile);
  const [whatsappUpdates, setWhatsappUpdates] = useState(
    profileData?.basic?.whatsappUpdates !== undefined
      ? Boolean(profileData.basic.whatsappUpdates)
      : true
  );
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const phoneCode = extractDialCode(countryValue);
  const isIndia = phoneCode === '+91';

  // Track the original account/OTP email so typing a new email always triggers duplicate check
  const originalEmailRef = useRef(initialOtpEmail || initialResolvedEmail);
  const emailInputRef = useRef(null);

  // Sync if profile loads after mount (auto-fills OTP email & mobile reliably)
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
    const loadedCode = formatPhoneCode(
      profileData?.basic?.phoneCode || loginDetails.phone_code || '+91'
    );
    if (loadedCode && !mobile && loadedCode !== phoneCode) {
      setCountryValue(resolveCountryValue(loadedCode));
    }
    const candidateMobile = normalizeMobile(
      profileData?.basic?.mobile || loginDetails.phone || '',
      loadedCode
    );
    if (candidateMobile && !mobile) {
      setMobile(candidateMobile);
      if (!profileData?.basic?.mobile) {
        updateProfileSection('basic', { phoneCode: loadedCode, mobile: candidateMobile });
      }
    }
  }, [
    profileData?.basic?.firstName,
    profileData?.basic?.lastName,
    profileData?.basic?.dob,
    profileData?.basic?.gender,
    profileData?.basic?.email,
    profileData?.basic?.phoneCode,
    profileData?.basic?.mobile,
  ]);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const isValidMobile = (num, code) =>
    code === '+91' ? /^[6-9]\d{9}$/.test(num) : /^\d{6,15}$/.test(num);
  const isFormComplete = Boolean(
    fullName.trim() &&
      dob &&
      dob.isValid() &&
      gender &&
      email.trim() &&
      emailRegex.test(email.trim()) &&
      isValidMobile(mobile, phoneCode)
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

  const handleCountryChange = (val) => {
    const nextCode = extractDialCode(val);
    const trimmedDigits = normalizeMobile(mobile, nextCode);
    setCountryValue(val);
    setMobile(trimmedDigits);
    if (errors.mobile && isValidMobile(trimmedDigits, nextCode)) {
      setErrors((prev) => ({ ...prev, mobile: '' }));
    }
    updateProfileSection('basic', { phoneCode: nextCode, mobile: trimmedDigits });
  };

  const handleMobileChange = (e) => {
    const maxLen = isIndia ? 10 : 15;
    const digits = e.target.value.replace(/\D/g, '').slice(0, maxLen);
    setMobile(digits);
    if (errors.mobile && isValidMobile(digits, phoneCode)) {
      setErrors((prev) => ({ ...prev, mobile: '' }));
    }
    updateProfileSection('basic', { phoneCode, mobile: digits });
  };

  const handleWhatsappToggle = (e) => {
    const checked = e.target.checked;
    setWhatsappUpdates(checked);
    updateProfileSection('basic', { whatsappUpdates: checked });
  };

  const handleContinue = async () => {
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const cleanMobile = normalizeMobile(mobile, phoneCode);
    const newErrors = {};

    if (!trimmedName) newErrors.fullName = 'Please enter your name';
    if (!dob || !dob.isValid()) newErrors.dob = 'Please select your date of birth';
    if (!gender) newErrors.gender = 'Please select your gender';
    if (!trimmedEmail) {
      newErrors.email = 'Please enter your email address';
    } else if (!emailRegex.test(trimmedEmail)) {
      newErrors.email = 'Please enter a valid email address';
    }
    if (!cleanMobile) {
      newErrors.mobile = 'Please enter your mobile number';
    } else if (!isValidMobile(cleanMobile, phoneCode)) {
      newErrors.mobile = isIndia
        ? 'Please enter a valid 10-digit mobile number'
        : 'Please enter a valid mobile number (6–15 digits)';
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
      phoneCode,
      mobile: cleanMobile,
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
          phone_code: phoneCode,
          phone: cleanMobile,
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
              phone_code: phoneCode,
              phone: cleanMobile,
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

        {/* Mobile Number */}
        <div className="ob-field-compact">
          <label htmlFor="profile-mobile" className="ob-field-label">
            Mobile Number
          </label>
          <div className={`ob-phone-wrap${errors.mobile ? ' ob-phone-wrap--error' : ''}`}>
            <Select
              aria-label="Country code"
              value={countryValue}
              onChange={handleCountryChange}
              showSearch
              variant="borderless"
              suffixIcon={<DownOutlined style={{ fontSize: 10, color: '#6b7280' }} />}
              className="ob-phone-select"
              popupMatchSelectWidth={260}
              classNames={{ popup: { root: 'ob-select-popup ob-phone-popup' } }}
              optionLabelProp="codeLabel"
              filterOption={(input, option) =>
                String(option?.searchText || '').includes(String(input || '').toLowerCase().trim())
              }
              options={COUNTRY_CODE_OPTIONS.map((c) => ({
                value: c.value,
                searchText: c.searchText,
                codeLabel: c.code,
                label: (
                  <span className="ob-phone-option">
                    <span className="ob-phone-option-left">
                      <span className="ob-phone-flag">{c.flag}</span>
                      <span className="ob-phone-country">{c.name}</span>
                    </span>
                    <span className="ob-phone-code">{c.code}</span>
                  </span>
                ),
              }))}
            />
            <input
              id="profile-mobile"
              type="tel"
              inputMode="numeric"
              maxLength={isIndia ? 10 : 15}
              value={mobile}
              onChange={handleMobileChange}
              placeholder={isIndia ? 'Enter 10-digit mobile number' : 'Enter mobile number'}
              autoComplete="tel-national"
              className="ob-phone-input"
            />
          </div>
          {errors.mobile && <p className="ob-error">{errors.mobile}</p>}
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
