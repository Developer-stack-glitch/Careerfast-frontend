"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { SearchOutlined, CloseCircleFilled, HistoryOutlined } from "@ant-design/icons";
import {
  Check as LucideCheck,
  X as LucideX,
  MapPin,
  Briefcase,
  GraduationCap,
  Search,
  BookOpen
} from "lucide-react";
import { IoChevronDownOutline } from "react-icons/io5";
import { getSearchSuggestions, searchLocationsAPI } from "@/ApiService/action";
import {
  saveRecentSearch,
  getRecentSearches,
  removeRecentSearch,
  updateRecentSearchCount,
  fetchLiveCountForSearch,
  RECENT_SEARCHES_EVENT
} from "@/utils/recentSearches";
import "./SearchWorkflow.css";

// Popular search suggestions for fast 0ms in-memory fallback
const POPULAR_SEARCH_KEYWORDS = [
  "Software Development", "Frontend Development", "Backend Development",
  "Full Stack Development", "Data Science", "Machine Learning", "DevOps",
  "UI/UX Design", "Product Management", "Digital Marketing", "Content Writing",
  "Graphic Design", "Human Resources", "Business Development", "Finance",
  "Sales", "Operations", "Cyber Security", "Cloud Computing", "AI Engineer"
];

// Locations from workflow
const POPULAR_LOCATIONS = [
  "Bengaluru", "Chennai", "Hyderabad", "Pune", "Delhi", "Mumbai", "Ahmedabad"
];

// Comprehensive fallback locations list for 0ms suggestions
const ALL_LOCATIONS_LIST = [
  "Bengaluru", "Bangalore", "Chennai", "Hyderabad", "Mumbai", "Delhi", "Noida", "Gurgaon", "Pune", "Kolkata",
  "Ahmedabad", "Coimbatore", "Kochi", "Jaipur", "Indore", "Chandigarh", "Visakhapatnam",
  "Nagpur", "Surat", "Lucknow", "Bhubaneswar", "Trivandrum", "Vadodara", "Bhopal", "Patna",
  "Madurai", "Trichy", "Salem", "Vijayawada", "Mysore", "Nashik", "Remote", "Work from Home"
];

// Categories from workflow
// const POPULAR_CATEGORIES = [
//   { label: "Big brands", type: "query", value: "Big brands" },
//   { label: "Work from home", type: "workMode", value: "Work From Home" },
//   { label: "Part-time", type: "query", value: "Part-time" },
//   { label: "MBA", type: "category", value: "MBA" },
//   { label: "Engineering", type: "category", value: "Engineering" },
//   { label: "Media", type: "category", value: "Media" },
//   { label: "Design", type: "category", value: "Design" },
//   { label: "Data Science", type: "category", value: "Data Science" }
// ];

// Workflow type options with dedicated icons
const TYPE_OPTIONS = [
  { label: "Jobs", id: "jobs", icon: Briefcase },
  { label: "Internships", id: "internships", icon: GraduationCap },
  { label: "Short term courses", id: "courses", icon: BookOpen }
];

// Experience options for Jobs
const JOB_EXPERIENCE_OPTIONS = [
  { value: "0", label: "Fresher (less than 1 year)", shortLabel: "Fresher" },
  { value: "1", label: "1 year", shortLabel: "1 year" },
  { value: "2", label: "2 years", shortLabel: "2 years" },
  { value: "3", label: "3 years", shortLabel: "3 years" },
  { value: "4", label: "4 years", shortLabel: "4 years" },
  { value: "5", label: "5 years", shortLabel: "5 years" },
  { value: "6", label: "6 years", shortLabel: "6 years" },
  { value: "7", label: "7 years", shortLabel: "7 years" },
  { value: "8", label: "8 years", shortLabel: "8 years" },
  { value: "9", label: "9 years", shortLabel: "9 years" },
  { value: "10", label: "10 years", shortLabel: "10 years" },
  { value: "10+", label: "10+ years", shortLabel: "10+ years" }
];

