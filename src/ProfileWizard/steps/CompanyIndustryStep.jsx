import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Spin } from 'antd';
import { DownOutlined, PlusOutlined, UpOutlined } from '@ant-design/icons';
import { Building2, Search, X } from 'lucide-react';
import { useProfile } from '../ProfileContext';
import { getIndustryTypes } from '../../ApiService/action';
import { fetchWorldwideCompanies } from '../../Common/worldwideDataService';

const INDUSTRY_GROUPS = [
  {
    group: 'IT Services, Software, Internet & Computers',
    items: ['IT Services & Consulting', 'Software Product', 'Internet / E-Commerce', 'AI / Machine Learning'],
  },
  {
    group: 'Accounting / Auditing / Taxation',
    items: ['Accounting / Auditing', 'Taxation & Advisory'],
  },
  {
    group: 'Banking, Finance & Insurance',
    items: ['Banking', 'Financial Services / FinTech', 'Insurance'],
  },
  {
    group: 'Retail, Consumer & Logistics',
    items: ['Retail', 'FMCG / Consumer Goods', 'Logistics & Supply Chain'],
  },
  {
    group: 'Education, Healthcare & Media',
    items: ['Education / EdTech', 'Healthcare / Hospitals', 'Pharmaceuticals', 'Media & Entertainment'],
  },
  {
    group: 'Engineering, Manufacturing & Infrastructure',
    items: ['Manufacturing', 'Automotive', 'Real Estate & Construction', 'Telecommunications'],
  },
  {
    group: 'Business Services & Hospitality',
    items: ['BPO / KPO', 'HR / Recruitment', 'Hospitality / Travel', 'Other'],
  },
];

const SUGGESTED_TECH_KEYWORDS = [
  'software',
  'tech',
  'zoho',
  'tcs',
  'infosys',
  'wipro',
  'hcl',
  'accenture',
  'google',
  'microsoft',
  'amazon',
  'meta',
  'adobe',
  'oracle',
  'ibm',
  'cisco',
  'freshworks',
  'cognizant',
  'capgemini',
  'deloitte',
  'razorpay',
  'flipkart',
  'swiggy',
  'zomato',
];

let cachedIndustryNames = null;

const highlightMatch = (name, query) => {
  const q = query.trim();
  if (!q) return name;
  const idx = name.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return name;
  return (
    <>
      {name.slice(0, idx)}
      <strong>{name.slice(idx, idx + q.length)}</strong>
      {name.slice(idx + q.length)}
    </>
  );
};

