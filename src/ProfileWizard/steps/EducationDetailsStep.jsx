import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Select, Spin, message } from 'antd';
import { DownOutlined, LoadingOutlined, PlusOutlined } from '@ant-design/icons';
import { X } from 'lucide-react';
import { useProfile } from '../ProfileContext';
import {
  getColleges,
  getCourses,
  getSpecialization,
  insertEducation,
  updateBasicDetails,
  updateEducation,
} from '../../ApiService/action';

const EDUCATION_LEVELS = [
  '10th or Below 10th',
  '12th Pass',
  'Diploma',
  'ITI',
  'Graduate',
  'Post Graduate',
];

const SCHOOL_ONLY_LEVELS = new Set(['10th or Below 10th', '12th Pass']);

const FALLBACK_DEGREE_OPTIONS = {
  Diploma: [
    'Diploma in Engineering',
    'Polytechnic Diploma',
    'Diploma in Computer Applications',
    'Diploma in Hotel Management',
    'Diploma in Pharmacy',
    'Diploma in Nursing',
    'Diploma in Graphic Design',
    'Other Diploma',
  ],
  ITI: [
    'Electrician',
    'Fitter',
    'COPA',
    'Welder',
    'Turner',
    'Machinist',
    'Mechanic (Motor Vehicle)',
    'Draftsman',
    'Other ITI',
  ],
  Graduate: [
    'B.E / B.Tech',
    'B.Sc',
    'B.Com',
    'B.A',
    'BCA',
    'BBA / BMS',
    'B.Pharm',
    'LLB',
    'B.Arch',
    'B.Des',
    'MBBS',
    'Other Graduate',
  ],
  'Post Graduate': [
    'M.E / M.Tech',
    'M.Sc',
    'M.Com',
    'M.A',
    'MCA',
    'MBA / PGDM',
    'M.Pharm',
    'LLM',
    'M.Arch',
    'M.Des',
    'Ph.D',
    'Other Post Graduate',
  ],
};

const ENGINEERING_SPECS = [
  'Computer Science',
  'Information Technology',
  'Electronics and Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Chemical Engineering',
  'Biomedical Engineering',
  'Instrumentation Engineering',
  'Automobile Engineering',
  'Aerospace Engineering',
  'Environmental Engineering',
  'Software Engineering',
  'Data Science',
  'Artificial Intelligence',
  'Machine Learning',
  'Cyber Security',
  'Cloud Computing',
  'Full Stack Development',
  'UI/UX Design',
  'Biotechnology',
];

const COMPUTING_SPECS = [
  'Computer Science',
  'Information Technology',
  'Software Engineering',
  'Data Science',
  'Artificial Intelligence',
  'Machine Learning',
  'Cyber Security',
  'Cloud Computing',
  'Full Stack Development',
  'UI/UX Design',
  'Business Analytics',
];

const SCIENCE_SPECS = [
  'Computer Science',
  'Information Technology',
  'Physics',
  'Chemistry',
  'Mathematics',
  'Statistics',
  'Biotechnology',
  'Microbiology',
  'Zoology',
  'Botany',
  'Environmental Science',
  'Data Science',
  'Artificial Intelligence',
  'Machine Learning',
  'Cyber Security',
  'Cloud Computing',
  'Software Engineering',
  'Full Stack Development',
  'Nursing',
  'Physiotherapy',
  'Psychology',
  'Economics',
];

const MANAGEMENT_SPECS = [
  'Finance',
  'Accounting',
  'Marketing',
  'Human Resource Management',
  'Business Analytics',
  'International Business',
  'Operations Management',
  'Entrepreneurship',
  'Information Technology',
  'Data Science',
  'Economics',
];

const COMMERCE_SPECS = [
  'Accounting',
  'Finance',
  'Business Analytics',
  'Economics',
  'Corporate Law',
  'International Business',
  'Entrepreneurship',
  'Marketing',
  'Human Resource Management',
];

const ARTS_SPECS = [
  'English Literature',
  'Political Science',
  'Sociology',
  'Psychology',
  'Economics',
  'History',
  'Philosophy',
  'Geography',
  'Educational Psychology',
  'UI/UX Design',
];

const LAW_SPECS = [
  'Corporate Law',
  'Criminal Law',
  'Constitutional Law',
  'Intellectual Property Rights',
];

const EDUCATION_SPECS = [
  'Educational Psychology',
  'Curriculum and Instruction',
  'Mathematics',
  'Physics',
  'Chemistry',
  'English Literature',
  'History',
  'Geography',
  'Computer Science',
];

