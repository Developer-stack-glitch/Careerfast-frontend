'use client';
// src/pages/JobFilter.jsx
import React, { useEffect, useMemo, useState, useCallback } from "react";

import {
  Row,
  Col,
  Card,
  Space,
  Button,
  Radio,
  Checkbox,
  Skeleton,
  Drawer,
  Empty,
  Dropdown,
  Popover,
} from "antd";
import { getImageUrl } from "../utils/getImageUrl";
import { saveRecentSearch } from "../utils/recentSearches";
import {
  ThunderboltFilled,
  WalletOutlined,
  FileTextOutlined,
  SyncOutlined,
  LeftOutlined,
  FilterOutlined,
  RightOutlined,
  CodeOutlined,
  DesktopOutlined,
  DatabaseOutlined,
  RocketOutlined,
  MobileOutlined,
  CloudServerOutlined,
  BarChartOutlined,
  FormatPainterOutlined,
  GlobalOutlined,
  BulbOutlined,
  DownOutlined,
  CheckOutlined,
} from "@ant-design/icons";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation, useNavigate, useParams } from "@/routing-shim";

import Header from "../Header/Header";
import Footer from "../Footer/Footer";
import { CommonToaster } from "../Common/CommonToaster";

import { getAllCourses, getJobCategoryData, getJobPosts, getSalaryRanges, getUniqueCompanies, saveJobPost, getSavedJobs, removeSavedJobs, getLocationCounts, googleLogin } from "../ApiService/action";
import LoginDrawer from "../Components/AuthDrawer/LoginDrawer";
import CriticalProfileAlert from "../Components/CriticalProfileAlert/CriticalProfileAlert";
import { GoogleLogin } from "@react-oauth/google";
import { useDispatch } from "react-redux";
import { storeLoginStatus } from "../Redux/Slice";

import { FaMapMarkerAlt } from "react-icons/fa";
import { CgWorkAlt } from "react-icons/cg";
import { BsBookmark, BsBookmarkFill } from "react-icons/bs";
import { isInternshipOpportunity, getJobDetailsUrl, getJobSlug, formatExperienceDisplay } from "../utils/slug";

import "../css/JobFilter.css";
import "../css/naukri-ui-styles.css";
import { Search, SearchX, CheckCircle2, Sparkles, GraduationCap, ArrowRight, ChevronRight, Briefcase, Laptop, UserCheck, FileCheck2, ShieldCheck } from "lucide-react";
import JobsRefreshHighlightCard from "./JobsRefreshHighlightCard";

// Default curated courses for high-converting job & internship skill recommendations
const DEFAULT_SIDEBAR_COURSES = [
  {
    id: "c-1",
    slug: "full-stack-web-development",
    title: "Full Stack Web Development",
    category: "Development",
    duration: "8 Weeks",
    rating: "4.9",
    tag: "High Hiring",
    image: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=400&auto=format&fit=crop&q=60"
  },
  {
    id: "c-2",
    slug: "data-science-machine-learning",
    title: "Data Science & AI / ML",
    category: "Data & AI",
    duration: "10 Weeks",
    rating: "4.9",
    tag: "Trending",
    image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&auto=format&fit=crop&q=60"
  },
  {
    id: "c-3",
    slug: "ui-ux-design-professional",
    title: "UI/UX Product Design",
    category: "Design",
    duration: "8 Weeks",
    rating: "4.8",
    tag: "Fast Track",
    image: "https://images.unsplash.com/photo-1581291518655-9523c932deb2?w=400&auto=format&fit=crop&q=60"
  },
  {
    id: "c-4",
    slug: "digital-marketing-masterclass",
    title: "Digital Marketing & Growth",
    category: "Marketing",
    duration: "6 Weeks",
    rating: "4.8",
    tag: "Popular",
    image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&auto=format&fit=crop&q=60"
  }
];

const getCourseStats = (slug) => {
  const statsMap = {
    'full-stack-web-development': { duration: '8 Weeks', rating: '4.9', learners: '1,28,094' },
    'data-science-machine-learning': { duration: '10 Weeks', rating: '4.9', learners: '94,520' },
    'digital-marketing-masterclass': { duration: '6 Weeks', rating: '4.8', learners: '78,410' },
    'ui-ux-design-professional': { duration: '8 Weeks', rating: '4.8', learners: '65,230' },
    'product-management-101': { duration: '8 Weeks', rating: '4.8', learners: '42,150' },
    'ai-for-business': { duration: '6 Weeks', rating: '4.9', learners: '53,890' },
    'blockchain-web3-development': { duration: '8 Weeks', rating: '4.7', learners: '29,430' },
    'human-resource-management': { duration: '6 Weeks', rating: '4.6', learners: '34,210' },
    'business-analytics': { duration: '8 Weeks', rating: '4.8', learners: '48,760' },
    'advanced-excel': { duration: '4 Weeks', rating: '4.7', learners: '1,54,320' },
  };
  return statsMap[slug] || { duration: '8 Weeks', rating: '4.8', learners: '15,000+' };
};

const generateSlug = (text = "") =>
  String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// Helper function to convert currency code to symbol
const getCurrencySymbol = (currencyCode) => {
  const currencyMap = {
    'INR': '₹',
    'USD': '$',
    'EUR': '€',
    'GBP': '£',
    'JPY': '¥',
    'AUD': 'A$',
    'CAD': 'C$',
  };
  return currencyMap[currencyCode] || currencyCode;
};

const POPULAR_CITIES = [
  { value: "Bangalore", label: "Bangalore" },
  { value: "Delhi", label: "Delhi" },
  { value: "NCR", label: "NCR" },
  { value: "Bengaluru", label: "Bengaluru" },
  { value: "Hyderabad", label: "Hyderabad" },
  { value: "Pune", label: "Pune" },
  { value: "Mumbai", label: "Mumbai" },
  { value: "Chennai", label: "Chennai" },
  { value: "Gurgaon", label: "Gurgaon" },
  { value: "Gurugram", label: "Gurugram" },
  { value: "Noida", label: "Noida" },
  { value: "Kolkata", label: "Kolkata" },
  { value: "Ahmedabad", label: "Ahmedabad" },
  { value: "Chandigarh", label: "Chandigarh" },
  { value: "Jaipur", label: "Jaipur" },
  { value: "Kochi", label: "Kochi" },
  { value: "Indore", label: "Indore" },
  { value: "Coimbatore", label: "Coimbatore" },
  { value: "Thiruvananthapuram", label: "Thiruvananthapuram" },
  { value: "Bhubaneswar", label: "Bhubaneswar" },
  { value: "Pan India", label: "Pan India" }
];

const isClient = typeof window !== "undefined";

const currentPath = isClient ? window.location.pathname : "";
const currentOrigin = isClient ? window.location.origin : "";

const POPULAR_COMPANIES = [
  "Google", "Microsoft", "Amazon", "Infosys", "TCS",
  "Wipro", "Cognizant", "Accenture", "IBM", "HCLTech",
  "Capgemini", "Tech Mahindra", "Deloitte", "Oracle", "Cisco",
  "Adobe", "Salesforce", "Zoho", "Freshworks", "Flipkart",
  "Zomato", "Paytm", "PhonePe", "Razorpay", "Reliance Industries",
  "HDFC Bank", "ICICI Bank", "Larsen & Toubro (L&T)", "Apple", "Meta"
];

const isCleanCompanyName = (name) => {
  if (!name || typeof name !== "string") return false;
  const trimmed = name.trim();
  if (trimmed.length < 2) return false;
  if (/^[/\*\\#@_\-+=.,]/.test(trimmed)) return false;
  if (/^\d+$/.test(trimmed)) return false;
  return true;
};

const workTypes = ["In Office", "On Field", "Work From Home"];
const jobNature = ["Job", "Internship", "Scholarship"];

const DEFAULT_OPEN_SECTIONS = {
  category: true,
  workMode: true,
  location: true,
  salary: true,
  postType: true,
};

const DEFAULT_SALARY_RANGES = [
  { label: "0-3 Lakhs", value: "0-3 Lakhs", count: 4 },
  { label: "3-6 Lakhs", value: "3-6 Lakhs", count: 5 },
  { label: "6-10 Lakhs", value: "6-10 Lakhs", count: 12 },
  { label: "10-15 Lakhs", value: "10-15 Lakhs", count: 17 },
  { label: "15-25 Lakhs", value: "15-25 Lakhs", count: 24 },
  { label: "25-50 Lakhs", value: "25-50 Lakhs", count: 15 },
  { label: "50-75 Lakhs", value: "50-75 Lakhs", count: 11 },
  { label: "75-100 Lakhs", value: "75-100 Lakhs", count: 8 },
  { label: "1-5 Cr", value: "1-5 Cr", count: 12 },
];

const FRESHNESS_OPTIONS = [
  { label: "Last 30 days", value: "30", days: 30 },
  { label: "Last 15 days", value: "15", days: 15 },
  { label: "Last 7 days", value: "7", days: 7 },
  { label: "Last 3 days", value: "3", days: 3 },
  { label: "Last 1 day", value: "1", days: 1 },
];

const DEFAULT_DEPARTMENT_DATA = [
  { label: "Engineering - Hardware & Networks", value: "Engineering - Hardware & Networks", count: 4 },
  { label: "Engineering - Software & QA", value: "Engineering - Software & QA", count: 41 },
  { label: "IT & Information Security", value: "IT & Information Security", count: 7 },
  { label: "Production, Manufacturing & Engineering", value: "Production, Manufacturing & Engineering", count: 65 },
  { label: "Sales & Business Development", value: "Sales & Business Development", count: 42 },
  { label: "Construction & Site Engineering", value: "Construction & Site Engineering", count: 41 },
  { label: "Strategic & Top Management", value: "Strategic & Top Management", count: 38 },
  { label: "Data Science & Analytics", value: "Data Science & Analytics", count: 32 },
  { label: "Finance & Accounting", value: "Finance & Accounting", count: 31 },
  { label: "Project & Program Management", value: "Project & Program Management", count: 26 },
  { label: "Research & Development", value: "Research & Development", count: 17 },
  { label: "Other", value: "Other", count: 16 },
  { label: "BFSI, Investments & Trading", value: "BFSI, Investments & Trading", count: 15 },
  { label: "Customer Success, Service & Operations", value: "Customer Success, Service & Operations", count: 13 },
  { label: "Quality Assurance", value: "Quality Assurance", count: 13 },
  { label: "Procurement & Supply Chain", value: "Procurement & Supply Chain", count: 12 },
  { label: "Consulting", value: "Consulting", count: 10 },
  { label: "Healthcare & Life Sciences", value: "Healthcare & Life Sciences", count: 10 },
  { label: "Human Resources", value: "Human Resources", count: 9 },
  { label: "Teaching & Training", value: "Teaching & Training", count: 8 },
  { label: "Administration & Facilities", value: "Administration & Facilities", count: 7 },
  { label: "Marketing & Communication", value: "Marketing & Communication", count: 6 },
  { label: "Environment Health & Safety", value: "Environment Health & Safety", count: 5 },
  { label: "UX, Design & Architecture", value: "UX, Design & Architecture", count: 5 },
  { label: "Legal & Regulatory", value: "Legal & Regulatory", count: 4 },
  { label: "Product Management", value: "Product Management", count: 4 },
  { label: "Energy & Mining", value: "Energy & Mining", count: 3 },
  { label: "Food, Beverage & Hospitality", value: "Food, Beverage & Hospitality", count: 3 },
  { label: "Shipping & Logistics", value: "Shipping & Logistics", count: 2 },
  { label: "Content, Editorial & Journalism", value: "Content, Editorial & Journalism", count: 2 },
];

const DEFAULT_LOCATION_DATA = [
  { label: "Bangalore", value: "Bangalore", count: 851 },
  { label: "Bengaluru", value: "Bengaluru", count: 32 },
  { label: "Delhi", value: "Delhi", count: 40 },
  { label: "NCR", value: "NCR", count: 20 },
  { label: "Hyderabad", value: "Hyderabad", count: 283 },
  { label: "Pune", value: "Pune", count: 245 },
  { label: "Chennai", value: "Chennai", count: 1030 },
  { label: "Mumbai", value: "Mumbai", count: 174 },
  { label: "Navi Mumbai", value: "Navi Mumbai", count: 22 },
  { label: "Gurgaon", value: "Gurgaon", count: 29 },
  { label: "Gurugram", value: "Gurugram", count: 31 },
  { label: "Noida", value: "Noida", count: 96 },
  { label: "Kolkata", value: "Kolkata", count: 44 },
  { label: "Ahmedabad", value: "Ahmedabad", count: 37 },
  { label: "New Delhi", value: "New Delhi", count: 55 },
  { label: "Indore", value: "Indore", count: 20 },
  { label: "Kochi", value: "Kochi", count: 16 },
  { label: "Bhubaneswar", value: "Bhubaneswar", count: 11 },
  { label: "Coimbatore", value: "Coimbatore", count: 38 },
  { label: "Thiruvananthapuram", value: "Thiruvananthapuram", count: 9 },
  { label: "Jaipur", value: "Jaipur", count: 12 },
  { label: "Chandigarh", value: "Chandigarh", count: 15 },
  { label: "Thane", value: "Thane", count: 5 },
  { label: "Nagpur", value: "Nagpur", count: 10 },
  { label: "Pan India", value: "Pan India", count: 22 },
];

const DEFAULT_COMPANY_DATA = [
  { label: "Google", value: "Google", count: 42 },
  { label: "Microsoft", value: "Microsoft", count: 38 },
  { label: "Amazon", value: "Amazon", count: 55 },
  { label: "Infosys", value: "Infosys", count: 72 },
  { label: "TCS", value: "TCS", count: 85 },
  { label: "Wipro", value: "Wipro", count: 48 },
  { label: "Cognizant", value: "Cognizant", count: 51 },
  { label: "Accenture", value: "Accenture", count: 64 },
  { label: "IBM", value: "IBM", count: 33 },
  { label: "HCLTech", value: "HCLTech", count: 29 },
  { label: "Capgemini", value: "Capgemini", count: 31 },
  { label: "Tech Mahindra", value: "Tech Mahindra", count: 24 },
  { label: "Deloitte", value: "Deloitte", count: 39 },
  { label: "Oracle", value: "Oracle", count: 28 },
  { label: "Cisco", value: "Cisco", count: 19 },
  { label: "Adobe", value: "Adobe", count: 15 },
  { label: "Salesforce", value: "Salesforce", count: 18 },
  { label: "Zoho", value: "Zoho", count: 22 },
  { label: "Freshworks", value: "Freshworks", count: 14 },
  { label: "Flipkart", value: "Flipkart", count: 27 },
  { label: "Zomato", value: "Zomato", count: 19 },
  { label: "Paytm", value: "Paytm", count: 16 },
  { label: "PhonePe", value: "PhonePe", count: 21 },
  { label: "Razorpay", value: "Razorpay", count: 17 },
  { label: "Reliance Industries", value: "Reliance Industries", count: 34 },
  { label: "HDFC Bank", value: "HDFC Bank", count: 26 },
  { label: "ICICI Bank", value: "ICICI Bank", count: 23 },
  { label: "Larsen & Toubro (L&T)", value: "Larsen & Toubro (L&T)", count: 20 },
  { label: "Apple", value: "Apple", count: 12 },
  { label: "Meta", value: "Meta", count: 11 },
];

// Completely separate, self-contained accordion section
// Never triggers parent JobFilter re-renders, filter requests, or skeleton loaders on toggle
const FilterAccordionSection = React.memo(function FilterAccordionSection({
  title,
  defaultOpen = false,
  isActive = false,
  count = 0,
  onReset,
  children,
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen || isActive);

  // When filter becomes active from outside selection, ensure it expands so user sees it
  useEffect(() => {
    if (isActive) {
      setIsOpen(true);
    }
  }, [isActive]);

  const handleToggle = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setIsOpen((prev) => !prev);
  };

  return (
    <motion.div
      layout
      transition={{ type: "spring", damping: 25, stiffness: 300 }}
      className={`naukri-accordion-section ${isActive ? 'is-active' : ''}`}
    >
      <div
        className="naukri-accordion-header"
        onClick={handleToggle}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleToggle(e);
          }
        }}
      >
        <div className="naukri-accordion-title-wrap">
          <span className="naukri-accordion-title">{title}</span>
          {count > 0 && (
            <span className="naukri-section-count">({count})</span>
          )}
        </div>
        <div className="naukri-accordion-controls">
          {isActive && onReset && (
            <button
              type="button"
              className="naukri-section-clear-btn"
              title={`Clear ${title}`}
              onClick={(e) => {
                e.stopPropagation();
                onReset();
              }}
            >
              Clear
            </button>
          )}
          <DownOutlined
            className="naukri-accordion-arrow"
            style={{
              transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 0.25s ease",
            }}
          />
        </div>
      </div>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="content"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            style={{ overflow: "hidden" }}
            className="naukri-accordion-body"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
});