const CompanyIndustryStep = ({ onNext }) => {
  const { profileData, updateProfileSection } = useProfile();
  const draft = profileData?.experience?.draft || {};

  const [companyName, setCompanyName] = useState(draft.companyName || '');
  const [companySelected, setCompanySelected] = useState(Boolean(draft.companyName));
  const [companyResults, setCompanyResults] = useState([]);
  const [isCompanyOpen, setIsCompanyOpen] = useState(false);
  const [isSearchingCompany, setIsSearchingCompany] = useState(false);

  const [industry, setIndustry] = useState(draft.industry || '');
  const [isIndustryOpen, setIsIndustryOpen] = useState(false);
  const [industrySearch, setIndustrySearch] = useState('');
  const [apiIndustries, setApiIndustries] = useState(cachedIndustryNames || []);

  useEffect(() => {
    if (!companyName && draft.companyName) {
      setCompanyName(draft.companyName);
      setCompanySelected(true);
    }
    if (!industry && draft.industry) {
      setIndustry(draft.industry);
    }
  }, [draft.companyName, draft.industry]);

  const companyWrapRef = useRef(null);
  const industrySearchRef = useRef(null);

  useEffect(() => {
    if (cachedIndustryNames) return;
    let active = true;
    getIndustryTypes()
      .then((res) => {
        const list = Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray(res?.data)
          ? res.data
          : [];
        const names = list
          .map((item) => (typeof item === 'string' ? item : item?.name || item?.industry_name || ''))
          .map((s) => s.trim())
          .filter(Boolean);
        cachedIndustryNames = names;
        if (active) setApiIndustries(names);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (companyWrapRef.current && !companyWrapRef.current.contains(e.target)) {
        setIsCompanyOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (isIndustryOpen) {
      const t = setTimeout(() => industrySearchRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [isIndustryOpen]);

  // Live company search
  useEffect(() => {
    const trimmed = companyName.trim();
    if (!trimmed || !isCompanyOpen) {
      setCompanyResults([]);
      return;
    }

    let cancelled = false;
    setIsSearchingCompany(true);
    const timer = setTimeout(async () => {
      try {
        const results = await fetchWorldwideCompanies(trimmed);
        if (cancelled) return;
        const names = (Array.isArray(results) ? results : [])
          .map((item) => (typeof item === 'string' ? item : item?.name || item?.value || item?.label || ''))
          .map((s) => s.trim())
          .filter(Boolean);

        const seen = new Set();
        const unique = [];
        // Always include exact typed company first if not present
        if (!names.some((n) => n.toLowerCase() === trimmed.toLowerCase())) {
          seen.add(trimmed.toLowerCase());
          unique.push(trimmed);
        }
        names.forEach((n) => {
          const k = n.toLowerCase();
          if (!seen.has(k)) {
            seen.add(k);
            unique.push(n);
          }
        });
        setCompanyResults(unique.slice(0, 10));
      } catch {
        if (!cancelled) setCompanyResults([trimmed]);
      } finally {
        if (!cancelled) setIsSearchingCompany(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [companyName, isCompanyOpen]);

  const syncDraft = (patch) => {
    updateProfileSection('experience', {
      draft: {
        ...(profileData?.experience?.draft || {}),
        ...patch,
      },
    });
  };

  const handleSelectCompany = (name) => {
    setCompanyName(name);
    setCompanySelected(true);
    setIsCompanyOpen(false);
    syncDraft({ companyName: name });
    if (!industry) setIsIndustryOpen(true);
  };

  const handleSelectIndustry = (name) => {
    setIndustry(name);
    setIsIndustryOpen(false);
    setIndustrySearch('');
    syncDraft({ industry: name });
  };

  const { suggestedGroup, filteredGroups } = useMemo(() => {
    const q = industrySearch.trim().toLowerCase();
    const isLikelyTech = SUGGESTED_TECH_KEYWORDS.some((kw) =>
      companyName.toLowerCase().includes(kw)
    );

    const suggested = isLikelyTech
      ? {
          group: 'IT Services, Software, Internet & Computers',
          items: ['IT Services & Consulting', 'Software Product'],
        }
      : {
          group: 'Popular industries',
          items: ['IT Services & Consulting', 'Banking', 'Retail', 'Healthcare / Hospitals'],
        };

    const allGroups = [...INDUSTRY_GROUPS];
    if (apiIndustries.length > 0) {
      const existingLower = new Set(
        allGroups.flatMap((g) => g.items.map((i) => i.toLowerCase()))
      );
      const extra = apiIndustries.filter((name) => !existingLower.has(name.toLowerCase()));
      if (extra.length > 0) {
        allGroups.push({ group: 'More industries', items: extra });
      }
    }

    if (!q) {
      return { suggestedGroup: suggested, filteredGroups: allGroups };
    }

    const filterGroup = (g) => {
      const items = g.items.filter(
        (i) => i.toLowerCase().includes(q) || g.group.toLowerCase().includes(q)
      );
      return items.length > 0 ? { group: g.group, items } : null;
    };

    const sg = filterGroup(suggested);
    const fg = allGroups.map(filterGroup).filter(Boolean);
    return { suggestedGroup: sg, filteredGroups: fg };
  }, [industrySearch, companyName, apiIndustries]);

  const canProceed = Boolean(companyName.trim() && industry);

  const handleContinue = () => {
    if (!canProceed) return;
    syncDraft({ companyName: companyName.trim(), industry });
    if (onNext) onNext();
  };

  return (
    <div>
      <h2 className="ob-section-title" style={{ marginBottom: 20 }}>
        Add your most recent company details?
      </h2>

      <div className="ob-form-stack">
        {/* Company Name Autocomplete */}
        <div className="ob-field-compact" ref={companyWrapRef}>
          <label htmlFor="exp-company-name" className="ob-field-label">
            Company Name
          </label>
          <div className="ob-autocomplete">
            <div className="ob-input-with-prefix">
              {companySelected && (
                <span className="ob-input-prefix-icon">
                  <Building2 size={16} color="#6800ad" />
                </span>
              )}
              <input
                id="exp-company-name"
                type="text"
                value={companyName}
                onFocus={() => {
                  if (companyName.trim() && !companySelected) setIsCompanyOpen(true);
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  setCompanyName(val);
                  setCompanySelected(false);
                  setIsCompanyOpen(Boolean(val.trim()));
                  syncDraft({ companyName: val });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && companyName.trim()) {
                    e.preventDefault();
                    const trimmed = companyName.trim();
                    const exact = companyResults.find(
                      (name) => String(name || '').trim().toLowerCase() === trimmed.toLowerCase()
                    );
                    handleSelectCompany(exact || trimmed);
                  }
                }}
                placeholder="e.g. Zoho, TCS, Infosys"
                autoComplete="off"
                className={`ob-input${companySelected ? ' ob-input--prefixed' : ''}`}
                style={{ paddingRight: companyName ? 40 : 16 }}
              />
            </div>

            {companyName && (
              <button
                type="button"
                onClick={() => {
                  setCompanyName('');
                  setCompanySelected(false);
                  setCompanyResults([]);
                  setIsCompanyOpen(false);
                  setIsIndustryOpen(false);
                  syncDraft({ companyName: '' });
                }}
                className="ob-autocomplete-clear"
                aria-label="Clear company name"
              >
                <X size={15} />
              </button>
            )}

            {isCompanyOpen && companyName.trim() && (
              <div className="ob-autocomplete-dropdown" role="listbox" aria-label="Company suggestions">
                {!companyResults.some(
                  (name) => String(name || '').trim().toLowerCase() === companyName.trim().toLowerCase()
                ) && (
                  <button
                    type="button"
                    role="option"
                    onClick={() => handleSelectCompany(companyName.trim())}
                    className={`ob-autocomplete-custom${
                      companyResults.length > 0 ? ' ob-autocomplete-custom--divided-bottom' : ''
                    }`}
                  >
                    <span className="ob-autocomplete-custom-icon" aria-hidden="true">
                      <PlusOutlined />
                    </span>
                    <span className="ob-autocomplete-custom-text">
                      <span className="ob-autocomplete-custom-title">
                        Add &ldquo;{companyName.trim()}&rdquo;
                      </span>
                      <span className="ob-autocomplete-custom-sub">
                        {companyResults.length === 0
                          ? 'No matching company · Use as custom company'
                          : 'Not in list · Use as custom company'}
                      </span>
                    </span>
                  </button>
                )}

                {isSearchingCompany && companyResults.length === 0 ? (
                  <div className="ob-autocomplete-status" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Spin size="small" />
                    <span>Searching companies...</span>
                  </div>
                ) : (
                  companyResults.map((name) => (
                    <button
                      key={name}
                      type="button"
                      role="option"
                      onClick={() => handleSelectCompany(name)}
                      className="ob-company-row"
                    >
                      <span className="ob-company-icon-box">
                        <Building2 size={17} />
                      </span>
                      <span className="ob-company-name-text">
                        {highlightMatch(name, companyName)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Industry / Line of business */}
        {companySelected && (
          <div className="ob-field-compact">
            <label className="ob-field-label">What&rsquo;s your company&rsquo;s line of business?</label>
            <button
              type="button"
              onClick={() => setIsIndustryOpen((prev) => !prev)}
              className={`ob-dropdown-trigger${isIndustryOpen ? ' ob-dropdown-trigger--open' : ''}`}
            >
              <span className={industry ? '' : 'ob-dropdown-placeholder'}>
                {industry || 'Select an option'}
              </span>
              {isIndustryOpen ? (
                <UpOutlined style={{ fontSize: 12, color: '#374151' }} />
              ) : (
                <DownOutlined style={{ fontSize: 12, color: '#374151' }} />
              )}
            </button>

            {isIndustryOpen && (
              <div className="ob-industry-panel">
                <div className="ob-skill-search-wrap">
                  <span className="ob-skill-search-icon">
                    <Search size={16} />
                  </span>
                  <input
                    ref={industrySearchRef}
                    type="text"
                    value={industrySearch}
                    onChange={(e) => setIndustrySearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && industrySearch.trim()) {
                        e.preventDefault();
                        const trimmed = industrySearch.trim();
                        const allItems = [
                          ...(suggestedGroup?.items || []),
                          ...filteredGroups.flatMap((g) => g.items),
                        ];
                        const exact = allItems.find(
                          (item) => String(item || '').trim().toLowerCase() === trimmed.toLowerCase()
                        );
                        handleSelectIndustry(exact || trimmed);
                      }
                    }}
                    placeholder="Search industry"
                    className="ob-skill-search-input"
                    style={{ height: 42, fontSize: 13.5 }}
                  />
                </div>

                <div className="ob-industry-scroll">
                  {industrySearch.trim() &&
                    !suggestedGroup?.items?.some(
                      (i) => i.toLowerCase() === industrySearch.trim().toLowerCase()
                    ) &&
                    !filteredGroups.some((g) =>
                      g.items.some((i) => i.toLowerCase() === industrySearch.trim().toLowerCase())
                    ) && (
                      <button
                        type="button"
                        onClick={() => handleSelectIndustry(industrySearch.trim())}
                        className="ob-autocomplete-custom ob-autocomplete-custom--divided-bottom"
                      >
                        <span className="ob-autocomplete-custom-icon" aria-hidden="true">
                          <PlusOutlined />
                        </span>
                        <span className="ob-autocomplete-custom-text">
                          <span className="ob-autocomplete-custom-title">
                            Add &ldquo;{industrySearch.trim()}&rdquo;
                          </span>
                          <span className="ob-autocomplete-custom-sub">
                            Use as custom industry
                          </span>
                        </span>
                      </button>
                    )}

                  {suggestedGroup && (
                    <div>
                      <div className="ob-industry-section">Suggested</div>
                      <div className="ob-industry-group">{suggestedGroup.group}</div>
                      {suggestedGroup.items.map((item) => (
                        <button
                          key={`sug-${item}`}
                          type="button"
                          onClick={() => handleSelectIndustry(item)}
                          className={`ob-industry-item${
                            industry === item ? ' ob-industry-item--selected' : ''
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  )}

                  {filteredGroups.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <div className="ob-industry-section">All industries</div>
                      {filteredGroups.map((g) => (
                        <div key={g.group}>
                          <div className="ob-industry-group">{g.group}</div>
                          {g.items.map((item) => (
                            <button
                              key={`${g.group}-${item}`}
                              type="button"
                              onClick={() => handleSelectIndustry(item)}
                              className={`ob-industry-item${
                                industry === item ? ' ob-industry-item--selected' : ''
                              }`}
                            >
                              {item}
                            </button>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="ob-footer-divider">
        <button
          type="button"
          onClick={handleContinue}
          disabled={!canProceed}
          className="ob-btn-primary ob-btn-full"
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default CompanyIndustryStep;
