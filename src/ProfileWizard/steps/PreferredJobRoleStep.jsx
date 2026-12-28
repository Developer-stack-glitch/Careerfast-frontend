import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Spin, message } from 'antd';
import { DownOutlined, LoadingOutlined, PlusOutlined, UpOutlined } from '@ant-design/icons';
import { Search, Sparkles, X } from 'lucide-react';
import { useProfile } from '../ProfileContext';
import { updateBasicDetails } from '../../ApiService/action';
import { fetchWorldwideJobRoles, getInitialJobRoles } from '../../Common/worldwideDataService';

const DEFAULT_SKILL_ROLES = [
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Software Engineer',
  'API Engineering',
  'QA Engineer',
  'Data Analyst',
];

const DEFAULT_EDU_ROLES = [
  'Software Developer',
  'Business Analyst',
  'Associate Consultant',
  'Operations Executive',
  'Support Engineer',
];

const deriveRolesFromSkills = (skills = []) => {
  const joined = skills
    .map((s) => (typeof s === 'string' ? s : s?.name || ''))
    .join(' ')
    .toLowerCase();
  const out = [];

  if (/react|angular|vue|frontend|html|css|ui|javascript|typescript/.test(joined)) {
    out.push('Frontend Developer', 'UI Developer', 'Full Stack Developer');
  }
  if (/node|java|python|django|spring|sql|mongo|backend|api|express|docker|aws|git/.test(joined)) {
    out.push('Backend Developer', 'API Engineering', 'Full Stack Developer', 'Software Engineer');
  }
  if (/python|sql|excel|tableau|power bi|data|analytics|ml|ai/.test(joined)) {
    out.push('Data Analyst', 'Business Intelligence Analyst', 'Machine Learning Engineer');
  }
  if (/aws|azure|gcp|docker|kubernetes|devops|ci\/cd|linux/.test(joined)) {
    out.push('DevOps Engineer', 'Cloud Engineer', 'Site Reliability Engineer');
  }
  if (/figma|photoshop|illustrator|design|ux|ui/.test(joined)) {
    out.push('UI/UX Designer', 'Product Designer', 'Graphic Designer');
  }
  if (/seo|marketing|social media|content|digital/.test(joined)) {
    out.push('Digital Marketing Executive', 'SEO Specialist', 'Content Writer');
  }
  if (/accounting|tally|gst|finance|tax|audit|excel/.test(joined)) {
    out.push('Accountant', 'Financial Analyst', 'Audit Associate');
  }

  return Array.from(new Set([...out, ...DEFAULT_SKILL_ROLES]));
};

const deriveRolesFromEducation = (educationList = [], highestEducation = '') => {
  const edu = Array.isArray(educationList) && educationList.length > 0 ? educationList[0] : {};
  const text = `${edu.degree_name || ''} ${edu.course || ''} ${edu.specialization || ''} ${highestEducation}`.toLowerCase();
  const out = [];

  if (/b\.?tech|b\.?e|mca|bca|computer|software|information tech|it|m\.?sc/.test(text)) {
    out.push('Software Engineer', 'Web Developer', 'Graduate Trainee Engineer', 'System Analyst');
  }
  if (/b\.?com|m\.?com|commerce|finance|account|tax|ca/.test(text)) {
    out.push('Tax Consultant', 'Audit Associate', 'Accounting', 'Financial Analyst');
  }
  if (/bba|mba|management|marketing|hr|business/.test(text)) {
    out.push('Business Development Executive', 'HR Executive', 'Marketing Analyst', 'Operations Manager');
  }
  if (/fashion|design|textile/.test(text)) {
    out.push('Fashion Designer', 'Textile Designer', 'Merchandiser', 'Creative Associate');
  }
  if (/diploma|iti|mech|civil|electr/.test(text)) {
    out.push('Maintenance Engineer', 'Field Engineer', 'Production Supervisor', 'Site Engineer');
  }
  if (/10th|12th/.test(text)) {
    out.push('Customer Support Executive', 'Data Entry Operator', 'Sales Executive', 'Office Assistant');
  }

  return Array.from(new Set([...out, ...DEFAULT_EDU_ROLES]));
};