export default function SearchWorkflow({
  mode = "hero", // "modal" | "hero" | "inline"
  onClose = null,
  navigate = null,
  initialType = "Jobs",
  initialQuery = "",
  initialLocation = "",
  initialExperience = "",
  showRecent = true
}) {
  const parseInitialTerms = (raw) => {
    if (Array.isArray(raw)) {
      return raw.map((t) => String(t).trim()).filter(Boolean);
    }
    if (typeof raw === "string" && raw.trim()) {
      return raw.split(",").map((t) => t.trim()).filter(Boolean);
    }
    return [];
  };

  const [selectedType, setSelectedType] = useState(initialType);
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const [selectedQueries, setSelectedQueries] = useState(() => parseInitialTerms(initialQuery));
  const [searchTerm, setSearchTerm] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState({ roles: [], skills: [], companies: [] });
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recentSearches, setRecentSearches] = useState([]);

  // Experience (Jobs)
  const [selectedExperience, setSelectedExperience] = useState(() =>
    initialExperience !== null && initialExperience !== undefined ? String(initialExperience) : ""
  );
  const [showExpDropdown, setShowExpDropdown] = useState(false);

  // Location filter state (multi-select, shown for Jobs & Internships)
  const [selectedLocations, setSelectedLocations] = useState(() => parseInitialTerms(initialLocation));
  const [locationTerm, setLocationTerm] = useState("");
  const [showLocSuggestions, setShowLocSuggestions] = useState(false);
  const [locSuggestions, setLocSuggestions] = useState([]);
  const [activeLocIndex, setActiveLocIndex] = useState(-1);

  const barRef = useRef(null);
  const typeMenuRef = useRef(null);
  const expWrapRef = useRef(null);
  const inputRef = useRef(null);
  const keywordsAreaRef = useRef(null);
  const latestQueryRef = useRef("");
  const locWrapRef = useRef(null);
  const locInputRef = useRef(null);
  const locAreaRef = useRef(null);
  const latestLocQueryRef = useRef("");

  const isCourses = selectedType === "Short term courses";
  const isInternship = selectedType === "Internships";

  // Helper to get contextual placeholder based on selected mode
  const getPlaceholderText = () => {
    if (selectedQueries.length > 0) {
      return "Add more...";
    }
    if (isCourses) {
      return "Search courses, technologies, or skills (e.g. Full Stack, AI, Marketing)...";
    }
    if (isInternship) {
      return "Enter skills / roles / companies";
    }
    return "Enter skills / designations / companies";
  };

  // Get active type object
  const activeTypeObj = TYPE_OPTIONS.find((t) => t.label === selectedType) || TYPE_OPTIONS[0];
  const CurrentTypeIcon = activeTypeObj.icon || Briefcase;

  const normalizeSearchTargetUrl = (url) => {
    if (!url || typeof url !== "string") return "/jobs";
    if (url.startsWith("/job-filter")) {
      return `/jobs${url.slice("/job-filter".length)}`;
    }
    if (url.startsWith("/internship-filter")) {
      const rest = url.slice("/internship-filter".length);
      if (!rest) return "/jobs?job_nature=Internship";
      return rest.includes("job_nature=") ? `/jobs${rest}` : `/jobs${rest}${rest.includes("?") ? "&" : "?"}job_nature=Internship`;
    }
    return url;
  };

  // Default fallback navigation if not passed
  const doNavigate = (rawUrl) => {
    const url = normalizeSearchTargetUrl(rawUrl);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("cf:search-navigate", { detail: { url } }));
    }
    if (typeof navigate === "function") {
      navigate(url);
    } else if (typeof window !== "undefined") {
      window.location.href = url;
    }
    if (onClose) {
      onClose();
    }
  };

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (typeMenuRef.current && !typeMenuRef.current.contains(e.target) && !e.target.closest(".search-flow-type-btn")) {
        setShowTypeDropdown(false);
      }
      if (expWrapRef.current && !expWrapRef.current.contains(e.target)) {
        setShowExpDropdown(false);
      }
      if (barRef.current && !barRef.current.contains(e.target)) {
        setShowSuggestions(false);
        setShowLocSuggestions(false);
        setShowExpDropdown(false);
      }
      if (locWrapRef.current && !locWrapRef.current.contains(e.target)) {
        setShowLocSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle Esc key to close modal or dropdowns
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (showTypeDropdown) {
          setShowTypeDropdown(false);
        } else if (showExpDropdown) {
          setShowExpDropdown(false);
        } else if (showSuggestions) {
          setShowSuggestions(false);
        } else if (showLocSuggestions) {
          setShowLocSuggestions(false);
        } else if (onClose) {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showTypeDropdown, showExpDropdown, showSuggestions, showLocSuggestions, onClose]);

  // Load and sync recent searches from localStorage
  useEffect(() => {
    if (!showRecent) return;
    const stored = getRecentSearches();
    setRecentSearches(stored);

    // Fetch dynamic counts for searches without counts
    stored.forEach((item) => {
      if (item.count === null || item.count === undefined) {
        fetchLiveCountForSearch(item).then((liveCount) => {
          if (typeof liveCount === "number") {
            updateRecentSearchCount(item.id, liveCount);
          }
        }).catch(() => { });
      }
    });

    const handleUpdate = (e) => {
      setRecentSearches(e?.detail || getRecentSearches());
    };
    window.addEventListener(RECENT_SEARCHES_EVENT, handleUpdate);
    return () => window.removeEventListener(RECENT_SEARCHES_EVENT, handleUpdate);
  }, [showRecent]);

  useEffect(() => {
    if (mode === "inline") {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [mode]);

  useEffect(() => {
    if (keywordsAreaRef.current) {
      keywordsAreaRef.current.scrollLeft = keywordsAreaRef.current.scrollWidth;
    }
  }, [selectedQueries]);

  useEffect(() => {
    if (locAreaRef.current) {
      locAreaRef.current.scrollLeft = locAreaRef.current.scrollWidth;
    }
  }, [selectedLocations]);

  // Instant in-memory suggestions + API enrichment
  const instantMatches = useMemo(() => {
    if (!searchTerm || !searchTerm.trim()) return [];
    const q = searchTerm.trim().toLowerCase();
    return POPULAR_SEARCH_KEYWORDS.filter(k => k.toLowerCase().includes(q)).slice(0, 8);
  }, [searchTerm]);

  const currentSuggestionList = useMemo(() => {
    if (!searchTerm || !searchTerm.trim()) return [];
    const apiList = [
      ...(suggestions.roles || []),
      ...(suggestions.skills || []),
      ...(suggestions.companies || [])
    ];
    if (apiList.length > 0 && latestQueryRef.current === searchTerm.toLowerCase().trim()) {
      return apiList.slice(0, 8);
    }
    return instantMatches.map(label => ({ label }));
  }, [searchTerm, suggestions, instantMatches]);

  useEffect(() => {
    if (!searchTerm || !searchTerm.trim()) {
      setSuggestions({ roles: [], skills: [], companies: [] });
      return;
    }
    const cleanQ = searchTerm.trim().toLowerCase();
    latestQueryRef.current = cleanQ;

    const timer = setTimeout(async () => {
      try {
        const res = await getSearchSuggestions({ q: cleanQ, type: "all" });
        if (latestQueryRef.current === cleanQ && res?.data?.data) {
          setSuggestions(res.data.data);
        }
      } catch (err) {
        // Keep fallback
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Instant in-memory location suggestions + API enrichment (Indian locations only)
  const instantLocationMatches = useMemo(() => {
    if (!locationTerm || !locationTerm.trim()) {
      return POPULAR_LOCATIONS;
    }
    const cleanLoc = locationTerm.trim().toLowerCase();
    return ALL_LOCATIONS_LIST.filter(l => l.toLowerCase().includes(cleanLoc)).slice(0, 8);
  }, [locationTerm]);

  const currentLocationList = useMemo(() => {
    const cleanLoc = locationTerm.toLowerCase().trim();
    if (!cleanLoc) {
      return instantLocationMatches.map(label => ({ label }));
    }
    const combined = [];
    const seen = new Set();
    const addLabel = (label) => {
      const clean = String(label || "").trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        combined.push({ label: clean });
      }
    };
    instantLocationMatches.forEach(addLabel);
    if (locSuggestions.length > 0 && latestLocQueryRef.current === cleanLoc) {
      locSuggestions.forEach(item => addLabel(typeof item === "string" ? item : item.label));
    }
    return combined.slice(0, 8);
  }, [locationTerm, locSuggestions, instantLocationMatches]);

  useEffect(() => {
    if (!locationTerm || !locationTerm.trim()) {
      setLocSuggestions([]);
      return;
    }
    const cleanLoc = locationTerm.trim().toLowerCase();
    latestLocQueryRef.current = cleanLoc;

    const timer = setTimeout(async () => {
      try {
        const res = await searchLocationsAPI(cleanLoc);
        if (latestLocQueryRef.current === cleanLoc && Array.isArray(res)) {
          const seen = new Set();
          const formatted = res
            .filter(item => {
              if (!item) return false;
              if (typeof item === "string") return true;
              if (item.type === "custom") return false;
              if (item.country && item.country.trim().toLowerCase() !== "india") return false;
              return true;
            })
            .map(item => (typeof item === "string" ? { label: item } : { label: item.name || item.city || item.display_name || "" }))
            .filter(item => {
              const label = (item.label || "").trim();
              if (!label || !label.toLowerCase().includes(cleanLoc)) return false;
              const key = label.toLowerCase();
              if (seen.has(key)) return false;
              seen.add(key);
              return true;
            });
          setLocSuggestions(formatted);
        }
      } catch (err) {
        // Keep fallback
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [locationTerm]);

  const mergeUniqueTerms = (existing, incoming) => {
    const next = [...existing];
    incoming.forEach((raw) => {
      const trimmed = String(raw || "").trim();
      if (!trimmed) return;
      if (!next.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
        next.push(trimmed);
      }
    });
    return next;
  };

  const toggleSelectedQuery = (label) => {
    const clean = String(label || "").trim();
    if (!clean) return;
    setSelectedQueries((prev) => {
      const exists = prev.some((item) => item.toLowerCase() === clean.toLowerCase());
      if (exists) {
        return prev.filter((item) => item.toLowerCase() !== clean.toLowerCase());
      }
      return [...prev, clean];
    });
    setSearchTerm("");
    setShowSuggestions(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const toggleSelectedLocation = (label) => {
    const clean = String(label || "").trim();
    if (!clean) return;
    setSelectedLocations((prev) => {
      const exists = prev.some((item) => item.toLowerCase() === clean.toLowerCase());
      if (exists) {
        return prev.filter((item) => item.toLowerCase() !== clean.toLowerCase());
      }
      return [...prev, clean];
    });
    setLocationTerm("");
    setShowLocSuggestions(false);
    setActiveLocIndex(-1);
    locInputRef.current?.focus();
  };

  const handleQueryInputChange = (e) => {
    const val = e.target.value;
    if (val.includes(",")) {
      const parts = val.split(",");
      const trailing = parts.pop() || "";
      setSelectedQueries((prev) => mergeUniqueTerms(prev, parts));
      setSearchTerm(trailing.trimStart());
      setShowSuggestions(Boolean(trailing.trim()));
    } else {
      setSearchTerm(val);
      setShowSuggestions(Boolean(val.trim()));
    }
    setActiveIndex(-1);
  };

  const handleLocationInputChange = (e) => {
    const val = e.target.value;
    if (val.includes(",")) {
      const parts = val.split(",");
      const trailing = parts.pop() || "";
      setSelectedLocations((prev) => mergeUniqueTerms(prev, parts));
      setLocationTerm(trailing.trimStart());
      setShowLocSuggestions(Boolean(trailing.trim()));
    } else {
      setLocationTerm(val);
      setShowLocSuggestions(Boolean(val.trim()));
    }
    setActiveLocIndex(-1);
  };

  // Execute Search based on selectedType and params
  const executeSearch = (params = {}) => {
    let queryList = [];
    if (params.query !== undefined) {
      if (Array.isArray(params.query)) {
        queryList = mergeUniqueTerms([], params.query);
      } else if (String(params.query).trim()) {
        queryList = [String(params.query).trim()];
      }
    } else {
      const pendingQueries = (searchTerm || "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      queryList = mergeUniqueTerms(selectedQueries, pendingQueries);
    }

    let locationList = [];
    if (params.location !== undefined) {
      if (Array.isArray(params.location)) {
        locationList = mergeUniqueTerms([], params.location);
      } else {
        locationList = mergeUniqueTerms(
          [],
          String(params.location || "").split(",")
        );
      }
    } else {
      const pendingLocs = (locationTerm || "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      locationList = mergeUniqueTerms(selectedLocations, pendingLocs);
    }

    const queryDisplay = queryList.join(", ");
    const locationDisplay = locationList.join(", ");
    const category = params.category || "";
    const workMode = params.workMode || "";

    const queryParts = [];

    // Type 1: Short term courses (search field only)
    if (selectedType === "Short term courses") {
      queryList.forEach((q) => queryParts.push(`q=${encodeURIComponent(q)}`));
      if (category) queryParts.push(`c=${encodeURIComponent(category)}`);
      const url = `/courses${queryParts.length > 0 ? `?${queryParts.join("&")}` : ""}`;
      if (queryDisplay || category) {
        saveRecentSearch({
          skills: queryDisplay || category || "",
          skillsList: queryList.length > 0 ? queryList : (category ? [category] : []),
          searchType: "course",
          urlOverride: url
        });
      }
      doNavigate(url);
      return;
    }

    // Type 2: Internships (location only)
    // Type 3: Jobs (with experience in years + location)
    const isInternshipSearch = selectedType === "Internships";
    const activeExp = !isInternshipSearch
      ? (params.experience !== undefined ? params.experience : selectedExperience)
      : "";

    if (isInternshipSearch) {
      queryParts.push("job_nature=Internship");
    }

    queryList.forEach((q) => {
      queryParts.push(`q=${encodeURIComponent(q)}`);
    });
    if (activeExp !== "" && activeExp !== null && activeExp !== undefined) {
      queryParts.push(`experience=${encodeURIComponent(activeExp)}`);
    }
    locationList.forEach((loc) => {
      queryParts.push(`l=${encodeURIComponent(loc)}`);
    });
    if (category) {
      queryParts.push(`c=${encodeURIComponent(category)}`);
    }
    if (workMode) {
      queryParts.push(`t=${encodeURIComponent(workMode)}`);
    }

    const hasAnyFilter =
      queryList.length > 0 ||
      locationList.length > 0 ||
      Boolean(category) ||
      Boolean(workMode) ||
      (activeExp !== "" && activeExp !== null && activeExp !== undefined);

    if (!hasAnyFilter) {
      // If user submitted completely blank search: navigate to full list
      const emptyTarget = isInternshipSearch ? "/jobs?job_nature=Internship" : "/jobs";
      doNavigate(emptyTarget);
      return;
    }

    // Save recent search
    saveRecentSearch({
      skills: queryDisplay || category || "",
      skillsList: queryList.length > 0 ? queryList : (category ? [category] : []),
      location: locationDisplay,
      experience: activeExp,
      job_nature: isInternshipSearch ? "Internship" : ""
    });

    const targetUrl = `/jobs?${queryParts.join("&")}`;
    doNavigate(targetUrl);
  };

  const handleFormSubmit = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setShowSuggestions(false);
    setShowLocSuggestions(false);
    setShowExpDropdown(false);
    executeSearch();
  };

  const handleLocationClick = (loc) => {
    setSelectedLocations([loc]);
    setLocationTerm("");
    executeSearch({ location: [loc] });
  };

  const handleCategoryClick = (cat) => {
    if (cat.type === "workMode") {
      executeSearch({ workMode: cat.value });
    } else if (cat.type === "category") {
      executeSearch({ category: cat.value });
    } else {
      executeSearch({ query: cat.value });
    }
  };

  const handleRecentClick = (item) => {
    if (item.url) {
      doNavigate(normalizeSearchTargetUrl(item.url));
    } else {
      executeSearch({
        query: Array.isArray(item.skillsList) && item.skillsList.length > 0
          ? item.skillsList
          : (item.skills || item.label || ""),
        location: item.location || ""
      });
    }
  };

  const handleRemoveRecentItem = (e, item) => {
    e.stopPropagation();
    const updated = removeRecentSearch(item.id || item.label);
    setRecentSearches(updated);
  };

  // Keyboard navigation for suggestions
  const handleInputKeyDown = (e) => {
    if (e.key === "Backspace" && !searchTerm && selectedQueries.length > 0) {
      e.preventDefault();
      setSelectedQueries((prev) => prev.slice(0, -1));
      return;
    }

    if (e.key === "Enter") {
      if (showSuggestions && activeIndex >= 0 && currentSuggestionList[activeIndex]) {
        e.preventDefault();
        const selected = currentSuggestionList[activeIndex];
        const label = typeof selected === "string" ? selected : (selected.label || selected.name || "");
        toggleSelectedQuery(label);
        return;
      }
      handleFormSubmit(e);
      return;
    }

    if (e.key === "ArrowDown") {
      if (!showSuggestions) {
        if (searchTerm.trim()) setShowSuggestions(true);
        return;
      }
      e.preventDefault();
      setActiveIndex(prev => (prev < currentSuggestionList.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(prev => (prev > 0 ? prev - 1 : currentSuggestionList.length - 1));
    }
  };

  // Keyboard navigation for mobile location suggestions
  const handleLocInputKeyDown = (e) => {
    if (e.key === "Backspace" && !locationTerm && selectedLocations.length > 0) {
      e.preventDefault();
      setSelectedLocations((prev) => prev.slice(0, -1));
      return;
    }

    if (e.key === "Enter") {
      if (showLocSuggestions && activeLocIndex >= 0 && currentLocationList[activeLocIndex]) {
        e.preventDefault();
        const selected = currentLocationList[activeLocIndex];
        const label = typeof selected === "string" ? selected : (selected.label || selected.name || "");
        toggleSelectedLocation(label);
        return;
      }
      handleFormSubmit(e);
      return;
    }

    if (e.key === "ArrowDown") {
      if (!showLocSuggestions) {
        setShowLocSuggestions(true);
        return;
      }
      e.preventDefault();
      setActiveLocIndex(prev => (prev < currentLocationList.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveLocIndex(prev => (prev > 0 ? prev - 1 : currentLocationList.length - 1));
    }
  };

  const highlightMatch = (text, query) => {
    if (!query || !text) return text;
    const cleanQ = query.trim();
    if (!cleanQ) return text;
    const idx = text.toLowerCase().indexOf(cleanQ.toLowerCase());
    if (idx === -1) return text;
    const before = text.substring(0, idx);
    const match = text.substring(idx, idx + cleanQ.length);
    const after = text.substring(idx + cleanQ.length);
    return (
      <>
        {before}
        <strong>{match}</strong>
        {after}
      </>
    );
  };

  return (
    <div className={`search-flow-wrapper mode-${mode}`}>
      {/* Modal Close Button (Image 1 style) */}
      {/* {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="search-flow-close-btn"
          title="Close (Esc)"
        >
          <LucideX size={20} />
        </button>
      )} */}

      {/* Main Search Bar (Pill Shape with Dropdown + Input + Search Btn) */}
      <div className={mode === "inline" ? "search-flow-inline-row" : ""}>
      <form onSubmit={handleFormSubmit} className={mode === "inline" ? "m-0 search-flow-inline-form" : "m-0"} ref={barRef}>
        <div className={`search-flow-bar ${(selectedQueries.length > 0 || selectedLocations.length > 0) ? "has-chips" : ""}`}>

          {/* 1. Type Selector Dropdown: Internships / Jobs / Courses */}
          <div className="search-flow-type-container">
            <button
              type="button"
              className="search-flow-type-btn"
              onClick={() => setShowTypeDropdown(prev => !prev)}
              aria-expanded={showTypeDropdown}
            >
              <CurrentTypeIcon size={15} className="search-flow-type-icon" />
              <span>{selectedType}</span>
              <IoChevronDownOutline
                size={13}
                className={`search-flow-type-arrow ${showTypeDropdown ? "open" : ""}`}
              />
            </button>

            {/* Dropdown Menu matching Image 1 with checkmark */}
            {showTypeDropdown && (
              <div className="search-flow-type-menu" ref={typeMenuRef}>
                {TYPE_OPTIONS.map((opt) => {
                  const isSelected = selectedType === opt.label;
                  const IconComp = opt.icon;
                  return (
                    <div
                      key={opt.id}
                      className={`search-flow-type-item ${isSelected ? "selected" : ""}`}
                      onClick={() => {
                        setSelectedType(opt.label);
                        setShowTypeDropdown(false);
                        setShowExpDropdown(false);
                        setShowSuggestions(false);
                        setShowLocSuggestions(false);
                        inputRef.current?.focus();
                      }}
                    >
                      <div className="search-flow-type-item-left">
                        <IconComp size={15} className="search-flow-type-item-icon" />
                        <span>{opt.label}</span>
                      </div>
                      {isSelected && (
                        <LucideCheck size={16} className="search-flow-type-check" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Vertical Divider */}
          <div className="search-flow-divider" />

          {/* 2. Search Input (Multi-select) */}
          <div
            className={`search-flow-input-wrap search-flow-keywords-wrap ${showSuggestions ? "dropdown-open" : ""}`}
            onClick={() => inputRef.current?.focus()}
          >
            <SearchOutlined className="search-flow-icon" />
            <div className="search-flow-multi-area" ref={keywordsAreaRef}>
              {selectedQueries.map((tag, idx) => (
                <span key={`qtag-${idx}-${tag}`} className="search-flow-selected-chip">
                  <span className="search-flow-selected-chip-text">{tag}</span>
                  <button
                    type="button"
                    className="search-flow-selected-chip-remove"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedQueries((prev) => prev.filter((_, i) => i !== idx));
                      inputRef.current?.focus();
                    }}
                    aria-label={`Remove ${tag}`}
                    title={`Remove ${tag}`}
                  >
                    <LucideX size={12} />
                  </button>
                </span>
              ))}
              <input
                ref={inputRef}
                type="text"
                value={searchTerm}
                onChange={handleQueryInputChange}
                onFocus={() => {
                  if (searchTerm.trim()) setShowSuggestions(true);
                  setShowExpDropdown(false);
                  setShowLocSuggestions(false);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder={getPlaceholderText()}
                className={`search-flow-input ${selectedQueries.length > 0 ? "has-chips" : ""}`}
                autoComplete="off"
              />
            </div>
            {(selectedQueries.length > 0 || searchTerm) && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedQueries([]);
                  setSearchTerm("");
                  setShowSuggestions(false);
                  inputRef.current?.focus();
                }}
                className="search-flow-clear-btn"
                title="Clear"
              >
                <CloseCircleFilled />
              </button>
            )}

            {/* Auto-suggestions Popover */}
            {showSuggestions && currentSuggestionList.length > 0 && (
              <div className="search-flow-suggestions">
                {currentSuggestionList.map((item, idx) => {
                  const isHighlighted = activeIndex === idx;
                  const label = typeof item === "string" ? item : (item.label || item.name || "");
                  const badge = item.type || (item.role ? "Role" : item.skill ? "Skill" : item.company ? "Company" : "");
                  const isAlreadySelected = selectedQueries.some(
                    (q) => q.toLowerCase() === label.toLowerCase()
                  );
                  return (
                    <div
                      key={`sug-${idx}`}
                      className={`search-flow-suggestion-item ${isHighlighted ? "active" : ""} ${isAlreadySelected ? "selected" : ""}`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleSelectedQuery(label);
                      }}
                      onMouseEnter={() => setActiveIndex(idx)}
                    >
                      <div className="search-flow-suggestion-left">
                        <Search size={13} className="search-flow-suggestion-icon" />
                        <span className="search-flow-suggestion-text">
                          {highlightMatch(label, searchTerm)}
                        </span>
                      </div>
                      <div className="search-flow-suggestion-right">
                        {isAlreadySelected && (
                          <LucideCheck size={14} className="search-flow-suggestion-check" />
                        )}
                        {badge && (
                          <span className="search-flow-suggestion-badge">{badge}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2a & 2b: Experience (Jobs only) + Location (Jobs & Internships); hidden for Courses */}
          {!isCourses && (
            <>
              {!isInternship && (
                <>
                  <div className="search-flow-divider" />

                  {/* Experience (Jobs) */}
                  <div
                    className={`search-flow-select-wrap ${showExpDropdown ? "dropdown-open" : ""}`}
                    ref={expWrapRef}
                  >
                    <button
                      type="button"
                      className="search-flow-select-btn"
                      onClick={() => {
                        setShowExpDropdown((prev) => !prev);
                        setShowSuggestions(false);
                        setShowLocSuggestions(false);
                        setShowTypeDropdown(false);
                      }}
                      aria-expanded={showExpDropdown}
                    >
                      {(() => {
                        const matchedExp = JOB_EXPERIENCE_OPTIONS.find((o) => o.value === selectedExperience);
                        return (
                          <span className="search-flow-select-left">
                            {mode === "inline" && (
                              <Briefcase size={15} className="search-flow-exp-icon" />
                            )}
                            <span className={`search-flow-select-text ${!matchedExp ? "is-placeholder" : ""}`}>
                              {matchedExp ? matchedExp.shortLabel : "Select experience"}
                            </span>
                          </span>
                        );
                      })()}
                      <span className="search-flow-select-actions">
                        {Boolean(selectedExperience) && (
                          <span
                            role="button"
                            tabIndex={-1}
                            className="search-flow-select-clear"
                            title="Clear"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedExperience("");
                            }}
                          >
                            <LucideX size={13} />
                          </span>
                        )}
                        <IoChevronDownOutline
                          size={14}
                          className={`search-flow-select-arrow ${showExpDropdown ? "open" : ""}`}
                        />
                      </span>
                    </button>

                    {showExpDropdown && (
                      <div className="search-flow-select-menu">
                        {JOB_EXPERIENCE_OPTIONS.map((opt) => {
                          const isSelected = selectedExperience === opt.value;
                          return (
                            <div
                              key={opt.value}
                              className={`search-flow-select-item ${isSelected ? "selected" : ""}`}
                              onClick={() => {
                                setSelectedExperience(opt.value);
                                setShowExpDropdown(false);
                              }}
                            >
                              <span>{opt.label}</span>
                              {isSelected && (
                                <LucideCheck size={14} className="search-flow-type-check" />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}

              <div className="search-flow-divider" />

              {/* Location Search Filter (Jobs & Internships - Desktop & Mobile) */}
              <div
                className={`search-flow-input-wrap search-flow-location-wrap ${showLocSuggestions ? "dropdown-open" : ""}`}
                ref={locWrapRef}
                onClick={() => locInputRef.current?.focus()}
              >
                <MapPin size={16} className="search-flow-icon search-flow-loc-icon" />
                <div className="search-flow-multi-area" ref={locAreaRef}>
                  {selectedLocations.map((loc, idx) => (
                    <span key={`ltag-${idx}-${loc}`} className="search-flow-selected-chip">
                      <span className="search-flow-selected-chip-text">{loc}</span>
                      <button
                        type="button"
                        className="search-flow-selected-chip-remove"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLocations((prev) => prev.filter((_, i) => i !== idx));
                          locInputRef.current?.focus();
                        }}
                        aria-label={`Remove ${loc}`}
                        title={`Remove ${loc}`}
                      >
                        <LucideX size={12} />
                      </button>
                    </span>
                  ))}
                  <input
                    ref={locInputRef}
                    type="text"
                    value={locationTerm}
                    onChange={handleLocationInputChange}
                    onFocus={() => {
                      setShowLocSuggestions(true);
                      setShowSuggestions(false);
                      setShowExpDropdown(false);
                    }}
                    onKeyDown={handleLocInputKeyDown}
                    placeholder={selectedLocations.length > 0 ? "Add city..." : "Enter location"}
                    className={`search-flow-input ${selectedLocations.length > 0 ? "has-chips" : ""}`}
                    autoComplete="off"
                  />
                </div>
                {(selectedLocations.length > 0 || locationTerm) && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedLocations([]);
                      setLocationTerm("");
                      setShowLocSuggestions(false);
                      locInputRef.current?.focus();
                    }}
                    className="search-flow-clear-btn"
                    title="Clear location"
                  >
                    <CloseCircleFilled />
                  </button>
                )}

                {/* Location Auto-suggestions Popover */}
                {showLocSuggestions && currentLocationList.length > 0 && (
                  <div className="search-flow-suggestions search-flow-loc-suggestions">
                    {currentLocationList.map((item, idx) => {
                      const isHighlighted = activeLocIndex === idx;
                      const label = typeof item === "string" ? item : (item.label || item.name || "");
                      const isAlreadySelected = selectedLocations.some(
                        (l) => l.toLowerCase() === label.toLowerCase()
                      );
                      return (
                        <div
                          key={`loc-sug-${idx}`}
                          className={`search-flow-suggestion-item ${isHighlighted ? "active" : ""} ${isAlreadySelected ? "selected" : ""}`}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            toggleSelectedLocation(label);
                          }}
                          onMouseEnter={() => setActiveLocIndex(idx)}
                        >
                          <div className="search-flow-suggestion-left">
                            <MapPin size={13} className="search-flow-suggestion-icon loc-accent" />
                            <span className="search-flow-suggestion-text">
                              {highlightMatch(label, locationTerm)}
                            </span>
                          </div>
                          {isAlreadySelected && (
                            <div className="search-flow-suggestion-right">
                              <LucideCheck size={14} className="search-flow-suggestion-check" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {/* 3. Search Button (CareerFast Theme) */}
          <button type="submit" className="search-flow-submit-btn">
            <Search size={15} strokeWidth={2.4} />
            <span>Search</span>
          </button>
        </div>
      </form>
      {mode === "inline" && onClose && (
        <button
          type="button"
          onClick={onClose}
          className="search-flow-inline-close-btn"
          aria-label="Close search bar"
          title="Close (Esc)"
        >
          <LucideX size={16} />
        </button>
      )}
      </div>

      {/* Workflow Pills Section: Popular Locations + Popular Categories (hidden in compact header inline mode) */}
      {mode !== "inline" && (
      <div className="search-flow-content">

        {/* Row 1: Popular Locations (Hidden when Short term courses is selected) */}
        {!isCourses && (
          <div className="search-flow-group search-flow-locations-group">
            <div className="search-flow-group-badge">
              <MapPin size={13} className="search-flow-group-icon loc-accent" />
              <span>Popular Cities</span>
            </div>
            <div className="search-flow-pills-row">
              {POPULAR_LOCATIONS.map((loc, idx) => (
                <button
                  type="button"
                  key={`loc-${idx}`}
                  className="search-flow-pill search-flow-pill-location"
                  onClick={() => handleLocationClick(loc)}
                  title={`Explore ${isInternship ? "internships" : "jobs"} in ${loc}`}
                >
                  <span>{loc}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Row 3: Recent Searches */}
        {showRecent && recentSearches.length > 0 && (
          <div className="search-flow-group search-flow-recent-group">
            <div className="search-flow-group-badge">
              <HistoryOutlined style={{ color: "#7f5af0", fontSize: 13 }} />
              <span>Recent Searches</span>
            </div>
            <div className="search-flow-pills-row">
              {recentSearches.slice(0, 4).map((search, idx) => (
                <div
                  key={search.id || `rec-${idx}`}
                  className="search-flow-pill search-flow-pill-recent"
                  onClick={() => handleRecentClick(search)}
                  title="Click to search again"
                >
                  <HistoryOutlined style={{ color: "#8292b4", fontSize: 12 }} />
                  <span>{search.label}</span>
                  {typeof search.count === "number" && search.count > 0 && (
                    <span className="search-flow-chip-count">{search.count}</span>
                  )}
                  {search.isNew && (
                    <span className="search-flow-chip-new">NEW</span>
                  )}
                  <span
                    className="search-flow-chip-remove"
                    title="Remove"
                    onClick={(e) => handleRemoveRecentItem(e, search)}
                  >
                    &times;
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
      )}
    </div>
  );
}
