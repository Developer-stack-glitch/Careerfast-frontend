import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { getUserProfile, isTokenExpired } from '../ApiService/action';
import { message } from 'antd';

export const clearProfileWizardStorage = () => {
  try {
    if (typeof window === 'undefined') return;
    const keysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (
        k &&
        (k.startsWith('careerfast_profile_draft_') ||
          k.startsWith('careerfast_profile_step_'))
      ) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {}
};

const getAuthenticatedUserId = () => {
  try {
    if (typeof window === 'undefined') return null;
    const token = localStorage.getItem('AccessToken');
    const rawDetails = localStorage.getItem('loginDetails');
    if (!token || !rawDetails || isTokenExpired(token)) return null;
    const parsed = JSON.parse(rawDetails);
    return parsed?.id || null;
  } catch {
    return null;
  }
};

const ProfileContext = createContext(null);

export const useProfile = () => {
  const context = useContext(ProfileContext);
  if (!context) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return context;
};

export const isStepMandatoryComplete = (stepId, data) => {
  if (!data) return false;
  const { basic, professional, experience, jobPreferences } = data;

  switch (stepId) {
    case 1: // Basic Information: First Name, Last Name, Email, City, State, and Email Verified
      return Boolean(
        basic?.firstName &&
        basic?.firstName.trim() &&
        basic?.lastName &&
        basic?.lastName.trim() &&
        basic?.email &&
        basic?.email.trim() &&
        basic?.city &&
        basic?.city.trim() &&
        basic?.state &&
        basic?.state.trim() &&
        (basic?.isEmailVerified === true || basic?.isEmailVerified === 1)
      );
    case 2: { // Professional Details
      const isFresher = experience?.isFresher === true || professional?.careerLevel === 'Fresher';
      if (isFresher) {
        return Boolean(
          professional?.jobTitle &&
          professional?.jobTitle.trim() &&
          professional?.headline &&
          professional?.headline.trim()
        );
      }
      return Boolean(
        professional?.jobTitle &&
        professional?.jobTitle.trim() &&
        professional?.headline &&
        professional?.headline.trim() &&
        professional?.totalExperience &&
        professional?.careerLevel
      );
    }
    case 3: // Work Experience (Fresher track optional, experienced track can skip)
      return true;
    case 4: // Education (Optional)
      return true;
    case 5: // Skills (Optional / Recommended)
      return true;
    case 6: // Job Preferences
      return Boolean(
        jobPreferences?.preferredRoles?.length > 0 &&
        jobPreferences?.preferredLocations?.length > 0 &&
        jobPreferences?.workMode?.length > 0 &&
        jobPreferences?.jobType?.length > 0 &&
        jobPreferences?.noticePeriod &&
        jobPreferences?.relocation
      );
    case 7: // Resume (Optional)
      return true;
    case 8: // Visibility
      return true;
    case 9: // Review
      return true;
    default:
      return true;
  }
};

export const ProfileProvider = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState({
    basic: {
      firstName: '',
      lastName: '',
      email: '',
      phoneCode: '+91',
      mobile: '',
      city: '',
      state: '',
      area: '',
      pincode: '',
      dob: null,
      gender: null,
      profilePhoto: null,
      isEmailVerified: false,
      highestEducation: '',
      whatsappUpdates: true,
      languages: []
    },
    professional: {
      jobTitle: '',
      totalExperience: '',
      totalMonths: '',
      careerLevel: null,
      headline: '',
      summary: ''
    },
    experience: {
      isFresher: false,
      list: [],
      draft: {
        companyName: '',
        companyLogo: '',
        industry: '',
        jobTitle: '',
        startMonth: '',
        startYear: '',
        currentlyWorking: '',
        endMonth: '',
        endYear: '',
        roles: [],
        currentSalary: ''
      }
    },
    education: [],
    skills: [],
    jobPreferences: {
      preferredRoles: [],
      preferredLocations: [],
      workMode: [],
      jobType: [],
      expectedSalary: '',
      currentSalary: '',
      noticePeriod: null,
      relocation: null
    },
    resume: null,
    visibility: {
      mode: 'Limited',
      hiddenCompanies: [],
      allowContact: true,
      showInSearch: true
    }
  });

  const [currentStep, setCurrentStep] = useState(1);
  const draftHydratedRef = useRef(false);

  const getDraftKey = () => {
    const uid = getAuthenticatedUserId();
    return uid ? `careerfast_profile_draft_${uid}` : null;
  };

  // Persist draft edits across page refresh ONLY for an authenticated user
  useEffect(() => {
    if (loading || !draftHydratedRef.current) return;
    const draftKey = getDraftKey();
    if (!draftKey) return;
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(profileData));
    } catch {}
  }, [profileData, loading]);
  const totalSteps = 9;
  const stepValidatorRef = useRef(null);
  const [isStepSaving, setIsStepSaving] = useState(false);

  const registerStepValidator = useCallback((validatorFn) => {
    stepValidatorRef.current = validatorFn;
    return () => {
      if (stepValidatorRef.current === validatorFn) {
        stepValidatorRef.current = null;
      }
    };
  }, []);

  const goToStep = useCallback(async (targetStep) => {
    if (targetStep === currentStep) return false;
    if (isStepSaving) return false;

    // Moving backwards to an earlier step is always allowed
    if (targetStep < currentStep) {
      setCurrentStep(targetStep);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return true;
    }

    // Moving forward (targetStep > currentStep):
    // 1. MUST validate the current active step first
    if (stepValidatorRef.current) {
      setIsStepSaving(true);
      try {
        const isValid = await stepValidatorRef.current();
        setIsStepSaving(false);
        if (!isValid) {
          return false;
        }
      } catch (error) {
        setIsStepSaving(false);
        console.error('Validation error moving to next step:', error);
        return false;
      }
    }

    // 2. If skipping ahead multiple steps (e.g. Step 1 -> Step 4),
    // ensure all intermediate steps that have mandatory fields are satisfied
    if (targetStep > currentStep + 1) {
      for (let s = currentStep + 1; s < targetStep; s++) {
        if (!isStepMandatoryComplete(s, profileData)) {
          message.warning(`Please complete Step ${s} before proceeding to Step ${targetStep}.`);
          setCurrentStep(s);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return false;
        }
      }
    }

    setCurrentStep(targetStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return true;
  }, [currentStep, isStepSaving, profileData]);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const userId = getAuthenticatedUserId();
      if (!userId) {
        clearProfileWizardStorage();
        draftHydratedRef.current = false;
        setLoading(false);
        return;
      }

      const payload = { user_id: userId };
      const response = await getUserProfile(payload);

      if (response && response.status === 200) {
        const data = response.data?.data || response.data;
        const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');

        let preferredJobObj = {};
        try {
          if (data.preferred_job_type) {
            if (typeof data.preferred_job_type === 'string' && data.preferred_job_type.startsWith('{')) {
              preferredJobObj = JSON.parse(data.preferred_job_type);
            } else if (typeof data.preferred_job_type === 'object') {
              preferredJobObj = data.preferred_job_type;
            }
          }
        } catch (e) {
          preferredJobObj = {};
        }

        const locationParts = (data.location || '').split(', ');
        const derivedCity = data.city || locationParts[0] || '';
        const derivedState = data.state || (locationParts.length > 1 ? locationParts.slice(1).join(', ') : '');

        const expList = data.professional || data.experience_list || [];
        const latestExp = Array.isArray(expList) && expList.length > 0 ? expList[0] : null;
        const MONTH_NAMES = [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December',
        ];
        const parseExpDate = (val) => {
          if (!val || String(val).toLowerCase() === 'present') return { month: '', year: '' };
          const str = String(val).trim();
          const iso = str.match(/^(\d{4})-(\d{2})/);
          if (iso) {
            const mIdx = parseInt(iso[2], 10) - 1;
            return { month: MONTH_NAMES[mIdx] || '', year: iso[1] };
          }
          const named = str.match(/^([A-Za-z]+)\s+(\d{4})$/);
          if (named) {
            const found = MONTH_NAMES.find((m) => m.toLowerCase().startsWith(named[1].toLowerCase().slice(0, 3)));
            return { month: found || '', year: named[2] };
          }
          const yrOnly = str.match(/(\d{4})/);
          return { month: '', year: yrOnly ? yrOnly[1] : '' };
        };
        const parsedStart = parseExpDate(latestExp?.start_date);
        const parsedEnd = parseExpDate(latestExp?.end_date);
        const hydratedRoles = latestExp?.description
          ? String(latestExp.description).split(',').map((r) => r.trim()).filter(Boolean)
          : [];
        const formattedCurSalary = data.current_salary
          ? (String(data.current_salary).replace(/[^\d]/g, '')
              ? Number(String(data.current_salary).replace(/[^\d]/g, '')).toLocaleString('en-IN')
              : String(data.current_salary))
          : '';

        setProfileData(prev => ({
          ...prev,
          basic: {
            ...prev.basic,
            firstName: data.first_name || data.name?.split(' ')[0] || loginDetails.first_name || '',
            lastName: data.last_name || data.name?.split(' ').slice(1).join(' ') || loginDetails.last_name || '',
            email: data.email || loginDetails.email || '',
            phoneCode: data.phone_code || loginDetails.phone_code || '+91',
            mobile: data.mobile || data.phone || loginDetails.phone || '',
            city: derivedCity,
            state: derivedState,
            area: data.area || '',
            pincode: data.pincode || '',
            dob: data.dob || null,
            gender: data.gender || null,
            profilePhoto: data.profile_image || null,
            isEmailVerified: data.is_email_verified === 1 || data.is_email_verified === true || loginDetails.is_email_verified === 1 || false,
            highestEducation: data.highest_education || data.class || '',
            schoolMedium: data.school_medium || '',
            languages: data.languages || [],
            whatsappUpdates: data.whatsapp_updates !== undefined && data.whatsapp_updates !== null ? Boolean(Number(data.whatsapp_updates)) : true,
          },
          professional: {
            ...prev.professional,
            jobTitle: data.user_type || data.job_title || '',
            totalExperience: data.total_years || data.experience || '',
            totalMonths: data.total_months !== undefined && data.total_months !== null ? String(data.total_months) : '',
            careerLevel: data.career_level || (data.experince_type === 'Fresher' ? 'Fresher' : null),
            headline: data.headline || '',
            summary: data.about || ''
          },
          experience: {
            isFresher: data.experince_type === 'Fresher' || data.is_fresher || false,
            list: expList,
            draft: {
              companyName: latestExp?.company_name || '',
              companyLogo: '',
              industry: latestExp?.industry || latestExp?.designation || '',
              jobTitle: latestExp?.job_title || '',
              startMonth: parsedStart.month,
              startYear: parsedStart.year,
              currentlyWorking: latestExp
                ? (Number(latestExp.currently_working) === 1 || latestExp.currently_working === true ? 'Yes' : 'No')
                : '',
              endMonth: parsedEnd.month,
              endYear: parsedEnd.year,
              roles: hydratedRoles,
              currentSalary: formattedCurSalary,
            }
          },
          education: (data.education || data.education_list || []).map(edu => ({
            ...edu,
            education_level: edu.qualification || edu.education_level,
            degree_name: edu.course || edu.degree_name,
            institute_name: edu.college || edu.institute_name,
            start_year: edu.start_date || edu.start_year,
            end_year: edu.end_date || edu.end_year,
            end_month: edu.end_month || null,
            school_medium: edu.school_medium || null,
            is_pursuing: edu.is_pursuing !== undefined && edu.is_pursuing !== null ? Number(edu.is_pursuing) === 1 : null,
            percentage_cgpa: edu.percentage || edu.percentage_cgpa,
          })),
          skills: data.skills || [],
          jobPreferences: {
            ...prev.jobPreferences,
            preferredRoles:
              preferredJobObj.preferredRoles?.length > 0
                ? preferredJobObj.preferredRoles
                : typeof data.preferred_roles === 'string' && data.preferred_roles.trim()
                ? data.preferred_roles.split(',').map((s) => s.trim()).filter(Boolean)
                : [],
            preferredLocations:
              preferredJobObj.preferredLocations?.length > 0
                ? preferredJobObj.preferredLocations
                : typeof data.preferred_locations === 'string' && data.preferred_locations.trim()
                ? data.preferred_locations.split(',').map((s) => s.trim()).filter(Boolean)
                : [],
            workMode: preferredJobObj.workMode || [],
            jobType: Array.isArray(preferredJobObj.jobType)
              ? preferredJobObj.jobType.filter(Boolean)
              : typeof preferredJobObj.jobType === 'string' && preferredJobObj.jobType.trim()
              ? preferredJobObj.jobType.split(',').map((s) => s.trim()).filter(Boolean)
              : typeof data.preferred_job_type === 'string' &&
                data.preferred_job_type.trim() &&
                !data.preferred_job_type.trim().startsWith('{')
              ? data.preferred_job_type.split(',').map((s) => s.trim()).filter(Boolean)
              : [],
            expectedSalary: preferredJobObj.expectedSalary || data.expected_salary || '',
            currentSalary: preferredJobObj.currentSalary || data.current_salary || '',
            noticePeriod: preferredJobObj.noticePeriod || data.notice_period || null,
            relocation: preferredJobObj.relocation || data.willing_to_relocate || null,
          },
          resume: data.resume || null,
          visibility: {
            mode: data.visibility_mode || 'Limited',
            hiddenCompanies: Array.isArray(data.hidden_companies) ? data.hidden_companies : [],
            allowContact: data.allow_contact !== undefined ? Boolean(data.allow_contact) : true,
            showInSearch: data.show_in_search !== undefined ? Boolean(data.show_in_search) : true,
          }
        }));
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      message.error('Failed to load profile data.');
    } finally {
      // Restore non-empty unsaved session draft values on top of fetched backend profile
      const mergeNonEmpty = (base = {}, overlay = {}) => {
        const merged = { ...base };
        Object.keys(overlay || {}).forEach((key) => {
          const val = overlay[key];
          if (val === undefined || val === null || val === '') return;
          if (Array.isArray(val) && val.length === 0) return;
          merged[key] = val;
        });
        return merged;
      };
      try {
        const draftKey = getDraftKey();
        const rawDraft = draftKey ? sessionStorage.getItem(draftKey) : null;
        if (rawDraft) {
          const parsed = JSON.parse(rawDraft);
          setProfileData((prev) => ({
            ...prev,
            basic: mergeNonEmpty(prev.basic, parsed.basic),
            professional: mergeNonEmpty(prev.professional, parsed.professional),
            experience: {
              ...prev.experience,
              isFresher:
                parsed.experience?.isFresher !== undefined
                  ? parsed.experience.isFresher
                  : prev.experience.isFresher,
              list:
                Array.isArray(parsed.experience?.list) && parsed.experience.list.length > 0
                  ? parsed.experience.list
                  : prev.experience.list,
              draft: mergeNonEmpty(prev.experience?.draft, parsed.experience?.draft),
            },
            education:
              Array.isArray(parsed.education) && parsed.education.length > 0
                ? parsed.education
                : prev.education,
            skills:
              Array.isArray(parsed.skills) && parsed.skills.length > 0
                ? parsed.skills
                : prev.skills,
            jobPreferences: mergeNonEmpty(prev.jobPreferences, parsed.jobPreferences),
          }));
        }
      } catch {}
      if (getAuthenticatedUserId()) {
        draftHydratedRef.current = true;
      }
      setLoading(false);
    }
  };

  const updateProfileSection = useCallback((section, data) => {
    setProfileData(prev => ({
      ...prev,
      [section]: (data && typeof data === 'object' && !(data instanceof File) && !Array.isArray(data))
        ? { ...prev[section], ...data }
        : data
    }));
  }, []);

  const updateProfileField = useCallback((section, field, value) => {
    setProfileData(prev => {
      if (Array.isArray(prev[section])) {
        return {
          ...prev,
          [section]: value
        };
      }
      return {
        ...prev,
        [section]: {
          ...prev[section],
          [field]: value
        }
      };
    });
  }, []);

  const calculateCompletion = () => {
    let score = 0;
    const { basic, professional, experience, education, skills, jobPreferences, resume } = profileData;

    if (basic.firstName && basic.lastName && basic.email && basic.mobile && (basic.isEmailVerified === true || basic.isEmailVerified === 1)) score += 10;
    if (professional.jobTitle && professional.headline) score += 15;
    if (experience.isFresher || experience.list.length > 0) score += 20;
    if (education.length > 0) score += 15;
    if (skills.length > 0) score += 15;
    if (jobPreferences.preferredRoles?.length > 0) score += 10;
    if (resume) score += 10;
    if (basic.profilePhoto) score += 5;

    return score;
  };

  const value = {
    profileData,
    loading,
    currentStep,
    totalSteps,
    setCurrentStep,
    goToStep,
    registerStepValidator,
    isStepSaving,
    setIsStepSaving,
    isStepMandatoryComplete,
    updateProfileSection,
    updateProfileField,
    calculateCompletion,
    fetchProfile
  };

  return (
    <ProfileContext.Provider value={value}>
      {children}
    </ProfileContext.Provider>
  );
};