const PreferredJobRoleStep = ({ onNext, isLastStep = false }) => {
  const { profileData, updateProfileSection } = useProfile();

  const [selectedRoles, setSelectedRoles] = useState(
    Array.isArray(profileData?.jobPreferences?.preferredRoles)
      ? profileData.jobPreferences.preferredRoles
      : []
  );
  const [showAllChips, setShowAllChips] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const wrapRef = useRef(null);

  useEffect(() => {
    if (
      Array.isArray(profileData?.jobPreferences?.preferredRoles) &&
      profileData.jobPreferences.preferredRoles.length > 0 &&
      selectedRoles.length === 0
    ) {
      setSelectedRoles(profileData.jobPreferences.preferredRoles);
    }
  }, [profileData?.jobPreferences?.preferredRoles]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults(getInitialJobRoles());
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const results = await fetchWorldwideJobRoles(trimmed);
        if (cancelled) return;
        const names = (Array.isArray(results) ? results : [])
          .map((item) => (typeof item === 'string' ? item : item?.label || item?.value || item?.name || ''))
          .map((s) => s.trim())
          .filter(Boolean);
        setSearchResults(Array.from(new Set(names)));
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const hasRole = (roleName) =>
    selectedRoles.some((r) => r.trim().toLowerCase() === roleName.trim().toLowerCase());

  const addRole = (roleName) => {
    const clean = String(roleName || '').trim();
    if (!clean) return;
    if (hasRole(clean)) {
      setSearchQuery('');
      setIsDropdownOpen(false);
      return;
    }
    const next = [...selectedRoles, clean];
    setSelectedRoles(next);
    updateProfileSection('jobPreferences', { preferredRoles: next });
    setSearchQuery('');
    setIsDropdownOpen(false);
  };

  const removeRole = (roleName) => {
    const next = selectedRoles.filter((r) => r !== roleName);
    setSelectedRoles(next);
    updateProfileSection('jobPreferences', { preferredRoles: next });
  };

  const skillRoleSuggestions = useMemo(
    () =>
      deriveRolesFromSkills(profileData?.skills || [])
        .filter((role) => !hasRole(role))
        .slice(0, 5),
    [profileData?.skills, selectedRoles]
  );

  const educationRoleSuggestions = useMemo(() => {
    const skillSet = new Set(skillRoleSuggestions.map((r) => r.toLowerCase()));
    return deriveRolesFromEducation(
      profileData?.education || [],
      profileData?.basic?.highestEducation || ''
    )
      .filter((role) => !hasRole(role) && !skillSet.has(role.toLowerCase()))
      .slice(0, 5);
  }, [profileData?.education, profileData?.basic?.highestEducation, selectedRoles, skillRoleSuggestions]);

  const handleContinue = async () => {
    if (selectedRoles.length === 0) return;

    try {
      setIsSaving(true);
      updateProfileSection('jobPreferences', { preferredRoles: selectedRoles });
      const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');
      const userId = loginDetails.id || localStorage.getItem('user_id');

      if (userId) {
        const prefs = profileData?.jobPreferences || {};
        await updateBasicDetails({
          preferred_roles: selectedRoles,
          preferred_locations: prefs.preferredLocations || [],
          work_mode: prefs.workMode || [],
          job_type: prefs.jobType || [],
          expected_salary: prefs.expectedSalary || '',
          notice_period: prefs.noticePeriod || null,
          relocation: prefs.relocation || null,
          user_id: userId,
        });
      }

      if (onNext) onNext();
      else if (isLastStep) message.success('Preferred job roles saved!');
    } catch (error) {
      console.error('Failed to save preferred job roles:', error);
      message.error(error?.response?.data?.message || 'Failed to save preferred job roles');
    } finally {
      setIsSaving(false);
    }
  };

  const visibleChips = showAllChips ? selectedRoles : selectedRoles.slice(0, 2);
  const hiddenCount = selectedRoles.length - 2;

  const exactMatchExists =
    searchQuery.trim() &&
    searchResults.some((r) => r.toLowerCase() === searchQuery.trim().toLowerCase());

  return (
    <div>
      <h2 className="ob-section-title" style={{ marginBottom: 14 }}>
        What kind of job are you looking for?
      </h2>

      {/* Selected Role Chips */}
      {selectedRoles.length > 0 && (
        <div className="ob-roles-chips-row">
          {visibleChips.map((role) => (
            <span key={role} className="ob-pref-chip">
              <span>{role}</span>
              <button
                type="button"
                onClick={() => removeRole(role)}
                className="ob-pref-chip-remove"
                aria-label={`Remove ${role}`}
              >
                <X size={12} />
              </button>
            </span>
          ))}

          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setShowAllChips((prev) => !prev)}
              className="ob-more-roles-btn"
            >
              <span>
                {showAllChips
                  ? 'Show less'
                  : `${hiddenCount} more ${hiddenCount === 1 ? 'role' : 'roles'}`}
              </span>
              {showAllChips ? (
                <UpOutlined style={{ fontSize: 10 }} />
              ) : (
                <DownOutlined style={{ fontSize: 10 }} />
              )}
            </button>
          )}
        </div>
      )}

      {/* Search Input */}
      <div className="ob-autocomplete" ref={wrapRef}>
        <div className="ob-skill-search-wrap">
          <span className="ob-skill-search-icon">
            <Search size={18} />
          </span>
          <input
            type="text"
            value={searchQuery}
            onFocus={() => {
              if (!searchQuery.trim()) setSearchResults(getInitialJobRoles());
              setIsDropdownOpen(true);
            }}
            onChange={(e) => {
              const val = e.target.value;
              setSearchQuery(val);
              setIsDropdownOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchQuery.trim()) {
                e.preventDefault();
                const trimmed = searchQuery.trim();
                const exact = searchResults.find(
                  (r) => String(r || '').trim().toLowerCase() === trimmed.toLowerCase()
                );
                addRole(exact || trimmed);
              }
            }}
            placeholder="Search by job title/role"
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
              aria-label="Clear role search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {isDropdownOpen && (searchQuery.trim() || searchResults.length > 0) && (
          <div className="ob-autocomplete-dropdown" role="listbox" aria-label="Job role suggestions">
            {searchQuery.trim() && !exactMatchExists && (
              <button
                type="button"
                onClick={() => addRole(searchQuery.trim())}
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
                    {searchResults.length === 0 ? 'No matching role · Use as custom role' : 'Not in list · Use as custom role'}
                  </span>
                </span>
              </button>
            )}

            {searchResults.map((role) => {
              const added = hasRole(role);
              return (
                <button
                  key={role}
                  type="button"
                  role="option"
                  disabled={added}
                  onClick={() => addRole(role)}
                  className="ob-autocomplete-option"
                  style={added ? { opacity: 0.55, cursor: 'default' } : undefined}
                >
                  <span className="ob-autocomplete-option-name">
                    {role} {added ? '(Added)' : ''}
                  </span>
                </button>
              );
            })}

            {isSearching && searchResults.length === 0 && (
              <div className="ob-autocomplete-status" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Spin size="small" />
                <span>Searching roles...</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* AI Suggested Job Roles */}
      {(skillRoleSuggestions.length > 0 || educationRoleSuggestions.length > 0) && (
        <>
          <div className="ob-ai-inline-label">
            <Sparkles size={14} />
            <span>AI suggested job roles</span>
          </div>

          <div className="ob-role-group-panel">
            {skillRoleSuggestions.length > 0 && (
              <div>
                <p className="ob-role-group-heading">
                  <span className="ob-role-dot" />
                  <span>Roles matching your skills</span>
                </p>
                <div className="ob-ai-pills">
                  {skillRoleSuggestions.map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => addRole(role)}
                      className="ob-ai-pill"
                    >
                      <span>{role}</span>
                      <PlusOutlined style={{ fontSize: 10 }} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {skillRoleSuggestions.length > 0 && educationRoleSuggestions.length > 0 && (
              <div className="ob-role-group-divider" />
            )}

            {educationRoleSuggestions.length > 0 && (
              <div>
                <p className="ob-role-group-heading">
                  <span className="ob-role-dot" />
                  <span>Roles based on your education</span>
                </p>
                <div className="ob-ai-pills">
                  {educationRoleSuggestions.map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => addRole(role)}
                      className="ob-ai-pill"
                    >
                      <span>{role}</span>
                      <PlusOutlined style={{ fontSize: 10 }} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      <div className="ob-footer-divider">
        <button
          type="button"
          onClick={handleContinue}
          disabled={selectedRoles.length === 0 || isSaving}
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

export default PreferredJobRoleStep;