const DESIGN_SPECS = [
  'UI/UX Design',
  'Full Stack Development',
  'Computer Science',
  'Entrepreneurship',
  'Marketing',
];

const getDegreeSpecializationAllowlist = (degreeName = '') => {
  const norm = String(degreeName || '')
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!norm) return null;

  // Engineering & Polytechnic
  if (
    /^(btech|mtech|be|me|b e|m e|b e \/ b tech|m e \/ m tech)$/.test(norm) ||
    norm.includes('engineering') ||
    norm.includes('polytechnic')
  ) {
    return ENGINEERING_SPECS;
  }
  // Computer Applications
  if (/^(bca|mca|diploma in computer applications)$/.test(norm)) {
    return COMPUTING_SPECS;
  }
  // Science
  if (/^(bsc|msc)$/.test(norm)) {
    return SCIENCE_SPECS;
  }
  // Management / Business
  if (/^(bba|mba|pg diploma|bba \/ bms|mba \/ pgdm)$/.test(norm) || norm.includes('management')) {
    return MANAGEMENT_SPECS;
  }
  // Commerce & Accounting certifications
  if (
    /^(bcom|mcom)$/.test(norm) ||
    norm.startsWith('ca ') ||
    norm === 'ca' ||
    norm.startsWith('cs ') ||
    norm === 'cs' ||
    norm.startsWith('icwa')
  ) {
    return COMMERCE_SPECS;
  }
  // Arts / Humanities
  if (/^(ba|ma)$/.test(norm)) {
    return ARTS_SPECS;
  }
  // Law
  if (/^(llb|llm)$/.test(norm)) {
    return LAW_SPECS;
  }
  // Medical & Allied Health
  if (norm === 'mbbs') return ['General Medicine', 'Physiotherapy', 'Biomedical Engineering'];
  if (norm === 'bds') return ['Dentistry', 'General Medicine'];
  if (norm === 'bhms') return ['Homeopathy', 'General Medicine'];
  if (norm === 'bams') return ['Ayurveda', 'General Medicine'];
  if (norm.includes('pharm')) return ['Pharmacy', 'Chemistry', 'Biotechnology'];
  if (norm.includes('nursing')) return ['Nursing', 'General Medicine'];
  if (norm.includes('veterinary')) return ['Veterinary Science'];
  // Education
  if (/^(ded|bed|med)$/.test(norm) || norm.includes('education')) {
    return EDUCATION_SPECS;
  }
  // Architecture & Design & Fine Arts
  if (/^(barch|march)$/.test(norm)) {
    return ['Civil Engineering', 'Environmental Engineering', 'UI/UX Design', 'Environmental Science'];
  }
  if (/^(bdesign|bdes|mdesign|mdes|bfa|mfa)$/.test(norm) || norm.includes('fine arts') || norm.includes('design')) {
    return DESIGN_SPECS;
  }
  // ITI trades
  if (norm === 'iti') {
    return [
      'Electrical Engineering',
      'Mechanical Engineering',
      'Automobile Engineering',
      'Electronics and Communication',
      'Instrumentation Engineering',
      'Computer Science',
      'Information Technology',
      'Civil Engineering',
    ];
  }
  // PhD / custom degree -> allow all API specializations
  return null;
};

const FALLBACK_SPECIALIZATIONS = [
  'General',
  'Computer Science',
  'Information Technology',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Civil Engineering',
  'Finance',
  'Marketing',
  'Human Resources',
  'Management',
  'Other',
];

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SCHOOL_MEDIUMS = [
  'English',
  'Hindi',
  'Tamil',
  'Telugu',
  'Kannada',
  'Malayalam',
  'Marathi',
  'Bengali',
  'Gujarati',
  'Punjabi',
  'Odia',
  'Urdu',
  'Other',
];

const dedupeStrings = (items = []) => {
  const seen = new Set();
  const out = [];
  items.forEach((raw) => {
    const val = String(raw || '').trim();
    if (!val) return;
    const key = val.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(val);
    }
  });
  return out;
};

// Module-level caches so APIs are fetched once per session
let cachedColleges = null;
let cachedCourses = null;
let cachedSpecializations = null;

