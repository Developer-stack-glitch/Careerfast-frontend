import React, { useState, useMemo, useEffect } from 'react';
import { Spin, ConfigProvider, message } from 'antd';
import { LeftOutlined } from '@ant-design/icons';
import { ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDispatch } from 'react-redux';
import { storeLoginStatus } from '../Redux/Slice';
import { getImageUrl } from '../utils/getImageUrl';
import { useNavigate } from '@/routing-shim';
import { useProfile, ProfileProvider, clearProfileWizardStorage } from './ProfileContext';
import { isTokenExpired } from '../ApiService/action';
import BasicDetailsStep from './steps/BasicDetailsStep';
import PersonalInfoStep from './steps/PersonalInfoStep';
import LocationDetailsStep from './steps/LocationDetailsStep';
import EducationDetailsStep from './steps/EducationDetailsStep';
import WorkStatusStep from './steps/WorkStatusStep';
import TotalExperienceStep from './steps/TotalExperienceStep';
import CompanyIndustryStep from './steps/CompanyIndustryStep';
import CompanyRoleDatesStep from './steps/CompanyRoleDatesStep';
import ExperienceRolesStep from './steps/ExperienceRolesStep';
import ExperienceSalaryStep from './steps/ExperienceSalaryStep';
import SkillsOnboardingStep from './steps/SkillsOnboardingStep';
import PreferredLanguageStep from './steps/PreferredLanguageStep';
import PreferredJobRoleStep from './steps/PreferredJobRoleStep';
import PreferredJobTypesStep from './steps/PreferredJobTypesStep';
import ResumeUploadStep from './steps/ResumeUploadStep';

import logo from '../images/careerfastlogofinal.png';
import googleLogo from '../images/google-svgrepo-com.svg';
import microsoftLogo from '../images/microsoft-svgrepo-com.svg';
import amazonLogo from '../images/amazon.svg';
import samsungLogo from '../images/samsung-8.svg';

const WizardHeader = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const isProfileCompleted = (() => {
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem('loginDetails') : null;
      if (!raw) return true;
      const parsed = JSON.parse(raw);
      return Number(parsed?.is_profile_completed) === 1;
    } catch {
      return true;
    }
  })();

  const handleLogoClick = () => {
    if (!isProfileCompleted) {
      message.info('Please complete your profile to continue to CareerFast.');
      return;
    }
    navigate('/candidate-profile/mainprofile');
  };

  const handleSignOut = () => {
    try {
      clearProfileWizardStorage();
      localStorage.removeItem('AccessToken');
      localStorage.removeItem('loginDetails');
      localStorage.removeItem('user_id');
      localStorage.removeItem('profileProgress');
      localStorage.removeItem('profileImage');
      document.cookie = 'AccessToken=; path=/; max-age=0';
      document.cookie = 'loginDetails=; path=/; max-age=0';
      dispatch(storeLoginStatus(false));
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('authChange', { detail: null }));
    } catch {}
    navigate('/login');
  };

  return (
    <header className="ob-header">
      <div onClick={handleLogoClick} className="ob-header-logo">
        <img src={getImageUrl(logo)} alt="Careerfast" />
      </div>

      {isProfileCompleted ? (
        <button
          type="button"
          onClick={() => navigate('/candidate-profile/mainprofile')}
          className="ob-header-action"
        >
          Back to Profile
        </button>
      ) : (
        <button
          type="button"
          onClick={handleSignOut}
          className="ob-header-action ob-header-action--danger"
        >
          Sign Out
        </button>
      )}
    </header>
  );
};

const TrustBanner = () => (
  <section className="ob-trust" aria-label="Hiring partners">
    <p className="ob-trust-title">
      <ShieldCheck size={14} strokeWidth={2.1} className="ob-trust-icon" aria-hidden="true" />
      <span>Verified HRs hiring now</span>
    </p>
    <div className="ob-trust-logos">
      <span className="ob-brand-item" title="Google">
        <img
          src={getImageUrl(googleLogo)}
          alt="Google"
          className="ob-brand-logo ob-brand-logo--google"
        />
        <span className="ob-brand-name">Google</span>
      </span>

      <span className="ob-brand-item" title="Microsoft">
        <img
          src={getImageUrl(microsoftLogo)}
          alt="Microsoft"
          className="ob-brand-logo ob-brand-logo--ms"
        />
        <span className="ob-brand-name ob-brand-name--ms">Microsoft</span>
      </span>

      <span className="ob-brand-item" title="Amazon">
        <img
          src={getImageUrl(amazonLogo)}
          alt="Amazon"
          className="ob-brand-logo ob-brand-logo--amazon"
        />
      </span>

      <span className="ob-brand-item" title="Samsung">
        <img
          src={getImageUrl(samsungLogo)}
          alt="Samsung"
          className="ob-brand-logo ob-brand-logo--samsung"
        />
      </span>
    </div>
  </section>
);

