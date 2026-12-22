import React, { useEffect, useState } from 'react';
import { message } from 'antd';
import { LoadingOutlined } from '@ant-design/icons';
import { Plus, X } from 'lucide-react';
import { useProfile } from '../ProfileContext';
import { updateBasicDetails } from '../../ApiService/action';

const ENGLISH_LEVELS = [
  {
    value: 'No English',
    title: 'No English',
    subtitle: '',
  },
  {
    value: 'Basic',
    title: 'Basic',
    subtitle: 'You can understand/speak basic sentences',
  },
  {
    value: 'Intermediate',
    title: 'Intermediate',
    subtitle: 'You can have a conversation in English on some topics',
  },
  {
    value: 'Advanced',
    title: 'Advanced',
    subtitle: 'You can do your entire job in English and speak fluently',
  },
];

const OTHER_LANGUAGES = [
  'Hindi',
  'Telugu',
  'Bengali',
  'Kannada',
  'Marathi',
  'Tamil',
  'Oriya',
  'Gujarati',
  'Malayalam',
  'Urdu',
  'Punjabi',
  'Assamese',
  'Nepali',
  'Kashmiri',
  'Maithili',
  'Rajasthani',
  'Haryanvi',
  'French',
  'German',
  'Spanish',
  'Japanese',
  'Mandarin',
];

const mapProficiencyToEnglishLevel = (raw = '') => {
  const val = String(raw || '').toLowerCase().trim();
  if (!val) return '';
  if (val.includes('no english') || val === 'none') return 'No English';
  if (val.includes('basic') || val.includes('beginner') || val.includes('elementary')) return 'Basic';
  if (val.includes('intermediate') || val.includes('conversational')) return 'Intermediate';
  if (
    val.includes('advanced') ||
    val.includes('fluent') ||
    val.includes('native') ||
    val.includes('professional') ||
    val.includes('proficient')
  ) {
    return 'Advanced';
  }
  return '';
};