const EducationDetailsStep = ({ onNext, isLastStep = false }) => {
  const { profileData, updateProfileSection, updateProfileField } = useProfile();
  const existingEdu =
    Array.isArray(profileData?.education) && profileData.education.length > 0
      ? profileData.education[0]
      : null;

  const parsePursuing = (val) => {
    if (val === true || val === 1 || val === '1') return 'Yes';
    if (val === false || val === 0 || val === '0') return 'No';
    return '';
  };

  const [isPursuing, setIsPursuing] = useState(() => parsePursuing(existingEdu?.is_pursuing));
  const [educationLevel, setEducationLevel] = useState(
    existingEdu?.education_level ||
      existingEdu?.qualification ||
      profileData?.basic?.highestEducation ||
      ''
  );
  const [collegeName, setCollegeName] = useState(
    existingEdu?.institute_name || existingEdu?.college || ''
  );
  const [degree, setDegree] = useState(
    existingEdu?.degree_name || existingEdu?.course || undefined
  );
  const [specialization, setSpecialization] = useState(
    existingEdu?.specialization || undefined
  );
  const [completionMonth, setCompletionMonth] = useState(
    existingEdu?.end_month || undefined
  );
  const [completionYear, setCompletionYear] = useState(
    existingEdu?.end_year || existingEdu?.end_date || undefined
  );
  const [schoolMedium, setSchoolMedium] = useState(
    existingEdu?.school_medium || profileData?.basic?.schoolMedium || undefined
  );
  const [isSaving, setIsSaving] = useState(false);

  const syncEduDraft = (patch) => {
    const baseList = Array.isArray(profileData?.education) ? profileData.education : [];
    const currentFirst = baseList[0] || {};
    const updatedFirst = { ...currentFirst, ...patch };
    const nextList = baseList.length > 0 ? [updatedFirst, ...baseList.slice(1)] : [updatedFirst];
    updateProfileField('education', '', nextList);
  };

  // Hydrate when DB education record loads after mount
  useEffect(() => {
    if (!existingEdu) return;
    if (!isPursuing) {
      const p = parsePursuing(existingEdu.is_pursuing);
      if (p) setIsPursuing(p);
    }
    if (!collegeName && (existingEdu.institute_name || existingEdu.college)) {
      setCollegeName(existingEdu.institute_name || existingEdu.college);
    }
    if (!degree && (existingEdu.degree_name || existingEdu.course)) {
      setDegree(existingEdu.degree_name || existingEdu.course);
    }
    if (!specialization && existingEdu.specialization) {
      setSpecialization(existingEdu.specialization);
    }
    if (!completionMonth && existingEdu.end_month) {
      setCompletionMonth(existingEdu.end_month);
    }
    if (!completionYear && (existingEdu.end_year || existingEdu.end_date)) {
      setCompletionYear(existingEdu.end_year || existingEdu.end_date);
    }
    if (!schoolMedium && existingEdu.school_medium) {
      setSchoolMedium(existingEdu.school_medium);
    }
  }, [existingEdu]);

  // API-driven master data
  const [colleges, setColleges] = useState(cachedColleges || []);
  const [courses, setCourses] = useState(cachedCourses || []);
  const [specializations, setSpecializations] = useState(cachedSpecializations || []);
  const [isLoadingColleges, setIsLoadingColleges] = useState(!cachedColleges);
  const [isLoadingCourses, setIsLoadingCourses] = useState(!cachedCourses);
  const [isLoadingSpecs, setIsLoadingSpecs] = useState(!cachedSpecializations);

  // College autocomplete dropdown state
  const [isCollegeMenuOpen, setIsCollegeMenuOpen] = useState(false);
  const collegeWrapRef = useRef(null);

  // Search text state for custom Degree / Specialization add option
  const [degreeSearch, setDegreeSearch] = useState('');
  const [specSearch, setSpecSearch] = useState('');
  const [degreeOpen, setDegreeOpen] = useState(false);
  const [specOpen, setSpecOpen] = useState(false);

  // Fetch colleges, courses & specializations from CareerFast backend APIs
  useEffect(() => {
    let active = true;

    const loadMasterData = async () => {
      if (!cachedColleges) {
        try {
          setIsLoadingColleges(true);
          const res = await getColleges();
          const list = Array.isArray(res?.data?.data)
            ? res.data.data
            : Array.isArray(res?.data)
            ? res.data
            : [];
          if (list.length > 0) cachedColleges = list;
          if (active) setColleges(list);
        } catch (err) {
          console.error('Failed to fetch colleges:', err);
        } finally {
          if (active) setIsLoadingColleges(false);
        }
      }

      if (!cachedCourses) {
        try {
          setIsLoadingCourses(true);
          const res = await getCourses();
          const list = Array.isArray(res?.data?.data)
            ? res.data.data
            : Array.isArray(res?.data)
            ? res.data
            : [];
          if (list.length > 0) cachedCourses = list;
          if (active) setCourses(list);
        } catch (err) {
          console.error('Failed to fetch courses:', err);
        } finally {
          if (active) setIsLoadingCourses(false);
        }
      }

      if (!cachedSpecializations) {
        try {
          setIsLoadingSpecs(true);
          const res = await getSpecialization();
          const list = Array.isArray(res?.data?.data)
            ? res.data.data
            : Array.isArray(res?.data)
            ? res.data
            : [];
          if (list.length > 0) cachedSpecializations = list;
          if (active) setSpecializations(list);
        } catch (err) {
          console.error('Failed to fetch specializations:', err);
        } finally {
          if (active) setIsLoadingSpecs(false);
        }
      }
    };

    loadMasterData();
    return () => {
      active = false;
    };
  }, []);

  // Close college dropdown on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (collegeWrapRef.current && !collegeWrapRef.current.contains(e.target)) {
        setIsCollegeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Pre-fill highestEducation if set in Step 1
  useEffect(() => {
    if (!educationLevel && profileData?.basic?.highestEducation) {
      setEducationLevel(profileData.basic.highestEducation);
    }
  }, [profileData?.basic?.highestEducation, educationLevel]);

  const isSchoolOnly = SCHOOL_ONLY_LEVELS.has(educationLevel);

  // Filtered college suggestions from live API data
  const filteredColleges = useMemo(() => {
    const q = collegeName.trim().toLowerCase();
    if (!q) return [];

    const prefixMatches = [];
    const containsMatches = [];
    const seen = new Set();

    for (const c of colleges) {
      const name = String(c?.name || '').trim();
      if (!name) continue;
      const lower = name.toLowerCase();
      if (seen.has(lower)) continue;

      if (lower.startsWith(q)) {
        seen.add(lower);
        prefixMatches.push(c);
      } else if (lower.includes(q)) {
        seen.add(lower);
        containsMatches.push(c);
      }

      if (prefixMatches.length + containsMatches.length >= 40) break;
    }

    return [...prefixMatches, ...containsMatches].slice(0, 25);
  }, [collegeName, colleges]);

  // Dynamic degree options — include all options returned by getCourses API plus level fallbacks
  const degreeOptions = useMemo(() => {
    const apiNames = dedupeStrings(courses.map((c) => c?.name));
    const fallbackNames = FALLBACK_DEGREE_OPTIONS[educationLevel] || [];
    const merged = dedupeStrings([
      ...apiNames,
      ...fallbackNames,
      ...(degree ? [degree] : []),
    ]);
    return merged.map((name) => ({ value: name, label: name }));
  }, [courses, educationLevel, degree]);

  // Dynamic specialization options — show ALL API options with degree-relevant matches prioritized first
  const specializationOptions = useMemo(() => {
    const apiNames = dedupeStrings(specializations.map((s) => s?.name));
    const allowlist = degree ? getDegreeSpecializationAllowlist(degree) : null;

    let prioritized = [];
    if (allowlist) {
      const apiLowerMap = new Map(apiNames.map((n) => [n.toLowerCase(), n]));
      prioritized = dedupeStrings(
        allowlist.map((name) => apiLowerMap.get(name.toLowerCase()) || name)
      );
    }

    const base = apiNames.length > 0 ? apiNames : FALLBACK_SPECIALIZATIONS;
    const merged = dedupeStrings([
      ...prioritized,
      ...base,
      ...(specialization ? [specialization] : []),
    ]);
    return merged.map((name) => ({ value: name, label: name }));
  }, [degree, specializations, specialization]);

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const maxYear = isPursuing === 'Yes' ? currentYear + 6 : currentYear;
    const minYear = 1970;
    const years = [];
    for (let y = maxYear; y >= minYear; y--) {
      years.push({ value: String(y), label: String(y) });
    }
    return years;
  }, [isPursuing]);

  const handlePursuingChange = (choice) => {
    setIsPursuing(choice);
    const patch = { is_pursuing: choice === 'Yes' ? 1 : 0 };
    if (completionYear) {
      const yr = Number(completionYear);
      const currentYear = new Date().getFullYear();
      if (choice === 'No' && yr > currentYear) {
        setCompletionYear(undefined);
        patch.end_year = null;
        patch.end_date = null;
      }
    }
    if (!educationLevel && profileData?.basic?.highestEducation) {
      setEducationLevel(profileData.basic.highestEducation);
      patch.education_level = profileData.basic.highestEducation;
      patch.qualification = profileData.basic.highestEducation;
    }
    syncEduDraft(patch);
  };

  const handleLevelChange = (level) => {
    setEducationLevel(level);
    setDegree(undefined);
    setSpecialization(undefined);
    updateProfileSection('basic', { highestEducation: level });
    syncEduDraft({
      education_level: level,
      qualification: level,
      degree_name: '',
      course: '',
      specialization: '',
    });
  };

  const handleDegreeChange = (val) => {
    setDegree(val);
    setDegreeSearch('');
    setDegreeOpen(false);
    setSpecialization(undefined);
    setSpecSearch('');
    syncEduDraft({ degree_name: val, course: val, specialization: '' });
  };

  const handleAddCustomDegree = () => {
    const custom = degreeSearch.trim();
    if (!custom) return;
    handleDegreeChange(custom);
  };

  const handleAddCustomSpec = () => {
    const custom = specSearch.trim();
    if (!custom) return;
    setSpecialization(custom);
    setSpecSearch('');
    setSpecOpen(false);
    syncEduDraft({ specialization: custom });
  };

  const handleCollegeSelect = (item) => {
    const name = String(item?.name || '').trim();
    setCollegeName(name);
    setIsCollegeMenuOpen(false);
    syncEduDraft({ college: name, institute_name: name });
  };

  const isFormComplete = (() => {
    if (!isPursuing || !educationLevel) return false;
    if (isSchoolOnly) {
      return Boolean(schoolMedium);
    }
    return Boolean(
      collegeName.trim() &&
        degree &&
        specialization &&
        completionMonth &&
        completionYear &&
        schoolMedium
    );
  })();

  const handleContinue = async () => {
    if (!isFormComplete) return;

    try {
      setIsSaving(true);
      const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');
      const userId = loginDetails.id || localStorage.getItem('user_id');

      const courseVal = isSchoolOnly ? educationLevel : degree;
      const eduPayload = {
        qualification: educationLevel,
        education_level: educationLevel,
        course: courseVal,
        degree_name: courseVal,
        specialization: isSchoolOnly ? '' : specialization,
        college: isSchoolOnly ? '' : collegeName.trim(),
        institute_name: isSchoolOnly ? '' : collegeName.trim(),
        end_date: isSchoolOnly ? null : String(completionYear),
        end_year: isSchoolOnly ? null : String(completionYear),
        end_month: isSchoolOnly ? null : completionMonth,
        school_medium: schoolMedium,
        is_pursuing: isPursuing === 'Yes',
        user_id: userId,
      };

      updateProfileSection('basic', {
        highestEducation: educationLevel,
        schoolMedium,
      });

      let savedEdu = { ...existingEdu, ...eduPayload };

      if (userId) {
        await updateBasicDetails({
          user_id: userId,
          highest_education: educationLevel,
          school_medium: schoolMedium,
        });

        if (existingEdu && (existingEdu.id || existingEdu._id)) {
          const payloadWithId = { ...eduPayload, id: existingEdu.id || existingEdu._id };
          await updateEducation(payloadWithId);
          savedEdu = { ...existingEdu, ...payloadWithId };
        } else {
          const res = await insertEducation({
            ...eduPayload,
            college: eduPayload.college || 'School',
            institute_name: eduPayload.institute_name || 'School',
            end_date: eduPayload.end_date || String(new Date().getFullYear()),
            end_year: eduPayload.end_year || String(new Date().getFullYear()),
          });
          savedEdu.id = res?.data?.id || res?.data?.data?.id || savedEdu.id;
        }
      }

      const nextList =
        Array.isArray(profileData?.education) && profileData.education.length > 0
          ? [savedEdu, ...profileData.education.slice(1)]
          : [savedEdu];
      updateProfileField('education', '', nextList);

      if (onNext) onNext();
      else if (isLastStep) message.success('Education details saved!');
    } catch (error) {
      console.error('Failed to save education details:', error);
      message.error(error?.response?.data?.message || 'Failed to save education details');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      <div className="ob-form-stack">
        {/* Pursuing Education Question */}
        <div className="ob-field-compact">
          <p className="ob-field-label" style={{ marginBottom: 10 }}>
            Are you currently pursuing your education?
          </p>
          <div
            className="ob-pills"
            role="radiogroup"
            aria-label="Are you currently pursuing your education?"
          >
            {['Yes', 'No'].map((choice) => {
              const isSelected = isPursuing === choice;
              return (
                <button
                  key={choice}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handlePursuingChange(choice)}
                  className={`ob-pill${isSelected ? ' ob-pill--selected' : ''}`}
                >
                  {choice}
                </button>
              );
            })}
          </div>
        </div>

        {/* Expanded Fields after Yes / No */}
        {isPursuing && (
          <>
            {/* Education Level Pills */}
            <div className="ob-field-compact">
              <p className="ob-field-label" style={{ marginBottom: 10 }}>
                {isPursuing === 'Yes'
                  ? 'What are you currently pursuing?'
                  : 'Select your highest education level'}
              </p>
              <div className="ob-pills" role="radiogroup" aria-label="Education level">
                {EDUCATION_LEVELS.map((level) => {
                  const isSelected = educationLevel === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => handleLevelChange(level)}
                      className={`ob-pill${isSelected ? ' ob-pill--selected' : ''}`}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* College Fields (Diploma / ITI / Graduate / Post Graduate) */}
            {educationLevel && !isSchoolOnly && (
              <>
                <div className="ob-field-compact" ref={collegeWrapRef}>
                  <label htmlFor="edu-college" className="ob-field-label">
                    College Name
                  </label>
                  <div className="ob-autocomplete">
                    <input
                      id="edu-college"
                      type="text"
                      value={collegeName}
                      onFocus={() => {
                        if (collegeName.trim()) setIsCollegeMenuOpen(true);
                      }}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCollegeName(val);
                        setIsCollegeMenuOpen(Boolean(val.trim()));
                        syncEduDraft({ college: val, institute_name: val });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && collegeName.trim()) {
                          e.preventDefault();
                          const trimmed = collegeName.trim();
                          const exact = filteredColleges.find(
                            (c) => String(c.name || '').trim().toLowerCase() === trimmed.toLowerCase()
                          );
                          handleCollegeSelect(exact || { name: trimmed });
                        }
                      }}
                      placeholder="e.g. Anna University"
                      autoComplete="off"
                      className="ob-input"
                      style={{ paddingRight: collegeName ? 42 : 16 }}
                    />

                    {collegeName && (
                      <button
                        type="button"
                        onClick={() => {
                          setCollegeName('');
                          setIsCollegeMenuOpen(false);
                        }}
                        className="ob-autocomplete-clear"
                        aria-label="Clear college name"
                      >
                        <X size={16} />
                      </button>
                    )}

                    {isCollegeMenuOpen && collegeName.trim() && (
                      <div
                        className="ob-autocomplete-dropdown"
                        role="listbox"
                        aria-label="College suggestions"
                      >
                        {isLoadingColleges ? (
                          <div className="ob-autocomplete-status" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Spin size="small" />
                            <span>Loading colleges...</span>
                          </div>
                        ) : (
                          <>
                            {!filteredColleges.some(
                              (c) =>
                                String(c.name || '').trim().toLowerCase() ===
                                collegeName.trim().toLowerCase()
                            ) && (
                              <button
                                type="button"
                                role="option"
                                onClick={() =>
                                  handleCollegeSelect({ name: collegeName.trim() })
                                }
                                className={`ob-autocomplete-custom${
                                  filteredColleges.length > 0
                                    ? ' ob-autocomplete-custom--divided-bottom'
                                    : ''
                                }`}
                              >
                                <span className="ob-autocomplete-custom-icon" aria-hidden="true">
                                  <PlusOutlined />
                                </span>
                                <span className="ob-autocomplete-custom-text">
                                  <span className="ob-autocomplete-custom-title">
                                    Add &ldquo;{collegeName.trim()}&rdquo;
                                  </span>
                                  <span className="ob-autocomplete-custom-sub">
                                    {filteredColleges.length === 0
                                      ? 'No matching college found · Use as custom college'
                                      : 'Not in list · Use as custom college'}
                                  </span>
                                </span>
                              </button>
                            )}

                            {filteredColleges.map((item) => {
                              const meta = [item.city, item.state].filter(Boolean).join(', ');
                              return (
                                <button
                                  key={item.id || item.name}
                                  type="button"
                                  role="option"
                                  onClick={() => handleCollegeSelect(item)}
                                  className="ob-autocomplete-option"
                                >
                                  <span className="ob-autocomplete-option-name">{item.name}</span>
                                  {meta && (
                                    <span className="ob-autocomplete-option-meta">{meta}</span>
                                  )}
                                </button>
                              );
                            })}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="ob-field-compact">
                  <label htmlFor="edu-degree" className="ob-field-label">
                    Degree
                  </label>
                  <Select
                    id="edu-degree"
                    value={degree}
                    open={degreeOpen}
                    onOpenChange={(open) => {
                      setDegreeOpen(open);
                      if (!open) setDegreeSearch('');
                    }}
                    onSearch={(val) => {
                      setDegreeSearch(val);
                      if (val.trim()) setDegreeOpen(true);
                    }}
                    onInputKeyDown={(e) => {
                      if (e.key === 'Enter' && degreeSearch.trim()) {
                        e.preventDefault();
                        e.stopPropagation();
                        const trimmed = degreeSearch.trim();
                        const exact = degreeOptions.find(
                          (o) => String(o.label || '').trim().toLowerCase() === trimmed.toLowerCase()
                        );
                        handleDegreeChange(exact ? exact.value : trimmed);
                      }
                    }}
                    onChange={handleDegreeChange}
                    options={degreeOptions}
                    loading={isLoadingCourses}
                    placeholder="Select an option"
                    suffixIcon={<DownOutlined />}
                    className="ob-select"
                    classNames={{ popup: { root: 'ob-select-popup' } }}
                    showSearch
                    optionFilterProp="label"
                    popupRender={(menu) => {
                      const trimmed = degreeSearch.trim();
                      const exactMatch =
                        trimmed &&
                        degreeOptions.some(
                          (o) => String(o.label || '').trim().toLowerCase() === trimmed.toLowerCase()
                        );
                      const hasMatches =
                        !trimmed ||
                        degreeOptions.some((o) =>
                          String(o.label || '').toLowerCase().includes(trimmed.toLowerCase())
                        );
                      if (!trimmed || exactMatch || !hasMatches) return menu;
                      return (
                        <>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={handleAddCustomDegree}
                            className="ob-autocomplete-custom ob-autocomplete-custom--divided-bottom"
                          >
                            <span className="ob-autocomplete-custom-icon" aria-hidden="true">
                              <PlusOutlined />
                            </span>
                            <span className="ob-autocomplete-custom-text">
                              <span className="ob-autocomplete-custom-title">
                                Add &ldquo;{trimmed}&rdquo;
                              </span>
                              <span className="ob-autocomplete-custom-sub">
                                Not in list · Use as custom degree
                              </span>
                            </span>
                          </button>
                          {menu}
                        </>
                      );
                    }}
                    notFoundContent={
                      degreeSearch.trim() ? (
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={handleAddCustomDegree}
                          className="ob-autocomplete-custom"
                        >
                          <span className="ob-autocomplete-custom-icon" aria-hidden="true">
                            <PlusOutlined />
                          </span>
                          <span className="ob-autocomplete-custom-text">
                            <span className="ob-autocomplete-custom-title">
                              Add &ldquo;{degreeSearch.trim()}&rdquo;
                            </span>
                            <span className="ob-autocomplete-custom-sub">
                              No matching degree found · Use as custom degree
                            </span>
                          </span>
                        </button>
                      ) : (
                        <div className="ob-autocomplete-status">No options</div>
                      )
                    }
                  />
                </div>

                <div className="ob-field-compact">
                  <label htmlFor="edu-specialization" className="ob-field-label">
                    Specialization
                  </label>
                  <Select
                    id="edu-specialization"
                    value={specialization}
                    open={specOpen}
                    onOpenChange={(open) => {
                      setSpecOpen(open);
                      if (!open) setSpecSearch('');
                    }}
                    onSearch={(val) => {
                      setSpecSearch(val);
                      if (val.trim()) setSpecOpen(true);
                    }}
                    onInputKeyDown={(e) => {
                      if (e.key === 'Enter' && specSearch.trim()) {
                        e.preventDefault();
                        e.stopPropagation();
                        const trimmed = specSearch.trim();
                        const exact = specializationOptions.find(
                          (o) => String(o.label || '').trim().toLowerCase() === trimmed.toLowerCase()
                        );
                        const chosen = exact ? exact.value : trimmed;
                        setSpecialization(chosen);
                        setSpecSearch('');
                        setSpecOpen(false);
                        syncEduDraft({ specialization: chosen });
                      }
                    }}
                    onChange={(val) => {
                      setSpecialization(val);
                      setSpecSearch('');
                      setSpecOpen(false);
                      syncEduDraft({ specialization: val });
                    }}
                    options={specializationOptions}
                    loading={isLoadingSpecs}
                    placeholder="Select an option"
                    disabled={!degree}
                    suffixIcon={<DownOutlined />}
                    className="ob-select"
                    classNames={{ popup: { root: 'ob-select-popup' } }}
                    showSearch
                    optionFilterProp="label"
                    popupRender={(menu) => {
                      const trimmed = specSearch.trim();
                      const exactMatch =
                        trimmed &&
                        specializationOptions.some(
                          (o) => String(o.label || '').trim().toLowerCase() === trimmed.toLowerCase()
                        );
                      const hasMatches =
                        !trimmed ||
                        specializationOptions.some((o) =>
                          String(o.label || '').toLowerCase().includes(trimmed.toLowerCase())
                        );
                      if (!trimmed || exactMatch || !hasMatches) return menu;
                      return (
                        <>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={handleAddCustomSpec}
                            className="ob-autocomplete-custom ob-autocomplete-custom--divided-bottom"
                          >
                            <span className="ob-autocomplete-custom-icon" aria-hidden="true">
                              <PlusOutlined />
                            </span>
                            <span className="ob-autocomplete-custom-text">
                              <span className="ob-autocomplete-custom-title">
                                Add &ldquo;{trimmed}&rdquo;
                              </span>
                              <span className="ob-autocomplete-custom-sub">
                                Not in list · Use as custom specialization
                              </span>
                            </span>
                          </button>
                          {menu}
                        </>
                      );
                    }}
                    notFoundContent={
                      specSearch.trim() ? (
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={handleAddCustomSpec}
                          className="ob-autocomplete-custom"
                        >
                          <span className="ob-autocomplete-custom-icon" aria-hidden="true">
                            <PlusOutlined />
                          </span>
                          <span className="ob-autocomplete-custom-text">
                            <span className="ob-autocomplete-custom-title">
                              Add &ldquo;{specSearch.trim()}&rdquo;
                            </span>
                            <span className="ob-autocomplete-custom-sub">
                              No matching specialization found · Use as custom specialization
                            </span>
                          </span>
                        </button>
                      ) : (
                        <div className="ob-autocomplete-status">No options</div>
                      )
                    }
                  />
                </div>

                <div className="ob-field-compact">
                  <p className="ob-field-label">Completion year (or expected)</p>
                  <div className="ob-two-col">
                    <Select
                      aria-label="Completion month"
                      value={completionMonth}
                      onChange={(val) => {
                        setCompletionMonth(val);
                        syncEduDraft({ end_month: val });
                      }}
                      options={MONTHS.map((m) => ({ value: m, label: m }))}
                      placeholder="Month"
                      suffixIcon={<DownOutlined />}
                      className="ob-select"
                      classNames={{ popup: { root: 'ob-select-popup' } }}
                    />
                    <Select
                      aria-label="Completion year"
                      value={completionYear}
                      onChange={(val) => {
                        setCompletionYear(val);
                        syncEduDraft({ end_year: val, end_date: val });
                      }}
                      options={yearOptions}
                      placeholder="Year"
                      suffixIcon={<DownOutlined />}
                      className="ob-select"
                      classNames={{ popup: { root: 'ob-select-popup' } }}
                    />
                  </div>
                </div>
              </>
            )}

            {/* School Medium (shown for all selected education levels) */}
            {educationLevel && (
              <div className="ob-field-compact">
                <label htmlFor="edu-medium" className="ob-field-label">
                  School medium
                </label>
                <Select
                  id="edu-medium"
                  value={schoolMedium}
                  onChange={(val) => {
                    setSchoolMedium(val);
                    syncEduDraft({ school_medium: val });
                    updateProfileSection('basic', { schoolMedium: val });
                  }}
                  options={SCHOOL_MEDIUMS.map((m) => ({ value: m, label: m }))}
                  placeholder="Select option"
                  suffixIcon={<DownOutlined />}
                  className="ob-select"
                  classNames={{ popup: { root: 'ob-select-popup' } }}
                />
              </div>
            )}
          </>
        )}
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

export default EducationDetailsStep;