// Completely isolated, self-contained multi-column grid popover (Department, Location, Company)
// Keeps temporary search, checklist selection, and open state local to itself
// NEVER triggers parent JobFilter re-renders or job list skeleton reloading while searching or selecting
const FilterGridPopover = React.memo(function FilterGridPopover({
  title,
  searchPlaceholder = "Search...",
  options = [],
  appliedValues = [],
  onApply,
  overlayClassName = "naukri-filter-grid-popover",
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [tempSelected, setTempSelected] = useState(appliedValues);

  const handleOpenChange = (visible) => {
    if (visible) {
      setTempSelected(appliedValues);
      setSearch("");
    }
    setOpen(visible);
  };

  const handleApply = () => {
    onApply(tempSelected);
    setOpen(false);
  };

  const handleClose = () => {
    setOpen(false);
  };

  // Re-align popover cleanly when scrolling while open
  useEffect(() => {
    if (!open) return;
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          window.dispatchEvent(new Event('resize'));
          ticking = false;
        });
        ticking = true;
      }
    };
    const sidebarEl = document.querySelector('.naukri-sidebar-sticky');
    window.addEventListener('scroll', handleScroll, { passive: true });
    if (sidebarEl) sidebarEl.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (sidebarEl) sidebarEl.removeEventListener('scroll', handleScroll);
    };
  }, [open]);

  const filteredOptions = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return options;
    return options.filter((opt) => {
      const labelLower = opt.label.toLowerCase();
      if (labelLower.includes(q)) return true;
      if (labelLower === "tcs" && "tata consultancy services".includes(q)) return true;
      if (labelLower.includes("l&t") && "larsen & toubro".includes(q)) return true;
      return false;
    });
  }, [options, search]);

  const popoverContent = (
    <div className="naukri-grid-popup-card">
      <div className="naukri-grid-popup-header">
        <span className="naukri-grid-popup-title">{title}</span>
        <button
          type="button"
          className="naukri-grid-popup-close"
          onClick={handleClose}
          aria-label="Close"
        >
          ✕
        </button>
      </div>

      <div className="naukri-grid-popup-search-box">
        <Search size={14} className="naukri-grid-popup-search-icon" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={searchPlaceholder}
          className="naukri-grid-popup-search-input"
        />
      </div>

      <div className="naukri-grid-popup-body">
        {filteredOptions.length > 0 ? (
          <div className="naukri-grid-popup-columns">
            {filteredOptions.map((opt) => (
              <div key={opt.value} className="naukri-grid-popup-item">
                <Checkbox
                  checked={tempSelected.includes(opt.value)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setTempSelected((prev) => [...prev, opt.value]);
                    } else {
                      setTempSelected((prev) => prev.filter((item) => item !== opt.value));
                    }
                  }}
                >
                  <span className="naukri-grid-popup-label" title={opt.label}>
                    {opt.label} <span className="naukri-filter-count">({opt.count ?? 0})</span>
                  </span>
                </Checkbox>
              </div>
            ))}
          </div>
        ) : (
          <div className="naukri-grid-popup-empty">
            <div className="naukri-grid-empty-icon-wrap">
              <SearchX size={24} className="naukri-grid-empty-icon" />
            </div>
            <span className="naukri-grid-empty-title">No data found</span>
            <span className="naukri-grid-empty-desc">
              {search
                ? `No matching ${title ? title.toLowerCase() : 'options'} found for "${search}"`
                : `No ${title ? title.toLowerCase() : 'options'} available`}
            </span>
            {search && (
              <button
                type="button"
                className="naukri-grid-empty-clear-btn"
                onClick={() => setSearch("")}
              >
                Clear search
              </button>
            )}
          </div>
        )}
      </div>

      <div className="naukri-grid-popup-footer">
        <div className="naukri-grid-popup-track">
          <div className="naukri-grid-popup-thumb"></div>
        </div>
        <Button
          type="primary"
          className="naukri-apply-btn"
          onClick={handleApply}
        >
          Apply
        </Button>
      </div>
    </div>
  );

  return (
    <Popover
      content={popoverContent}
      trigger="click"
      open={open}
      onOpenChange={handleOpenChange}
      placement="right"
      autoAdjustOverflow={{ adjustX: 1, adjustY: 1 }}
      overlayClassName={overlayClassName}
      arrow={false}
    >
      <span className="naukri-view-more">
        View More
      </span>
    </Popover>
  );
});

// Completely isolated, self-contained salary filter popover
const SalaryFilterPopover = React.memo(function SalaryFilterPopover({
  options = [],
  appliedValues = [],
  onApply,
}) {
  const [open, setOpen] = useState(false);
  const [tempSelected, setTempSelected] = useState(appliedValues);

  const handleOpenChange = (visible) => {
    if (visible) {
      setTempSelected(appliedValues);
    }
    setOpen(visible);
  };

  const handleApply = () => {
    onApply(tempSelected);
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          window.dispatchEvent(new Event('resize'));
          ticking = false;
        });
        ticking = true;
      }
    };
    const sidebarEl = document.querySelector('.naukri-sidebar-sticky');
    window.addEventListener('scroll', handleScroll, { passive: true });
    if (sidebarEl) sidebarEl.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (sidebarEl) sidebarEl.removeEventListener('scroll', handleScroll);
    };
  }, [open]);

  const popoverContent = (
    <div className="naukri-salary-popup-card">
      <div className="naukri-salary-popup-header">
        <span className="naukri-salary-popup-title">Salary</span>
        <button
          type="button"
          className="naukri-salary-popup-close"
          onClick={() => setOpen(false)}
          aria-label="Close"
        >
          ✕
        </button>
      </div>

      <div className="naukri-salary-popup-list">
        {options.map((item) => (
          <Checkbox
            key={item.value}
            checked={tempSelected.includes(item.value)}
            onChange={(e) => {
              if (e.target.checked) {
                setTempSelected((prev) => [...prev, item.value]);
              } else {
                setTempSelected((prev) => prev.filter((val) => val !== item.value));
              }
            }}
            className="naukri-filter-item"
          >
            <span className="naukri-checkbox-label" title={item.label}>
              <span className="naukri-checkbox-text">{item.label}</span>
              <span className="naukri-filter-count">({item.count ?? 0})</span>
            </span>
          </Checkbox>
        ))}
      </div>

      <div className="naukri-salary-popup-footer">
        <Button
          type="primary"
          className="naukri-apply-btn"
          onClick={handleApply}
        >
          Apply
        </Button>
      </div>
    </div>
  );

  return (
    <Popover
      content={popoverContent}
      trigger="click"
      open={open}
      onOpenChange={handleOpenChange}
      placement="right"
      autoAdjustOverflow={{ adjustX: 1, adjustY: 1 }}
      overlayClassName="naukri-salary-popover"
      arrow={false}
    >
      <span className="naukri-view-more">
        View More
      </span>
    </Popover>
  );
});