const parseInitialLanguages = (rawLanguages) => {
  let list = rawLanguages;
  if (typeof list === 'string') {
    const trimmed = list.trim();
    if (!trimmed) return { englishLevel: '', otherLanguages: [] };
    try {
      list = JSON.parse(trimmed);
    } catch {
      list = trimmed.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  if (!Array.isArray(list)) return { englishLevel: '', otherLanguages: [] };

  let englishLevel = '';
  const others = [];
  const seen = new Set();

  for (const item of list) {
    let langName = '';
    let prof = '';

    if (typeof item === 'string') {
      const m = item.match(/^([^(]+?)(?:\s*\(([^)]+)\))?$/);
      langName = (m ? m[1] : item).trim();
      prof = (m && m[2] ? m[2] : '').trim();
    } else if (item && typeof item === 'object') {
      langName = String(item.name || item.language || '').trim();
      prof = String(item.proficiency || item.level || '').trim();
    }

    if (!langName) continue;
    const lower = langName.toLowerCase();

    if (lower === 'english') {
      englishLevel = mapProficiencyToEnglishLevel(prof) || englishLevel;
    } else if (lower === 'no english') {
      englishLevel = 'No English';
    } else if (!seen.has(lower)) {
      seen.add(lower);
      const canonical = OTHER_LANGUAGES.find((l) => l.toLowerCase() === lower);
      others.push(canonical || langName);
    }
  }

  return { englishLevel, otherLanguages: others };
};

const buildLanguagesPayload = (englishLevel, otherLanguages) => {
  const entries = [];
  if (englishLevel && englishLevel !== 'No English') {
    entries.push({
      name: 'English',
      language: 'English',
      proficiency: englishLevel,
    });
  } else if (englishLevel === 'No English') {
    entries.push({
      name: 'English',
      language: 'English',
      proficiency: 'No English',
    });
  }

  otherLanguages.forEach((lang) => {
    entries.push({
      name: lang,
      language: lang,
      proficiency: 'Conversational',
    });
  });

  return entries;
};

const PreferredLanguageStep = ({ onNext, isLastStep = false }) => {
  const { profileData, updateProfileSection } = useProfile();

  const initialParsed = parseInitialLanguages(profileData?.basic?.languages);
  const [englishLevel, setEnglishLevel] = useState(initialParsed.englishLevel);
  const [selectedLanguages, setSelectedLanguages] = useState(initialParsed.otherLanguages);
  const [isSaving, setIsSaving] = useState(false);

  // Sync if profile loads after mount
  useEffect(() => {
    if (!englishLevel && selectedLanguages.length === 0 && profileData?.basic?.languages) {
      const parsed = parseInitialLanguages(profileData.basic.languages);
      if (parsed.englishLevel) setEnglishLevel(parsed.englishLevel);
      if (parsed.otherLanguages.length > 0) setSelectedLanguages(parsed.otherLanguages);
    }
  }, [profileData?.basic?.languages]);

  const syncDraft = (nextEnglish, nextOthers) => {
    updateProfileSection('basic', {
      languages: buildLanguagesPayload(nextEnglish, nextOthers),
    });
  };

  const handleSelectEnglish = (level) => {
    setEnglishLevel(level);
    syncDraft(level, selectedLanguages);
  };

  const handleToggleLanguage = (lang) => {
    const next = selectedLanguages.includes(lang)
      ? selectedLanguages.filter((item) => item !== lang)
      : [...selectedLanguages, lang];
    setSelectedLanguages(next);
    syncDraft(englishLevel, next);
  };

  const handleContinue = async () => {
    if (!englishLevel) {
      message.warning('Please select your English proficiency level');
      return;
    }

    const languagesPayload = buildLanguagesPayload(englishLevel, selectedLanguages);
    updateProfileSection('basic', { languages: languagesPayload });

    try {
      setIsSaving(true);
      const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');
      const userId = loginDetails.id || localStorage.getItem('user_id');

      if (userId) {
        await updateBasicDetails({
          languages: languagesPayload,
          user_id: userId,
        });
      }

      if (onNext) {
        onNext();
      } else if (isLastStep) {
        message.success('Language preferences saved!');
      }
    } catch (error) {
      console.error('Failed to save preferred languages:', error);
      message.error(error?.response?.data?.message || 'Failed to save language preferences');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      {/* English Proficiency Box */}
      <div className="ob-lang-box">
        <p className="ob-lang-box-title">English</p>

        <div
          className="ob-lang-options"
          role="radiogroup"
          aria-label="English proficiency"
        >
          {ENGLISH_LEVELS.map((option) => {
            const isSelected = englishLevel === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleSelectEnglish(option.value)}
                className={`ob-lang-option${
                  isSelected ? ' ob-lang-option--selected' : ''
                }`}
              >
                <span className="ob-lang-radio" aria-hidden="true">
                  {isSelected && <span className="ob-lang-radio-dot" />}
                </span>
                <span className="ob-lang-option-text">
                  <span className="ob-lang-option-title">{option.title}</span>
                  {option.subtitle && (
                    <span className="ob-lang-option-sub">{option.subtitle}</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Other Languages Multi-Select */}
      <div className="ob-lang-others">
        <h3 className="ob-lang-others-title">
          Add other languages you can speak (Optional)
        </h3>

        <div className="ob-lang-chips" role="group" aria-label="Other languages">
          {OTHER_LANGUAGES.map((lang) => {
            const isSelected = selectedLanguages.includes(lang);
            return (
              <button
                key={lang}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleToggleLanguage(lang)}
                className={`ob-lang-chip${
                  isSelected ? ' ob-lang-chip--selected' : ''
                }`}
              >
                <span>{lang}</span>
                {isSelected ? (
                  <X size={13} strokeWidth={2.2} aria-hidden="true" />
                ) : (
                  <Plus size={13} strokeWidth={2.2} aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="ob-footer-divider">
        <button
          type="button"
          onClick={handleContinue}
          disabled={!englishLevel || isSaving}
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

export default PreferredLanguageStep;
