import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Spin, message } from 'antd';
import { CheckOutlined, LeftOutlined, LoadingOutlined } from '@ant-design/icons';
import { Crosshair, MapPin, X } from 'lucide-react';
import { City, State } from 'country-state-city';
import { useProfile } from '../ProfileContext';
import { updateBasicDetails, searchLocationsAPI, reverseGeocodeAPI } from '../../ApiService/action';

const normalizeDistrictName = (name = '') =>
  String(name || '')
    .replace(/\b(rural|urban|district|suburban)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

const areaListCache = new Map();

const MAX_PREFERRED_CITIES = 5;

const INDIAN_STATE_CODE_MAP = (() => {
  const map = {};
  try {
    State.getStatesOfCountry('IN').forEach((s) => {
      map[s.isoCode] = s.name;
      map[s.name.toLowerCase()] = s.isoCode;
    });
  } catch {}
  return map;
})();

const getStateAbbr = (stateNameOrCode = '') => {
  if (!stateNameOrCode) return '';
  const trimmed = stateNameOrCode.trim();
  if (trimmed.length === 2 && INDIAN_STATE_CODE_MAP[trimmed.toUpperCase()]) {
    return trimmed.toUpperCase();
  }
  return INDIAN_STATE_CODE_MAP[trimmed.toLowerCase()] || trimmed;
};

let cachedIndianCities = null;
const getIndianCities = () => {
  if (cachedIndianCities) return cachedIndianCities;
  try {
    cachedIndianCities = City.getCitiesOfCountry('IN') || [];
  } catch {
    cachedIndianCities = [];
  }
  return cachedIndianCities;
};

const POPULAR_CITIES = [
  { city: 'Ahmedabad', stateCode: 'GJ' },
  { city: 'Bengaluru', stateCode: 'KA' },
  { city: 'Bhopal', stateCode: 'MP' },
  { city: 'Bhubaneswar', stateCode: 'OR' },
  { city: 'Chandigarh', stateCode: 'CH' },
  { city: 'Chennai', stateCode: 'TN' },
  { city: 'Coimbatore', stateCode: 'TN' },
  { city: 'Delhi', stateCode: 'DL' },
  { city: 'Gurugram', stateCode: 'HR' },
  { city: 'Hyderabad', stateCode: 'TG' },
  { city: 'Indore', stateCode: 'MP' },
  { city: 'Jaipur', stateCode: 'RJ' },
  { city: 'Kochi', stateCode: 'KL' },
  { city: 'Kolkata', stateCode: 'WB' },
  { city: 'Lucknow', stateCode: 'UP' },
  { city: 'Madurai', stateCode: 'TN' },
  { city: 'Mumbai', stateCode: 'MH' },
  { city: 'Nagpur', stateCode: 'MH' },
  { city: 'Noida', stateCode: 'UP' },
  { city: 'Puducherry', stateCode: 'PY' },
  { city: 'Pune', stateCode: 'MH' },
  { city: 'Salem', stateCode: 'TN' },
  { city: 'Surat', stateCode: 'GJ' },
  { city: 'Thiruvananthapuram', stateCode: 'KL' },
  { city: 'Tiruchirappalli', stateCode: 'TN' },
  { city: 'Tiruvannamalai', stateCode: 'TN' },
  { city: 'Vadodara', stateCode: 'GJ' },
  { city: 'Vellore', stateCode: 'TN' },
  { city: 'Visakhapatnam', stateCode: 'AP' },
];

const cleanAreaName = (name = '', city = '') => {
  let cleaned = String(name || '').trim();
  if (city) {
    const escaped = city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    cleaned = cleaned.replace(new RegExp(`\\s*\\(${escaped}\\)\\s*$`, 'i'), '').trim();
  }
  cleaned = cleaned
    .replace(/\s*\([^)]*\)\s*$/i, '')
    .replace(/\s+(S\.?O\.?|B\.?O\.?|H\.?O\.?|P\.?O\.?|R\.?S\.?)$/i, '')
    .replace(
      /\s+(Industrial\s+Estate|Ind\.?\s*Estate|North|South|East|West|Central|Extn\.?|Extension|Annex|Annexe|Camp|Depot|Sector|Bazaar|Bazar)$/i,
      ''
    )
    .replace(/\s+-\s*\d+$/i, '')
    .trim();
  return cleaned;
};

const MapPinIllustration = ({ width = 112, height = 92 }) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 120 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Folded map base */}
    <path d="M18 76L34 46L58 52L46 84L18 76Z" fill="#ECE9F2" />
    <path d="M58 52L76 46L90 78L68 84L58 52Z" fill="#F4F2F8" />
    <path d="M76 46L102 52L112 79L90 78L76 46Z" fill="#E6E1EE" />
    {/* Subtle road lines */}
    <path d="M27 65L52 60L70 67L98 62" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M40 50L38 80" stroke="#FFFFFF" strokeWidth="2" />
    <path d="M84 48L90 78" stroke="#FFFFFF" strokeWidth="2" />
    {/* Shadow under pin */}
    <ellipse cx="60" cy="60" rx="14" ry="4" fill="#6800AD" fillOpacity="0.14" />
    {/* Location pin */}
    <path
      d="M60 12C48.4 12 39 21.4 39 33C39 47.7 60 60 60 60C60 60 81 47.7 81 33C81 21.4 71.6 12 60 12Z"
      fill="#6800AD"
    />
    <circle cx="60" cy="32.5" r="8.5" fill="#FFFFFF" />
  </svg>
);

