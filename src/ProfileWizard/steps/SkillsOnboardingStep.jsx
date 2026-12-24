import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Spin, message } from 'antd';
import { LoadingOutlined, PlusOutlined } from '@ant-design/icons';
import { Search, Sparkles, X } from 'lucide-react';
import { useProfile } from '../ProfileContext';
import { getSkillsData, updateSkills } from '../../ApiService/action';
import { fetchWorldwideSkills } from '../../Common/worldwideDataService';

const INITIAL_SUGGESTIONS_COUNT = 20;
const MAX_SUGGESTIONS_POOL = 60;

const DEFAULT_SUGGESTIONS = [
  'Communication',
  'Problem Solving',
  'Microsoft Excel',
  'Teamwork',
  'Time Management',
  'MS Office',
  'Analytical Skills',
  'Presentation Skills',
  'Adaptability',
  'Leadership',
  'Customer Service',
  'Project Coordination',
];

const EDUCATION_SKILL_RULES = [
  {
    pattern: /fashion|textile|apparel|garment|merchandis/,
    skills: [
      'Fashion Illustration',
      'Garment Construction',
      'Pattern Making',
      'CAD / Clo3D',
      'Adobe Illustrator',
      'Textile Knowledge',
      'Trend Forecasting',
      'Merchandising',
      'Color Theory',
      'Quality Control',
      'Draping',
      'Styling',
    ],
  },
  {
    pattern: /graphic|ui|ux|design|multimedia|animation|interior|architect/,
    skills: [
      'Figma',
      'Adobe Photoshop',
      'Adobe Illustrator',
      'Wireframing',
      'Prototyping',
      'UI/UX Design',
      'Typography',
      'Color Theory',
      'Canva',
      'AutoCAD',
      'Visual Design',
      'Motion Graphics',
    ],
  },
  {
    pattern: /data\s*scien|artificial|machine\s*learn|\bai\b|\bml\b|analytics|big\s*data/,
    skills: [
      'Python',
      'SQL',
      'Machine Learning',
      'Pandas',
      'NumPy',
      'Data Visualization',
      'Power BI',
      'Tableau',
      'Statistics',
      'Excel',
      'Deep Learning',
      'Scikit-learn',
    ],
  },
  {
    pattern: /computer|software|\bcse\b|\bit\b|information\s*tech|\bmca\b|\bbca\b|web|cloud|cyber|programming/,
    skills: [
      'Python',
      'Java',
      'JavaScript',
      'SQL',
      'HTML',
      'CSS',
      'React',
      'Node.js',
      'Git',
      'Data Structures',
      'REST APIs',
      'AWS',
      'Docker',
      'TypeScript',
    ],
  },
  {
    pattern: /electronics|ece|electrical|eee|vlsi|embedded|instrumentation|telecom/,
    skills: [
      'Circuit Design',
      'Embedded C',
      'MATLAB',
      'PCB Design',
      'Microcontrollers',
      'Arduino',
      'VHDL / Verilog',
      'Signal Processing',
      'AutoCAD Electrical',
      'PLC / SCADA',
      'Troubleshooting',
      'Testing & QA',
    ],
  },
  {
    pattern: /mechanical|automobile|aerospace|mechatronics|production|industrial|manufacturing/,
    skills: [
      'AutoCAD',
      'SolidWorks',
      'CATIA',
      'ANSYS',
      'CAD / CAM',
      'CNC Programming',
      'Thermodynamics',
      'Quality Assurance',
      'Six Sigma',
      'Lean Manufacturing',
      'Maintenance',
      'MS Excel',
    ],
  },
  {
    pattern: /civil|structural|construction|geotechnical/,
    skills: [
      'AutoCAD',
      'STAAD Pro',
      'Revit',
      'Quantity Surveying',
      'Site Supervision',
      'Estimation & Costing',
      'Structural Analysis',
      'Project Planning',
      'Primavera',
      'MS Project',
      'Surveying',
      'Quality Control',
    ],
  },
  {
    pattern: /commerce|b\.?com|m\.?com|account|finance|tax|audit|banking|chartered|\bca\b|economics/,
    skills: [
      'Accounting',
      'Tally ERP / Prime',
      'Microsoft Excel',
      'GST & TDS',
      'Financial Analysis',
      'Auditing',
      'Taxation',
      'Bookkeeping',
      'SAP FICO',
      'Reconciliation',
      'Budgeting',
      'QuickBooks',
    ],
  },
  {
    pattern: /human\s*resource|\bhr\b|talent|people/,
    skills: [
      'Talent Acquisition',
      'Recruitment',
      'Employee Onboarding',
      'HR Operations',
      'Payroll Management',
      'Communication',
      'MS Excel',
      'Labor Law Basics',
      'Performance Management',
      'ATS Tools',
      'Employee Engagement',
      'Interviewing',
    ],
  },
  {
    pattern: /market|digital|brand|journalism|mass\s*comm|media|advertising|sales/,
    skills: [
      'Digital Marketing',
      'SEO',
      'Social Media Marketing',
      'Content Writing',
      'Google Analytics',
      'Meta Ads',
      'Google Ads',
      'Copywriting',
      'Email Marketing',
      'Canva',
      'Market Research',
      'Communication',
    ],
  },
  {
    pattern: /mba|bba|bms|management|business|operations|supply\s*chain|logistics/,
    skills: [
      'Microsoft Excel',
      'Business Analysis',
      'Project Management',
      'Communication',
      'Presentation Skills',
      'Market Research',
      'PowerPoint',
      'Operations Management',
      'CRM Tools',
      'Data Analysis',
      'Stakeholder Management',
      'Negotiation',
    ],
  },
  {
    pattern: /pharm|mbbs|nurs|medical|biotech|microbio|health|clinical|dental|physio/,
    skills: [
      'Clinical Research',
      'Patient Care',
      'Medical Terminology',
      'Pharmacology',
      'Quality Control',
      'Good Manufacturing Practice (GMP)',
      'Laboratory Skills',
      'Documentation',
      'Regulatory Compliance',
      'Pharmacovigilance',
      'MS Excel',
      'Communication',
    ],
  },
  {
    pattern: /law|llb|llm|legal/,
    skills: [
      'Legal Research',
      'Contract Drafting',
      'Legal Writing',
      'Corporate Law',
      'Compliance',
      'Litigation Support',
      'Case Analysis',
      'Due Diligence',
      'Intellectual Property',
      'Communication',
      'MS Word',
      'Negotiation',
    ],
  },
  {
    pattern: /hotel|hospitality|tourism|culinary|catering/,
    skills: [
      'Guest Relations',
      'Hospitality Management',
      'Communication',
      'Front Office Operations',
      'Customer Service',
      'Event Coordination',
      'Food & Beverage Service',
      'Housekeeping Operations',
      'Time Management',
      'Teamwork',
    ],
  },
  {
    pattern: /iti|electrician|fitter|welder|turner|machinist|mechanic|plumber|copa/,
    skills: [
      'Electrical Wiring',
      'Equipment Maintenance',
      'Safety Compliance',
      'Troubleshooting',
      'Blueprint Reading',
      'Hand Tools',
      'Quality Inspection',
      'Preventive Maintenance',
      'MS Office',
      'Teamwork',
    ],
  },
  {
    pattern: /10th|12th|school|high\s*school|arts|b\.?a\b|english|history|psychology|sociology/,
    skills: [
      'Communication',
      'MS Office',
      'Data Entry',
      'Customer Service',
      'Time Management',
      'Typing',
      'Teamwork',
      'Problem Solving',
      'English Proficiency',
      'Basic Computer Skills',
    ],
  },
];