const getStepStorageKey = () => {
  try {
    const token = localStorage.getItem('AccessToken');
    const raw = localStorage.getItem('loginDetails');
    if (!token || !raw || isTokenExpired(token)) return null;
    const loginDetails = JSON.parse(raw);
    return loginDetails?.id ? `careerfast_profile_step_${loginDetails.id}` : null;
  } catch {
    return null;
  }
};

const readSavedWizardState = () => {
  try {
    if (typeof window === 'undefined') return null;
    const key = getStepStorageKey();
    if (!key) return null;
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const WizardContent = () => {
  const { loading, profileData } = useProfile();
  const [activeStepId, setActiveStepId] = useState(() => {
    const saved = readSavedWizardState();
    return saved?.activeStepId || 'basic-details';
  });
  const [selectedWorkStatus, setSelectedWorkStatus] = useState(() => {
    const saved = readSavedWizardState();
    return saved?.selectedWorkStatus || null;
  });

  useEffect(() => {
    const key = getStepStorageKey();
    if (!key) return;
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({ activeStepId, selectedWorkStatus })
      );
    } catch {}
  }, [activeStepId, selectedWorkStatus]);

  const isExperienced =
    selectedWorkStatus === 'Experience' ||
    (selectedWorkStatus === null &&
      profileData?.experience?.isFresher === false &&
      Boolean(profileData?.professional?.totalExperience));

  // Single-page step registry with dynamic branching for experienced vs. fresher
  const steps = useMemo(() => {
    const list = [
      {
        id: 'basic-details',
        title: 'Basic Details',
        render: (props) => <BasicDetailsStep {...props} />,
      },
      {
        id: 'personal-info',
        title: 'Basic Details',
        render: (props) => <PersonalInfoStep {...props} />,
      },
      {
        id: 'location-details',
        title: 'Location Details',
        render: (props) => <LocationDetailsStep {...props} />,
      },
      {
        id: 'education-details',
        title: 'Education Details',
        render: (props) => <EducationDetailsStep {...props} />,
      },
      {
        id: 'work-status',
        title: 'Experience Details',
        render: (props) => (
          <WorkStatusStep
            {...props}
            onSelectStatus={(status) => setSelectedWorkStatus(status)}
            onNext={(status) => {
              const target = status === 'Experience' ? 'total-experience' : 'skills';
              setSelectedWorkStatus(status);
              setActiveStepId(target);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ),
      },
    ];

    if (isExperienced) {
      list.push(
        {
          id: 'total-experience',
          title: 'Experience Details',
          render: (props) => <TotalExperienceStep {...props} />,
        },
        {
          id: 'exp-company',
          title: 'Experience Details',
          render: (props) => <CompanyIndustryStep {...props} />,
        },
        {
          id: 'exp-role-dates',
          title: 'Experience Details',
          render: (props) => <CompanyRoleDatesStep {...props} />,
        },
        {
          id: 'exp-responsibilities',
          title: 'Experience Details',
          render: (props) => <ExperienceRolesStep {...props} />,
        },
        {
          id: 'exp-salary',
          title: 'Experience Details',
          render: (props) => <ExperienceSalaryStep {...props} />,
        }
      );
    }

    list.push(
      {
        id: 'skills',
        title: 'Skills',
        render: (props) => <SkillsOnboardingStep {...props} />,
      },
      {
        id: 'preferred-language',
        title: 'Preferred Language',
        render: (props) => <PreferredLanguageStep {...props} />,
      },
      {
        id: 'preferred-job-role',
        title: 'Preferred Job Role',
        render: (props) => <PreferredJobRoleStep {...props} />,
      },
      {
        id: 'preferred-job-types',
        title: 'Preferred Job Types',
        render: (props) => <PreferredJobTypesStep {...props} />,
      },
      {
        id: 'resume',
        title: 'Resume',
        render: (props) => <ResumeUploadStep {...props} />,
      }
    );

    return list;
  }, [isExperienced]);

  if (loading) {
    return (
      <div className="ob-page">
        <WizardHeader />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Spin size="large" />
        </div>
      </div>
    );
  }

  const totalSteps = steps.length;
  const foundIndex = steps.findIndex((s) => s.id === activeStepId);
  const activeStepIndex = foundIndex >= 0 ? foundIndex : 0;
  const currentStep = steps[activeStepIndex] || steps[0];
  const isFirstStep = activeStepIndex === 0;
  const isLastStep = activeStepIndex === totalSteps - 1;

  // Progress advances smoothly across steps
  const progressPercent = Math.min(
    100,
    Math.round(((activeStepIndex + 1) / Math.max(totalSteps, 7)) * 100)
  );

  const handleNext = () => {
    if (activeStepIndex < totalSteps - 1) {
      setActiveStepId(steps[activeStepIndex + 1].id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      message.success('Profile details saved successfully!');
    }
  };

  const handleBack = () => {
    if (activeStepIndex > 0) {
      setActiveStepId(steps[activeStepIndex - 1].id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="ob-page">
      <WizardHeader />

      <main className="ob-main">
        <div className="ob-card">
          <div className="ob-card-header">
            <div className="ob-card-title-wrap">
              {!isFirstStep && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="ob-back-btn"
                  aria-label="Go back to previous step"
                >
                  <LeftOutlined />
                </button>
              )}
              <h1 className="ob-card-title">{currentStep.title}</h1>
            </div>
            <div
              className="ob-progress-wrap"
              aria-label={`Step ${activeStepIndex + 1} of ${totalSteps}, ${progressPercent}% complete`}
            >
              <div
                className="ob-progress-track"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPercent}
              >
                <motion.div
                  className="ob-progress-fill"
                  initial={false}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                />
              </div>
              <span className="ob-progress-percent">{progressPercent}%</span>
            </div>
          </div>

          <div className="ob-card-body">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
              >
                {currentStep.render({
                  onNext: handleNext,
                  onBack: handleBack,
                  isFirstStep,
                  isLastStep,
                  stepIndex: activeStepIndex,
                  totalSteps,
                })}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <TrustBanner />
      </main>
    </div>
  );
};

const wizardTheme = {
  token: {
    colorPrimary: '#6800AD',
    colorPrimaryHover: '#54008C',
    borderRadius: 10,
    controlHeight: 44,
    fontSize: 14,
    colorBorder: '#d4d6dc',
    fontFamily: 'inherit',
  },
};

const CandidateProfileWizard = () => {
  const navigate = useNavigate();
  const [authStatus, setAuthStatus] = useState('checking'); // 'checking' | 'authed' | 'unauthed'

  useEffect(() => {
    const verifyAuth = () => {
      try {
        const token = localStorage.getItem('AccessToken');
        const raw = localStorage.getItem('loginDetails');
        if (!token || !raw || isTokenExpired(token)) {
          clearProfileWizardStorage();
          setAuthStatus('unauthed');
          navigate('/login', { replace: true });
          return;
        }
        const parsed = JSON.parse(raw);
        if (!parsed?.id) {
          clearProfileWizardStorage();
          setAuthStatus('unauthed');
          navigate('/login', { replace: true });
          return;
        }
        setAuthStatus('authed');
      } catch {
        clearProfileWizardStorage();
        setAuthStatus('unauthed');
        navigate('/login', { replace: true });
      }
    };

    verifyAuth();
    window.addEventListener('storage', verifyAuth);
    window.addEventListener('authChange', verifyAuth);
    return () => {
      window.removeEventListener('storage', verifyAuth);
      window.removeEventListener('authChange', verifyAuth);
    };
  }, [navigate]);

  if (authStatus !== 'authed') {
    return (
      <div className="ob-page">
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Spin size="large" />
        </div>
      </div>
    );
  }

  return (
    <ConfigProvider theme={wizardTheme}>
      <ProfileProvider>
        <WizardContent />
      </ProfileProvider>
    </ConfigProvider>
  );
};

export default CandidateProfileWizard;