const LocationDetailsStep = ({ onNext, isLastStep = false }) => {
  const { profileData, updateProfileSection } = useProfile();

  const [selectedCity, setSelectedCity] = useState(profileData?.basic?.city || '');
  const [selectedState, setSelectedState] = useState(profileData?.basic?.state || '');
  const [selectedArea, setSelectedArea] = useState(profileData?.basic?.area || '');
  const [selectedPincode, setSelectedPincode] = useState(profileData?.basic?.pincode || '');
  const [exploreOutside, setExploreOutside] = useState(
    profileData?.jobPreferences?.relocation || ''
  );
  const [preferredCities, setPreferredCities] = useState(
    Array.isArray(profileData?.jobPreferences?.preferredLocations)
      ? profileData.jobPreferences.preferredLocations.slice(0, MAX_PREFERRED_CITIES)
      : []
  );

  // City/Area modal state: 'city' -> 'area'
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('city');
  const [pendingCity, setPendingCity] = useState(null);

  // Preferred job cities modal state
  const [isPrefModalOpen, setIsPrefModalOpen] = useState(false);
  const [prefSearchQuery, setPrefSearchQuery] = useState('');
  const [draftPreferredCities, setDraftPreferredCities] = useState([]);

  // City search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // Area search state
  const [areaQuery, setAreaQuery] = useState('');
  const [areaList, setAreaList] = useState([]);
  const [remoteAreaMatches, setRemoteAreaMatches] = useState([]);
  const [isLoadingAreas, setIsLoadingAreas] = useState(false);
  const [isSearchingAreas, setIsSearchingAreas] = useState(false);

  const [isLocating, setIsLocating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const searchInputRef = useRef(null);
  const areaInputRef = useRef(null);
  const prefSearchInputRef = useRef(null);

  useEffect(() => {
    if (profileData?.basic?.city && !selectedCity) setSelectedCity(profileData.basic.city);
    if (profileData?.basic?.state && !selectedState) setSelectedState(profileData.basic.state);
    if (profileData?.basic?.area && !selectedArea) setSelectedArea(profileData.basic.area);
    if (profileData?.basic?.pincode && !selectedPincode) setSelectedPincode(profileData.basic.pincode);
    if (profileData?.jobPreferences?.relocation && !exploreOutside) {
      setExploreOutside(profileData.jobPreferences.relocation);
    }
    if (
      Array.isArray(profileData?.jobPreferences?.preferredLocations) &&
      profileData.jobPreferences.preferredLocations.length > 0 &&
      preferredCities.length === 0
    ) {
      setPreferredCities(
        profileData.jobPreferences.preferredLocations.slice(0, MAX_PREFERRED_CITIES)
      );
    }
  }, [
    profileData?.basic?.city,
    profileData?.basic?.state,
    profileData?.basic?.area,
    profileData?.basic?.pincode,
    profileData?.jobPreferences?.relocation,
    profileData?.jobPreferences?.preferredLocations,
  ]);

  useEffect(() => {
    if (!isModalOpen) return;
    const t = setTimeout(() => {
      if (modalMode === 'city') searchInputRef.current?.focus();
      else areaInputRef.current?.focus();
    }, 100);
    return () => clearTimeout(t);
  }, [isModalOpen, modalMode]);

  useEffect(() => {
    if (!isPrefModalOpen) return;
    const t = setTimeout(() => prefSearchInputRef.current?.focus(), 100);
    return () => clearTimeout(t);
  }, [isPrefModalOpen]);

  // Live Pincode + Instant City search (+ Photon/backend fallback for suburbs/areas)
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const isExactPincode = /^\d{6}$/.test(trimmed);
    const isPartialDigits = /^\d+$/.test(trimmed);

    if (isPartialDigits && !isExactPincode) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    const abortController = new AbortController();

    // Instant 0ms local city matching (no debounce needed)
    let localMatches = [];
    if (!isExactPincode) {
      const q = trimmed.toLowerCase();
      const cities = getIndianCities();
      const seen = new Set();

      for (const c of cities) {
        if (c.name.toLowerCase().startsWith(q)) {
          const key = `${c.name}|${c.stateCode}`.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            localMatches.push({
              key,
              label: `${c.name}, ${c.stateCode}`,
              city: c.name,
              state: INDIAN_STATE_CODE_MAP[c.stateCode] || c.stateCode,
              stateCode: c.stateCode,
              pincode: '',
            });
          }
          if (localMatches.length >= 10) break;
        }
      }

      if (localMatches.length < 10) {
        for (const c of cities) {
          if (c.name.toLowerCase().includes(q) && !c.name.toLowerCase().startsWith(q)) {
            const key = `${c.name}|${c.stateCode}`.toLowerCase();
            if (!seen.has(key)) {
              seen.add(key);
              localMatches.push({
                key,
                label: `${c.name}, ${c.stateCode}`,
                city: c.name,
                state: INDIAN_STATE_CODE_MAP[c.stateCode] || c.stateCode,
                stateCode: c.stateCode,
                pincode: '',
              });
            }
            if (localMatches.length >= 10) break;
          }
        }
      }

      setSearchResults(localMatches);
      if (trimmed.length < 2) {
        setIsSearching(false);
        return;
      }
    }

    const timer = setTimeout(async () => {
      if (isExactPincode) {
        setIsSearching(true);
        try {
          const resp = await fetch(`https://api.postalpincode.in/pincode/${trimmed}`, {
            signal: abortController.signal,
          });
          const json = await resp.json();
          if (cancelled) return;
          const postOffices = json?.[0]?.PostOffice || [];
          const seen = new Set();
          const formatted = [];

          postOffices.forEach((po) => {
            const stateCode = getStateAbbr(po.State);
            const district = po.District || '';
            const block = po.Block && po.Block !== 'NA' ? po.Block : '';
            const cityName = district || po.Name || '';

            const districtKey = `${cityName}|${stateCode}`.toLowerCase();
            if (cityName && !seen.has(districtKey)) {
              seen.add(districtKey);
              formatted.push({
                key: districtKey,
                label: [cityName, stateCode].filter(Boolean).join(', '),
                city: cityName,
                state: po.State || stateCode,
                stateCode,
                pincode: trimmed,
              });
            }

            if (block && block.toLowerCase() !== cityName.toLowerCase()) {
              const blockKey = `${block}|${cityName}|${stateCode}`.toLowerCase();
              if (!seen.has(blockKey)) {
                seen.add(blockKey);
                formatted.push({
                  key: blockKey,
                  label: [block, cityName, stateCode].filter(Boolean).join(', '),
                  city: block,
                  state: po.State || stateCode,
                  stateCode,
                  pincode: trimmed,
                });
              }
            }
          });

          setSearchResults(formatted.slice(0, 8));
        } catch (err) {
          if (err?.name !== 'AbortError' && !cancelled) setSearchResults([]);
        } finally {
          if (!cancelled) setIsSearching(false);
        }
        return;
      }

      // Enrich with fast Photon/backend search when local results are sparse
      if (localMatches.length < 6) {
        setIsSearching(localMatches.length === 0);
        try {
          const remote = await searchLocationsAPI(trimmed, { signal: abortController.signal });
          if (cancelled || !Array.isArray(remote) || remote.length === 0) return;

          const stripAdminSuffix = (name = '') =>
            String(name || '')
              .replace(
                /\b(urban|rural|north|south|east|west|central|district|division|taluk|suburban|metropolitan|corporation)\b/gi,
                ''
              )
              .replace(/\s+/g, ' ')
              .trim()
              .toLowerCase();

          const seen = new Set(localMatches.map((m) => m.key));
          const seenBase = new Set(
            localMatches.map((m) => `${stripAdminSuffix(m.city)}|${m.stateCode}`.toLowerCase())
          );
          const merged = [...localMatches];
          for (const item of remote) {
            const stCode = getStateAbbr(item.state || '');
            const cityVal = item.name || item.city || '';
            if (!cityVal) continue;
            const key = `${cityVal}|${stCode}`.toLowerCase();
            const baseKey = `${stripAdminSuffix(cityVal)}|${stCode}`.toLowerCase();
            const isAdminVariant = stripAdminSuffix(cityVal) !== cityVal.trim().toLowerCase();
            if (seen.has(key)) continue;
            if (isAdminVariant && seenBase.has(baseKey)) continue;
            seen.add(key);
            if (!isAdminVariant) seenBase.add(baseKey);
            merged.push({
              key,
              label: [cityVal, item.city && item.city.toLowerCase() !== cityVal.toLowerCase() ? item.city : '', stCode]
                .filter(Boolean)
                .join(', '),
              city: item.city || cityVal,
              state: item.state || stCode,
              stateCode: stCode,
              pincode: item.postcode || '',
            });
            if (merged.length >= 12) break;
          }
          setSearchResults(merged);
        } catch (err) {
          // Ignore aborted requests
        } finally {
          if (!cancelled) setIsSearching(false);
        }
      }
    }, isExactPincode ? 120 : 140);

    return () => {
      cancelled = true;
      abortController.abort();
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // Fetch areas fast when a city is selected (in-memory cache + parallel Photon/Postal lookup)
  const fetchAreasForCity = async (cityItem) => {
    const cleanCity = normalizeDistrictName(cityItem.city) || cityItem.city;
    const cacheKey = `${(cityItem.pincode || '').trim()}|${cleanCity.toLowerCase()}|${(cityItem.stateCode || '').toLowerCase()}`;
    const cached = areaListCache.get(cacheKey);
    if (cached) {
      setAreaList(cached);
      setRemoteAreaMatches([]);
      setIsLoadingAreas(false);
      return;
    }

    setIsLoadingAreas(true);
    setAreaList([]);
    setRemoteAreaMatches([]);

    const seen = new Set();
    const collected = [];
    const addArea = (name, pincode = '') => {
      const cleaned = cleanAreaName(name, cityItem.city);
      const key = cleaned.toLowerCase();
      if (!cleaned || key === cityItem.city.toLowerCase() || key === cleanCity.toLowerCase() || seen.has(key)) {
        return;
      }
      seen.add(key);
      collected.push({ key, name: cleaned, pincode: pincode || cityItem.pincode || '' });
    };

    try {
      const postalPromise = (async () => {
        try {
          const url = cityItem.pincode
            ? `https://api.postalpincode.in/pincode/${cityItem.pincode}`
            : `https://api.postalpincode.in/postoffice/${encodeURIComponent(cleanCity)}`;
          const resp = await fetch(url, { signal: AbortSignal.timeout(2500) });
          const json = await resp.json();
          const postOffices = json?.[0]?.PostOffice || [];
          postOffices.forEach((po) => {
            const sameState =
              !cityItem.state ||
              (po.State || '').toLowerCase() === cityItem.state.toLowerCase() ||
              getStateAbbr(po.State) === cityItem.stateCode;
            if (!sameState) return;
            addArea(po.Name, po.Pincode);
          });
        } catch {}
      })();

      const photonPromise = (async () => {
        try {
          const remote = await searchLocationsAPI('', {
            city: cleanCity,
            state: cityItem.state || '',
          });
          (remote || []).forEach((item) => {
            addArea(item.name || item.city, item.postcode);
          });
        } catch {}
      })();

      // Return as soon as both fast calls settle (max ~2.5s)
      await Promise.allSettled([postalPromise, photonPromise]);

      collected.sort((a, b) => a.name.localeCompare(b.name));
      if (collected.length > 0) {
        areaListCache.set(cacheKey, collected);
      }
      setAreaList(collected);
    } catch {
      setAreaList([]);
    } finally {
      setIsLoadingAreas(false);
    }
  };

  // Fast live area search while typing (Photon + Postal via cached backend, cancels stale requests)
  useEffect(() => {
    if (modalMode !== 'area' || !pendingCity) return;
    const trimmed = areaQuery.trim();
    if (trimmed.length < 2) {
      setRemoteAreaMatches([]);
      setIsSearchingAreas(false);
      return;
    }

    let cancelled = false;
    const abortController = new AbortController();
    const cleanCity = normalizeDistrictName(pendingCity.city) || pendingCity.city;

    const timer = setTimeout(async () => {
      setIsSearchingAreas(true);
      try {
        const remote = await searchLocationsAPI(trimmed, {
          city: cleanCity,
          state: pendingCity.state || '',
          signal: abortController.signal,
        });
        if (cancelled) return;

        const seen = new Set(areaList.map((a) => a.key));
        const extra = [];

        (remote || []).forEach((item) => {
          const rawName = item.name || item.mainText?.split(',')[0] || '';
          const cleaned = cleanAreaName(rawName, pendingCity.city);
          const key = cleaned.toLowerCase();
          if (cleaned && !seen.has(key)) {
            seen.add(key);
            extra.push({
              key,
              name: cleaned,
              pincode: item.postcode || pendingCity.pincode || '',
            });
          }
        });

        setRemoteAreaMatches(extra.slice(0, 15));
      } catch (err) {
        if (err?.name !== 'AbortError' && err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED' && !cancelled) {
          setRemoteAreaMatches([]);
        }
      } finally {
        if (!cancelled) setIsSearchingAreas(false);
      }
    }, 120);

    return () => {
      cancelled = true;
      abortController.abort();
      clearTimeout(timer);
    };
  }, [areaQuery, modalMode, pendingCity, areaList]);

  // Preferred cities: suggested (same state) & live cities list
  const stateAbbr = getStateAbbr(selectedState);

  const { suggestedPrefCities, allLivePrefCities, searchedPrefCities } = useMemo(() => {
    const currentLower = (selectedCity || '').toLowerCase();
    const formattedPopular = POPULAR_CITIES.map((c) => `${c.city}, ${c.stateCode}`);

    const sameStatePopular = POPULAR_CITIES.filter(
      (c) =>
        stateAbbr &&
        c.stateCode === stateAbbr &&
        c.city.toLowerCase() !== currentLower
    ).map((c) => `${c.city}, ${c.stateCode}`);

    // Guarantee nice nearby suggestions even for states with fewer popular entries
    const suggested = sameStatePopular.slice(0, 5);
    if (suggested.length < 3) {
      for (const label of formattedPopular) {
        if (
          !suggested.includes(label) &&
          !label.toLowerCase().startsWith(`${currentLower},`)
        ) {
          suggested.push(label);
        }
        if (suggested.length >= 3) break;
      }
    }

    const allLive = formattedPopular.filter(
      (label) =>
        !suggested.includes(label) &&
        !label.toLowerCase().startsWith(`${currentLower},`)
    );

    const q = prefSearchQuery.trim().toLowerCase();
    if (!q) {
      return {
        suggestedPrefCities: suggested,
        allLivePrefCities: allLive,
        searchedPrefCities: [],
      };
    }

    const cities = getIndianCities();
    const found = [];
    const seen = new Set();

    for (const c of cities) {
      const label = `${c.name}, ${c.stateCode}`;
      if (
        c.name.toLowerCase().startsWith(q) &&
        c.name.toLowerCase() !== currentLower &&
        !seen.has(label.toLowerCase())
      ) {
        seen.add(label.toLowerCase());
        found.push(label);
      }
      if (found.length >= 16) break;
    }

    if (found.length < 16) {
      for (const c of cities) {
        const label = `${c.name}, ${c.stateCode}`;
        if (
          c.name.toLowerCase().includes(q) &&
          !c.name.toLowerCase().startsWith(q) &&
          c.name.toLowerCase() !== currentLower &&
          !seen.has(label.toLowerCase())
        ) {
          seen.add(label.toLowerCase());
          found.push(label);
        }
        if (found.length >= 16) break;
      }
    }

    return {
      suggestedPrefCities: suggested,
      allLivePrefCities: allLive,
      searchedPrefCities: found,
    };
  }, [selectedCity, stateAbbr, prefSearchQuery]);

  const openCityModal = () => {
    setModalMode('city');
    setSearchQuery('');
    setSearchResults([]);
    setAreaQuery('');
    setIsModalOpen(true);
  };

  const openPrefModal = () => {
    setDraftPreferredCities([...preferredCities]);
    setPrefSearchQuery('');
    setIsPrefModalOpen(true);
  };

  const handleCityChosen = (cityItem) => {
    setPendingCity(cityItem);
    setAreaQuery('');
    setModalMode('area');
    fetchAreasForCity(cityItem);
  };

  const handleAreaChosen = (areaName, areaPincode = '') => {
    if (!pendingCity) return;
    setSelectedCity(pendingCity.city);
    setSelectedState(pendingCity.state);
    setSelectedArea(areaName);
    setSelectedPincode(areaPincode || pendingCity.pincode || '');

    updateProfileSection('basic', {
      city: pendingCity.city,
      state: pendingCity.state,
      area: areaName,
      pincode: areaPincode || pendingCity.pincode || '',
    });

    setIsModalOpen(false);
    setModalMode('city');
    setSearchQuery('');
    setSearchResults([]);
    setAreaQuery('');
  };

  const handlePickCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      message.error('Geolocation is not supported by your browser. Please search your city.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const resolved = await reverseGeocodeAPI(latitude, longitude);
          const city = resolved?.city || '';
          const area = resolved?.area || '';
          const state = resolved?.state || '';
          const pincode = resolved?.pincode || '';

          if (!city && !state) {
            message.warning('Could not detect your city. Please search manually.');
            if (!isModalOpen) openCityModal();
            else searchInputRef.current?.focus();
            return;
          }

          setSelectedCity(city);
          setSelectedState(state);
          setSelectedArea(area);
          setSelectedPincode(pincode);

          updateProfileSection('basic', { city, state, area, pincode });
          setIsModalOpen(false);
        } catch {
          message.error('Could not fetch address from location. Please search your city.');
          if (!isModalOpen) openCityModal();
          else searchInputRef.current?.focus();
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          message.warning(
            'Location access is blocked. Please allow location permission in your browser or search your city below.'
          );
        } else if (err.code === err.TIMEOUT) {
          message.warning('Location request timed out. Please try again or search your city.');
        } else {
          message.error('Unable to retrieve your current location. Please search your city.');
        }
        searchInputRef.current?.focus();
      },
      { timeout: 12000, enableHighAccuracy: false, maximumAge: 60000 }
    );
  };

  const handleRelocationSelect = (val) => {
    setExploreOutside(val);
    updateProfileSection('jobPreferences', { relocation: val });

    if (val === 'Yes') {
      openPrefModal();
    } else {
      setPreferredCities([]);
      updateProfileSection('jobPreferences', { preferredLocations: [] });
    }
  };

  const toggleDraftCity = (cityLabel) => {
    setDraftPreferredCities((prev) => {
      if (prev.includes(cityLabel)) {
        return prev.filter((c) => c !== cityLabel);
      }
      if (prev.length >= MAX_PREFERRED_CITIES) {
        return prev;
      }
      return [...prev, cityLabel];
    });
  };

  const handlePrefModalDone = () => {
    setPreferredCities(draftPreferredCities);
    setExploreOutside('Yes');
    updateProfileSection('jobPreferences', {
      relocation: 'Yes',
      preferredLocations: draftPreferredCities,
    });
    setIsPrefModalOpen(false);
    setPrefSearchQuery('');
  };

  const handlePrefModalClose = () => {
    setIsPrefModalOpen(false);
    setPrefSearchQuery('');
    if (preferredCities.length === 0) {
      setExploreOutside('');
      updateProfileSection('jobPreferences', { relocation: null });
    }
  };

  const handleClearPreferredCities = () => {
    setPreferredCities([]);
    setDraftPreferredCities([]);
    setExploreOutside('');
    updateProfileSection('jobPreferences', {
      relocation: null,
      preferredLocations: [],
    });
  };

  const handleContinue = async () => {
    if (!selectedCity || !exploreOutside) return;
    if (exploreOutside === 'Yes' && preferredCities.length === 0) {
      openPrefModal();
      return;
    }

    try {
      setIsSaving(true);
      const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');
      const userId = loginDetails.id || localStorage.getItem('user_id');
      const combinedLocation = [selectedCity, selectedState].filter(Boolean).join(', ');

      updateProfileSection('basic', {
        city: selectedCity,
        state: selectedState,
        area: selectedArea,
        pincode: selectedPincode,
      });
      updateProfileSection('jobPreferences', {
        relocation: exploreOutside,
        preferredLocations: exploreOutside === 'Yes' ? preferredCities : [],
      });

      if (userId) {
        const res = await updateBasicDetails({
          city: selectedCity,
          state: selectedState,
          area: selectedArea || '',
          pincode: selectedPincode || '',
          location: combinedLocation,
          willing_to_relocate: exploreOutside,
          relocation: exploreOutside,
          preferred_locations: exploreOutside === 'Yes' ? preferredCities : [],
          user_id: userId,
        });

        if (res && res.status === 200) {
          try {
            const updatedDetails = {
              ...loginDetails,
              location: combinedLocation,
            };
            localStorage.setItem('loginDetails', JSON.stringify(updatedDetails));
            document.cookie = `loginDetails=${encodeURIComponent(
              JSON.stringify(updatedDetails)
            )}; path=/; max-age=2592000; SameSite=Lax`;
          } catch {}
        }
      }

      if (onNext) onNext();
      else if (isLastStep) message.success('Location details saved!');
    } catch (error) {
      console.error('Failed to save location details:', error);
      message.error(error?.response?.data?.message || 'Failed to save location details');
    } finally {
      setIsSaving(false);
    }
  };

  const hasLocation = Boolean(selectedCity);
  const formattedCurrentLocation = [selectedArea, selectedCity, stateAbbr]
    .filter(Boolean)
    .join(', ');

  const trimmedAreaQuery = areaQuery.trim().toLowerCase();
  const filteredLocalAreas = trimmedAreaQuery
    ? areaList.filter((a) => a.name.toLowerCase().includes(trimmedAreaQuery))
    : areaList;
  const combinedAreas = [
    ...filteredLocalAreas,
    ...remoteAreaMatches.filter(
      (r) =>
        !filteredLocalAreas.some((l) => l.key === r.key) &&
        (!trimmedAreaQuery || r.name.toLowerCase().includes(trimmedAreaQuery))
    ),
  ].sort((a, b) => {
    if (!trimmedAreaQuery) return a.name.localeCompare(b.name);
    const aLower = a.name.toLowerCase();
    const bLower = b.name.toLowerCase();
    const aRank = aLower === trimmedAreaQuery ? 0 : aLower.startsWith(trimmedAreaQuery) ? 1 : 2;
    const bRank = bLower === trimmedAreaQuery ? 0 : bLower.startsWith(trimmedAreaQuery) ? 1 : 2;
    if (aRank !== bRank) return aRank - bRank;
    return a.name.localeCompare(b.name);
  });

  const pendingCityLabel = pendingCity
    ? [pendingCity.city, pendingCity.stateCode || getStateAbbr(pendingCity.state)]
        .filter(Boolean)
        .join(', ')
    : '';

  const canProceed =
    exploreOutside === 'No' ||
    (exploreOutside === 'Yes' && preferredCities.length > 0);

  const renderPrefCityRow = (cityLabel) => {
    const isChecked = draftPreferredCities.includes(cityLabel);
    const isDisabled = !isChecked && draftPreferredCities.length >= MAX_PREFERRED_CITIES;
    return (
      <button
        key={cityLabel}
        type="button"
        disabled={isDisabled}
        onClick={() => toggleDraftCity(cityLabel)}
        className="ob-pref-row"
      >
        <span className="ob-pref-row-left">
          <span className="ob-city-result-icon">
            <MapPin size={16} />
          </span>
          <span className="ob-pref-row-label">{cityLabel}</span>
        </span>
        <span
          className={`ob-pref-checkbox${isChecked ? ' ob-pref-checkbox--checked' : ''}`}
          aria-hidden="true"
        >
          {isChecked && <CheckOutlined style={{ fontSize: 11, fontWeight: 700 }} />}
        </span>
      </button>
    );
  };

  return (
    <div>
      {!hasLocation ? (
        /* Initial Prompt View */
        <>
          <div className="ob-location-hero">
            <div className="ob-location-illustration">
              <MapPinIllustration />
            </div>

            <h2 className="ob-location-heading">Discover the best jobs near you</h2>
            <div className="ob-location-badge">Please share your current location</div>
            <p className="ob-location-sub">
              This will help us find the best jobs for you in your current city or a nearby city
            </p>
          </div>

          <div className="ob-footer-divider">
            <div className="ob-location-actions">
              <button
                type="button"
                onClick={openCityModal}
                disabled={isLocating}
                className="ob-btn-outline"
              >
                Search City
              </button>

              <button
                type="button"
                onClick={handlePickCurrentLocation}
                disabled={isLocating}
                className="ob-btn-primary ob-btn-full"
              >
                {isLocating ? (
                  <>
                    <LoadingOutlined />
                    <span>Detecting location...</span>
                  </>
                ) : (
                  <>
                    <Crosshair size={18} />
                    <span>Pick current location</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </>
      ) : (
        /* Confirmed Current Location + Relocation / Preferred Job Cities View */
        <>
          <div className="ob-current-loc-section">
            <h2 className="ob-current-loc-heading">Current location</h2>
            <p className="ob-current-loc-sub">
              Your current city will help us find you the best jobs
            </p>

            <div className="ob-current-loc-row">
              <div className="ob-current-loc-thumb">
                <MapPinIllustration width={68} height={54} />
              </div>
              <div className="ob-current-loc-meta">
                <p className="ob-current-loc-text">{formattedCurrentLocation}</p>
                <button
                  type="button"
                  onClick={openCityModal}
                  className="ob-current-loc-change"
                >
                  Change
                </button>
              </div>
            </div>

            {preferredCities.length > 0 ? (
              <div className="ob-pref-section">
                <div className="ob-pref-section-header">
                  <h2 className="ob-current-loc-heading" style={{ marginBottom: 4 }}>
                    Preferred job cities
                  </h2>
                  <button
                    type="button"
                    onClick={handleClearPreferredCities}
                    className="ob-pref-clear-btn"
                  >
                    Clear
                  </button>
                </div>
                <p className="ob-current-loc-sub">
                  This will enable us to find the best jobs at your preferred location
                </p>

                <div className="ob-current-loc-row" style={{ marginBottom: 6 }}>
                  <div className="ob-current-loc-thumb">
                    <MapPinIllustration width={68} height={54} />
                  </div>
                  <div className="ob-current-loc-meta">
                    <div className="ob-pref-cities-stack">
                      {preferredCities.map((city) => (
                        <p key={city} className="ob-pref-city-line">
                          {city}
                        </p>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={openPrefModal}
                      className="ob-current-loc-change"
                    >
                      Change
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="ob-relocate-group">
                <p className="ob-label">
                  Would you also like to explore jobs outside {selectedCity}?
                </p>
                <p className="ob-helper" style={{ marginBottom: 0 }}>
                  This may require you to relocate to other cities
                </p>

                <div
                  className="ob-relocate-pills"
                  role="radiogroup"
                  aria-label={`Explore jobs outside ${selectedCity}`}
                >
                  {['Yes', 'No'].map((option) => {
                    const isSelected = exploreOutside === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleRelocationSelect(option)}
                        className={`ob-relocate-pill${
                          isSelected ? ' ob-relocate-pill--selected' : ''
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="ob-footer-divider">
            <button
              type="button"
              onClick={handleContinue}
              disabled={!canProceed || isSaving}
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
        </>
      )}

      {/* Search City / Search Area Modal */}
      <Modal
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        closable={false}
        centered
        width="92%"
        style={{ maxWidth: 500 }}
        className="ob-city-modal"
        destroyOnHidden
      >
        {modalMode === 'city' ? (
          <>
            <div className="ob-city-modal-header">
              <h3 className="ob-city-modal-title">Search your city</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="ob-city-modal-close"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <div className="ob-city-modal-body">
              <button
                type="button"
                onClick={handlePickCurrentLocation}
                disabled={isLocating}
                className="ob-use-location-btn"
              >
                {isLocating ? <LoadingOutlined /> : <Crosshair size={18} />}
                <span>{isLocating ? 'Detecting location...' : 'Use my current location'}</span>
              </button>

              <div className="ob-search-wrap">
                <span className="ob-search-icon">
                  <MapPin size={18} />
                </span>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Enter your Pincode or City"
                  className="ob-search-input"
                  autoComplete="off"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchResults([]);
                      searchInputRef.current?.focus();
                    }}
                    className="ob-search-clear"
                    aria-label="Clear search"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              {!searchQuery.trim() ? (
                <div className="ob-city-empty">
                  <div className="ob-location-illustration" style={{ width: 92, height: 76 }}>
                    <MapPinIllustration width={92} height={76} />
                  </div>
                  <h4 className="ob-location-heading">Choose your city</h4>
                  <div className="ob-location-badge">Help us know where you currently live</div>
                  <p className="ob-location-sub" style={{ maxWidth: 340 }}>
                    We personalize your experience based on where you live and show you the right jobs
                  </p>
                </div>
              ) : isSearching ? (
                <div className="ob-city-empty">
                  <Spin />
                  <p className="ob-city-empty-status" style={{ marginTop: 12 }}>
                    Searching locations...
                  </p>
                </div>
              ) : /^\d+$/.test(searchQuery.trim()) && searchQuery.trim().length < 6 ? (
                <p className="ob-city-empty-status">
                  Enter a 6-digit pincode to view matching cities
                </p>
              ) : searchResults.length > 0 ? (
                <div className="ob-city-results" role="listbox" aria-label="City suggestions">
                  {searchResults.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      role="option"
                      onClick={() => handleCityChosen(item)}
                      className="ob-city-result-item"
                    >
                      <span className="ob-city-result-icon">
                        <MapPin size={16} />
                      </span>
                      <span className="ob-city-result-label">{item.label}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="ob-city-empty-status">
                  No locations found for &ldquo;{searchQuery.trim()}&rdquo;
                </p>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="ob-city-modal-header">
              <div className="ob-city-modal-title-wrap">
                <button
                  type="button"
                  onClick={() => setModalMode('city')}
                  className="ob-back-btn"
                  aria-label="Back to city search"
                  style={{ marginLeft: -6 }}
                >
                  <LeftOutlined />
                </button>
                <h3 className="ob-city-modal-title">Search your area</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="ob-city-modal-close"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <div className="ob-city-modal-body" style={{ paddingTop: 16 }}>
              <div className="ob-search-wrap" style={{ marginTop: 0 }}>
                <span className="ob-search-icon">
                  <MapPin size={18} />
                </span>
                <input
                  ref={areaInputRef}
                  type="text"
                  value={areaQuery}
                  onChange={(e) => setAreaQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && areaQuery.trim()) {
                      e.preventDefault();
                      const trimmed = areaQuery.trim();
                      const exact = combinedAreas.find(
                        (a) => a.name.toLowerCase() === trimmed.toLowerCase()
                      );
                      if (exact) {
                        handleAreaChosen(exact.name, exact.pincode);
                      } else {
                        handleAreaChosen(trimmed);
                      }
                    }
                  }}
                  placeholder="Search area"
                  className="ob-search-input"
                  autoComplete="off"
                />
                {areaQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setAreaQuery('');
                      areaInputRef.current?.focus();
                    }}
                    className="ob-search-clear"
                    aria-label="Clear area search"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <p className="ob-area-subtitle">
                Select areas in {pendingCityLabel}
                {isSearchingAreas && (
                  <LoadingOutlined style={{ marginLeft: 8, fontSize: 12, color: '#6800ad' }} />
                )}
              </p>

              {isLoadingAreas ? (
                <div className="ob-city-empty">
                  <Spin />
                  <p className="ob-city-empty-status" style={{ marginTop: 12 }}>
                    Loading areas in {pendingCity?.city}...
                  </p>
                </div>
              ) : (
                <div
                  className="ob-city-results"
                  role="listbox"
                  aria-label="Area suggestions"
                  style={{ maxHeight: 310, marginTop: 4 }}
                >
                  {areaQuery.trim() &&
                    !combinedAreas.some(
                      (a) => a.name.toLowerCase() === areaQuery.trim().toLowerCase()
                    ) && (
                      <button
                        type="button"
                        role="option"
                        onClick={() => handleAreaChosen(areaQuery.trim())}
                        className={`ob-autocomplete-custom${
                          combinedAreas.length > 0 ? ' ob-autocomplete-custom--divided-bottom' : ''
                        }`}
                      >
                        <span className="ob-autocomplete-custom-icon" aria-hidden="true">
                          +
                        </span>
                        <span className="ob-autocomplete-custom-text">
                          <span className="ob-autocomplete-custom-title">
                            Add &ldquo;{areaQuery.trim()}&rdquo;
                          </span>
                          <span className="ob-autocomplete-custom-sub">
                            {combinedAreas.length === 0
                              ? 'No matching area · Use as custom area'
                              : 'Not in list · Use as custom area'}
                          </span>
                        </span>
                      </button>
                    )}

                  {combinedAreas.map((area) => (
                    <button
                      key={area.key}
                      type="button"
                      role="option"
                      onClick={() => handleAreaChosen(area.name, area.pincode)}
                      className="ob-city-result-item"
                    >
                      <span className="ob-city-result-icon">
                        <MapPin size={16} />
                      </span>
                      <span className="ob-city-result-label">
                        {area.name}
                        {area.pincode ? (
                          <span style={{ color: '#9ca3af', fontWeight: 400, marginLeft: 6, fontSize: 12.5 }}>
                            {area.pincode}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  ))}

                  {combinedAreas.length === 0 && !areaQuery.trim() && (
                    <button
                      type="button"
                      role="option"
                      onClick={() => handleAreaChosen('')}
                      className="ob-city-result-item"
                    >
                      <span className="ob-city-result-icon">
                        <MapPin size={16} />
                      </span>
                      <span className="ob-city-result-label">
                        Continue with {pendingCityLabel}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </Modal>

      {/* Add Preferred Job Cities Modal */}
      <Modal
        open={isPrefModalOpen}
        onCancel={handlePrefModalClose}
        footer={null}
        closable={false}
        centered
        width="92%"
        style={{ maxWidth: 500 }}
        className="ob-city-modal"
        destroyOnHidden
      >
        <div className="ob-pref-modal-header">
          <div>
            <h3 className="ob-city-modal-title">Add preferred job cities</h3>
            <p className="ob-pref-modal-sub">
              Select upto {MAX_PREFERRED_CITIES} cities other than your current city
            </p>
          </div>
          <button
            type="button"
            onClick={handlePrefModalClose}
            className="ob-city-modal-close"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <div className="ob-pref-modal-body">
          <div className="ob-search-wrap" style={{ marginTop: 0 }}>
            <span className="ob-search-icon">
              <MapPin size={18} />
            </span>
            <input
              ref={prefSearchInputRef}
              type="text"
              value={prefSearchQuery}
              onChange={(e) => setPrefSearchQuery(e.target.value)}
              placeholder="Search for a city"
              className="ob-search-input"
              autoComplete="off"
            />
            {prefSearchQuery && (
              <button
                type="button"
                onClick={() => {
                  setPrefSearchQuery('');
                  prefSearchInputRef.current?.focus();
                }}
                className="ob-search-clear"
                aria-label="Clear city search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {draftPreferredCities.length > 0 && (
            <div className="ob-pref-chips">
              {draftPreferredCities.map((cityLabel) => (
                <span key={cityLabel} className="ob-pref-chip">
                  <span>{cityLabel}</span>
                  <button
                    type="button"
                    onClick={() => toggleDraftCity(cityLabel)}
                    className="ob-pref-chip-remove"
                    aria-label={`Remove ${cityLabel}`}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="ob-pref-list-scroll">
            {prefSearchQuery.trim() ? (
              searchedPrefCities.length > 0 ? (
                searchedPrefCities.map(renderPrefCityRow)
              ) : (
                <p className="ob-city-empty-status" style={{ padding: '24px 16px' }}>
                  No cities found for &ldquo;{prefSearchQuery.trim()}&rdquo;
                </p>
              )
            ) : (
              <>
                <div className="ob-pref-section-title">Suggested cities</div>
                {suggestedPrefCities.map(renderPrefCityRow)}

                <div className="ob-pref-section-title">All live cities</div>
                {allLivePrefCities.map(renderPrefCityRow)}
              </>
            )}
          </div>
        </div>

        <div className="ob-pref-modal-footer">
          <button
            type="button"
            onClick={handlePrefModalDone}
            disabled={draftPreferredCities.length === 0}
            className="ob-btn-primary ob-btn-full"
          >
            Done
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default LocationDetailsStep;