const getMatchingSkills = (text = '') => {
  const lower = String(text || '').toLowerCase();
  if (!lower.trim()) return [];
  const matched = [];
  const seen = new Set();

  for (const rule of EDUCATION_SKILL_RULES) {
    if (rule.pattern.test(lower)) {
      for (const skill of rule.skills) {
        const key = skill.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          matched.push(skill);
        }
      }
    }
  }
  return matched;
};

const parseSkillsArray = (raw) => {
  if (Array.isArray(raw)) {
    return raw.map((s) => (typeof s === 'string' ? s : s?.name || '')).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

let cachedApiSkills = null;

const SkillsOnboardingStep = ({ onNext, isLastStep = false }) => {
  const { profileData, updateProfileField } = useProfile();

  const isFresher =
    profileData?.experience?.isFresher === true ||
    profileData?.professional?.careerLevel === 'Fresher';

  const latestEdu =
    Array.isArray(profileData?.education) && profileData.education.length > 0
      ? profileData.education[0]
      : null;

  const educationText = [
    latestEdu?.specialization,
    latestEdu?.degree_name,
    latestEdu?.course,
    latestEdu?.education_level,
    latestEdu?.qualification,
    profileData?.basic?.highestEducation,
  ]
    .filter(Boolean)
    .join(' ');

  const educationContextLabel =
    latestEdu?.specialization ||
    latestEdu?.degree_name ||
    latestEdu?.course ||
    profileData?.basic?.highestEducation ||
    '';

  const expDraft = profileData?.experience?.draft || {};
  const experienceText = [
    expDraft.jobTitle,
    expDraft.industry,
    Array.isArray(expDraft.roles) ? expDraft.roles.join(' ') : '',
  ]
    .filter(Boolean)
    .join(' ');

  // Detect relevant skill pool: Education-first for freshers, Experience-first for experienced
  const detectedSkillsPool = useMemo(() => {
    const eduMatches = getMatchingSkills(educationText);
    if (isFresher) {
      return eduMatches.length > 0 ? eduMatches : DEFAULT_SUGGESTIONS;
    }
    const expMatches = getMatchingSkills(experienceText);
    const combined = Array.from(new Set([...expMatches, ...eduMatches]));
    return combined.length > 0 ? combined : DEFAULT_SUGGESTIONS;
  }, [isFresher, educationText, experienceText]);

  const [selectedSkills, setSelectedSkills] = useState(() =>
    parseSkillsArray(profileData?.skills)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [apiSkills, setApiSkills] = useState(cachedApiSkills || []);
  const [showAllSuggestions, setShowAllSuggestions] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const searchWrapRef = useRef(null);
  const autoSelectedRef = useRef(false);

  useEffect(() => {
    const incoming = parseSkillsArray(profileData?.skills);
    if (incoming.length > 0 && selectedSkills.length === 0) {
      setSelectedSkills(incoming);
    }
  }, [profileData?.skills]);

  // For FRESHERS only: auto-select top education-matching skills once when skills are empty
  useEffect(() => {
    if (!isFresher || autoSelectedRef.current) return;
    const incoming = parseSkillsArray(profileData?.skills);
    if (incoming.length > 0 || selectedSkills.length > 0) {
      autoSelectedRef.current = true;
      return;
    }
    if (detectedSkillsPool.length > 0) {
      autoSelectedRef.current = true;
      const autoPicked = detectedSkillsPool.slice(0, 5);
      setSelectedSkills(autoPicked);
      updateProfileField('skills', '', autoPicked);
    }
  }, [isFresher, detectedSkillsPool, profileData?.skills]);

  // Load backend master skills once for instant local search
  useEffect(() => {
    if (cachedApiSkills) return;
    let active = true;
    getSkillsData()
      .then((res) => {
        const list = Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray(res?.data)
          ? res.data
          : [];
        const names = list
          .map((s) => (typeof s === 'string' ? s : s?.name || s?.skill_name || ''))
          .map((s) => s.trim())
          .filter(Boolean);
        cachedApiSkills = names;
        if (active) setApiSkills(names);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Close search dropdown on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Debounced live skill search (education/experience pool + backend + worldwide ESCO API)
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    const q = trimmed.toLowerCase();

    const localPool = Array.from(
      new Set([...detectedSkillsPool, ...apiSkills, ...DEFAULT_SUGGESTIONS])
    );
    const localMatches = localPool.filter((s) => s.toLowerCase().includes(q)).slice(0, 10);
    setSearchResults(localMatches);
    setIsSearching(true);

    const timer = setTimeout(async () => {
      try {
        const worldwide = await fetchWorldwideSkills(trimmed);
        if (cancelled) return;
        const wwNames = (Array.isArray(worldwide) ? worldwide : [])
          .map((item) =>
            typeof item === 'string' ? item : item?.label || item?.value || item?.name || ''
          )
          .map((s) => s.trim())
          .filter(Boolean);

        const seen = new Set();
        const combined = [];
        [...localMatches, ...wwNames].forEach((name) => {
          const key = name.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            combined.push(name);
          }
        });
        setSearchResults(combined.slice(0, 12));
      } catch {
        // Keep localMatches
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, apiSkills, detectedSkillsPool]);

  const hasSkill = (skillName) => {
    const target = skillName.trim().toLowerCase();
    return selectedSkills.some((s) => s.split(' | ')[0].trim().toLowerCase() === target);
  };

  const handleAddSkill = (skillName) => {
    const clean = String(skillName || '').trim();
    if (!clean) return;
    if (hasSkill(clean)) {
      setSearchQuery('');
      setIsDropdownOpen(false);
      return;
    }
    const updated = [...selectedSkills, clean];
    setSelectedSkills(updated);
    updateProfileField('skills', '', updated);
    setSearchQuery('');
    setIsDropdownOpen(false);
  };

  const handleRemoveSkill = (skillToRemove) => {
    const updated = selectedSkills.filter((s) => s !== skillToRemove);
    setSelectedSkills(updated);
    updateProfileField('skills', '', updated);
  };

  // Suggestions prioritize education (for freshers) or experience (for experienced),
  // followed by universal skills and backend master skills
  const allSuggestedSkills = useMemo(() => {
    const selectedSet = new Set(
      selectedSkills.map((s) => String(s || '').split(' | ')[0].trim().toLowerCase())
    );
    const pool = [];
    const seen = new Set();
    [...detectedSkillsPool, ...DEFAULT_SUGGESTIONS, ...apiSkills].forEach((name) => {
      const clean = String(name || '').trim();
      const key = clean.toLowerCase();
      if (clean && !seen.has(key) && !selectedSet.has(key)) {
        seen.add(key);
        pool.push(clean);
      }
    });
    return pool.slice(0, MAX_SUGGESTIONS_POOL);
  }, [selectedSkills, detectedSkillsPool, apiSkills]);

  const suggestedSkills = showAllSuggestions
    ? allSuggestedSkills
    : allSuggestedSkills.slice(0, INITIAL_SUGGESTIONS_COUNT);
  const hiddenSuggestionsCount = Math.max(0, allSuggestedSkills.length - suggestedSkills.length);

  const handleContinue = async () => {
    if (selectedSkills.length === 0) return;

    try {
      setIsSaving(true);
      updateProfileField('skills', '', selectedSkills);
      const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');
      const userId = loginDetails.id || localStorage.getItem('user_id');

      if (userId) {
        await updateSkills({
          skills: selectedSkills,
          user_id: userId,
        });
      }

      if (onNext) onNext();
      else if (isLastStep) message.success('Skills saved successfully!');
    } catch (error) {
      console.error('Failed to save skills:', error);
      message.error(error?.response?.data?.message || 'Failed to save skills');
    } finally {
      setIsSaving(false);
    }
  };

  const exactMatchExists =
    searchQuery.trim() &&
    searchResults.some((s) => s.toLowerCase() === searchQuery.trim().toLowerCase());

  const suggestionTitle =
    isFresher && educationContextLabel
      ? `AI Suggested skills for ${educationContextLabel}`
      : 'AI Suggested skills';

  return (
    <div>
      <h2 className="ob-section-title">What skills do you have?</h2>
      <p className="ob-section-sub">Get noticed for the right job by adding your skills</p>

      {/* Search Skills Input */}
      <div className="ob-autocomplete" ref={searchWrapRef}>
        <div className="ob-skill-search-wrap">
          <span className="ob-skill-search-icon">
            <Search size={18} />
          </span>
          <input
            type="text"
            value={searchQuery}
            onFocus={() => {
              if (searchQuery.trim()) setIsDropdownOpen(true);
            }}
            onChange={(e) => {
              const val = e.target.value;
              setSearchQuery(val);
              setIsDropdownOpen(Boolean(val.trim()));
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchQuery.trim()) {
                e.preventDefault();
                const trimmed = searchQuery.trim();
                const exact = searchResults.find(
                  (s) => String(s || '').trim().toLowerCase() === trimmed.toLowerCase()
                );
                handleAddSkill(exact || trimmed);
              }
            }}
            placeholder="Search Skills"
            autoComplete="off"
            className="ob-skill-search-input"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchResults([]);
                setIsDropdownOpen(false);
              }}
              className="ob-autocomplete-clear"
              aria-label="Clear skill search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {isDropdownOpen && searchQuery.trim() && (
          <div
            className="ob-autocomplete-dropdown"
            role="listbox"
            aria-label="Skill suggestions"
          >
            {!exactMatchExists && (
              <button
                type="button"
                onClick={() => handleAddSkill(searchQuery.trim())}
                className={`ob-autocomplete-custom${
                  searchResults.length > 0 ? ' ob-autocomplete-custom--divided-bottom' : ''
                }`}
              >
                <span className="ob-autocomplete-custom-icon" aria-hidden="true">
                  <PlusOutlined />
                </span>
                <span className="ob-autocomplete-custom-text">
                  <span className="ob-autocomplete-custom-title">
                    Add &ldquo;{searchQuery.trim()}&rdquo;
                  </span>
                  <span className="ob-autocomplete-custom-sub">
                    {searchResults.length === 0 ? 'No matching skill · Use as custom skill' : 'Not in list · Use as custom skill'}
                  </span>
                </span>
              </button>
            )}

            {searchResults.map((skill) => {
              const alreadyAdded = hasSkill(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  role="option"
                  disabled={alreadyAdded}
                  onClick={() => handleAddSkill(skill)}
                  className="ob-autocomplete-option"
                  style={alreadyAdded ? { opacity: 0.55, cursor: 'default' } : undefined}
                >
                  <span className="ob-autocomplete-option-name">
                    {skill} {alreadyAdded ? '(Added)' : ''}
                  </span>
                </button>
              );
            })}

            {isSearching && searchResults.length === 0 && (
              <div
                className="ob-autocomplete-status"
                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <Spin size="small" />
                <span>Searching skills...</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Selected Skills Chips */}
      {selectedSkills.length > 0 && (
        <div className="ob-selected-skills">
          {selectedSkills.map((skill) => (
            <span key={skill} className="ob-pref-chip">
              <span>{skill.split(' | ')[0]}</span>
              <button
                type="button"
                onClick={() => handleRemoveSkill(skill)}
                className="ob-pref-chip-remove"
                aria-label={`Remove ${skill}`}
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* AI Suggested Skills Panel */}
      {suggestedSkills.length > 0 && (
        <div className="ob-ai-panel">
          <div className="ob-ai-header">
            <Sparkles size={15} />
            <span>{suggestionTitle}</span>
          </div>
          <div className="ob-ai-pills">
            {suggestedSkills.map((skill) => (
              <button
                key={skill}
                type="button"
                onClick={() => handleAddSkill(skill)}
                className="ob-ai-pill"
              >
                <span>{skill}</span>
                <PlusOutlined style={{ fontSize: 10 }} />
              </button>
            ))}
            {hiddenSuggestionsCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAllSuggestions(true)}
                className="ob-ai-pill ob-ai-pill--toggle"
              >
                <span>+{hiddenSuggestionsCount} more</span>
              </button>
            )}
            {showAllSuggestions && allSuggestedSkills.length > INITIAL_SUGGESTIONS_COUNT && (
              <button
                type="button"
                onClick={() => setShowAllSuggestions(false)}
                className="ob-ai-pill ob-ai-pill--toggle"
              >
                <span>Show less</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Full-width Next Button */}
      <div className="ob-footer-divider">
        <button
          type="button"
          onClick={handleContinue}
          disabled={selectedSkills.length === 0 || isSaving}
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

export default SkillsOnboardingStep;