// Self-contained Freshness popover filter matching Naukri flyout style
const FreshnessFilterSection = React.memo(function FreshnessFilterSection({
  selected,
  isActive,
  onSelect,
  onReset,
}) {
  const [open, setOpen] = useState(false);

  const handlePick = (val) => {
    onSelect(val);
    setOpen(false);
  };

  const popoverContent = (
    <div className="naukri-freshness-popup-card">
      {FRESHNESS_OPTIONS.map((opt) => {
        const isSelected = selected === opt.value;
        return (
          <div
            key={opt.value}
            className={`naukri-freshness-popup-item ${isSelected ? "selected" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              handlePick(opt.value);
            }}
          >
            <span>{opt.label}</span>
            {isSelected && <CheckOutlined className="naukri-freshness-check-icon" />}
          </div>
        );
      })}
    </div>
  );

  const selectedLabel = FRESHNESS_OPTIONS.find((o) => o.value === selected)?.label;

  return (
    <motion.div
      layout
      transition={{ type: "spring", damping: 25, stiffness: 300 }}
      className={`naukri-accordion-section naukri-freshness-section ${isActive ? 'is-active' : ''}`}
    >
      <Popover
        content={popoverContent}
        trigger={["click", "hover"]}
        open={open}
        onOpenChange={setOpen}
        placement="right"
        autoAdjustOverflow={{ adjustX: 1, adjustY: 1 }}
        overlayClassName="naukri-freshness-popover"
        arrow={false}
      >
        <div
          className="naukri-accordion-header naukri-freshness-header"
          role="button"
          tabIndex={0}
        >
          <div className="naukri-accordion-title-wrap">
            <span className="naukri-accordion-title">Freshness</span>
          </div>
          <div className="naukri-accordion-controls naukri-freshness-controls">
            {isActive && onReset && (
              <button
                type="button"
                className="naukri-freshness-clear-btn"
                title="Clear Freshness"
                onClick={(e) => {
                  e.stopPropagation();
                  onReset();
                }}
              >
                Clear
              </button>
            )}
            <div className={`naukri-freshness-select-btn ${selected ? "is-selected" : ""}`}>
              <span className="naukri-freshness-select-text">
                {selectedLabel || "Select"}
              </span>
              <DownOutlined
                className="naukri-freshness-down-arrow"
                style={{
                  fontSize: "10px",
                  marginLeft: "6px",
                  transform: open ? "rotate(180deg)" : "rotate(0deg)",
                  transition: "transform 0.2s ease",
                }}
              />
            </div>
          </div>
        </div>
      </Popover>
    </motion.div>
  );
});

// Self-contained Applied Filters popover matching Naukri checklist style
const AppliedFiltersPopover = React.memo(function AppliedFiltersPopover({
  items = [],
  onRemoveAll,
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (items.length === 0) {
      setOpen(false);
    }
  }, [items.length]);

  useEffect(() => {
    if (!open) return;
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          window.dispatchEvent(new Event('resize'));
          ticking = false;
        });
        ticking = true;
      }
    };
    const sidebarEl = document.querySelector('.naukri-sidebar-sticky');
    window.addEventListener('scroll', handleScroll, { passive: true });
    if (sidebarEl) sidebarEl.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (sidebarEl) sidebarEl.removeEventListener('scroll', handleScroll);
    };
  }, [open]);

  const popoverContent = (
    <div className="naukri-applied-popup-card">
      <div className="naukri-applied-popup-header">
        <button
          type="button"
          className="naukri-applied-remove-all-btn"
          onClick={() => {
            onRemoveAll();
            setOpen(false);
          }}
        >
          Remove All
        </button>
        <button
          type="button"
          className="naukri-applied-popup-close-btn"
          onClick={() => setOpen(false)}
          aria-label="Close"
        >
          ✕
        </button>
      </div>

      <div className="naukri-applied-popup-grid">
        {items.map((item) => (
          <div key={item.id} className="naukri-applied-popup-item">
            <Checkbox
              checked={true}
              onChange={() => item.onRemove()}
              className="naukri-applied-checkbox"
            >
              <span className="naukri-applied-item-label" title={item.label}>
                <span className="naukri-applied-item-text">{item.label}</span>
                {item.count !== undefined && item.count !== null && (
                  <span className="naukri-applied-item-count">({item.count})</span>
                )}
              </span>
            </Checkbox>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <Popover
      content={popoverContent}
      trigger="click"
      open={open}
      onOpenChange={setOpen}
      placement="bottomRight"
      autoAdjustOverflow={{ adjustX: 1, adjustY: 1 }}
      overlayClassName="naukri-applied-popover"
      arrow={false}
    >
      <button
        type="button"
        className="naukri-applied-badge-btn"
        title="View applied filters"
      >
        Applied ({items.length})
      </button>
    </Popover>
  );
});


const TOP_ROLES = [
  { name: "Software Development", icon: <CodeOutlined /> },
  { name: "Frontend Development", icon: <DesktopOutlined /> },
  { name: "Backend Development", icon: <DatabaseOutlined /> },
  { name: "Full Stack Development", icon: <RocketOutlined /> },
  { name: "Mobile App Development", icon: <MobileOutlined /> },
  { name: "DevOps & Cloud Computing", icon: <CloudServerOutlined /> },
  { name: "Data Science & Analytics", icon: <BarChartOutlined /> },
  { name: "UI / UX", icon: <FormatPainterOutlined /> },
  { name: "Digital Marketing", icon: <GlobalOutlined /> },
  { name: "Marketing", icon: <BulbOutlined /> }
];

const TopRolesCarousel = React.memo(function TopRolesCarousel({
  selectedCategories = [],
  onToggleRole,
}) {
  const scrollRef = React.useRef(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);

  const handleScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setShowLeftArrow(scrollLeft > 20);
      setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 20);
    }
  };

  const scroll = (direction) => {
    if (scrollRef.current) {
      const { clientWidth } = scrollRef.current;
      const scrollAmount = clientWidth * 0.6;
      const scrollTo = direction === 'left'
        ? scrollRef.current.scrollLeft - scrollAmount
        : scrollRef.current.scrollLeft + scrollAmount;

      scrollRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
    }
  };

  return (
    <div className="naukri-top-roles-wrapper">
      <AnimatePresence>
        {showLeftArrow && (
          <motion.button
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            className="naukri-carousel-nav prev"
            onClick={() => scroll('left')}
            type="button"
            aria-label="Scroll left"
          >
            <LeftOutlined />
          </motion.button>
        )}
      </AnimatePresence>

      <div
        className="naukri-top-roles-scroll"
        ref={scrollRef}
        onScroll={handleScroll}
      >
        {TOP_ROLES.map((role) => {
          const isActive = selectedCategories.includes(role.name);
          return (
            <div
              key={role.name}
              className={`naukri-role-card ${isActive ? 'active' : ''}`}
              onClick={() => onToggleRole && onToggleRole(role.name)}
              role="button"
              tabIndex={0}
            >
              <span className="naukri-role-icon">{role.icon}</span>
              <span className="naukri-role-name">{role.name}</span>
            </div>
          );
        })}
      </div>

      <AnimatePresence>
        {showRightArrow && (
          <motion.button
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className="naukri-carousel-nav next"
            onClick={() => scroll('right')}
            type="button"
            aria-label="Scroll right"
          >
            <RightOutlined />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
});

const JobCard = React.memo(function JobCard({
  job,
  jobNatureSelected,
  isSaved,
  isSaving,
  onSaveToggle,
  navigate,
}) {
  const getCardHref = () => {
    const safeSlug = (val) => {
      if (!val) return "";
      if (Array.isArray(val)) return generateSlug(val.join(" "));
      try {
        const parsed = JSON.parse(val);
        if (Array.isArray(parsed)) return generateSlug(parsed.join(" "));
        return generateSlug(parsed);
      } catch {
        return generateSlug(val);
      }
    };

    const jobNature = generateSlug(job.type || "");
    const jobTitle = generateSlug(job.title || "");
    const companyName = generateSlug(job.company || "");
    const locationSlug = safeSlug(job.raw_location);
    const workplaceType = generateSlug(job.raw_workplace_type || "");
    const experienceType = generateSlug(job.level || "");
    const experienceRequired = safeSlug(job.raw_experience_required);

    let basePath = "";
    if (job.type === "Job") basePath = "/job-details";
    else if (job.type === "Internship" || isInternshipOpportunity(job, { jobNatureSelected })) basePath = "/internship-details";
    else if (job.type === "Scholarship") basePath = "/scholarship-details";
    else basePath = isInternshipOpportunity(job, { jobNatureSelected }) ? "/internship-details" : "/job-details";

    const fallbackSlug = [
      jobNature,
      jobTitle,
      companyName,
      locationSlug,
      workplaceType,
      experienceType,
      experienceRequired,
      job.id
    ].filter(Boolean).join("-").replace(/-+/g, "-");
    return getJobDetailsUrl(job) || `${basePath}/${fallbackSlug}`;
  };

  const cardHref = getCardHref();

  const handleCardClick = (e) => {
    if (e.target.closest('.naukri-save-btn')) {
      return;
    }
    const isMobile = typeof window !== 'undefined' && (window.innerWidth <= 768 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent));
    if (isMobile) {
      navigate(cardHref);
    } else {
      window.open(cardHref, "_blank");
    }
  };

  return (
    <div className="naukri-job-card" onClick={handleCardClick}>
      <div className="naukri-job-header">
        <div style={{ flex: 1, paddingRight: '12px' }}>
          <h3 className="naukri-job-title">
            <a
              href={cardHref}
              onClick={(e) => e.preventDefault()}
              style={{ color: 'inherit', textDecoration: 'none' }}
            >
              {job.title && job.title.trim() ? job.title : "N/A"}
            </a>
          </h3>
          <div className="naukri-company-info">
            <span className="naukri-company-name">{job.company && job.company.trim() ? job.company : "N/A"}</span>
            <div className="naukri-company-rating">
              <ThunderboltFilled className="naukri-star-icon" />
              <span>4.2</span>
              <span className="naukri-meta-separator"></span>
              <span className="naukri-review-count">1.2k+ Reviews</span>
            </div>
          </div>
        </div>
        <div className="naukri-logo-container">
          <img
            src={getImageUrl(job.logo) || "/favicon.png"}
            alt={job.company || "Company logo"}
            className="naukri-company-logo"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/favicon.png";
            }}
          />
        </div>
      </div>

      <div className="naukri-job-meta">
        <div className="naukri-meta-item">
          <CgWorkAlt className="naukri-meta-icon" />
          <span>
            {isInternshipOpportunity(job, { jobNatureSelected })
              ? "Internship"
              : (job.eligibility || job.level || "Fresher")}
          </span>
        </div>
        <span className="naukri-meta-separator"></span>
        <div className="naukri-meta-item">
          <WalletOutlined className="naukri-meta-icon" />
          <span>{job.salary && job.salary.trim() ? job.salary : "Not Disclosed"}</span>
        </div>
        <span className="naukri-meta-separator"></span>
        <div className="naukri-meta-item">
          <FaMapMarkerAlt className="naukri-meta-icon" />
          <span>{job.location && job.location.trim() && job.location.trim() !== "[]" ? job.location : "N/A"}</span>
        </div>
      </div>

      <div className="naukri-job-description">
        <FileTextOutlined className="naukri-desc-icon" />
        <span>
          {(() => {
            if (!job.job_description) return "No description available";

            const decode = (str) => str
              .replace(/&amp;/g, "&")
              .replace(/&lt;/g, "<")
              .replace(/&gt;/g, ">")
              .replace(/&quot;/g, '"')
              .replace(/&#39;/g, "'")
              .replace(/&nbsp;/g, " ");

            const liRegex = /<li[^>]*>([\s\S]*?)<\/li>/gi;
            const match = liRegex.exec(job.job_description);
            if (match && match[1]) {
              const pointText = match[1].replace(/<\/?[^>]+(>|$)/g, " ").trim();
              if (pointText) return decode(pointText);
            }

            let cleanText = job.job_description.replace(/<\/?[^>]+(>|$)/g, " ");
            cleanText = decode(cleanText);
            cleanText = cleanText.replace(/\s+/g, " ").trim();

            const lower = cleanText.toLowerCase();
            if (lower.startsWith("job description")) cleanText = cleanText.substring(15).trim();
            else if (lower.startsWith("role & responsibilities")) cleanText = cleanText.substring(23).trim();
            else if (lower.startsWith("role and responsibilities")) cleanText = cleanText.substring(25).trim();

            cleanText = cleanText.charAt(0).toUpperCase() + cleanText.slice(1);
            return cleanText.substring(0, 110) + "...";
          })()}
        </span>
      </div>

      <div className="naukri-skills-list">
        {job.skills.slice(0, 5).map((skill, index) => (
          <React.Fragment key={skill}>
            <span>{skill}</span>
            {index < 4 && index < job.skills.length - 1 && <span className="naukri-skill-dot">·</span>}
          </React.Fragment>
        ))}
        {job.skills.length > 5 && (
          <>
            <span className="naukri-skill-dot">·</span>
            <span>+{job.skills.length - 5} more</span>
          </>
        )}
      </div>

      <div className="naukri-job-footer">
        <div className="naukri-posted-time">
          <span>Posted: {job.date_posted || "Just now"}</span>
        </div>
        <div
          className={`naukri-save-container ${isSaved ? "saved-active" : ""}`}
          onClick={(e) => onSaveToggle && onSaveToggle(e, job)}
          title={isSaved ? "Remove from saved jobs" : "Save this job"}
          style={{
            cursor: 'pointer',
            userSelect: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            color: isSaved ? '#47b749' : undefined,
            fontWeight: 600,
            transition: 'all 0.2s ease',
          }}
        >
          {isSaving ? (
            <SyncOutlined spin style={{ color: '#47b749', fontSize: '14px' }} />
          ) : isSaved ? (
            <BsBookmarkFill style={{ color: '#47b749', fontSize: '14px' }} />
          ) : (
            <BsBookmark style={{ fontSize: '14px' }} />
          )}
          <span>{isSaved ? "Saved" : "Save"}</span>
        </div>
      </div>
    </div>
  );
});

export default function JobFilter() {
  const navigate = useNavigate();
  const location = useLocation();
  const { filterSlug } = useParams();
  const [courses, setCourses] = useState([]);
  const [categorySearch, setCategorySearch] = useState("");
  const lastSlugRef = React.useRef(""); // Track the last filterSlug for reset logic
  /** -------------------- STATE -------------------- **/
  const [loading, setLoading] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Data
  const [jobs, setJobs] = useState([]);
  const [activeJob, setActiveJob] = useState(null);
  const fetchRequestId = React.useRef(0);
  const skipUrlSyncRef = React.useRef(false);
  const [jobCategoryOptions, setJobCategoryOptions] = useState([]);

  // Saved Jobs tracking & Login Drawer integration
  const [savedJobs, setSavedJobs] = useState({});
  const [savingJobIds, setSavingJobIds] = useState({});
  const [authDrawerOpen, setAuthDrawerOpen] = useState(false);
  const [pendingSaveJob, setPendingSaveJob] = useState(null);
  const [loginUserId, setLoginUserId] = useState(null);

  const getCleanUserId = React.useCallback((overrideId) => {
    if (typeof overrideId === "number" || (typeof overrideId === "string" && !isNaN(Number(overrideId)) && overrideId.trim() !== "")) {
      return Number(overrideId);
    }
    if (loginUserId && (typeof loginUserId === "number" || (typeof loginUserId === "string" && !isNaN(Number(loginUserId))))) {
      return Number(loginUserId);
    }
    try {
      const s = typeof window !== "undefined" ? localStorage.getItem("loginDetails") : null;
      if (s) {
        const parsed = JSON.parse(s);
        if (parsed?.id && !isNaN(Number(parsed.id))) return Number(parsed.id);
      }
    } catch { }
    return null;
  }, [loginUserId]);

  const fetchSavedJobs = React.useCallback(async (userId) => {
    const effectiveId = getCleanUserId(userId);
    const token = typeof window !== "undefined" ? localStorage.getItem("AccessToken") : null;
    if (!token || !effectiveId) return;
    try {
      const res = await getSavedJobs({ user_id: effectiveId });
      const list = res?.data?.data || [];
      const map = {};
      list.forEach((item) => {
        if (item.job_post_id) {
          map[item.job_post_id] = item.id || true;
        }
      });
      setSavedJobs(map);
    } catch (err) {
      console.warn("Could not fetch saved jobs:", err?.message);
    }
  }, [getCleanUserId]);

  useEffect(() => {
    const id = getCleanUserId();
    if (id) {
      setLoginUserId(id);
      fetchSavedJobs(id);
    }

    const handleAuthChange = () => {
      const updatedId = getCleanUserId();
      setLoginUserId(updatedId);
      if (updatedId) {
        fetchSavedJobs(updatedId);
      } else {
        setSavedJobs({});
      }
    };

    window.addEventListener("authChange", handleAuthChange);
    window.addEventListener("storage", handleAuthChange);
    return () => {
      window.removeEventListener("authChange", handleAuthChange);
      window.removeEventListener("storage", handleAuthChange);
    };
  }, [fetchSavedJobs, getCleanUserId]);

  const handleSaveJobToggle = useCallback(async (e, job) => {
    if (e && e.stopPropagation) {
      e.stopPropagation();
    }

    const token = typeof window !== "undefined" ? localStorage.getItem("AccessToken") : null;
    const currentUserId = getCleanUserId();

    if (!token || !currentUserId) {
      setPendingSaveJob(job);
      setAuthDrawerOpen(true);
      return;
    }

    const targetJobId = job.id;
    const isAlreadySaved = Boolean(savedJobs[targetJobId]);

    // Optimistic UI update
    setSavedJobs((prev) => {
      const updated = { ...prev };
      if (isAlreadySaved) {
        delete updated[targetJobId];
      } else {
        updated[targetJobId] = true;
      }
      return updated;
    });

    setSavingJobIds((prev) => ({ ...prev, [targetJobId]: true }));

    try {
      if (isAlreadySaved) {
        await removeSavedJobs({ user_id: currentUserId, job_post_id: targetJobId });
        CommonToaster("Job removed from saved jobs", "info");
      } else {
        await saveJobPost({ user_id: currentUserId, job_post_id: targetJobId });
        CommonToaster("Job saved to your watchlist! ❤️", "success");
      }
      await fetchSavedJobs(currentUserId);
    } catch (err) {
      console.error("Save job error:", err);
      // Revert optimistic update
      setSavedJobs((prev) => ({
        ...prev,
        [targetJobId]: isAlreadySaved,
      }));
      const errorMsg = err?.response?.status === 401 ? "Please log in to save jobs" : "Failed to update saved job";
      CommonToaster(errorMsg, "error");
    } finally {
      setSavingJobIds((prev) => ({ ...prev, [targetJobId]: false }));
    }
  }, [getCleanUserId, savedJobs, fetchSavedJobs]);

  const handleLoginSuccess = async (userDetails) => {
    const newUserId = userDetails?.id;
    if (newUserId) {
      setLoginUserId(newUserId);
      await fetchSavedJobs(newUserId);
    }
    if (pendingSaveJob) {
      const jobToSave = pendingSaveJob;
      setPendingSaveJob(null);
      setTimeout(() => {
        handleSaveJobToggle({ stopPropagation: () => { } }, jobToSave);
      }, 350);
    }
  };

  // Pagination
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalJobs, setTotalJobs] = useState(0);

  // Filters
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [selectedDiversity, setSelectedDiversity] = useState([]);
  const [selectedWorkingDays, setSelectedWorkingDays] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedSort, setSelectedSort] = useState("recommended");
  const [selectedUserType, setSelectedUserType] = useState("");
  const [selectedExperience, setSelectedExperience] = useState("");
  const [selectedDuration, setSelectedDuration] = useState("");
  const [jobNatureSelected, setJobNatureSelected] = useState(() => {
    if (!isClient) return "Job";
    const qNature = new URLSearchParams(window.location.search).get('job_nature');
    if (qNature) {
      const match = ["Job", "Internship", "Scholarship"].find(j => j.toLowerCase() === qNature.toLowerCase());
      if (match) return match;
    }
    if (window.location.pathname.includes("/internship")) return "Internship";
    if (window.location.pathname.includes("/scholarship")) return "Scholarship";
    return "Job";
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [searchTerms, setSearchTerms] = useState([]);
  const [selectedCompanies, setSelectedCompanies] = useState([]);
  const [companyOptions, setCompanyOptions] = useState([]);
  const [companySearch, setCompanySearch] = useState("");

  // Salary filter state
  const [salaryRanges, setSalaryRanges] = useState(DEFAULT_SALARY_RANGES);
  const [selectedSalaries, setSelectedSalaries] = useState([]);
  const [selectedFreshness, setSelectedFreshness] = useState("");

  // Sidebar dynamic ordering (active/chosen filters rise to top)
  const [chosenFilterOrder, setChosenFilterOrder] = useState([]);

  // Derived - lightweight list replacing heavy cities-list package
  const [allCities] = useState(POPULAR_CITIES);
  const [locationCountsMap, setLocationCountsMap] = useState({});

  const dispatch = useDispatch();
  const [candidateDetails, setCandidateDetails] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("loginDetails");
        if (raw) return JSON.parse(raw);
      } catch (e) { }
    }
    return null;
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("loginDetails");
        if (raw) {
          setCandidateDetails(JSON.parse(raw));
        }
      } catch (e) { }
    }
  }, [loginUserId]);

  const isCandidateLoggedIn = useMemo(() => {
    if (loginUserId) return true;
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("AccessToken");
      return Boolean(token);
    }
    return false;
  }, [loginUserId]);

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const response = await googleLogin({
        token: credentialResponse.credential,
        role_id: 2, // Candidate role
      });

      const token = response?.data?.token;
      const userDetails = response?.data?.user;

      if (!token || !userDetails) {
        throw new Error(response?.data?.message || "Invalid response from server");
      }

      localStorage.setItem("AccessToken", token);
      localStorage.setItem("loginDetails", JSON.stringify(userDetails));

      document.cookie = `AccessToken=${token}; path=/; max-age=2592000; SameSite=Lax`;
      document.cookie = `loginDetails=${encodeURIComponent(
        JSON.stringify(userDetails)
      )}; path=/; max-age=2592000; SameSite=Lax`;

      if (dispatch) {
        dispatch(storeLoginStatus(true));
      }
      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new CustomEvent("authChange", { detail: userDetails }));

      CommonToaster("Logged in with Google successfully! 🚀", "success");
      setLoginUserId(userDetails.id);
      setCandidateDetails(userDetails);
    } catch (error) {
      console.error("Google Login Error in JobFilter:", error);
      CommonToaster(error?.response?.data?.message || "Google sign-in failed. Please try again.", "error");
    }
  };

  const scoreCoursesForContext = useCallback((courseList, contextJobs = []) => {
    const STOP_WORDS = new Set([
      "developer", "engineer", "intern", "internship", "senior", "junior", "lead",
      "manager", "associate", "executive", "specialist", "trainee", "jobs", "job",
      "and", "for", "with", "the", "in", "of", "to", "role", "roles"
    ]);

    const DOMAIN_SYNONYMS = {
      frontend: ["web development", "full stack", "frontend", "react", "javascript", "ui"],
      react: ["web development", "full stack", "frontend", "react", "javascript"],
      angular: ["web development", "full stack", "frontend", "javascript"],
      vue: ["web development", "full stack", "frontend", "javascript"],
      javascript: ["web development", "full stack", "javascript", "frontend"],
      typescript: ["web development", "full stack", "javascript", "frontend", "backend"],
      backend: ["full stack", "web development", "backend", "node", "python", "java", "cloud"],
      node: ["full stack", "web development", "backend", "node", "javascript"],
      nodejs: ["full stack", "web development", "backend", "node", "javascript"],
      java: ["full stack", "web development", "backend", "java"],
      python: ["python", "data science", "machine learning", "web development", "ai"],
      fullstack: ["full stack", "web development"],
      "full stack": ["full stack", "web development"],
      data: ["data science", "machine learning", "business analytics", "ai", "excel", "python"],
      analytics: ["business analytics", "data science", "excel", "data"],
      analyst: ["business analytics", "data science", "excel", "data"],
      science: ["data science", "machine learning", "ai", "python"],
      ml: ["machine learning", "data science", "ai", "python"],
      ai: ["ai", "machine learning", "data science", "python"],
      ui: ["ui/ux", "design", "product design"],
      ux: ["ui/ux", "design", "product design"],
      design: ["ui/ux", "design", "product design"],
      figma: ["ui/ux", "design", "product design"],
      marketing: ["digital marketing", "marketing", "growth"],
      seo: ["digital marketing", "marketing"],
      digital: ["digital marketing", "marketing"],
      cloud: ["cloud", "devops", "aws", "full stack"],
      aws: ["cloud", "devops", "aws"],
      devops: ["devops", "cloud", "aws"],
      hr: ["human resource", "hr"],
      product: ["product management", "product"],
      excel: ["excel", "business analytics"],
      blockchain: ["blockchain", "web3"],
      web3: ["blockchain", "web3"]
    };

    const rawQueryTerms = (Array.isArray(searchTerms) && searchTerms.length > 0)
      ? searchTerms
      : (searchTerm ? String(searchTerm).split(",") : []);

    const normalizedPhrases = rawQueryTerms
      .map((t) => String(t || "").toLowerCase().trim())
      .filter(Boolean);

    const queryTokens = Array.from(
      new Set(
        normalizedPhrases
          .flatMap((p) => p.split(/[\s,/&+-]+/))
          .map((w) => w.trim())
          .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
      )
    );

    const expandedTerms = Array.from(
      new Set(queryTokens.flatMap((tok) => DOMAIN_SYNONYMS[tok] || []))
    );

    const catList = (selectedCategories || [])
      .map((c) => String(c || "").toLowerCase().trim())
      .filter(Boolean);

    const jobContextTokens = Array.from(
      new Set(
        (contextJobs || [])
          .flatMap((j) => [
            ...(Array.isArray(j.skills) ? j.skills : []),
            ...(String(j.title || "").split(/[\s,/&+-]+/))
          ])
          .map((s) => String(s || "").toLowerCase().trim())
          .filter((s) => s.length >= 2 && !STOP_WORDS.has(s))
      )
    ).slice(0, 18);

    const jobExpandedTerms = Array.from(
      new Set(jobContextTokens.flatMap((tok) => DOMAIN_SYNONYMS[tok] || []))
    );

    const scored = courseList.map((c) => {
      let score = 0;
      const title = (c.title || "").toLowerCase();
      const desc = (c.description || "").toLowerCase();
      const cCat = (c.category || c.course_type || "").toLowerCase();
      const slug = (c.slug || "").toLowerCase();
      const searchable = `${title} ${cCat} ${desc} ${slug}`;
      const isPlaceholder = /(.)\1{2,}/i.test(title) || /(.)\1{2,}/i.test(cCat);

      normalizedPhrases.forEach((phrase) => {
        if (title.includes(phrase) || cCat.includes(phrase)) score += 20;
        else if (desc.includes(phrase)) score += 12;
      });

      queryTokens.forEach((tok) => {
        if (title.includes(tok) || cCat.includes(tok)) score += 12;
        else if (searchable.includes(tok)) score += 7;
      });

      expandedTerms.forEach((syn) => {
        if (title.includes(syn) || cCat.includes(syn)) score += 8;
        else if (searchable.includes(syn)) score += 4;
      });

      catList.forEach((cat) => {
        if (title.includes(cat) || cCat.includes(cat)) score += 8;
        else if (searchable.includes(cat)) score += 4;
      });

      let jobMatches = 0;
      jobContextTokens.forEach((jt) => {
        if (jobMatches < 5 && (title.includes(jt) || cCat.includes(jt) || desc.includes(jt))) {
          score += 3;
          jobMatches += 1;
        }
      });

      jobExpandedTerms.forEach((syn) => {
        if (title.includes(syn) || cCat.includes(syn)) score += 2;
      });

      if (jobNatureSelected === "Internship" && (title.includes("web") || title.includes("design") || title.includes("python") || title.includes("data"))) {
        score += 2;
      }

      if (isPlaceholder) {
        score -= 50;
      }

      return { ...c, score, isPlaceholder, isRelevantMatch: score >= 7 };
    });

    scored.sort((a, b) => b.score - a.score);
    const validOnly = scored.filter((c) => !c.isPlaceholder);
    return validOnly.length > 0 ? validOnly : scored;
  }, [searchTerm, searchTerms, selectedCategories, jobNatureSelected]);

  const resolvedCoursePool = useMemo(() => {
    const rawList = Array.isArray(courses) && courses.length > 0
      ? courses
      : (courses?.data && Array.isArray(courses.data) ? courses.data : DEFAULT_SIDEBAR_COURSES);
    return rawList.length > 0 ? rawList : DEFAULT_SIDEBAR_COURSES;
  }, [courses]);

  const displayCourses = useMemo(() => {
    return scoreCoursesForContext(resolvedCoursePool, (jobs || []).slice(0, 5)).slice(0, 3);
  }, [resolvedCoursePool, scoreCoursesForContext, jobs]);

  // Pick a relevant, non-repeating course after every 10 job postings
  const inlineCoursesByIndex = useMemo(() => {
    const map = {};
    if (!Array.isArray(jobs) || jobs.length === 0 || resolvedCoursePool.length === 0) {
      return map;
    }

    const usedKeys = new Set();
    const insertIndices = jobs.length >= 10
      ? jobs.map((_, idx) => ((idx + 1) % 10 === 0 ? idx : -1)).filter((idx) => idx !== -1)
      : [jobs.length - 1];

    insertIndices.forEach((idx) => {
      const start = Math.max(0, idx - 9);
      const batchJobs = jobs.slice(start, idx + 1);
      const ranked = scoreCoursesForContext(resolvedCoursePool, batchJobs);
      if (ranked.length === 0) return;

      const unused = ranked.find((c) => !usedKeys.has(String(c.id || c.slug || c.title)));
      const chosen = unused || ranked[0];
      usedKeys.add(String(chosen.id || chosen.slug || chosen.title));
      map[idx] = chosen;
    });

    return map;
  }, [jobs, resolvedCoursePool, scoreCoursesForContext]);

  /** -------------------- EFFECTS -------------------- **/
  useEffect(() => {
    fetchCourses();
    fetchCompanies();
    fetchSalaryRanges();
    fetchLocationCounts();
  }, []);

  const fetchLocationCounts = async () => {
    try {
      const res = await getLocationCounts();
      if (res?.data?.data) {
        setLocationCountsMap(res.data.data);
      }
    } catch {
      // fallback to DEFAULT_LOCATION_DATA
    }
  };

  const fetchSalaryRanges = async () => {
    try {
      const res = await getSalaryRanges();
      const list = res?.data?.data;
      if (Array.isArray(list) && list.length > 0) {
        setSalaryRanges(list);
      }
    } catch (err) {
      console.warn("Could not load salary ranges:", err?.message);
    }
  };

  const fetchCompanies = async () => {
    try {
      const res = await getUniqueCompanies();
      const raw = res?.data?.data || [];
      const cleanRaw = raw.filter(isCleanCompanyName);

      const seen = new Set();
      const merged = [];

      // Top curated MNCs first
      POPULAR_COMPANIES.forEach((name) => {
        const lower = name.toLowerCase();
        if (!seen.has(lower)) {
          seen.add(lower);
          merged.push({ label: name, value: name });
        }
      });

      // Clean registered companies from backend
      cleanRaw.forEach((name) => {
        let trimmed = name.trim();
        if (
          trimmed.toLowerCase() === "tata consultancy services" ||
          trimmed.toLowerCase() === "tcs (tata consultancy services)"
        ) {
          trimmed = "TCS";
        }
        const lower = trimmed.toLowerCase();
        if (!seen.has(lower)) {
          seen.add(lower);
          merged.push({ label: trimmed, value: trimmed });
        }
      });

      setCompanyOptions(merged);
    } catch (err) {
      console.log("Error loading companies:", err);
      setCompanyOptions(POPULAR_COMPANIES.map(name => ({ label: name, value: name })));
    }
  };

  const fetchCourses = async () => {
    try {
      const res = await getAllCourses();
      setCourses(res);
    } catch (error) {
      console.log("Error loading courses:", error);
    }
  };



  // Categories (with custom merge preserved)
  useEffect(() => {
    (async () => {
      try {
        const res = await getJobCategoryData({ min_jobs: 4 });
        const rawBackend = res?.data?.data || [];
        const uniqueNames = [...new Set(rawBackend.map(item => item?.category_name).filter(Boolean))];
        const backend = uniqueNames.map(name => ({ label: name, value: name }));

        backend.sort((a, b) =>
          String(a.label).localeCompare(String(b.label), "en", { sensitivity: "base" })
        );

        setJobCategoryOptions(backend);
      } catch {
        // silent
      }
    })();
  }, []);

  // Normalize path + query so + vs %20 encoding never causes false URL mismatches
  const normalizeRouteKey = React.useCallback((pathname, search) => {
    const cleanPath = (pathname || "/jobs").replace(/\/+$/, "") || "/";
    const rawSearch = typeof search === "string" ? search.replace(/^\?/, "") : "";
    const normalizedQuery = rawSearch ? new URLSearchParams(rawSearch).toString() : "";
    return normalizedQuery ? `${cleanPath}?${normalizedQuery}` : cleanPath;
  }, []);

  // 1. URL --> State (Standardized parsing - runs on initial load, route changes, popstate & search navigation)
  const parseUrlToState = React.useCallback((overridePathname, overrideSearch) => {
    if (typeof window === "undefined") return;
    const currentPath = overridePathname !== undefined ? overridePathname : window.location.pathname;
    const currentSearch = overrideSearch !== undefined ? overrideSearch : window.location.search;

    let nature = "Job";
    let locations = [];
    let categories = [];
    let types = [];
    let diversity = [];
    let userType = "";
    let experience = "";
    let duration = "";
    let salaries = [];

    // Parse Nature
    if (currentPath.includes("/internship")) nature = "Internship";
    else if (currentPath.includes("/scholarship")) nature = "Scholarship";

    // Parse Query Parameters (Multi-filter support)
    const queryParams = new URLSearchParams(currentSearch);
    const qLocations = [...queryParams.getAll('l'), ...queryParams.getAll('location')];
    const qCategories = queryParams.getAll('c');
    const qCompanies = queryParams.getAll('co');
    const qDiversity = [...queryParams.getAll('g'), ...queryParams.getAll('gender'), ...queryParams.getAll('diversity')];
    const qTypes = [...queryParams.getAll('t'), ...queryParams.getAll('type'), ...queryParams.getAll('workplace_type')];
    const qSalaries = [...queryParams.getAll('s'), ...queryParams.getAll('salary')];
    const qExperience = queryParams.get('experience');
    const qDuration = queryParams.get('duration');
    const qUserType = queryParams.get('userType');
    const qSearches = queryParams.getAll('q').map(s => s.trim()).filter(Boolean);
    const qSearch = qSearches.join(', ');
    const qNature = queryParams.get('job_nature');

    if (qNature) {
      const matchedNature = jobNature.find(j => j.toLowerCase() === qNature.toLowerCase());
      if (matchedNature) nature = matchedNature;
    }
    if (qLocations.length > 0) locations = qLocations;
    if (qCategories.length > 0) categories = qCategories;
    if (qTypes.length > 0) types = qTypes;
    if (qDiversity.length > 0) diversity = qDiversity;
    if (qSalaries.length > 0) salaries = qSalaries;
    const qFreshness = queryParams.get('freshness') || "";
    const qSort = queryParams.get('sort');
    setSelectedSort(qSort || 'recommended');
    setPage(1);
    if (qUserType) userType = qUserType;
    if (qSearch) {
      setSearchTerm(qSearch);
      setSearchTerms(qSearches);
    } else {
      setSearchTerm("");
      setSearchTerms([]);
    }
    if (qSearch || (qLocations && qLocations.length > 0)) {
      saveRecentSearch({
        skills: qSearch || "",
        skillsList: qSearches,
        location: (qLocations || []).join(", "),
        experience: qExperience,
        job_nature: qNature || nature
      });
    }

    if (qDuration) {
      duration = qDuration.trim();
    }

    if (qExperience !== null && qExperience !== undefined && qExperience !== "") {
      if (typeof qExperience === 'string' && qExperience.toLowerCase() === 'internship') {
        nature = "Internship";
      } else {
        experience = String(qExperience).trim();
        if (experience === "0") {
          userType = "Fresher";
        }
      }
    }

    let companiesParsed = [];
    if (qCompanies.length > 0) companiesParsed = qCompanies;

    // Parse Slug directly from currentPath when present (avoids stale useParams during transitions)
    const pathSegments = currentPath.split("/").filter(Boolean);
    const activeSlug =
      pathSegments.length >= 2 && ["jobs", "internships", "internship", "scholarship"].includes(pathSegments[0])
        ? pathSegments[1]
        : (!["/jobs", "/job-filter", "/internships", "/internship-filter", "/internship", "/scholarship"].includes(currentPath) ? filterSlug : "");

    if (activeSlug) {
      const slugVal = activeSlug;
      const cityMap = {
        "bangalore": "Bangalore", "delhi": "Delhi", "hyderabad": "Hyderabad",
        "gurgaon": "Gurgaon", "kolkata": "Kolkata", "mumbai": "Mumbai", "chennai": "Chennai"
      };

      if (slugVal === "work-from-home") {
        types = ["Work From Home"];
      } else if (cityMap[slugVal.toLowerCase()]) {
        const cityVal = allCities.find(c => c.value.toLowerCase() === slugVal.toLowerCase())?.value || cityMap[slugVal.toLowerCase()];
        if (cityVal && !locations.includes(cityVal)) locations.push(cityVal);
      } else if (slugVal.includes("-in-")) {
        const parts = slugVal.split("-in-");
        const cityKey = parts[parts.length - 1];
        const cityVal = allCities.find(c => c.value.toLowerCase() === cityKey)?.value || cityMap[cityKey];
        if (cityVal && !locations.includes(cityVal)) locations.push(cityVal);
      } else if (slugVal === "fresher-jobs" || slugVal.startsWith("fresher-jobs-in-")) {
        userType = "Fresher";
        if (slugVal.includes("-in-")) {
          const cityKey = slugVal.split("-in-")[1];
          const cityVal = allCities.find(c => c.value.toLowerCase() === cityKey)?.value || cityMap[cityKey];
          if (cityVal && !locations.includes(cityVal)) locations.push(cityVal);
        }
      } else if (slugVal === "experienced-jobs") {
        userType = "Experienced";
      } else if (slugVal === "college-students-jobs") {
        userType = "College Students";
      } else if (slugVal.endsWith("-jobs")) {
        const catKey = slugVal.replace("-jobs", "");
        if (catKey === "it") { if (!categories.includes("IT & Software")) categories.push("IT & Software"); }
        else if (catKey === "fresher") userType = "Fresher";
        else if (catKey === "full-stack-development") { if (!categories.includes("Full Stack Development")) categories.push("Full Stack Development"); }
        else if (catKey === "devops-cloud-computing") { if (!categories.includes("DevOps & Cloud Computing")) categories.push("DevOps & Cloud Computing"); }
        else if (catKey === "data-science-analytics") { if (!categories.includes("Data Science & Analytics")) categories.push("Data Science & Analytics"); }
        else if (catKey === "frontend-development") { if (!categories.includes("Frontend Development")) categories.push("Frontend Development"); }
        else if (catKey === "hr-analytics") { if (!categories.includes("HR Analytics")) categories.push("HR Analytics"); }
        else if (catKey === "software-development") { if (!categories.includes("Software Development")) categories.push("Software Development"); }
        else if (catKey === "ui-ux-design") { if (!categories.includes("UI/UX Design")) categories.push("UI/UX Design"); }
        else {
          const matched = jobCategoryOptions.find(c => generateSlug(c.value) === catKey);
          if (matched && !categories.includes(matched.value)) categories.push(matched.value);
        }
      } else {
        const cityVal = allCities.find(c => c.value.toLowerCase() === slugVal.toLowerCase())?.value;
        if (cityVal && !locations.includes(cityVal)) locations.push(cityVal);
      }
    }

    setJobNatureSelected(nature);
    setSelectedLocations(locations);
    setSelectedCategories(categories);
    setSelectedTypes(types);
    setSelectedDiversity(diversity);
    setSelectedUserType(userType);
    setSelectedExperience(experience);
    setSelectedDuration(duration);
    setSelectedCompanies(companiesParsed);
    setSelectedSalaries(salaries);
    setSelectedFreshness(qFreshness);

    // Initial chosen order setup for active filters on reload
    const initialChosen = [];
    if (categories.length > 0) initialChosen.push('category');
    if (userType || experience) initialChosen.push('experience');
    if (types.length > 0) initialChosen.push('workMode');
    if (locations.length > 0) initialChosen.push('location');
    if (salaries.length > 0) initialChosen.push('salary');
    if (companiesParsed.length > 0) initialChosen.push('company');
    if (qFreshness) initialChosen.push('freshness');
    if (diversity.length > 0) initialChosen.push('gender');
    if (nature && nature !== "Job") initialChosen.push('postType');
    if (initialChosen.length > 0) {
      setChosenFilterOrder(initialChosen);
    } else {
      setChosenFilterOrder([]);
    }
  }, [filterSlug, allCities, jobCategoryOptions]);

  // Sync URL -> State on initial load, client-side navigation (e.g. Header/HomePage search), and popstate
  const lastParsedUrlRef = React.useRef("");
  useEffect(() => {
    const activePath = location.pathname || (typeof window !== "undefined" ? window.location.pathname : "");
    const activeSearch = location.search !== undefined
      ? location.search
      : (typeof window !== "undefined" ? window.location.search : "");
    const routeKey = normalizeRouteKey(activePath, activeSearch);

    if (skipUrlSyncRef.current && lastSlugRef.current === routeKey) {
      skipUrlSyncRef.current = false;
      lastParsedUrlRef.current = routeKey;
      return;
    }
    skipUrlSyncRef.current = false;

    if (lastParsedUrlRef.current !== routeKey) {
      lastParsedUrlRef.current = routeKey;
      parseUrlToState(activePath, activeSearch);
    }
  }, [location.pathname, location.search, parseUrlToState, normalizeRouteKey]);

  useEffect(() => {
    const handlePopState = () => {
      if (typeof window !== "undefined") {
        const key = normalizeRouteKey(window.location.pathname, window.location.search);
        lastParsedUrlRef.current = key;
        parseUrlToState(window.location.pathname, window.location.search);
      }
    };

    const handleSearchNavigate = (e) => {
      const target = e?.detail?.url;
      if (!target || typeof window === "undefined") return;
      try {
        const parsed = new URL(target, window.location.origin);
        if (
          parsed.pathname === "/jobs" ||
          parsed.pathname === "/job-filter" ||
          parsed.pathname.startsWith("/jobs/") ||
          parsed.pathname.startsWith("/internships")
        ) {
          const nextKey = normalizeRouteKey(parsed.pathname, parsed.search);
          skipUrlSyncRef.current = false;
          if (lastParsedUrlRef.current !== nextKey) {
            lastParsedUrlRef.current = nextKey;
            parseUrlToState(parsed.pathname, parsed.search);
          }
        }
      } catch {
        // ignore invalid URL
      }
    };

    window.addEventListener("popstate", handlePopState);
    window.addEventListener("cf:search-navigate", handleSearchNavigate);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("cf:search-navigate", handleSearchNavigate);
    };
  }, [parseUrlToState, normalizeRouteKey]);

  // 2. State --> URL Sync
  const syncFilterUrl = (overrides = {}) => {
    const nature = overrides.hasOwnProperty('nature') ? overrides.nature : jobNatureSelected;
    const locations = overrides.hasOwnProperty('locations') ? overrides.locations : selectedLocations;
    const categories = overrides.hasOwnProperty('categories') ? overrides.categories : selectedCategories;
    const types = overrides.hasOwnProperty('types') ? overrides.types : selectedTypes;
    const diversity = overrides.hasOwnProperty('diversity') ? overrides.diversity : selectedDiversity;
    const userType = overrides.hasOwnProperty('userType') ? overrides.userType : selectedUserType;
    const experience = overrides.hasOwnProperty('experience') ? overrides.experience : selectedExperience;
    const duration = overrides.hasOwnProperty('duration') ? overrides.duration : selectedDuration;
    const companies = overrides.hasOwnProperty('companies') ? overrides.companies : selectedCompanies;
    const salaries = overrides.hasOwnProperty('salaries') ? overrides.salaries : selectedSalaries;
    const freshness = overrides.hasOwnProperty('freshness') ? overrides.freshness : selectedFreshness;
    const sort = overrides.hasOwnProperty('sort') ? overrides.sort : selectedSort;
    const search = overrides.hasOwnProperty('searchTerm') ? overrides.searchTerm : searchTerm;
    const searches = overrides.hasOwnProperty('searchTerms') ? overrides.searchTerms : searchTerms;

    const isJobFilterRoute = location.pathname === "/job-filter" || location.pathname === "/internship-filter";

    if (isJobFilterRoute) {
      const queryParams = new URLSearchParams();
      if (nature) queryParams.set('job_nature', nature);
      if (locations.length > 0) locations.forEach(l => queryParams.append('l', l));
      if (categories.length > 0) categories.forEach(c => queryParams.append('c', c));
      if (types.length > 0) types.forEach(t => queryParams.append('t', t));
      if (diversity.length > 0) diversity.forEach(d => queryParams.append('g', d));
      if (companies.length > 0) companies.forEach(co => queryParams.append('co', co));
      if (salaries.length > 0) salaries.forEach(s => queryParams.append('s', s));
      if (freshness) queryParams.set('freshness', freshness);
      if (sort && sort !== 'recommended') queryParams.set('sort', sort);
      if (userType) queryParams.set('userType', userType);
      if (experience) queryParams.set('experience', experience);
      if (duration) queryParams.set('duration', duration);
      if (searches && searches.length > 0) {
        searches.forEach(q => queryParams.append('q', q));
      } else if (search) {
        queryParams.set('q', search);
      }

      const qStr = queryParams.toString() ? `?${queryParams.toString()}` : "";
      const currentPath = typeof window !== "undefined" ? window.location.pathname : location.pathname;
      const targetUrl = `${currentPath}${qStr}`;

      if (typeof window !== "undefined") {
        const cur = normalizeRouteKey(window.location.pathname, window.location.search);
        const targetKey = normalizeRouteKey(currentPath, qStr);
        if (cur !== targetKey) {
          skipUrlSyncRef.current = true;
          lastSlugRef.current = targetKey;
          lastParsedUrlRef.current = targetKey;
          window.history.replaceState(null, '', targetUrl);
        }
      }
      return;
    }

    const baseMap = { "Job": "jobs", "Internship": "internship", "Scholarship": "scholarship" };
    const base = baseMap[nature] || "jobs";

    let slug = "";
    const topCities = ["Bangalore", "Bengaluru", "Delhi", "NCR", "Hyderabad", "Gurgaon", "Gurugram", "Kolkata", "Mumbai", "Chennai"];

    const prefixMap = { "Job": "jobs-in-", "Internship": "internships-in-", "Scholarship": "scholarships-in-" };
    const prefix = prefixMap[nature] || "jobs-in-";

    // Hierarchy of Slugs (Priority: UserType > WorkMode > Location > Category)
    if (userType === "Fresher") {
      if (locations.length === 1 && topCities.includes(locations[0])) slug = `fresher-jobs-in-${generateSlug(locations[0])}`;
      else slug = "fresher-jobs";
    } else if (userType === "Experienced") slug = "experienced-jobs";
    else if (userType === "College Students") slug = "college-students-jobs";
    else if (types.includes("Work From Home") && types.length === 1) slug = "work-from-home";
    else if (locations.length === 1 && topCities.includes(locations[0])) slug = `${prefix}${generateSlug(locations[0])}`;
    else if (categories.length === 1) slug = `${generateSlug(categories[0])}-jobs`;

    // Handle Query Params for Multi-select
    const queryParams = new URLSearchParams();

    // If multiple locations or single but not top city, use query param
    if (locations.length > 1) {
      locations.forEach(l => queryParams.append('l', l));
    } else if (locations.length === 1 && !slug.includes(generateSlug(locations[0]))) {
      queryParams.append('l', locations[0]);
    }

    // If multiple categories or single but no slug, use query param
    if (categories.length > 1) {
      categories.forEach(c => queryParams.append('c', c));
    } else if (categories.length === 1 && !slug.includes("-jobs")) {
      queryParams.append('c', categories[0]);
    }

    if (diversity.length > 0) {
      diversity.forEach(d => queryParams.append('g', d));
    }

    if (companies.length > 0) {
      companies.forEach(co => queryParams.append('co', co));
    }

    if (salaries.length > 0) {
      salaries.forEach(s => queryParams.append('s', s));
    }

    if (freshness) {
      queryParams.set('freshness', freshness);
    }

    if (experience) {
      queryParams.set('experience', experience);
    }

    if (duration) {
      queryParams.set('duration', duration);
    }

    if (sort && sort !== 'recommended') {
      queryParams.set('sort', sort);
    }

    if (searches && searches.length > 0) {
      searches.forEach(q => queryParams.append('q', q));
    } else if (search) {
      queryParams.append('q', search);
    }

    const qStr = queryParams.toString() ? `?${queryParams.toString()}` : "";
    const targetBase = slug && nature === "Internship" ? "internships" : base;
    const targetUrl = slug ? `/${targetBase}/${slug}${qStr}` : `/${targetBase}${qStr}`;

    if (typeof window !== "undefined") {
      const cur = normalizeRouteKey(window.location.pathname, window.location.search);
      const targetPath = slug ? `/${targetBase}/${slug}` : `/${targetBase}`;
      const targetKey = normalizeRouteKey(targetPath, qStr);
      if (cur !== targetKey) {
        skipUrlSyncRef.current = true;
        lastSlugRef.current = targetKey;
        lastParsedUrlRef.current = targetKey;
        window.history.replaceState(null, '', targetUrl);
      }
    }
  };

  // Fetch jobs when filters change (reset to page 1) with DEBOUNCE
  useEffect(() => {
    if (!jobNatureSelected) return;

    // Set loading immediately to show neat card skeletons in the list
    setLoading(true);

    // Construct fresh payload immediately to avoid closure staleness
    const freshPayload = {
      ...(selectedCategories.length > 0 ? { job_categories: selectedCategories } : {}),
      ...(selectedTypes.length > 0 ? { workplace_type: selectedTypes } : {}),
      ...(selectedLocations.length > 0 ? { work_location: selectedLocations } : {}),
      ...(selectedSalaries.length > 0 ? { salary_ranges: selectedSalaries } : {}),
      ...(selectedDiversity.length > 0 ? { diversity_hiring: selectedDiversity } : {}),
      ...(selectedWorkingDays ? { working_days: selectedWorkingDays } : {}),
      ...(selectedStatus ? { status: selectedStatus } : {}),
      ...(jobNatureSelected ? { job_nature: jobNatureSelected } : {}),
      ...(selectedUserType ? { experience_type: selectedUserType } : {}),
      ...(selectedExperience ? { experience: selectedExperience } : {}),
      ...(selectedDuration ? { duration_period: selectedDuration } : {}),
      ...(searchTerm ? { searchTerm: searchTerm } : {}),
      ...(searchTerms.length > 0 ? { searchTerms: searchTerms } : {}),
      ...(selectedCompanies.length > 0 ? { companies: selectedCompanies } : {}),
      ...(selectedFreshness ? {
        freshness: selectedFreshness,
        start_date: new Date(Date.now() - (parseInt(selectedFreshness, 10) || 30) * 86400000).toISOString().split('T')[0],
      } : {}),
      ...(selectedSort === "highToLow" || selectedSort === "lowToHigh"
        ? { salary_sort: selectedSort }
        : { sort_by: selectedSort || "recommended" }),
    };

    const timer = setTimeout(() => {
      fetchJobs(1, true, freshPayload);
    }, 180);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectedCategories.join("|"),
    selectedTypes.join("|"),
    selectedLocations.join("|"),
    selectedSalaries.join("|"),
    selectedDiversity.join("|"),
    selectedWorkingDays,
    selectedStatus,
    selectedSort,
    jobNatureSelected,
    selectedUserType,
    selectedExperience,
    selectedDuration,
    searchTerm,
    searchTerms.join("|"),
    selectedCompanies.join("|"),
    selectedFreshness,
  ]);


  // Page-based navigation helper


  const payload = useMemo(
    () => {
      const p = {};
      if (selectedCategories.length > 0) p.job_categories = selectedCategories;
      if (selectedTypes.length > 0) p.workplace_type = selectedTypes;
      if (selectedLocations.length > 0) p.work_location = selectedLocations;
      if (selectedSalaries.length > 0) p.salary_ranges = selectedSalaries;
      if (selectedWorkingDays) p.working_days = selectedWorkingDays;
      if (selectedStatus) p.status = selectedStatus;
      if (jobNatureSelected) p.job_nature = jobNatureSelected;
      if (selectedUserType) p.experience_type = selectedUserType;
      if (selectedExperience) p.experience = selectedExperience;
      if (selectedDuration) p.duration_period = selectedDuration;
      if (searchTerm) p.searchTerm = searchTerm;
      if (searchTerms.length > 0) p.searchTerms = searchTerms;
      if (selectedCompanies.length > 0) p.companies = selectedCompanies;
      if (selectedFreshness) {
        p.freshness = selectedFreshness;
        p.start_date = new Date(Date.now() - (parseInt(selectedFreshness, 10) || 30) * 86400000).toISOString().split('T')[0];
      }
      if (selectedSort === "highToLow" || selectedSort === "lowToHigh") {
        p.salary_sort = selectedSort;
      } else {
        p.sort_by = selectedSort || "recommended";
      }
      return p;
    },
    [
      selectedCategories,
      selectedTypes,
      selectedLocations,
      selectedSalaries,
      selectedWorkingDays,
      selectedStatus,
      jobNatureSelected,
      selectedUserType,
      selectedExperience,
      selectedDuration,
      selectedSort,
      searchTerm,
      searchTerms,
      selectedCompanies,
      selectedFreshness,
    ]
  );

  const filteredCategoryOptions = useMemo(() => {
    return jobCategoryOptions.filter((item) =>
      item.label.toLowerCase().includes(categorySearch.toLowerCase())
    );
  }, [jobCategoryOptions, categorySearch]);

  const allDepartmentOptions = useMemo(() => {
    const map = new Map();
    DEFAULT_DEPARTMENT_DATA.forEach(d => map.set(d.value.toLowerCase(), d));
    jobCategoryOptions.forEach(c => {
      const lower = c.value.toLowerCase();
      if (!map.has(lower)) {
        map.set(lower, { label: c.label, value: c.value, count: c.count || 12 });
      }
    });
    return Array.from(map.values());
  }, [jobCategoryOptions]);

  const allLocationOptions = useMemo(() => {
    const map = new Map();
    DEFAULT_LOCATION_DATA.forEach(l => {
      const lower = l.value.toLowerCase();
      const realCount = locationCountsMap[lower] !== undefined ? locationCountsMap[lower] : l.count;
      map.set(lower, { ...l, count: realCount });
    });
    allCities.forEach(c => {
      const lower = c.value.toLowerCase();
      if (!map.has(lower)) {
        const realCount = locationCountsMap[lower] || 0;
        map.set(lower, { label: c.label, value: c.value, count: realCount });
      }
    });
    return Array.from(map.values());
  }, [allCities, locationCountsMap]);

  const allCompanyOptions = useMemo(() => {
    const map = new Map();
    DEFAULT_COMPANY_DATA.forEach(c => map.set(c.value.toLowerCase(), c));
    companyOptions.forEach(c => {
      const lower = c.value.toLowerCase();
      if (!map.has(lower)) {
        map.set(lower, { label: c.label, value: c.value, count: c.count || 20 });
      }
    });
    return Array.from(map.values());
  }, [companyOptions]);

  // Derived lists for Sidebar to show selected items correctly
  const displayLocations = useMemo(() => {
    const top = allLocationOptions.slice(0, 6).map(c => c.value);
    const combined = [...new Set([...top, ...selectedLocations])];
    return combined.map(val => {
      const loc = allLocationOptions.find(c => c.value.toLowerCase() === String(val).toLowerCase());
      return { value: val, label: loc ? loc.label : val, count: loc?.count ?? 0 };
    });
  }, [allLocationOptions, selectedLocations]);

  const displaySalaries = useMemo(() => {
    const top = salaryRanges.slice(0, 4).map(s => s.value);
    const combined = [...new Set([...top, ...selectedSalaries])];
    return combined.map(val => {
      const item = salaryRanges.find(s => s.value === val);
      return { value: val, label: item ? item.label : val, count: item?.count ?? 0 };
    });
  }, [salaryRanges, selectedSalaries]);

  const displayCategories = useMemo(() => {
    if (categorySearch) {
      // When searching, show results + already selected items
      const combined = [...selectedCategories, ...filteredCategoryOptions.map(o => o.value)];
      const unique = [...new Set(combined)].slice(0, 15);
      return unique.map(val => {
        const cat = allDepartmentOptions.find(c => c.value.toLowerCase() === String(val).toLowerCase());
        return { value: val, label: cat ? cat.label : val, count: cat?.count ?? 0 };
      });
    }
    const top = allDepartmentOptions.slice(0, 4).map(c => c.value);
    const combined = [...new Set([...top, ...selectedCategories])];
    return combined.map(val => {
      const cat = allDepartmentOptions.find(c => c.value.toLowerCase() === String(val).toLowerCase());
      return { value: val, label: cat ? cat.label : val, count: cat?.count ?? 0 };
    });
  }, [allDepartmentOptions, selectedCategories, categorySearch, filteredCategoryOptions]);

  const filteredCompanyOptions = useMemo(() => {
    if (!companySearch) return companyOptions;
    const q = companySearch.toLowerCase().trim();
    return companyOptions.filter(c => {
      const labelLower = c.label.toLowerCase();
      if (labelLower.includes(q)) return true;
      if (labelLower === "tcs" && "tata consultancy services".includes(q)) return true;
      if (labelLower.includes("l&t") && "larsen & toubro".includes(q)) return true;
      return false;
    });
  }, [companyOptions, companySearch]);

  const displayCompanies = useMemo(() => {
    if (companySearch) {
      const combined = [...selectedCompanies, ...filteredCompanyOptions.map(o => o.value)];
      const unique = [...new Set(combined)].slice(0, 15);
      return unique.map(val => {
        const co = allCompanyOptions.find(c => c.value.toLowerCase() === String(val).toLowerCase());
        return { value: val, label: co ? co.label : val, count: co?.count ?? 0 };
      });
    }
    const top = allCompanyOptions.slice(0, 6).map(c => c.value);
    const combined = [...new Set([...top, ...selectedCompanies])];
    return combined.map(val => {
      const co = allCompanyOptions.find(c => c.value.toLowerCase() === String(val).toLowerCase());
      return { value: val, label: co ? co.label : val, count: co?.count ?? 0 };
    });
  }, [allCompanyOptions, selectedCompanies, companySearch, filteredCompanyOptions]);


  const transformJob = (job) => {
    const postedDate = new Date(job.created_at);
    const today = new Date();
    const daysPassed = Math.floor((today - postedDate) / (1000 * 60 * 60 * 24));
    let daysLeft;
    if (job.expires_at) {
      const expiryDate = new Date(job.expires_at);
      daysLeft = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
    } else if (job.expire_in_months) {
      const totalActiveDays = Number(job.expire_in_months) * 30;
      daysLeft = totalActiveDays - daysPassed;
    } else {
      const totalActiveDays = 355;
      daysLeft = totalActiveDays - daysPassed;
    }

    const safeQs = Array.isArray(job?.questions) ? job.questions : [];

    let parsedLocation = "N/A";
    const rawLoc = job.work_location;
    if (rawLoc) {
      if (Array.isArray(rawLoc)) {
        const valid = rawLoc.map(l => String(l || "").trim()).filter(l => l && l !== "[]" && l !== '""' && l !== "null" && l !== "undefined");
        if (valid.length > 0) parsedLocation = valid.join(", ");
      } else if (typeof rawLoc === "string") {
        const trimmed = rawLoc.trim();
        if (trimmed && trimmed !== "[]" && trimmed !== '""' && trimmed !== "null" && trimmed !== "undefined") {
          try {
            const parsed = JSON.parse(trimmed);
            if (Array.isArray(parsed)) {
              const valid = parsed.map(l => String(l || "").trim()).filter(l => l && l !== "[]" && l !== '""' && l !== "null" && l !== "undefined");
              if (valid.length > 0) parsedLocation = valid.join(", ");
            } else if (parsed && typeof parsed === "string") {
              const pTrimmed = parsed.trim();
              if (pTrimmed && pTrimmed !== "[]" && pTrimmed !== "null") parsedLocation = pTrimmed;
            } else {
              parsedLocation = trimmed;
            }
          } catch {
            parsedLocation = trimmed;
          }
        }
      }
    }

    const isIntern = isInternshipOpportunity(job, { jobNatureSelected });

    return {
      id: job.id,
      title: (job.job_title && job.job_title.trim()) || "N/A",
      company: (job.company_name && job.company_name.trim()) || "N/A",
      logo: job.company_logo,
      job_description: job.job_description,
      date_posted: job.date_posted,
      working_days: job.working_days,
      daysLeft: (daysLeft > 0 && job.is_closed != 1) ? `${daysLeft} days left` : "Expired",
      level: isIntern ? "Internship" : formatExperienceDisplay(job.experience_required, job.experience_type, job),
      salary:
        job.salary_type === "Fixed"
          ? (!job.min_salary || String(job.min_salary) === "0") ? "Not Disclosed" : `${getCurrencySymbol(job.currency)} ${job.min_salary || "N/A"} ${job.salary_duration?.toLowerCase() === "monthly" ? "Per Month" : "LPA"}`
          : job.salary_type === "Range"
            ? ((!job.min_salary || String(job.min_salary) === "0") && (!job.max_salary || String(job.max_salary) === "0")) ? "Not Disclosed" : `${getCurrencySymbol(job.currency)} ${job.min_salary || "N/A"} - ${job.max_salary || "N/A"} ${job.salary_duration?.toLowerCase() === "monthly" ? "Per Month" : "LPA"}`
            : "Not Disclosed",
      location: parsedLocation,
      diversity_hiring: job.diversity_hiring || [],
      job_category: job.job_category,
      type: job.job_nature,
      openings: job.openings,
      benefits: job.benefits || [],
      skills: job.skills || [],
      eligibility: (() => {
        if (isIntern) return "Internship";
        return formatExperienceDisplay(job.experience_required, job.experience_type, job);
      })(),
      status: (daysLeft > 0 && job.is_closed != 1) ? "Live" : "Expired",
      // keeping questions mapping harmlessly, though not used in UI now
      raw_location: job.work_location,
      raw_workplace_type: job.workplace_type,
      raw_experience_required: job.experience_required,
      questions: safeQs.map((q) => q?.question || ""),
      questions_with_ids: safeQs.map((q) => ({
        id: q?.id || null,
        question: q?.question || "",
        isrequired: !!q?.isrequired,
      })),
    };
  };

  const fetchJobs = async (passedPage = 1, isReset = false, customPayload = null) => {
    setLoading(true);
    setPage(passedPage);

    const requestId = ++fetchRequestId.current;

    try {
      const activePayload = customPayload || payload;
      const paginatedPayload = {
        ...activePayload,
        page: passedPage,
        limit: 20,
      };

      const res = await getJobPosts(paginatedPayload);
      if (requestId !== fetchRequestId.current) return;

      const raw = res?.data?.data?.data || (Array.isArray(res?.data?.data) ? res.data.data : []) || (Array.isArray(res?.data) ? res.data : []);
      const meta = res?.data?.data?.meta || res?.data?.meta || {};
      const hasMoreOnBackend = meta.hasMore !== undefined ? meta.hasMore : false;
      const backendTotal = meta.total !== undefined ? meta.total : (Array.isArray(raw) ? raw.length : 0);

      const transformedBatch = raw.map(transformJob);

      setJobs(transformedBatch);
      setActiveJob(transformedBatch[0] || null);
      setTotalJobs(backendTotal);
      setHasMore(hasMoreOnBackend);
      setPage(passedPage);

    } catch (err) {
      console.error("Fetch jobs error:", err);
      setJobs([]);
      setTotalJobs(0);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setInitialLoading(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalJobs / 20));

  const pageNumbers = useMemo(() => {
    if (totalPages <= 10) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (page <= 6) {
      return [1, 2, 3, 4, 5, 6, 7, 8, '...', totalPages];
    }
    if (page >= totalPages - 5) {
      const start = totalPages - 7;
      const pages = [];
      for (let i = start; i <= totalPages; i++) {
        pages.push(i);
      }
      return [1, '...', ...pages];
    }
    return [1, '...', page - 2, page - 1, page, page + 1, page + 2, '...', totalPages];
  }, [page, totalPages]);

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages || newPage === page || loading) return;
    fetchJobs(newPage, true);
    if (typeof window !== "undefined") {
      const topTarget = document.querySelector('.naukri-job-list-wrapper') || document.querySelector('.naukri-results-info');
      if (topTarget) {
        const topOffset = topTarget.getBoundingClientRect().top + window.pageYOffset - 90;
        window.scrollTo({ top: Math.max(0, topOffset), behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const getFilterTitle = () => {
    const natureSuffix = jobNatureSelected === "Job" ? "Jobs" : jobNatureSelected === "Internship" ? "Internships" : jobNatureSelected === "Scholarship" ? "Scholarships" : "Opportunities";

    if (searchTerm && searchTerm.trim() !== "") {
      return `${searchTerm.trim()} ${natureSuffix}`;
    }

    if (selectedCompanies.length === 1 && selectedLocations.length === 1) {
      return `${selectedCompanies[0]} ${natureSuffix} in ${selectedLocations[0]}`;
    }
    if (selectedCompanies.length === 1) {
      return `${selectedCompanies[0]} ${natureSuffix}`;
    }

    if (selectedCategories.length === 1 && selectedLocations.length === 1) {
      return `${selectedCategories[0]} ${natureSuffix} in ${selectedLocations[0]}`;
    }
    if (selectedCategories.length === 1) {
      return `${selectedCategories[0]} ${natureSuffix}`;
    }
    if (selectedLocations.length === 1) {
      return `${natureSuffix} in ${selectedLocations[0]}`;
    }
    if (selectedCategories.length > 1) {
      return `${selectedCategories[0]} & More ${natureSuffix}`;
    }

    // Slug based titles
    if (filterSlug) {
      if (filterSlug === "work-from-home") return `Work From Home ${natureSuffix}`;
      if (filterSlug.includes("bangalore")) return `${natureSuffix} in Bangalore`;
      if (filterSlug.includes("delhi")) return `${natureSuffix} in Delhi`;
      if (filterSlug.includes("hyderabad")) return `${natureSuffix} in Hyderabad`;
      if (filterSlug.includes("gurgaon")) return `${natureSuffix} in Gurgaon`;
      if (filterSlug.includes("kolkata")) return `${natureSuffix} in Kolkata`;
      if (filterSlug.includes("mumbai")) return `${natureSuffix} in Mumbai`;
      if (filterSlug.includes("chennai")) return `${natureSuffix} in Chennai`;
      if (filterSlug === "it-jobs") return `IT & Software ${natureSuffix}`;
      if (filterSlug === "marketing-jobs") return `Marketing ${natureSuffix}`;
      if (filterSlug === "fresher-jobs") return `Fresher ${natureSuffix}`;

      // Dynamic slug formatter (e.g. "react-js-jobs" -> "React Js Jobs")
      const cleanSlug = filterSlug.replace(/-jobs$/, "").replace(/-internships$/, "").replace(/-scholarships$/, "");
      const formatted = cleanSlug
        .split("-")
        .filter(Boolean)
        .map(word => {
          if (word.toLowerCase() === "js") return "JS";
          if (word.toLowerCase() === "ui" || word.toLowerCase() === "ux") return word.toUpperCase();
          if (word.toLowerCase() === "it") return "IT";
          return word.charAt(0).toUpperCase() + word.slice(1);
        })
        .join(" ");

      if (formatted) {
        return `${formatted} ${natureSuffix}`;
      }
    }

    return `${natureSuffix}`;
  };

  const sortMenuItems = useMemo(() => [
    {
      key: 'recommended',
      label: <div className={`naukri-sort-dropdown-item ${selectedSort === 'recommended' || !selectedSort ? 'active' : ''}`}>Recommended</div>,
    },
    {
      key: 'relevance',
      label: <div className={`naukri-sort-dropdown-item ${selectedSort === 'relevance' ? 'active' : ''}`}>Relevance</div>,
    },
    {
      key: 'date',
      label: <div className={`naukri-sort-dropdown-item ${selectedSort === 'date' ? 'active' : ''}`}>Date</div>,
    },
  ], [selectedSort]);

  const getSortLabel = (key) => {
    switch (key) {
      case 'date': return 'Date';
      case 'relevance': return 'Relevance';
      case 'recommended':
      default: return 'Recommended';
    }
  };

  const handleClearAllFilters = () => {
    setSelectedCategories([]);
    setSelectedTypes([]);
    setSelectedLocations([]);
    setSelectedSalaries([]);
    setSelectedDiversity([]);
    setSelectedWorkingDays("");
    setSelectedStatus("");
    setSelectedSort("recommended");
    setSelectedUserType("");
    setSelectedExperience("");
    setSelectedDuration("");
    setSelectedCompanies([]);
    setSelectedFreshness("");
    setSearchTerm("");
    setSearchTerms([]);
    setChosenFilterOrder([]);
    setMobileFilterOpen(false);
    skipUrlSyncRef.current = true;
    lastSlugRef.current = "";

    // Clear header search states
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("clearHeaderSearch"));
    }

    const baseMap = { "Job": "jobs", "Internship": "internship", "Scholarship": "scholarship" };
    const base = baseMap[jobNatureSelected] || "jobs";
    const targetUrl = location.pathname === "/job-filter" || location.pathname === "/internship-filter"
      ? `${location.pathname}?job_nature=${jobNatureSelected}`
      : `/${base}`;
    if (typeof window !== "undefined") {
      const [tPath, tSearch = ""] = targetUrl.split("?");
      const clearKey = normalizeRouteKey(tPath, tSearch);
      lastSlugRef.current = clearKey;
      lastParsedUrlRef.current = clearKey;
      window.history.replaceState(null, '', targetUrl);
    }
  };

  useEffect(() => {
    const handleClearFromHeader = () => {
      setSearchTerm("");
      setSearchTerms([]);
    };
    window.addEventListener("clearHeaderSearch", handleClearFromHeader);
    return () => window.removeEventListener("clearHeaderSearch", handleClearFromHeader);
  }, []);

  /** -------------------- DYNAMIC PRIORITY FILTER ORDER LOGIC -------------------- **/
  const markFilterChosen = useCallback((key) => {
    setChosenFilterOrder((prev) => {
      const next = prev.filter((k) => k !== key);
      return [key, ...next];
    });
  }, []);

  const handleToggleRole = useCallback((roleName) => {
    setSelectedCategories((prev) => {
      const isSelected = prev.includes(roleName);
      const newCats = isSelected ? prev.filter((c) => c !== roleName) : [...prev, roleName];
      if (!isSelected) markFilterChosen('category');
      syncFilterUrl({ categories: newCats });
      return newCats;
    });
  }, [markFilterChosen, syncFilterUrl]);

  const isFilterActive = (key) => {
    switch (key) {
      case 'category':
        return selectedCategories.length > 0;
      case 'experience':
        return Boolean(selectedUserType || selectedExperience);
      case 'workMode':
        return selectedTypes.length > 0;
      case 'location':
        return selectedLocations.length > 0;
      case 'salary':
        return selectedSalaries.length > 0;
      case 'company':
        return selectedCompanies.length > 0;
      case 'freshness':
        return Boolean(selectedFreshness);
      case 'gender':
        return selectedDiversity.length > 0;
      case 'postType':
        return Boolean(jobNatureSelected && jobNatureSelected !== 'Job');
      default:
        return false;
    }
  };

  const getAppliedCount = (key) => {
    switch (key) {
      case 'category':
        return selectedCategories.length;
      case 'experience':
        return (selectedUserType || selectedExperience) ? 1 : 0;
      case 'workMode':
        return selectedTypes.length;
      case 'location':
        return selectedLocations.length;
      case 'salary':
        return selectedSalaries.length;
      case 'company':
        return selectedCompanies.length;
      case 'freshness':
        return selectedFreshness ? 1 : 0;
      case 'gender':
        return selectedDiversity.length;
      case 'postType':
        return jobNatureSelected && jobNatureSelected !== 'Job' ? 1 : 0;
      default:
        return 0;
    }
  };

  const totalAppliedCount = useMemo(() => {
    return (
      selectedCategories.length +
      ((selectedUserType || selectedExperience) ? 1 : 0) +
      (selectedDuration ? 1 : 0) +
      selectedTypes.length +
      selectedLocations.length +
      selectedSalaries.length +
      selectedCompanies.length +
      (selectedFreshness ? 1 : 0) +
      selectedDiversity.length +
      (jobNatureSelected && jobNatureSelected !== 'Job' ? 1 : 0)
    );
  }, [
    selectedCategories,
    selectedUserType,
    selectedExperience,
    selectedDuration,
    selectedTypes,
    selectedLocations,
    selectedSalaries,
    selectedCompanies,
    selectedFreshness,
    selectedDiversity,
    jobNatureSelected,
  ]);

  const appliedFilterItems = useMemo(() => {
    const list = [];

    // 1. Categories / Departments
    selectedCategories.forEach((catVal) => {
      const opt = allDepartmentOptions.find(
        (c) => c.value.toLowerCase() === String(catVal).toLowerCase()
      );
      list.push({
        id: `cat-${catVal}`,
        label: opt ? opt.label : catVal,
        count: opt?.count,
        onRemove: () => {
          const next = selectedCategories.filter((c) => c !== catVal);
          setSelectedCategories(next);
          if (next.length === 0) {
            setChosenFilterOrder((prev) => prev.filter((k) => k !== 'category'));
          }
          syncFilterUrl({ categories: next });
        },
      });
    });

    // 2. Experience (from sidebar userType or search bar experience years)
    if (selectedExperience) {
      const expLabel = selectedExperience === "0"
        ? "Fresher"
        : `${selectedExperience} ${selectedExperience === "1" ? "Yr" : "Yrs"} Exp`;
      list.push({
        id: `exp-yrs-${selectedExperience}`,
        label: expLabel,
        count: undefined,
        onRemove: () => {
          setSelectedExperience('');
          if (selectedExperience === "0") {
            setSelectedUserType('');
            syncFilterUrl({ experience: '', userType: '' });
          } else {
            syncFilterUrl({ experience: '' });
          }
          setChosenFilterOrder((prev) => prev.filter((k) => k !== 'experience'));
        },
      });
    } else if (selectedUserType) {
      const label = isNaN(Number(selectedUserType))
        ? selectedUserType
        : `${selectedUserType} Yrs`;
      list.push({
        id: `exp-${selectedUserType}`,
        label,
        count: undefined,
        onRemove: () => {
          setSelectedUserType('');
          setChosenFilterOrder((prev) => prev.filter((k) => k !== 'experience'));
          syncFilterUrl({ userType: '' });
        },
      });
    }

    // 2b. Internship Duration (in months)
    if (selectedDuration) {
      list.push({
        id: `dur-${selectedDuration}`,
        label: `Duration: ${selectedDuration}`,
        count: undefined,
        onRemove: () => {
          setSelectedDuration('');
          syncFilterUrl({ duration: '' });
        },
      });
    }

    // 3. Work mode
    selectedTypes.forEach((typeVal) => {
      list.push({
        id: `mode-${typeVal}`,
        label: typeVal,
        count: undefined,
        onRemove: () => {
          const next = selectedTypes.filter((t) => t !== typeVal);
          setSelectedTypes(next);
          if (next.length === 0) {
            setChosenFilterOrder((prev) => prev.filter((k) => k !== 'workMode'));
          }
          syncFilterUrl({ types: next });
        },
      });
    });

    // 4. Locations
    selectedLocations.forEach((locVal) => {
      const opt = allLocationOptions.find(
        (c) => c.value.toLowerCase() === String(locVal).toLowerCase()
      );
      list.push({
        id: `loc-${locVal}`,
        label: opt ? opt.label : locVal,
        count: opt?.count,
        onRemove: () => {
          const next = selectedLocations.filter((l) => l !== locVal);
          setSelectedLocations(next);
          if (next.length === 0) {
            setChosenFilterOrder((prev) => prev.filter((k) => k !== 'location'));
          }
          syncFilterUrl({ locations: next });
        },
      });
    });

    // 5. Salaries
    selectedSalaries.forEach((salVal) => {
      const opt = salaryRanges.find((s) => s.value === salVal);
      list.push({
        id: `sal-${salVal}`,
        label: opt ? opt.label : salVal,
        count: opt?.count,
        onRemove: () => {
          const next = selectedSalaries.filter((s) => s !== salVal);
          setSelectedSalaries(next);
          if (next.length === 0) {
            setChosenFilterOrder((prev) => prev.filter((k) => k !== 'salary'));
          }
          syncFilterUrl({ salaries: next });
        },
      });
    });

    // 6. Companies
    selectedCompanies.forEach((compVal) => {
      const opt = allCompanyOptions.find(
        (c) => c.value.toLowerCase() === String(compVal).toLowerCase()
      );
      list.push({
        id: `comp-${compVal}`,
        label: opt ? opt.label : compVal,
        count: opt?.count,
        onRemove: () => {
          const next = selectedCompanies.filter((c) => c !== compVal);
          setSelectedCompanies(next);
          if (next.length === 0) {
            setChosenFilterOrder((prev) => prev.filter((k) => k !== 'company'));
          }
          syncFilterUrl({ companies: next });
        },
      });
    });

    // 7. Freshness
    if (selectedFreshness) {
      const opt = FRESHNESS_OPTIONS.find((f) => f.value === selectedFreshness);
      list.push({
        id: `freshness-${selectedFreshness}`,
        label: opt ? opt.label : selectedFreshness,
        count: undefined,
        onRemove: () => {
          setSelectedFreshness('');
          setChosenFilterOrder((prev) => prev.filter((k) => k !== 'freshness'));
          syncFilterUrl({ freshness: '' });
        },
      });
    }

    // 8. Gender / Diversity
    selectedDiversity.forEach((divVal) => {
      list.push({
        id: `div-${divVal}`,
        label: `${divVal} Only`,
        count: undefined,
        onRemove: () => {
          const next = selectedDiversity.filter((d) => d !== divVal);
          setSelectedDiversity(next);
          if (next.length === 0) {
            setChosenFilterOrder((prev) => prev.filter((k) => k !== 'gender'));
          }
          syncFilterUrl({ diversity: next });
        },
      });
    });

    // 9. Post type (Job Nature)
    if (jobNatureSelected && jobNatureSelected !== 'Job') {
      list.push({
        id: `nature-${jobNatureSelected}`,
        label: jobNatureSelected,
        count: undefined,
        onRemove: () => {
          setJobNatureSelected('Job');
          setChosenFilterOrder((prev) => prev.filter((k) => k !== 'postType'));
          syncFilterUrl({ nature: 'Job' });
        },
      });
    }

    return list;
  }, [
    selectedCategories,
    allDepartmentOptions,
    selectedUserType,
    selectedExperience,
    selectedDuration,
    selectedTypes,
    selectedLocations,
    allLocationOptions,
    selectedSalaries,
    salaryRanges,
    selectedCompanies,
    allCompanyOptions,
    selectedFreshness,
    selectedDiversity,
    jobNatureSelected,
    syncFilterUrl,
  ]);

  const resetSingleFilter = (key) => {
    switch (key) {
      case 'category':
        setSelectedCategories([]);
        syncFilterUrl({ categories: [] });
        break;
      case 'experience':
        setSelectedUserType('');
        setSelectedExperience('');
        syncFilterUrl({ userType: '', experience: '' });
        break;
      case 'workMode':
        setSelectedTypes([]);
        syncFilterUrl({ types: [] });
        break;
      case 'location':
        setSelectedLocations([]);
        syncFilterUrl({ locations: [] });
        break;
      case 'salary':
        setSelectedSalaries([]);
        syncFilterUrl({ salaries: [] });
        break;
      case 'company':
        setSelectedCompanies([]);
        syncFilterUrl({ companies: [] });
        break;
      case 'freshness':
        setSelectedFreshness('');
        syncFilterUrl({ freshness: '' });
        break;
      case 'gender':
        setSelectedDiversity([]);
        syncFilterUrl({ diversity: [] });
        break;
      case 'postType':
        setJobNatureSelected('Job');
        syncFilterUrl({ nature: 'Job' });
        break;
      default:
        break;
    }
    setChosenFilterOrder((prev) => prev.filter((k) => k !== key));
  };

  const DEFAULT_FILTER_KEYS = [
    'category',
    'experience',
    'workMode',
    'location',
    'salary',
    'company',
    'gender',
    'postType',
    'freshness',
  ];

  const orderedFilterKeys = useMemo(() => {
    const activeKeys = chosenFilterOrder.filter((key) => isFilterActive(key));

    DEFAULT_FILTER_KEYS.forEach((key) => {
      if (isFilterActive(key) && !activeKeys.includes(key)) {
        activeKeys.push(key);
      }
    });

    const inactiveKeys = DEFAULT_FILTER_KEYS.filter((key) => !isFilterActive(key));

    return [...activeKeys, ...inactiveKeys];
  }, [
    chosenFilterOrder,
    selectedCategories,
    selectedUserType,
    selectedExperience,
    selectedTypes,
    selectedLocations,
    selectedSalaries,
    selectedCompanies,
    selectedFreshness,
    selectedDiversity,
    jobNatureSelected,
  ]);


  const renderFilterSection = (key) => {
    const isActive = isFilterActive(key);
    const count = getAppliedCount(key);
    const defaultOpen = DEFAULT_OPEN_SECTIONS[key] ?? false;

    let title = "";
    let content = null;

    switch (key) {
      case 'category':
        title = "Department";
        content = (
          <div>
            <div>
              <Checkbox.Group
                value={selectedCategories}
                onChange={(v) => {
                  setSelectedCategories(v);
                  if (v.length > 0) markFilterChosen('category');
                  syncFilterUrl({ categories: v });
                }}
                style={{ width: "100%" }}
              >
                <Space direction="vertical" style={{ width: "100%" }}>
                  {displayCategories.map((opt) => (
                    <Checkbox key={opt.value} value={opt.value} className="naukri-filter-item">
                      <span className="naukri-checkbox-label" title={opt.label}>
                        <span className="naukri-checkbox-text">{opt.label}</span>
                        {opt.count !== undefined && <span className="naukri-filter-count">({opt.count})</span>}
                      </span>
                    </Checkbox>
                  ))}
                </Space>
              </Checkbox.Group>
            </div>
            <FilterGridPopover
              title="Department"
              searchPlaceholder="Search Department"
              options={allDepartmentOptions}
              appliedValues={selectedCategories}
              onApply={(newSelected) => {
                setSelectedCategories(newSelected);
                if (newSelected.length > 0) markFilterChosen('category');
                syncFilterUrl({ categories: newSelected });
              }}
            />
          </div>
        );
        break;

      case 'experience':
        title = "Experience";
        content = (
          <Radio.Group
            value={selectedUserType}
            onChange={(e) => {
              setSelectedUserType(e.target.value);
              setSelectedExperience('');
              markFilterChosen('experience');
              syncFilterUrl({ userType: e.target.value, experience: '' });
            }}
            style={{ width: "100%" }}
          >
            <Space direction="vertical" style={{ width: "100%" }}>
              <Radio value="Fresher" className="naukri-filter-item">
                <span className="naukri-checkbox-label">Fresher</span>
              </Radio>
              <Radio value="Experienced" className="naukri-filter-item">
                <span className="naukri-checkbox-label">Experienced</span>
              </Radio>
              <Radio value="College Students" className="naukri-filter-item">
                <span className="naukri-checkbox-label">College Students</span>
              </Radio>
            </Space>
          </Radio.Group>
        );
        break;

      case 'workMode':
        title = "Work mode";
        content = (
          <Checkbox.Group
            value={selectedTypes}
            onChange={(v) => {
              setSelectedTypes(v);
              if (v.length > 0) markFilterChosen('workMode');
              syncFilterUrl({ types: v });
            }}
            style={{ width: "100%" }}
          >
            <Space direction="vertical" style={{ width: "100%" }}>
              {workTypes.map((t) => (
                <Checkbox key={t} value={t} className="naukri-filter-item">
                  <span className="naukri-checkbox-label">{t}</span>
                </Checkbox>
              ))}
            </Space>
          </Checkbox.Group>
        );
        break;

      case 'location':
        title = "Location";
        content = (
          <div>
            <Checkbox.Group
              value={selectedLocations}
              onChange={(v) => {
                setSelectedLocations(v);
                if (v.length > 0) markFilterChosen('location');
                syncFilterUrl({ locations: v });
              }}
              style={{ width: "100%" }}
            >
              <Space direction="vertical" style={{ width: "100%" }}>
                {displayLocations.map((city) => (
                  <Checkbox key={city.value} value={city.value} className="naukri-filter-item">
                    <span className="naukri-checkbox-label" title={city.label}>
                      <span className="naukri-checkbox-text">{city.label}</span>
                      {city.count !== undefined && <span className="naukri-filter-count">({city.count})</span>}
                    </span>
                  </Checkbox>
                ))}
              </Space>
            </Checkbox.Group>
            <FilterGridPopover
              title="Location"
              searchPlaceholder="Search Location"
              options={allLocationOptions}
              appliedValues={selectedLocations}
              onApply={(newSelected) => {
                setSelectedLocations(newSelected);
                if (newSelected.length > 0) markFilterChosen('location');
                syncFilterUrl({ locations: newSelected });
              }}
            />
          </div>
        );
        break;

      case 'salary':
        title = "Salary";
        content = (
          <div>
            <div>
              <Checkbox.Group
                value={selectedSalaries}
                onChange={(v) => {
                  setSelectedSalaries(v);
                  if (v.length > 0) markFilterChosen('salary');
                  syncFilterUrl({ salaries: v });
                }}
                style={{ width: "100%" }}
              >
                <Space direction="vertical" style={{ width: "100%" }}>
                  {displaySalaries.map((item) => (
                    <Checkbox key={item.value} value={item.value} className="naukri-filter-item">
                      <span className="naukri-checkbox-label" title={item.label}>
                        <span className="naukri-checkbox-text">{item.label}</span>
                        <span className="naukri-filter-count">({item.count})</span>
                      </span>
                    </Checkbox>
                  ))}
                </Space>
              </Checkbox.Group>
            </div>

            <SalaryFilterPopover
              options={salaryRanges}
              appliedValues={selectedSalaries}
              onApply={(newSelected) => {
                setSelectedSalaries(newSelected);
                if (newSelected.length > 0) markFilterChosen('salary');
                syncFilterUrl({ salaries: newSelected });
              }}
            />
          </div>
        );
        break;

      case 'company':
        title = "Company type";
        content = (
          <div>
            <div>
              <Checkbox.Group
                value={selectedCompanies}
                onChange={(v) => {
                  setSelectedCompanies(v);
                  if (v.length > 0) markFilterChosen('company');
                  syncFilterUrl({ companies: v });
                }}
                style={{ width: "100%" }}
              >
                <Space direction="vertical" style={{ width: "100%" }}>
                  {displayCompanies.map((co) => (
                    <Checkbox key={co.value} value={co.value} className="naukri-filter-item">
                      <span className="naukri-checkbox-label" title={co.label}>
                        <span className="naukri-checkbox-text">{co.label}</span>
                        {co.count !== undefined && <span className="naukri-filter-count">({co.count})</span>}
                      </span>
                    </Checkbox>
                  ))}
                </Space>
              </Checkbox.Group>
            </div>
            <FilterGridPopover
              title="Company / Employer"
              searchPlaceholder="Search Company"
              options={allCompanyOptions}
              appliedValues={selectedCompanies}
              onApply={(newSelected) => {
                setSelectedCompanies(newSelected);
                if (newSelected.length > 0) markFilterChosen('company');
                syncFilterUrl({ companies: newSelected });
              }}
            />
          </div>
        );
        break;

      case 'gender':
        title = "Gender Preference";
        content = (
          <Checkbox.Group
            value={selectedDiversity}
            onChange={(v) => {
              setSelectedDiversity(v);
              if (v.length > 0) markFilterChosen('gender');
              syncFilterUrl({ diversity: v });
            }}
            style={{ width: "100%" }}
          >
            <Space direction="vertical" style={{ width: "100%" }}>
              {["Male", "Female"].map((g) => (
                <Checkbox key={g} value={g} className="naukri-filter-item">
                  <span className="naukri-checkbox-label">{g} Only</span>
                </Checkbox>
              ))}
            </Space>
          </Checkbox.Group>
        );
        break;

      case 'freshness':
        return (
          <FreshnessFilterSection
            key="freshness"
            selected={selectedFreshness}
            isActive={isFilterActive('freshness')}
            onSelect={(val) => {
              setSelectedFreshness(val);
              markFilterChosen('freshness');
              syncFilterUrl({ freshness: val });
            }}
            onReset={() => resetSingleFilter('freshness')}
          />
        );

      case 'postType':
        title = "Post Type";
        content = (
          <Radio.Group
            value={jobNatureSelected}
            onChange={(e) => {
              setJobNatureSelected(e.target.value);
              if (e.target.value !== "Job") markFilterChosen('postType');
              syncFilterUrl({ nature: e.target.value });
            }}
            style={{ width: "100%" }}
          >
            <Space direction="vertical" style={{ width: "100%" }}>
              {jobNature.map((t) => (
                <Radio key={t} value={t} className="naukri-filter-item">
                  <span className="naukri-checkbox-label">{t}</span>
                </Radio>
              ))}
            </Space>
          </Radio.Group>
        );
        break;

      default:
        return null;
    }

    return (
      <FilterAccordionSection
        key={key}
        title={title}
        defaultOpen={defaultOpen}
        isActive={isActive}
        count={count}
        onReset={() => resetSingleFilter(key)}
      >
        {content}
      </FilterAccordionSection>
    );
  };

  /** -------------------- SIDEBAR FILTER UI -------------------- **/
  const FilterSidebar = (
    <div className="naukri-sidebar">
      <div className="naukri-filter-card">
        <div className="naukri-filter-card-header">
          <span className="naukri-filter-main-title">All Filters</span>
          {appliedFilterItems.length > 0 ? (
            <AppliedFiltersPopover
              items={appliedFilterItems}
              onRemoveAll={handleClearAllFilters}
            />
          ) : (
            <Button
              type="link"
              size="small"
              className="naukri-reset-all-link"
              onClick={handleClearAllFilters}
            >
              Reset All
            </Button>
          )}
        </div>

        <div className="naukri-filter-accordion-list">
          {orderedFilterKeys.map((key) => renderFilterSection(key))}
        </div>
      </div>
    </div>
  );

  /** -------------------- SKELETONS -------------------- **/
  const FullPageSkeleton = () => (
    <div className="naukri-layout-container">
      <div className="naukri-content-wrapper">
        <Row gutter={[20, 24]}>
          {/* Sidebar Skeleton */}
          <Col xs={0} md={7} lg={6} xl={6}>
            <div className="naukri-sidebar-wrapper">
              <Card className="naukri-filter-card" style={{ border: 'none' }}>
                <Skeleton active paragraph={{ rows: 2 }} />
                <div style={{ marginTop: '30px' }}>
                  <Skeleton active paragraph={{ rows: 4 }} title={false} />
                </div>
                <div style={{ marginTop: '30px' }}>
                  <Skeleton active paragraph={{ rows: 4 }} title={false} />
                </div>
              </Card>
            </div>
          </Col>

          {/* Main Content Skeleton */}
          <Col xs={24} md={18} lg={13} xl={13}>
            <div className="naukri-top-roles-section" style={{ height: '60px', marginBottom: '24px' }}>
              <Skeleton.Button active block style={{ height: '52px', borderRadius: '12px' }} />
            </div>
            <div className="naukri-results-info">
              <Skeleton.Button active size="large" style={{ width: 250, marginBottom: 20 }} />
            </div>
            <Space direction="vertical" size={12} style={{ width: "100%" }}>
              {[...Array(3)].map((_, i) => (
                <Card key={i} className="naukri-job-card" style={{ padding: '14px 18px' }}>
                  <div style={{ display: 'flex', gap: '16px' }}>
                    <Skeleton.Avatar active size="large" shape="square" style={{ width: 42, height: 42, borderRadius: 8 }} />
                    <div style={{ flex: 1 }}>
                      <Skeleton active paragraph={{ rows: 2 }} />
                    </div>
                  </div>
                </Card>
              ))}
            </Space>
          </Col>

          {/* Right Promo Skeleton */}
          <Col xs={0} lg={5} xl={5}>
            <div className="cf-sidebar-skeleton-card">
              <Skeleton active avatar paragraph={{ rows: 3 }} />
            </div>
            <div className="cf-sidebar-skeleton-card" style={{ marginTop: '16px' }}>
              <Skeleton active paragraph={{ rows: 4 }} />
            </div>
          </Col>
        </Row>
      </div>
    </div>
  );


  /** -------------------- RENDER -------------------- **/
  return (
    <>
      <Header showSearch={true} />

      {initialLoading ? (
        <FullPageSkeleton />
      ) : (
        <div className="naukri-layout-container">
          <div className="naukri-content-wrapper">
            <Row gutter={[20, 24]}>
              {/* Left Sidebar */}
              <Col xs={0} md={7} lg={6} xl={6} className="desktop-sidebar-col">
                <div className="naukri-sidebar-sticky">
                  {FilterSidebar}
                </div>
              </Col>


              {/* Center Content (Job List) */}
              <Col xs={24} md={17} lg={13} xl={13}>
                {/* Top Roles Carousel (Naukri style) */}
                <TopRolesCarousel selectedCategories={selectedCategories} onToggleRole={handleToggleRole} />

                {/* Top Results Header */}
                <div className="naukri-results-info">
                  <div className="naukri-results-header-row">
                    <div className="naukri-results-count-box">
                      <span className="naukri-results-range">
                        {totalJobs > 0
                          ? `${(page - 1) * 20 + 1} - ${Math.min(page * 20, totalJobs)} of ${totalJobs.toLocaleString('en-IN')}`
                          : jobs.length > 0 ? `1 - ${jobs.length} of ${jobs.length}` : '0 of 0'}
                      </span>
                      <h1 className="naukri-results-title">
                        {getFilterTitle()}
                      </h1>
                    </div>

                    <div className="naukri-results-controls">
                      <Dropdown
                        menu={{
                          items: sortMenuItems,
                          onClick: ({ key }) => {
                            setSelectedSort(key);
                            syncFilterUrl({ sort: key });
                          },
                          selectable: true,
                          selectedKeys: [selectedSort || 'recommended'],
                          className: "naukri-sort-menu-popup"
                        }}
                        trigger={['click']}
                        placement="bottomRight"
                      >
                        <button type="button" className="naukri-sort-dropdown-btn">
                          <span className="naukri-sort-label">Sort by:</span>
                          <span className="naukri-sort-current">{getSortLabel(selectedSort)}</span>
                          <DownOutlined className="naukri-sort-arrow" />
                        </button>
                      </Dropdown>

                      <Button
                        type="button"
                        htmlType="button"
                        className={`mobile-filter-btn ${appliedFilterItems.length > 0 ? 'has-active' : ''}`}
                        icon={<FilterOutlined />}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setMobileFilterOpen(true);
                        }}
                        style={{
                          display: 'none',
                          borderRadius: '20px',
                          border: appliedFilterItems.length > 0 ? '1.5px solid #5f2eea' : '1px solid #e2e8f0',
                          color: appliedFilterItems.length > 0 ? '#5f2eea' : '#475569',
                          fontWeight: 500,
                          backgroundColor: appliedFilterItems.length > 0 ? 'rgba(95, 46, 234, 0.06)' : '#fff',
                        }}
                      >
                        Filters{appliedFilterItems.length > 0 ? ` (${appliedFilterItems.length})` : ''}
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="naukri-job-list-wrapper" style={{ position: 'relative', minHeight: '400px' }}>
                  {/* Subtle top indeterminate progress bar while filtering */}
                  <div className={`naukri-filter-progress-bar ${loading && !initialLoading ? 'active' : ''}`} />

                  <CriticalProfileAlert variant="job-filter" />

                  {loading && jobs.length === 0 ? (
                    <div className="naukri-filter-skeleton-list" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {[1, 2, 3].map((n) => (
                        <Card key={n} className="naukri-job-card" style={{ padding: '14px 18px', borderRadius: '12px' }}>
                          <div style={{ display: 'flex', gap: '16px' }}>
                            <Skeleton.Avatar active size="large" shape="square" style={{ width: 42, height: 42, borderRadius: 8 }} />
                            <div style={{ flex: 1 }}>
                              <Skeleton active paragraph={{ rows: 2 }} />
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : !loading && jobs.length === 0 ? (
                    <Card style={{ borderRadius: 12, textAlign: "center", padding: "60px 40px" }}>
                      <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description={<span style={{ fontSize: '16px', color: 'var(--naukri-text-secondary)' }}>No jobs found matching your criteria.</span>}
                      >
                        <Button
                          type="primary"
                          className="naukri-apply-btn"
                          onClick={handleClearAllFilters}
                        >
                          Clear All Filters
                        </Button>
                      </Empty>
                    </Card>
                  ) : (
                    <div className={`naukri-job-list ${loading ? 'naukri-job-list-loading' : ''}`}>
                      <JobsRefreshHighlightCard jobNatureSelected={jobNatureSelected} />
                      {(() => {
                        const showcaseTopic = (searchTerm && searchTerm.trim())
                          ? searchTerm.trim()
                          : (selectedCategories.length > 0 ? selectedCategories[0] : "");

                        return jobs.map((job, idx) => {
                          const course = inlineCoursesByIndex[idx];
                          return (
                            <React.Fragment key={job.id}>
                              <JobCard
                                job={job}
                                jobNatureSelected={jobNatureSelected}
                                isSaved={Boolean(savedJobs[job.id])}
                                isSaving={Boolean(savingJobIds[job.id])}
                                onSaveToggle={handleSaveJobToggle}
                                navigate={navigate}
                              />

                              {course && (() => {
                                const stats = getCourseStats(course.slug);
                                const badgeLabel = showcaseTopic
                                  ? `Skill Boost for ${showcaseTopic}`
                                  : "Recommended Certification";
                                const cleanDesc = course.description && !/(.)\1{2,}/i.test(course.description)
                                  ? course.description
                                  : "";

                                return (
                                  <section
                                    className="cf-course-spotlight"
                                    aria-label="Relevant course spotlight"
                                  >
                                    <div className="cf-spotlight-top">
                                      <span className="cf-spotlight-pill">
                                        <Sparkles size={12} />
                                        <span>{badgeLabel}</span>
                                      </span>

                                      <a
                                        href="/courses"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="cf-spotlight-all-link"
                                      >
                                        <span>All Courses</span>
                                        <ArrowRight size={12} />
                                      </a>
                                    </div>

                                    <div className="cf-spotlight-main">
                                      <a
                                        href={`/courses/${course.slug || ""}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="cf-spotlight-media"
                                      >
                                        <img
                                          src={course.image || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400&auto=format&fit=crop&q=60"}
                                          alt={course.title}
                                          className="cf-spotlight-img"
                                          loading="lazy"
                                          onError={(e) => {
                                            e.target.onerror = null;
                                            e.target.src = "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400&auto=format&fit=crop&q=60";
                                          }}
                                        />
                                      </a>

                                      <div className="cf-spotlight-info">
                                        <a
                                          href={`/courses/${course.slug || ""}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="cf-spotlight-title"
                                          title={course.title}
                                        >
                                          {course.title}
                                        </a>

                                        <div className="cf-spotlight-meta">
                                          <span className="cf-spotlight-cat">
                                            <GraduationCap size={12} />
                                            <span>{course.category || course.course_type || "Certification"}</span>
                                          </span>
                                          <span className="cf-spotlight-dot">•</span>
                                          <span className="cf-spotlight-rating">★ {course.rating || stats.rating}</span>
                                          <span className="cf-spotlight-dot">•</span>
                                          <span className="cf-spotlight-duration">{course.duration || stats.duration}</span>
                                        </div>

                                        {cleanDesc && (
                                          <p className="cf-spotlight-desc">{cleanDesc}</p>
                                        )}
                                      </div>

                                      <div className="cf-spotlight-cta-wrap">
                                        <a
                                          href={`/courses/${course.slug || ""}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="cf-spotlight-cta-btn"
                                        >
                                          <span>Explore Course</span>
                                          <ArrowRight size={14} />
                                        </a>
                                      </div>
                                    </div>
                                  </section>
                                );
                              })()}
                            </React.Fragment>
                          );
                        });
                      })()}

                      {/* Custom Modern Pagination Matching Screenshot */}
                      {totalPages > 1 && (
                        <div className="naukri-pagination-container">
                          <button
                            type="button"
                            className={`naukri-pagination-btn prev ${page <= 1 ? "disabled" : ""}`}
                            disabled={page <= 1}
                            onClick={() => handlePageChange(page - 1)}
                            aria-label="Previous Page"
                          >
                            <span className="naukri-pagination-arrow">&lsaquo;</span>
                            <span>Previous</span>
                          </button>

                          <div className="naukri-pagination-numbers">
                            {pageNumbers.map((p, idx) => {
                              if (p === "...") {
                                return (
                                  <span key={`ellipsis-${idx}`} className="naukri-pagination-ellipsis">
                                    ...
                                  </span>
                                );
                              }
                              const isCurrent = p === page;
                              return (
                                <button
                                  type="button"
                                  key={`page-${p}`}
                                  className={`naukri-pagination-number ${isCurrent ? "active" : ""}`}
                                  onClick={() => handlePageChange(p)}
                                  aria-current={isCurrent ? "page" : undefined}
                                >
                                  {p}
                                </button>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            className={`naukri-pagination-btn next ${page >= totalPages ? "disabled" : ""}`}
                            disabled={page >= totalPages}
                            onClick={() => handlePageChange(page + 1)}
                            aria-label="Next Page"
                          >
                            <span>Next</span>
                            <span className="naukri-pagination-arrow">&rsaquo;</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </Col>

              {/* Right Sidebar (Registration Promo & Related Courses) */}
              <Col xs={0} lg={5} xl={5}>
                <div className="cf-sidebar-sticky">

                  {/* 1. NOT Logged In: Professional Vector Registration Promo Card */}
                  {!isCandidateLoggedIn ? (
                    <div className="cf-sidebar-reg-card">
                      {/* Top Vector Illustration Scene */}
                      <div className="cf-reg-banner-graphic">
                        <span className="cf-reg-pill-badge">
                          <Sparkles size={11} />
                          <span>Free Candidate Account</span>
                        </span>
                        <svg viewBox="0 0 300 142" fill="none" xmlns="http://www.w3.org/2000/svg" className="cf-reg-svg" aria-hidden="true">
                          <defs>
                            <linearGradient id="cfRegBgGrad" x1="0" y1="0" x2="300" y2="142" gradientUnits="userSpaceOnUse">
                              <stop offset="0%" stopColor="#f5f3ff" />
                              <stop offset="55%" stopColor="#ede9fe" />
                              <stop offset="100%" stopColor="#e0e7ff" />
                            </linearGradient>
                            <linearGradient id="cfPrimaryGrad" x1="0" y1="0" x2="1" y2="1">
                              <stop offset="0%" stopColor="#7f5af0" />
                              <stop offset="100%" stopColor="#5f2eea" />
                            </linearGradient>
                            <linearGradient id="cfAccentBlue" x1="0" y1="0" x2="1" y2="1">
                              <stop offset="0%" stopColor="#6366f1" />
                              <stop offset="100%" stopColor="#3b82f6" />
                            </linearGradient>
                            <pattern id="cfDotGrid" x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse">
                              <circle cx="2" cy="2" r="1" fill="#a78bfa" fillOpacity="0.28" />
                            </pattern>
                            <filter id="cfCardShadow" x="-15%" y="-15%" width="130%" height="140%">
                              <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#4c1d95" floodOpacity="0.12" />
                            </filter>
                            <filter id="cfFloatShadow" x="-25%" y="-25%" width="150%" height="160%">
                              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#312e81" floodOpacity="0.16" />
                            </filter>
                          </defs>

                          {/* Layered Backdrop */}
                          <rect width="300" height="142" fill="url(#cfRegBgGrad)" />
                          <rect width="300" height="142" fill="url(#cfDotGrid)" />
                          <circle cx="248" cy="24" r="54" fill="#c4b5fd" fillOpacity="0.18" />
                          <circle cx="52" cy="126" r="46" fill="#93c5fd" fillOpacity="0.18" />
                          <circle cx="150" cy="82" r="56" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="1.2" strokeDasharray="4 4" />

                          {/* Momentum Arc + Paper Plane */}
                          <path d="M 205 64 C 228 54, 242 40, 256 26" stroke="#7c3aed" strokeOpacity="0.45" strokeWidth="1.6" strokeDasharray="3 3" strokeLinecap="round" />
                          <g transform="translate(254, 16) rotate(12)">
                            <polygon points="0,12 18,0 9,16 7,10" fill="url(#cfAccentBlue)" />
                            <polygon points="18,0 9,16 7,10" fill="#4338ca" />
                            <polygon points="0,12 18,0 7,10" fill="#93c5fd" />
                          </g>

                          {/* Central Elevated Candidate Resume Card */}
                          <g filter="url(#cfCardShadow)">
                            <rect x="82" y="34" width="136" height="88" rx="12" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
                            {/* Avatar */}
                            <circle cx="105" cy="56" r="12" fill="url(#cfPrimaryGrad)" />
                            <circle cx="105" cy="53" r="4" fill="#ffffff" />
                            <path d="M 98 63 C 98 59.5, 112 59.5, 112 63" fill="#ffffff" />
                            {/* Name & Role Skeleton Bars */}
                            <rect x="124" y="48" width="54" height="6" rx="3" fill="#1e293b" />
                            <rect x="124" y="58" width="38" height="4.5" rx="2.25" fill="#94a3b8" />
                            {/* Verified Emerald Badge */}
                            <circle cx="201" cy="52" r="8" fill="#dcfce7" />
                            <path d="M 197.5 52 L 200 54.5 L 204.8 49.5" stroke="#10b981" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                            {/* Resume Detail Lines */}
                            <rect x="94" y="76" width="112" height="4" rx="2" fill="#f1f5f9" />
                            <rect x="94" y="76" width="84" height="4" rx="2" fill="#cbd5e1" />
                            <rect x="94" y="85" width="96" height="4" rx="2" fill="#e2e8f0" />
                            {/* Skill Pills */}
                            <rect x="94" y="96" width="34" height="14" rx="7" fill="#ede9fe" />
                            <rect x="101" y="101.5" width="20" height="3" rx="1.5" fill="#7c3aed" />
                            <rect x="132" y="96" width="38" height="14" rx="7" fill="#e0f2fe" />
                            <rect x="139" y="101.5" width="24" height="3" rx="1.5" fill="#0284c7" />
                            <rect x="174" y="96" width="32" height="14" rx="7" fill="#dcfce7" />
                            <rect x="181" y="101.5" width="18" height="3" rx="1.5" fill="#059669" />
                          </g>

                          {/* Floating Briefcase Icon Card (Bottom-Left) */}
                          <g filter="url(#cfFloatShadow)">
                            <rect x="44" y="78" width="46" height="44" rx="12" fill="url(#cfPrimaryGrad)" />
                            <path d="M 61 92 C 61 88.5, 73 88.5, 73 92" stroke="#e9d5ff" strokeWidth="2" strokeLinecap="round" />
                            <rect x="55" y="92" width="24" height="17" rx="4" fill="#ffffff" />
                            <path d="M 55 98 L 67 101.5 L 79 98" stroke="#c4b5fd" strokeWidth="1.6" strokeLinecap="round" />
                            <rect x="65" y="99.5" width="4" height="3.5" rx="1" fill="#5f2eea" />
                          </g>

                          {/* Floating AI Match Badge (Top-Right) */}
                          <g filter="url(#cfFloatShadow)">
                            <rect x="196" y="76" width="66" height="34" rx="10" fill="#ffffff" stroke="#ede9fe" strokeWidth="1" />
                            <circle cx="211" cy="93" r="8" fill="#f5f3ff" />
                            <path d="M 211 87.5 L 212.3 91.2 L 216 92.5 L 212.3 93.8 L 211 97.5 L 209.7 93.8 L 206 92.5 L 209.7 91.2 Z" fill="#7c3aed" />
                            <rect x="223" y="87" width="28" height="5" rx="2.5" fill="#10b981" />
                            <rect x="223" y="95" width="20" height="4" rx="2" fill="#cbd5e1" />
                          </g>

                          {/* Subtle Accent Sparkles */}
                          <path d="M 38 48 Q 38 53 33 53 Q 38 53 38 58 Q 38 53 43 53 Q 38 53 38 48 Z" fill="#f59e0b" />
                          <path d="M 272 114 Q 272 118 268 118 Q 272 118 272 122 Q 272 118 276 118 Q 272 118 272 114 Z" fill="#f59e0b" />
                        </svg>
                      </div>

                      <div className="cf-sidebar-reg-body">
                        <div className="cf-reg-header-group">
                          <h3 className="cf-sidebar-reg-title">Register now to</h3>
                          <p className="cf-sidebar-reg-subtitle">Unlock verified openings &amp; smart AI career tools</p>
                        </div>

                        <div className="cf-reg-benefits-list">
                          <div className="cf-reg-benefit-item">
                            <span className="cf-reg-icon-box cf-reg-icon-purple">
                              <Laptop size={14} />
                            </span>
                            <span className="cf-reg-benefit-text">
                              Find all {jobNatureSelected === "Internship" ? "internships & starter roles" : "work from home & top jobs"}
                            </span>
                          </div>
                          <div className="cf-reg-benefit-item">
                            <span className="cf-reg-icon-box cf-reg-icon-blue">
                              <UserCheck size={14} />
                            </span>
                            <span className="cf-reg-benefit-text">Get contacted directly by top recruiters</span>
                          </div>
                          <div className="cf-reg-benefit-item">
                            <span className="cf-reg-icon-box cf-reg-icon-emerald">
                              <FileCheck2 size={14} />
                            </span>
                            <span className="cf-reg-benefit-text">Free AI mock interviews &amp; Resume Builder</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="cf-sidebar-email-btn"
                          onClick={() => setAuthDrawerOpen(true)}
                        >
                          <span>Create Free Profile</span>
                          <ArrowRight size={15} className="cf-reg-cta-arrow" />
                        </button>

                        <div className="cf-reg-trust-note">
                          <ShieldCheck size={12} />
                          <span>Takes 60 seconds &bull; 100% Free</span>
                        </div>

                        <p className="cf-sidebar-terms">
                          By continuing, you agree to our <a href="/about" target="_blank" rel="noopener noreferrer">T&amp;C</a>.
                        </p>
                      </div>
                    </div>
                  ) : (
                    /* 1. Logged In: Personalized Profile Optimizer */
                    <div className="cf-sidebar-profile-card">
                      <div className="cf-profile-card-top">
                        <div className="cf-profile-icon-badge">
                          <Briefcase size={20} />
                        </div>
                        <div>
                          <h4 className="cf-profile-title">
                            {candidateDetails?.first_name ? `Hi, ${candidateDetails.first_name}!` : "Boost Your Job Search"}
                          </h4>
                          <p className="cf-profile-sub">See 20+ jobs in your preferred location by updating your details.</p>
                        </div>
                      </div>
                      <a href="/candidate-profile/mainprofile" className="cf-sidebar-primary-btn">
                        <span>Update Profile</span>
                        <ArrowRight size={14} />
                      </a>
                    </div>
                  )}

                  {/* 2. Job / Internship Related Courses Section */}
                  <div className="cf-sidebar-courses-card">
                    <div className="cf-courses-card-header">
                      <div className="cf-courses-badge">
                        <GraduationCap size={13} className="cf-courses-badge-icon" />
                        <span>{jobNatureSelected === "Internship" ? "Internship Skill Boosters" : "Job-Ready Certifications"}</span>
                      </div>
                      <h4 className="cf-courses-card-title">Upskill &amp; Stand Out</h4>
                      <p className="cf-courses-card-sub">Certifications top hiring managers look for</p>
                    </div>

                    <div className="cf-courses-list">
                      {displayCourses.map((course, idx) => {
                        const stats = getCourseStats(course.slug);
                        return (
                          <a
                            key={course.id || idx}
                            href={`/courses/${course.slug || ""}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="cf-course-item"
                          >
                            <div className="cf-course-img-wrap">
                              <img
                                src={course.image || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=300&auto=format&fit=crop&q=60"}
                                alt={course.title}
                                className="cf-course-img"
                                onError={(e) => {
                                  e.target.src = "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=300&auto=format&fit=crop&q=60";
                                }}
                              />
                              {course.tag && (
                                <span className="cf-course-tag-mini">{course.tag}</span>
                              )}
                            </div>
                            <div className="cf-course-info">
                              <h5 className="cf-course-name">{course.title}</h5>
                              <div className="cf-course-meta">
                                <span className="cf-course-rating">⭐ {stats.rating}</span>
                                <span className="cf-course-dot">•</span>
                                <span className="cf-course-duration">{stats.duration}</span>
                              </div>
                              <div className="cf-course-cta-row">
                                <span className="cf-course-action">Explore Course</span>
                                <ChevronRight size={12} className="cf-course-arrow" />
                              </div>
                            </div>
                          </a>
                        );
                      })}
                    </div>

                    <div className="cf-courses-card-footer">
                      <a href="/courses" target="_blank" rel="noopener noreferrer" className="cf-courses-view-all">
                        <span>View All Courses (50+)</span>
                        <ArrowRight size={13} />
                      </a>
                    </div>
                  </div>

                </div>
              </Col>
            </Row>
          </div>
        </div>
      )}




      {/* Mobile Filters Drawer */}
      <Drawer
        width={320}
        title="Filters"
        placement="right"
        onClose={() => setMobileFilterOpen(false)}
        open={mobileFilterOpen}
        className="header-drawer"
        destroyOnClose={false}
        footer={
          <div style={{ padding: '8px 4px', display: 'flex', gap: '10px' }}>
            <Button
              style={{ flex: 1, borderRadius: '8px' }}
              onClick={handleClearAllFilters}
            >
              Reset All
            </Button>
            <Button
              type="primary"
              style={{
                flex: 2,
                borderRadius: '8px',
                background: 'linear-gradient(135deg, #7f5af0 0%, #5f2eea 100%)',
                border: 'none',
              }}
              onClick={() => setMobileFilterOpen(false)}
            >
              {loading ? "Updating..." : `Show ${totalJobs > 0 ? totalJobs.toLocaleString('en-IN') : jobs.length} Jobs`}
            </Button>
          </div>
        }
      >
        {FilterSidebar}
      </Drawer>

      {/* Filter popovers are anchored directly to their sidebar View More triggers */}

      <LoginDrawer
        open={authDrawerOpen}
        onClose={() => {
          setAuthDrawerOpen(false);
          setPendingSaveJob(null);
        }}
        job={pendingSaveJob}
        actionType="save"
        onLoginSuccess={handleLoginSuccess}
      />

      <Footer />
    </>
  );
}


