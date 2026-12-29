'use client';
import React, { useState, useEffect } from "react";
import { useParams } from "@/routing-shim";
import { useSearchParams } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { getImageUrl } from "../utils/getImageUrl";
import { sanitizeHtml } from "../utils/sanitizeHtml";
import {
  Row,
  Col,
  Collapse,
  Input,
  Drawer,
  message,
  Tooltip,
  Button,
  Skeleton,
  Modal,
  Radio
} from "antd";
import {
  FaCheckCircle,
} from "react-icons/fa";
import {
  MinusCircleFilled,
  PlusCircleFilled,
} from "@ant-design/icons";
import { MdOutlineWorkOutline, MdOutlineAccessTime, MdOutlineLocationOn, MdOutlinePhone, MdCurrencyRupee } from "react-icons/md";
import {
  Briefcase,
  User,
  Phone,
  Rocket,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  MapPin,
  Banknote,
  Building2,
  Clock,
  GraduationCap,
  BookOpen,
  Award,
  Laptop,
  ExternalLink,
  Bookmark,
  Share2
} from "lucide-react";
import { CommonToaster } from "../Common/CommonToaster";
import {
  googleLogin,
  applyForJob,
  checkIsJobApplied,
  checkIsJobSaved,
  getJobPosts,
  saveJobPost,
  getSavedJobs,
  removeSavedJobs,
  getAllCourses,
  createJobAlert,
  getUserProfile
} from "../ApiService/action";
import ConversationalApplyDrawer from "./ConversationalApplyDrawer";
import { GoogleLogin } from "@react-oauth/google";
import { useDispatch } from "react-redux";
import { storeLoginStatus } from "../Redux/Slice";
import Header from "../Header/Header";
import LoginDrawer from "../Components/AuthDrawer/LoginDrawer";
import EmailOtpAuthModal from "../Components/AuthModal/EmailOtpAuthModal";
import CriticalProfileAlert from "../Components/CriticalProfileAlert/CriticalProfileAlert";
import { getJobSlug, getJobDetailsUrl, generateSlug, isInternshipOpportunity, extractSkillsFromDescription, processDescription, formatExperienceDisplay } from "../utils/slug";
import { generateNaukriJobTitle, generateNaukriJobDescription } from "../utils/seo-helper";
import "../css/JobFilter.css";
import "../css/ProfileDetailsPage.css";
import "../css/naukri-job-details.css";
import logo from "../images/careerfastlogofinal.png";

const isCleanCourseText = (str) => {
  if (!str || typeof str !== "string") return false;
  const trimmed = str.trim();
  if (trimmed.length < 3) return false;
  if (/(.)\1{3,}/i.test(trimmed)) return false;
  if (/^(dfd|wweo|asdf|qwerty|dummy|test\b)/i.test(trimmed)) return false;
  return true;
};

const scoreAndFilterCourses = (courseList = [], jobObj = null) => {
  if (!Array.isArray(courseList)) return [];
  const clean = courseList.filter(
    (c) => isCleanCourseText(c?.title) && (!c?.category || isCleanCourseText(c.category))
  );
  if (!jobObj) return clean.slice(0, 9);

  const tokens = [
    ...(String(jobObj.title || "").toLowerCase().split(/[\s,/&+-]+/)),
    ...(Array.isArray(jobObj.skills) ? jobObj.skills : String(jobObj.skills || "").split(",")).map((s) =>
      String(s || "").trim().toLowerCase()
    ),
    ...(Array.isArray(jobObj.job_category) ? jobObj.job_category : [jobObj.job_category]).map((c) =>
      String(c || "").trim().toLowerCase()
    ),
  ].filter((t) => t && t.length >= 2);

  return [...clean]
    .sort((a, b) => {
      const aHay = `${a.title || ""} ${a.category || ""} ${a.description || ""}`.toLowerCase();
      const bHay = `${b.title || ""} ${b.category || ""} ${b.description || ""}`.toLowerCase();
      const aScore = tokens.reduce((acc, t) => (aHay.includes(t) ? acc + 1 : acc), 0);
      const bScore = tokens.reduce((acc, t) => (bHay.includes(t) ? acc + 1 : acc), 0);
      return bScore - aScore;
    })
    .slice(0, 9);
};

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



const transformJob = (job) => {
  if (!job) return null;
  const postedDate = new Date(job.created_at);
  const today = new Date();
  const timeDiff = today - postedDate;
  const daysPassed = Math.floor(timeDiff / (1000 * 60 * 60 * 24));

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
  const isClosedVal = job.is_closed && typeof job.is_closed === 'object' && job.is_closed.data ? job.is_closed.data[0] : job.is_closed;
  const isExpired = daysLeft <= 0 || isClosedVal == 1;
  const isIntern = isInternshipOpportunity(job);

  return {
    id: job.id,
    title: job.job_title,
    company: job.company_name,
    logo: job.company_logo,
    company_description: processDescription(job.company_description || job.about_us),
    created_date: job.created_at,
    job_description: processDescription(job.job_description || job.description || job.seo_description || ""),
    seo_description: job.seo_description,
    benefits: job.benefits,
    openings: job.openings,
    applicantsCount: job.applicants_count || 0,
    job_category: job.job_category,
    postedDate,
    working_days: job.working_days,
    daysLeft: isExpired ? "Expired" : `${daysLeft} days left`,
    level: isIntern ? "Internship" : job.experience_type,
    salary: (() => {
      if (String(job.hide_salary) === "true" || job.hide_salary === true || job.hide_salary === 1) return "Not Disclosed";
      if (!["Fixed", "Range", "Total CTC", "Fixed + Variable"].includes(job.salary_type)) return "Negotiable";

      const minNum = Number(job.min_salary);
      const maxNum = Number(job.max_salary);

      const isMinValid = !isNaN(minNum) && minNum > 0;
      const isMaxValid = !isNaN(maxNum) && maxNum > 0;

      if (!isMinValid && !isMaxValid) return "Not Disclosed";

      const sym = getCurrencySymbol(job.currency);
      const isMonthly = job.salary_duration?.toLowerCase() === "monthly";

      const formatVal = (val) => {
        if (!val) return "N/A";
        if (isMonthly || job.currency !== "INR") return Number(val).toLocaleString('en-IN');
        if (val >= 100000) {
          const lacs = val / 100000;
          return Number.isInteger(lacs) ? lacs.toString() : lacs.toFixed(2).replace(/\.00$/, '');
        }
        return Number(val).toLocaleString('en-IN');
      };

      const getSuffix = (val) => {
        if (isMonthly) return "Per Month";
        if (job.currency === "INR" && val >= 100000) return "LPA";
        return "LPA";
      };

      if (job.salary_type === "Fixed") {
        if (!isMinValid) return "Not Disclosed";
        return `${sym}${formatVal(minNum)} ${getSuffix(minNum)}`;
      } else {
        if (!isMinValid && !isMaxValid) return "Not Disclosed";
        if (isMinValid && !isMaxValid) return `${sym}${formatVal(minNum)} ${getSuffix(minNum)}`;
        if (!isMinValid && isMaxValid) return `Upto ${sym}${formatVal(maxNum)} ${getSuffix(maxNum)}`;

        const suffix = getSuffix(maxNum);
        return `${sym}${formatVal(minNum)} - ${formatVal(maxNum)} ${suffix}`;
      }
    })(),
    location: (() => {
      let cleanLoc = "";
      try {
        if (Array.isArray(job.work_location)) {
          cleanLoc = job.work_location.join(", ").trim();
        } else if (typeof job.work_location === 'string') {
          try {
            const parsed = JSON.parse(job.work_location);
            cleanLoc = Array.isArray(parsed) ? parsed.join(", ").trim() : String(parsed).trim();
          } catch {
            cleanLoc = job.work_location.trim();
          }
        }
      } catch (err) {
        cleanLoc = String(job.work_location || "").trim();
      }

      const wpType = typeof job.workplace_type === 'string' ? job.workplace_type.trim() : "";

      if (wpType && cleanLoc && cleanLoc !== "Pan India") return `${wpType} • ${cleanLoc}`;
      if (wpType && (cleanLoc === "Pan India" || cleanLoc === "")) return `${wpType} • Pan India`;
      if (wpType) return wpType;
      if (cleanLoc) return cleanLoc;
      return "Location not specified";
    })(),
    diversity_hiring: job.diversity_hiring,
    type: job.job_nature,
    premium: true,
    urgent: false,
    skills: (() => {
      if (job.skills && (Array.isArray(job.skills) ? job.skills.length > 0 : String(job.skills).trim() !== "")) {
        return job.skills;
      }
      return extractSkillsFromDescription(job.job_description);
    })(),
    eligibility: (() => {
      if (isIntern) return "Internship";
      return formatExperienceDisplay(job.experience_required, job.experience_type, job);
    })(),
    status: isExpired ? "Expired" : "Live",
    raw_location: job.work_location,
    raw_workplace_type: job.workplace_type,
    raw_experience_required: job.experience_required,
    questions: job.questions?.map((q) => q.question) || [],
    questions_with_ids:
      job.questions?.map((q) => {
        let parsedOpts = [];
        if (q.options) {
          try {
            parsedOpts = typeof q.options === 'string' ? JSON.parse(q.options) : q.options;
            if (!Array.isArray(parsedOpts)) parsedOpts = [];
          } catch (e) {
            parsedOpts = [];
          }
        }
        return {
          id: q.id,
          question: q.question,
          isrequired: q.isrequired === 1 || q.isrequired === true,
          type: q.type || q.question_type || "Short answer",
          options: parsedOpts
        };
      }) || [],
    role: job.role,
    industry: job.industry,
    employment_type: job.employment_type,
    willing_to_relocate: job.willing_to_relocate,
    hybrid_policy: job.hybrid_policy,
    hide_salary: job.hide_salary,
    variable_amount: job.variable_amount,
    bonus_amount: job.bonus_amount,
    duration_period: job.duration_period,
    salary_type: job.salary_type,
    educational_qualification: job.educational_qualification,
    candidate_industry: job.candidate_industry,
    languages: job.languages,
    is_walk_in: job.is_walk_in,
    walk_in_start_date: job.walk_in_start_date,
    walk_in_end_date: job.walk_in_end_date,
    walk_in_start_time: job.walk_in_start_time,
    walk_in_end_time: job.walk_in_end_time,
    recruiter_name: job.recruiter_name,
    mobile_number: job.mobile_number,
    venue_address: job.venue_address,
    google_maps_url: job.google_maps_url,
    team_members: typeof job.team_members === 'string' ? JSON.parse(job.team_members) : job.team_members,
    apply_link: job.apply_link,
    approval_status: job.approval_status,
    is_approved: job.is_approved,
  };
};

export default function JobDetails({ initialData, initialRelatedJobs, initialCourses, serverSlug, isPreview: isPreviewProp, previewToken: previewTokenProp }) {
  const dispatch = useDispatch();
  const [postDetails, setPostDetails] = useState(initialData ? [transformJob(initialData)] : []);
  const [backendJobs, setBackendJobs] = useState(initialData ? [initialData] : []);
  const [appliedDates, setAppliedDates] = useState({});
  const [openApplyNow, setOpenApplyNow] = useState(false);
  const [authDrawerOpen, setAuthDrawerOpen] = useState(false);
  const [emailOtpModalOpen, setEmailOtpModalOpen] = useState(false);
  const [emailOtpMode, setEmailOtpMode] = useState("apply");
  const [pendingAction, setPendingAction] = useState(null);
  const [userResume, setUserResume] = useState(null);
  const [answers, setAnswers] = useState("");
  const [loginUserId, setLoginUserId] = useState(null);
  const [isApplied, setIsApplied] = useState({});
  const [isSaved, setIsSaved] = useState({});
  const [wishlistedJobs, setWishlistedJobs] = useState({});
  const [savedJobMap, setSavedJobMap] = useState({});
  const [loading, setLoading] = useState(!initialData);
  const [sidebarLoading, setSidebarLoading] = useState(
    !(initialRelatedJobs && initialRelatedJobs.length > 0) &&
    !(initialCourses && initialCourses.length > 0)
  );
  const [relatedJobs, setRelatedJobs] = useState(
    initialRelatedJobs ? initialRelatedJobs.map(transformJob).filter(Boolean) : []
  );
  const [courses, setCourses] = useState(
    initialCourses ? scoreAndFilterCourses(initialCourses, initialData ? transformJob(initialData) : null) : []
  );
  const [visibleJobsCount, setVisibleJobsCount] = useState(3);
  const [visibleCoursesCount, setVisibleCoursesCount] = useState(3);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [isAlertModalOpen, setIsAlertModalOpen] = useState(false);
  const [alertEmail, setAlertEmail] = useState("");
  const [alertPhone, setAlertPhone] = useState("");
  const [alertFrequency, setAlertFrequency] = useState("Daily");
  const [alertSubmitting, setAlertSubmitting] = useState(false);
  const [isAlertActive, setIsAlertActive] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (typeof window !== "undefined") {
        if (window.scrollY > 180) {
          setShowStickyBar(true);
        } else {
          setShowStickyBar(false);
        }
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const currentJob = postDetails[0];
    if (currentJob && typeof window !== "undefined") {
      try {
        const storedAlerts = JSON.parse(localStorage.getItem("careerfast_job_alerts") || "[]");
        const found = storedAlerts.some(
          (a) =>
            (a.job_id && Number(a.job_id) === Number(currentJob.id)) ||
            (a.job_title && a.job_title.toLowerCase() === currentJob.title?.toLowerCase())
        );
        if (found) {
          setIsAlertActive(true);
        }
      } catch (_) { }
    }
  }, [postDetails]);

  const handleOpenAlertModal = () => {
    try {
      const stored = localStorage.getItem("loginDetails");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.email && !alertEmail) setAlertEmail(parsed.email);
        if (parsed.phone && !alertPhone) setAlertPhone(parsed.phone);
      }
    } catch (_) { }
    setIsAlertModalOpen(true);
  };

  const handleCreateAlertSubmit = async () => {
    const currentJob = postDetails[0];
    if (!currentJob) return;

    if (!alertEmail || !/^\S+@\S+\.\S+$/.test(alertEmail)) {
      CommonToaster("Please enter a valid email address ✉️", "error");
      return;
    }

    setAlertSubmitting(true);
    try {
      const payload = {
        user_id: loginUserId || null,
        email: alertEmail.trim(),
        phone: alertPhone?.trim() || null,
        job_id: currentJob.id,
        job_title: currentJob.title,
        location: currentJob.location,
        experience: currentJob.eligibility,
        category: Array.isArray(currentJob.job_category) ? currentJob.job_category.join(", ") : currentJob.job_category,
        skills: currentJob.skills,
        frequency: alertFrequency,
      };

      try {
        await createJobAlert(payload);
      } catch (backendErr) {
        console.warn("Backend job alert notice:", backendErr);
      }

      try {
        const storedAlerts = JSON.parse(localStorage.getItem("careerfast_job_alerts") || "[]");
        const updated = [
          { ...payload, created_at: new Date().toISOString() },
          ...storedAlerts.filter((a) => Number(a.job_id) !== Number(currentJob.id)),
        ];
        localStorage.setItem("careerfast_job_alerts", JSON.stringify(updated));
      } catch (_) { }

      setIsAlertActive(true);
      setIsAlertModalOpen(false);
      CommonToaster(`Job alert activated for "${currentJob.title}"! We'll send matching jobs to ${alertEmail.trim()}. 🔔`, "success");
    } catch (error) {
      console.error("Job alert submission error:", error);
      CommonToaster("Failed to save job alert. Please try again.", "error");
    } finally {
      setAlertSubmitting(false);
    }
  };

  const { slug: clientSlug } = useParams();
  const searchParams = useSearchParams();
  const isPreview = isPreviewProp || searchParams?.get('preview') === 'true';
  const previewToken = previewTokenProp || searchParams?.get('preview_token') || searchParams?.get('token');
  const slug = serverSlug || clientSlug;
  const jobId = slug?.replace(/-+$/, "").split("-").pop();

  useEffect(() => {
    if (initialData) {
      const transformed = transformJob(initialData);
      setPostDetails([transformed]);
      setBackendJobs([initialData]);
      setLoading(false);
      if ((!initialData.job_description || isPreview) && jobId) {
        fetchJobs(jobId);
      }
    } else if (jobId !== undefined && jobId !== null && jobId !== '') {
      fetchJobs(jobId);
    }
  }, [jobId, initialData, isPreview]);

  // Keep browser URL slug in sync with full SEO slug format
  useEffect(() => {
    if (typeof window !== "undefined" && backendJobs.length > 0) {
      const rawJob = backendJobs[0];
      if (rawJob && rawJob.id) {
        const expectedUrl = getJobDetailsUrl(rawJob, isPreview);
        const expectedPath = expectedUrl ? expectedUrl.split('?')[0] : '';
        const currentPath = window.location.pathname;
        // Normalize URL if it is a bare ID like /job-details/4345 or has double hyphens
        if (expectedPath && currentPath !== expectedPath && (!currentPath.endsWith(`-${rawJob.id}`) || currentPath.includes('--'))) {
          const search = window.location.search || "";
          window.history.replaceState(null, "", `${expectedPath}${search}`);
        }
      }
    }
  }, [backendJobs, isPreview]);

  // Separate effect to handle application status once user ID is loaded
  useEffect(() => {
    if (jobId && loginUserId) {
      checkIsJobAppliedData(jobId);
    }
  }, [jobId, loginUserId]);

  useEffect(() => {
    try {
      const storedAppliedDates = localStorage.getItem("appliedDates");
      if (storedAppliedDates) {
        setAppliedDates(JSON.parse(storedAppliedDates));
      }
    } catch (error) {
      console.error("Error loading applied dates from localStorage", error);
    }
  }, []);

  const currentJob = postDetails.length > 0 ? postDetails[0] : null;
  const currentCategoryId = currentJob?.job_category;
  const currentJobType = currentJob?.type;

  useEffect(() => {
    let isMounted = true;
    async function fetchSidebarData() {
      const hasInitialRelated = Array.isArray(initialRelatedJobs) && initialRelatedJobs.length > 0;
      const hasInitialCourses = Array.isArray(initialCourses) && initialCourses.length > 0;

      if (hasInitialRelated && hasInitialCourses) {
        setSidebarLoading(false);
        return;
      }

      if (!hasInitialRelated && !hasInitialCourses) {
        setSidebarLoading(true);
      }
      try {
        let params = { limit: 10 };
        if (currentCategoryId) {
          let parsedCategory = currentCategoryId;
          if (typeof currentCategoryId === 'string') {
            try {
              parsedCategory = JSON.parse(currentCategoryId);
            } catch (e) {
              parsedCategory = currentCategoryId;
            }
          }
          params.job_categories = Array.isArray(parsedCategory) ? parsedCategory : [parsedCategory];
        }
        if (currentJobType) {
          params.job_nature = currentJobType;
        }

        let jobsRes = null;
        let coursesRes = null;

        try {
          const [jRes, cRes] = await Promise.all([
            hasInitialRelated ? Promise.resolve(null) : getJobPosts(params),
            hasInitialCourses ? Promise.resolve(null) : getAllCourses({ limit: 8 })
          ]);
          jobsRes = jRes;
          coursesRes = cRes;
        } catch (e) {
          console.warn("Primary sidebar fetch error, using fallback", e);
        }

        if (!hasInitialRelated) {
          let allJobs = jobsRes?.data?.data?.data || [];
          if (allJobs.length <= 4) {
            try {
              const fallbackRes = await getJobPosts({ limit: 10 });
              if (fallbackRes?.data?.data?.data) {
                const fbJobs = fallbackRes.data.data.data;
                const seen = new Set(allJobs.map((j) => String(j.id)));
                allJobs = [...allJobs, ...fbJobs.filter((j) => !seen.has(String(j.id)))];
              }
            } catch (e) { }
          }

          if (!isMounted) return;

          if (allJobs.length > 0) {
            const filteredJobs = allJobs.filter(j => String(j.id) !== String(jobId));
            setRelatedJobs(filteredJobs.slice(0, 9).map(transformJob));
          }
        }

        if (!hasInitialCourses && coursesRes && Array.isArray(coursesRes)) {
          if (!isMounted) return;
          setCourses(scoreAndFilterCourses(coursesRes, currentJob));
        }
      } catch (error) {
        console.error("Error fetching sidebar data:", error);
      } finally {
        if (isMounted) {
          setSidebarLoading(false);
        }
      }
    }

    if (currentJob || !jobId) {
      fetchSidebarData();
    }

    return () => {
      isMounted = false;
    };
  }, [jobId, currentCategoryId, currentJobType]);

  useEffect(() => {
    localStorage.setItem("appliedDates", JSON.stringify(appliedDates));
  }, [appliedDates]);

  const syncUserAuth = () => {
    try {
      const stored = localStorage.getItem("loginDetails");
      const token = localStorage.getItem("AccessToken");
      if (stored && token) {
        const loginDetails = JSON.parse(stored);
        setLoginUserId(loginDetails.id);
      } else {
        setLoginUserId(null);
      }
    } catch (error) {
      console.error("Invalid JSON in localStorage", error);
      setLoginUserId(null);
    }
  };

  useEffect(() => {
    syncUserAuth();

    const handleAuthChange = (e) => {
      const details = e?.detail;
      if (details?.id) {
        setLoginUserId(details.id);
      } else {
        syncUserAuth();
      }
    };

    window.addEventListener("storage", syncUserAuth);
    window.addEventListener("authChange", handleAuthChange);
    return () => {
      window.removeEventListener("storage", syncUserAuth);
      window.removeEventListener("authChange", handleAuthChange);
    };
  }, []);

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

      dispatch(storeLoginStatus(true));
      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new CustomEvent("authChange", { detail: userDetails }));

      CommonToaster("Logged in with Google successfully! 🚀", "success");
      setLoginUserId(userDetails.id);

      const currentJobId = postDetails[0]?.id;
      if (currentJobId) {
        checkIsJobAppliedData(currentJobId);
        checkIsJobSavedData(currentJobId);
      }
    } catch (error) {
      console.error("Google Login Error in JobDetails:", error);
      const msg =
        error?.response?.data?.details ||
        error?.response?.data?.message ||
        "Google sign-in failed. Please try again.";
      CommonToaster(msg, "error");
    }
  };

  const isUserAuthenticated = () => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("AccessToken") : null;
      const stored = typeof window !== "undefined" ? localStorage.getItem("loginDetails") : null;
      if (!token || !stored) return false;
      const parsed = JSON.parse(stored);
      return Boolean(parsed && parsed.id);
    } catch {
      return false;
    }
  };

  const fetchJobs = async (postId) => {
    setLoading(true);
    setPostDetails([]);
    const payload = (postId !== undefined && postId !== null && postId !== '') ? { id: postId } : {};
    if (isPreview) {
      payload.preview = true;
      if (previewToken) payload.preview_token = previewToken;
    }

    try {
      const response = await getJobPosts(payload);
      const jobs = response?.data?.data?.data;

      if (Array.isArray(jobs)) {
        setBackendJobs(jobs);
        if (postId !== undefined && postId !== null && postId !== '') {
          const selectedJob = jobs.find(job => job.id.toString() === postId);
          if (selectedJob) {
            try {
              const transformed = transformJob(selectedJob);
              setPostDetails([transformed]);
            } catch (err) {
              console.error("Error transforming job details:", err);
              message.error("Failed to process job details");
            }
          }
        }
      }
    } catch (error) {
      console.error("getJobPosts error:", error);
      message.error("Failed to fetch job details");
    } finally {
      setLoading(false);
    }
  };

  const checkIsJobAppliedData = async (postId) => {
    const currentId = loginUserId || (() => {
      try {
        const s = localStorage.getItem("loginDetails");
        return s ? JSON.parse(s)?.id : null;
      } catch { return null; }
    })();

    if (!currentId || !postId) return;
    const payload = { user_id: currentId, job_post_id: postId };
    try {
      const response = await checkIsJobApplied(payload);
      setIsApplied((prev) => ({ ...prev, [postId]: response?.data?.data || false }));
    } catch (error) {
      setIsApplied((prev) => ({ ...prev, [postId]: false }));
    }
  };

  const getCleanUserId = (overrideId) => {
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
  };

  const applyForJobData = async (overrideUserId) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("AccessToken") : null;
    const effectiveUserId = getCleanUserId(overrideUserId);

    if (!token || !effectiveUserId) {
      setPendingAction("apply");
      setEmailOtpModalOpen(true);
      return;
    }

    const currentJobId = postDetails[0]?.id;
    const questionsWithIds = postDetails[0]?.questions_with_ids || [];
    const missingRequired = questionsWithIds.some((q, index) => q.isrequired && !answers[index]?.trim());
    if (missingRequired) {
      CommonToaster("Please answer all required questions before applying.", "warning");
      return;
    }
    const structuredAnswers = questionsWithIds.map((q, index) => ({
      questionId: q.id,
      answer: answers[index] || ""
    }));
    const payload = { postId: Number(currentJobId), userId: effectiveUserId, answers: structuredAnswers };
    try {
      const response = await applyForJob(payload, token);
      CommonToaster("Application submitted successfully! 🚀", "success");
      setIsApplied((prev) => ({ ...prev, [currentJobId]: true }));
      const appliedDate = response?.data?.appliedJob?.created_at || new Date().toISOString();
      setAppliedDates((prev) => ({ ...prev, [currentJobId]: appliedDate }));
      setOpenApplyNow(false);
      setAnswers("");
    } catch (error) {
      console.error("Apply job error:", error);
      const msg = error?.response?.data?.details || error?.response?.data?.message || "Error while applying. Please try again.";
      CommonToaster(msg, "error");
    }
  };

  const handleExternalEmployerApply = async (externalLink, overrideUserId) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("AccessToken") : null;
    const effectiveUserId = getCleanUserId(overrideUserId);
    const currentJobId = postDetails[0]?.id;

    if (!token || !effectiveUserId) {
      setPendingAction("apply");
      setEmailOtpModalOpen(true);
      return;
    }

    try {
      const payload = { postId: Number(currentJobId), userId: effectiveUserId, answers: [] };
      const response = await applyForJob(payload, token);
      const appliedDate = response?.data?.appliedJob?.created_at || new Date().toISOString();

      setIsApplied((prev) => ({ ...prev, [currentJobId]: true }));
      setAppliedDates((prev) => ({ ...prev, [currentJobId]: appliedDate }));
      setPostDetails((prev) => prev.map(p => p.id === currentJobId ? { ...p, applicantsCount: (Number(p.applicantsCount) || 0) + 1 } : p));

      CommonToaster("Marked as applied! Redirecting to employer website... 🚀", "success");
    } catch (error) {
      console.warn("External apply status note:", error);
      setIsApplied((prev) => ({ ...prev, [currentJobId]: true }));
    } finally {
      if (externalLink) {
        window.open(externalLink, '_blank');
      }
    }
  };

  const isValidResume = (r) => {
    if (!r) return false;
    const s = String(r).trim();
    return s !== "" && s !== "null" && s !== "undefined" && s !== "#" && s !== "false";
  };

  const checkHasScreeningQuestions = (job) => {
    const rawQuestions = job?.questions_with_ids || job?.questions || [];
    if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) return false;
    return rawQuestions.some((q) => {
      const qText = typeof q === "string" ? q : q?.question;
      return qText && String(qText).trim().length > 0;
    });
  };

  const checkCandidateResume = async (uid) => {
    try {
      const stored = typeof window !== "undefined" ? localStorage.getItem("loginDetails") : null;
      let storedParsed = null;
      if (stored) {
        try {
          storedParsed = JSON.parse(stored);
          if (isValidResume(storedParsed?.resume)) {
            setUserResume(storedParsed.resume);
            return storedParsed.resume;
          }
        } catch { }
      }
      const token = typeof window !== "undefined" ? localStorage.getItem("AccessToken") : null;
      const cleanUid = getCleanUserId(uid);
      if (token && cleanUid) {
        const res = await getUserProfile({ user_id: cleanUid });
        const rawData = res?.data?.data;
        const prof = Array.isArray(rawData) ? rawData[0] : rawData;
        const fetchedResume = prof?.resume || prof?.data?.resume;
        if (isValidResume(fetchedResume)) {
          setUserResume(fetchedResume);
          try {
            const currentDetails = storedParsed || JSON.parse(localStorage.getItem("loginDetails") || "{}");
            currentDetails.resume = fetchedResume;
            localStorage.setItem("loginDetails", JSON.stringify(currentDetails));
          } catch { }
          return fetchedResume;
        }
      }
    } catch (err) {
      console.warn("Could not check candidate resume:", err);
    }
    setUserResume(null);
    return null;
  };

  useEffect(() => {
    if (loginUserId) {
      checkCandidateResume(loginUserId);
    }
  }, [loginUserId]);

  const showDrawer = async () => {
    if (!isUserAuthenticated()) {
      setPendingAction("apply");
      setEmailOtpModalOpen(true);
      return;
    }

    const effectiveUserId = getCleanUserId();
    const existingResume = await checkCandidateResume(effectiveUserId);
    const hasScreeningQuestions = checkHasScreeningQuestions(postDetails[0]);

    // If candidate ALREADY has a resume:
    if (existingResume) {
      if (hasScreeningQuestions) {
        // Just show if questions are present!
        setOpenApplyNow(true);
      } else if (postDetails[0]?.apply_link) {
        // No questions & external link: direct redirect to employer site without showing drawer
        handleExternalEmployerApply(postDetails[0].apply_link, effectiveUserId);
      } else {
        // No questions & internal job: direct apply without showing drawer
        applyForJobData(effectiveUserId);
      }
      return;
    }

    // If candidate does NOT have a resume:
    // Open conversational apply drawer to prompt upload resume (and answer questions if any)
    setOpenApplyNow(true);
  };

  const onClose = () => {
    setOpenApplyNow(false);
    setAnswers("");
  };

  const handleLoginSuccess = (userDetails) => {
    const newUserId = userDetails?.id;
    if (newUserId) {
      setLoginUserId(newUserId);
      const currentJobId = postDetails[0]?.id || jobId;
      if (currentJobId) {
        checkIsJobAppliedData(currentJobId);
        checkIsJobSavedData(currentJobId);
      }
    }

    const actionToPerform = pendingAction;
    setPendingAction(null);

    if (actionToPerform === "apply") {
      setTimeout(async () => {
        const existingResume = await checkCandidateResume(newUserId);
        const hasScreeningQuestions = checkHasScreeningQuestions(postDetails[0]);

        if (existingResume) {
          if (hasScreeningQuestions) {
            setOpenApplyNow(true);
          } else if (postDetails[0]?.apply_link) {
            handleExternalEmployerApply(postDetails[0].apply_link, newUserId);
          } else {
            applyForJobData(newUserId);
          }
        } else {
          setOpenApplyNow(true);
        }
      }, 350);
    } else if (actionToPerform === "save") {
      const currentJobId = postDetails[0]?.id || jobId;
      if (currentJobId) {
        setTimeout(() => {
          handleWishlistToggle(currentJobId, newUserId);
        }, 350);
      }
    }
  };

  const checkIsJobSavedData = async (postId) => {
    const currentId = getCleanUserId();
    if (!currentId || !postId) return;
    const payload = { user_id: currentId, job_post_id: Number(postId) };
    try {
      const response = await checkIsJobSaved(payload);
      const saved = Boolean(response?.data?.data);
      setIsSaved((prev) => ({ ...prev, [postId]: saved }));
      setWishlistedJobs((prev) => {
        const updated = { ...prev, [postId]: saved };
        localStorage.setItem("wishlist", JSON.stringify(updated));
        return updated;
      });
    } catch (error) {
      setIsSaved((prev) => ({ ...prev, [postId]: false }));
      setWishlistedJobs((prev) => ({ ...prev, [postId]: false }));
    }
  };

  useEffect(() => {
    if (postDetails.length > 0) {
      const jobId = postDetails[0]?.id;
      if (jobId) {
        checkIsJobSavedData(jobId);
        getSavedJobsData();
      }
    }
  }, [postDetails]);

  const handleWishlistToggle = async (targetJobId, overrideUserId) => {
    const effectiveUserId = getCleanUserId(overrideUserId);

    if (!isUserAuthenticated() || !effectiveUserId) {
      setPendingAction("save");
      setAuthDrawerOpen(true);
      return;
    }

    const currentlySaved = Boolean(isSaved[targetJobId]);
    const nextSaved = !currentlySaved;

    // Optimistically update both states in sync with the button
    setIsSaved((prev) => ({ ...prev, [targetJobId]: nextSaved }));
    setWishlistedJobs((prev) => {
      const updated = { ...prev, [targetJobId]: nextSaved };
      localStorage.setItem("wishlist", JSON.stringify(updated));
      return updated;
    });

    try {
      if (nextSaved) {
        await saveJobPostData(targetJobId, effectiveUserId);
        CommonToaster("Added to wishlist ❤️", "success");
      } else {
        await removeSavedJobsData(targetJobId, effectiveUserId);
        CommonToaster("Removed from wishlist", "info");
      }
      await getSavedJobsData(effectiveUserId);
    } catch (error) {
      // Revert both states back to the previous server-backed state
      setIsSaved((prev) => ({ ...prev, [targetJobId]: currentlySaved }));
      setWishlistedJobs((prev) => {
        const updated = { ...prev, [targetJobId]: currentlySaved };
        localStorage.setItem("wishlist", JSON.stringify(updated));
        return updated;
      });
      const errorMsg = error?.response?.status === 401 ? "Please login to add wishlist" : "Failed to update wishlist";
      CommonToaster(errorMsg, "error");
    }
  };

  const saveJobPostData = async (jobId, overrideUserId) => {
    const effectiveUserId = getCleanUserId(overrideUserId);
    if (!effectiveUserId || !jobId) return;
    const payload = { user_id: effectiveUserId, job_post_id: Number(jobId) };
    return await saveJobPost(payload);
  };

  const getSavedJobsData = async (overrideUserId) => {
    const effectiveUserId = getCleanUserId(overrideUserId);
    if (!effectiveUserId) return;
    try {
      const response = await getSavedJobs({ user_id: effectiveUserId });
      const savedJobs = response?.data?.data || [];
      const jobMap = {};
      savedJobs.forEach((job) => { jobMap[job.job_post_id] = job.id; });
      setSavedJobMap(jobMap);
    } catch (error) {
      console.log("Get saved job error", error);
    }
  };

  const removeSavedJobsData = async (jobId, overrideUserId) => {
    const effectiveUserId = getCleanUserId(overrideUserId);
    if (!effectiveUserId || !jobId) {
      throw new Error("Missing user or job ID to remove saved job");
    }
    const savedJobId = savedJobMap[jobId];
    const params = savedJobId
      ? { id: savedJobId, user_id: effectiveUserId, job_post_id: Number(jobId) }
      : { user_id: effectiveUserId, job_post_id: Number(jobId) };
    return await removeSavedJobs(params);
  };

  const handleShare = (job) => {
    const jobLink = `${window.location.origin}${getJobDetailsUrl(job)}`;
    if (navigator.share) {
      navigator.share({ title: job.title, text: `Check out this job at ${job.company}!`, url: jobLink }).catch((err) => console.error("Share failed:", err));
    } else {
      navigator.clipboard.writeText(jobLink).then(() => { alert("Job link copied to clipboard!"); });
    }
  };

  const items = [
    { key: "1", label: "How do I apply for this job?", children: (<p>To apply, click on the <b>Apply Now</b> button on this page. If the employer has added screening questions, you will be asked to answer them before submitting your application. Once submitted, your profile will be shared directly with the recruiter.</p>) },
    { key: "2", label: "Do I need to be logged in to apply?", children: (<p>Yes. You must be logged in to apply for any job. Logging in allows recruiters to view your profile, track your application status, and contact you if you are shortlisted.</p>) },
    { key: "3", label: "Can I apply for the same job more than once?", children: (<p>No. Each candidate can apply only once for a job. If you have already applied, the <b>Apply Now</b> button will be disabled and marked as <b>Applied</b>.</p>) },
    { key: "4", label: "How can I check if my application was submitted successfully?", children: (<p>Once your application is submitted, you will see an <b>Applied</b> badge on the job page. You can also track all your applications from the <b> My Applications</b> section in your dashboard.</p>) },
    { key: "5", label: "What does ‘Saved Job’ or ‘Wishlist’ mean?", children: (<p>Saving a job allows you to bookmark it for later review. Saved jobs can be accessed anytime from your <b>Saved Jobs</b> section without having to search again.</p>) },
    { key: "6", label: "Who can see my application details?", children: (<p>Only the employer who posted the job can view your application details, including your profile information and answers to screening questions. Your data is kept secure and confidential.</p>) },
    { key: "7", label: "What happens after I apply?", children: (<p>After applying, your profile is reviewed by the recruiter. If shortlisted, they may contact you via email or phone for further steps such as interviews or assessments.</p>) },
    { key: "8", label: "Can I edit my answers after applying?", children: (<p>No. Once an application is submitted, answers cannot be edited. Please review all your responses carefully before submitting.</p>) },
    { key: "9", label: "What does ‘Expired’ job status mean?", children: (<p>An <b>Expired</b> status means the application deadline has passed and the job is no longer accepting applications. You can still view the job details but cannot apply.</p>) },
    { key: "10", label: "Is applying for jobs on CareerFast free?", children: (<p>Yes. Applying for jobs on CareerFast is completely free for candidates. There are no hidden charges for job applications.</p>) },
  ];

  if (loading) {
    return (
      <>
        <Header noSticky={true} />
        <main className="njd-page-wrapper">
          <div className="njd-container">
            <Row gutter={[24, 20]}>
              <Col lg={17} md={24} xs={24}>
                {/* Header Card Skeleton */}
                <div className="njd-header-card njd-skeleton-card">
                  <div className="njd-skeleton-top-row">
                    <div className="njd-skeleton-info">
                      <div className="njd-shimmer njd-skel-title" />
                      <div className="njd-skel-company-row">
                        <div className="njd-shimmer njd-skel-company" />
                        <div className="njd-shimmer njd-skel-rating" />
                      </div>
                      <div className="njd-skel-stats-row">
                        <div className="njd-skel-stat-item">
                          <div className="njd-shimmer njd-skel-icon" />
                          <div className="njd-shimmer njd-skel-stat-text" style={{ width: 85 }} />
                        </div>
                        <div className="njd-stat-sep" />
                        <div className="njd-skel-stat-item">
                          <div className="njd-shimmer njd-skel-icon" />
                          <div className="njd-shimmer njd-skel-stat-text" style={{ width: 100 }} />
                        </div>
                        <div className="njd-stat-sep" />
                        <div className="njd-skel-stat-item">
                          <div className="njd-shimmer njd-skel-icon" />
                          <div className="njd-shimmer njd-skel-stat-text" style={{ width: 90 }} />
                        </div>
                      </div>
                    </div>
                    <div className="njd-shimmer njd-skel-logo" />
                  </div>

                  <div className="njd-skel-footer-row">
                    <div className="njd-skel-meta-group">
                      <div className="njd-shimmer njd-skel-meta-pill" style={{ width: 110 }} />
                      <div className="njd-shimmer njd-skel-meta-pill" style={{ width: 90 }} />
                      <div className="njd-shimmer njd-skel-meta-pill" style={{ width: 95 }} />
                    </div>
                    <div className="njd-skel-action-btns">
                      <div className="njd-shimmer njd-skel-btn-apply" />
                      <div className="njd-shimmer njd-skel-btn-save" />
                      <div className="njd-shimmer njd-skel-btn-share" />
                    </div>
                  </div>
                </div>

                {/* Main Card Skeleton (Description, Skills, Details) */}
                <div className="njd-main-card njd-skeleton-card">
                  {/* Job Description Section */}
                  <div className="njd-shimmer njd-skel-section-title" style={{ width: 160 }} />
                  <div className="njd-skel-paragraph">
                    <div className="njd-shimmer njd-skel-line" style={{ width: '100%' }} />
                    <div className="njd-shimmer njd-skel-line" style={{ width: '97%' }} />
                    <div className="njd-shimmer njd-skel-line" style={{ width: '92%' }} />
                    <div className="njd-shimmer njd-skel-line" style={{ width: '75%' }} />
                  </div>

                  <div className="njd-skel-paragraph" style={{ marginTop: 18 }}>
                    <div className="njd-shimmer njd-skel-line" style={{ width: '99%' }} />
                    <div className="njd-shimmer njd-skel-line" style={{ width: '94%' }} />
                    <div className="njd-shimmer njd-skel-line" style={{ width: '60%' }} />
                  </div>

                  {/* Key Skills Section */}
                  <div className="njd-skel-divider" />
                  <div className="njd-shimmer njd-skel-section-title" style={{ width: 120 }} />
                  <div className="njd-skel-skills-wrap">
                    <div className="njd-shimmer njd-skel-skill-chip" style={{ width: 90 }} />
                    <div className="njd-shimmer njd-skel-skill-chip" style={{ width: 120 }} />
                    <div className="njd-shimmer njd-skel-skill-chip" style={{ width: 85 }} />
                    <div className="njd-shimmer njd-skel-skill-chip" style={{ width: 105 }} />
                    <div className="njd-shimmer njd-skel-skill-chip" style={{ width: 130 }} />
                    <div className="njd-shimmer njd-skel-skill-chip" style={{ width: 95 }} />
                  </div>

                  {/* Job Details Section */}
                  <div className="njd-skel-divider" />
                  <div className="njd-shimmer njd-skel-section-title" style={{ width: 130 }} />
                  <div className="njd-skel-grid">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <div key={i} className="njd-skel-grid-item">
                        <div className="njd-shimmer njd-skel-grid-label" />
                        <div className="njd-shimmer njd-skel-grid-value" />
                      </div>
                    ))}
                  </div>
                </div>
              </Col>

              <Col lg={7} md={24} xs={24}>
                <div className="njd-sidebar-sticky">
                  {/* Related Jobs Skeleton Card */}
                  <div className="njd-sidebar-card njd-skeleton-card">
                    <div className="njd-shimmer njd-skel-section-title" style={{ width: 120, marginBottom: 18 }} />
                    <div className="njd-skel-related-list">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="njd-skel-related-item">
                          <div className="njd-shimmer njd-skel-related-logo" />
                          <div className="njd-skel-related-body">
                            <div className="njd-shimmer njd-skel-line" style={{ width: '85%', height: 14, marginBottom: 6 }} />
                            <div className="njd-shimmer njd-skel-line" style={{ width: '60%', height: 12, marginBottom: 6 }} />
                            <div className="njd-shimmer njd-skel-line" style={{ width: '70%', height: 11 }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recommended Courses Skeleton Card */}
                  <div className="njd-sidebar-card njd-skeleton-card" style={{ marginTop: 16 }}>
                    <div className="njd-shimmer njd-skel-section-title" style={{ width: 160, marginBottom: 18 }} />
                    <div className="njd-skel-related-list">
                      {[1, 2].map((i) => (
                        <div key={i} className="njd-skel-related-item">
                          <div className="njd-shimmer njd-skel-course-img" />
                          <div className="njd-skel-related-body">
                            <div className="njd-shimmer njd-skel-line" style={{ width: '90%', height: 14, marginBottom: 6 }} />
                            <div className="njd-shimmer njd-skel-line" style={{ width: '50%', height: 12, marginBottom: 6 }} />
                            <div className="njd-shimmer njd-skel-line" style={{ width: '65%', height: 11 }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </Col>
            </Row>
          </div>
        </main>
      </>
    );
  }

  if (!loading && postDetails.length === 0) {
    return (
      <>
        <Header noSticky={true} />
        <main className="njd-page-wrapper">
          <div className="njd-container" style={{ maxWidth: '800px', margin: '60px auto', textAlign: 'center', background: '#fff', padding: '48px 32px', borderRadius: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}>
            <div style={{ width: '64px', height: '64px', background: '#FEF3C7', color: '#D97706', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', fontSize: '28px' }}>
              🔒
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#1E293B', marginBottom: '12px' }}>
              Job Post Pending Approval or Access Restricted
            </h2>
            <p style={{ fontSize: '14.5px', color: '#64748B', lineHeight: '1.6', maxWidth: '540px', margin: '0 auto 24px' }}>
              This job posting is currently under review or requires administrator preview access. Authorized administrators can view this listing using the secure Preview link from the Admin Dashboard.
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <a href="/jobs" style={{ padding: '10px 24px', background: '#0A66C2', color: '#fff', borderRadius: '12px', fontWeight: 600, textDecoration: 'none' }}>
                Browse Active Jobs
              </a>
              <a href="/" style={{ padding: '10px 24px', background: '#F1F5F9', color: '#334155', borderRadius: '12px', fontWeight: 600, textDecoration: 'none' }}>
                Go to Home
              </a>
            </div>
          </div>
        </main>
      </>
    );
  }

  const job = postDetails[0];

  return (
    <>
      <Header noSticky={true} />

      {/* Sticky Compact Action Bar (Naukri style shown on scroll) */}
      {job && (
        <div className={`njd-sticky-top-bar ${showStickyBar ? "njd-sticky-visible" : ""}`}>
          <div className="njd-sticky-bar-container">
            <div className="njd-sticky-left">
              <div className="njd-sticky-logo-wrap">
                {job.logo ? (
                  <img
                    src={getImageUrl(job.logo)}
                    alt={job.company}
                    className="njd-sticky-logo"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = typeof logo === "string" ? logo : logo?.src;
                    }}
                  />
                ) : (
                  <div className="njd-sticky-logo-placeholder">
                    {job.company ? job.company.charAt(0).toUpperCase() : "C"}
                  </div>
                )}
              </div>
              <div className="njd-sticky-info">
                <div className="njd-sticky-title" title={job.title}>
                  {job.title}
                </div>
                <div className="njd-sticky-subtitle">
                  <span className="njd-sticky-company">{job.company}</span>
                  <span className="njd-sticky-rating">
                    <span className="njd-sticky-star">★</span> {job.rating || "3.6"}
                  </span>
                  <span className="njd-sticky-sep">|</span>
                  <span className="njd-sticky-reviews">
                    {job.reviews_count ? `${job.reviews_count} Reviews` : "9.3K Reviews"}
                  </span>
                </div>
              </div>
            </div>

            <div className="njd-sticky-right">
              <button
                type="button"
                className={`njd-sticky-alert-btn ${isAlertActive ? "active" : ""}`}
                onClick={handleOpenAlertModal}
                title={isAlertActive ? "Job alert is active for this role. Click to view or update." : "Send me jobs like this"}
              >
                {isAlertActive ? (
                  <>
                    <FaCheckCircle style={{ color: "#10b981", marginRight: 6, fontSize: "13px" }} />
                    Alert Active
                  </>
                ) : (
                  "Send me jobs like this"
                )}
              </button>
              {!loginUserId ? (
                <button
                  type="button"
                  className="njd-sticky-apply-btn"
                  onClick={() => {
                    setPendingAction("apply");
                    setEmailOtpModalOpen(true);
                  }}
                >
                  Apply Now
                </button>
              ) : (
                <button
                  type="button"
                  className={`njd-sticky-apply-btn ${isApplied[job.id] ? "applied" : ""}`}
                  onClick={showDrawer}
                  disabled={job.status === "Expired" || isApplied[job.id]}
                  style={
                    job.status === "Expired"
                      ? { cursor: "not-allowed", opacity: 0.6, background: "#a0a0a0" }
                      : isApplied[job.id]
                        ? { background: "#10b981", backgroundColor: "#10b981", borderColor: "#10b981", color: "#ffffff", opacity: 1, cursor: "default" }
                        : {}
                  }
                >
                  {job.status === "Expired" ? (
                    "Expired"
                  ) : isApplied[job.id] ? (
                    "Applied"
                  ) : (
                    "Apply"
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Job Alert Modal */}
      {job && (
        <Modal
          open={isAlertModalOpen}
          onCancel={() => setIsAlertModalOpen(false)}
          footer={null}
          centered
          className="njd-alert-modal"
          width={520}
        >
          <div className="njd-alert-header">
            <div className="njd-alert-icon-wrap">
              🔔
            </div>
            <div>
              <h3 className="njd-alert-title">Send me jobs like this</h3>
              <p className="njd-alert-subtitle" style={{ margin: 0 }}>
                Get matching jobs delivered right to your inbox & WhatsApp
              </p>
            </div>
          </div>

          <div className="njd-alert-job-summary" style={{ marginTop: 16 }}>
            <div className="njd-alert-job-title">{job.title}</div>
            <div className="njd-alert-job-meta">
              <span>🏢 <strong>{job.company}</strong></span>
              {job.location && <span>📍 {job.location}</span>}
              <span>💼 {isInternshipOpportunity(job) ? "Internship" : (job.eligibility || formatExperienceDisplay(job.experience_required, job.experience_type, job))}</span>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCreateAlertSubmit();
            }}
          >
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                Email Address <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <Input
                size="large"
                placeholder="name@example.com"
                value={alertEmail}
                onChange={(e) => setAlertEmail(e.target.value)}
                style={{ borderRadius: 10 }}
                type="email"
                required
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                WhatsApp / Mobile Number <span style={{ color: '#94a3b8', fontWeight: 400 }}>(Optional for instant alerts)</span>
              </label>
              <Input
                size="large"
                placeholder="+91 98765 43210"
                value={alertPhone}
                onChange={(e) => setAlertPhone(e.target.value)}
                style={{ borderRadius: 10 }}
              />
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 8 }}>
                Notification Frequency
              </label>
              <Radio.Group
                value={alertFrequency}
                onChange={(e) => setAlertFrequency(e.target.value)}
                style={{ display: 'flex', gap: 16 }}
              >
                <Radio value="Daily">Daily Alerts (Recommended)</Radio>
                <Radio value="Weekly">Weekly Digest</Radio>
              </Radio.Group>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
              <Button
                size="large"
                onClick={() => setIsAlertModalOpen(false)}
                style={{ borderRadius: 10, flex: 1 }}
              >
                Cancel
              </Button>
              <Button
                type="primary"
                size="large"
                htmlType="submit"
                loading={alertSubmitting}
                className="njd-alert-submit-btn"
                style={{ flex: 1.5 }}
              >
                {isAlertActive ? "Update Job Alert" : "Create Job Alert"}
              </Button>
            </div>

            <div style={{ textAlign: 'center', marginTop: 14 }}>
              <a
                href={`/jobs?search=${encodeURIComponent(job.title)}`}
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: 12.5, color: '#5f2eea', fontWeight: 600, textDecoration: 'none' }}
              >
                Explore similar jobs active right now →
              </a>
            </div>
          </form>
        </Modal>
      )}

      <main className="njd-page-wrapper">
        <div className="njd-container">
          <Row gutter={24}>
            {/* Left Column */}
            <Col lg={17} md={24}>
              {job && (
                <>
                  {isPreview && (
                    <div style={{
                      background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
                      border: '1px solid #93C5FD',
                      borderRadius: '16px',
                      padding: '14px 20px',
                      marginBottom: '20px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '12px',
                      boxShadow: '0 2px 10px rgba(10, 102, 194, 0.08)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span style={{ background: '#0A66C2', color: '#fff', fontSize: '11px', fontWeight: 600, padding: '4px 10px', borderRadius: '20px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                          Admin Preview Mode
                        </span>
                        <span style={{ fontSize: '13.5px', color: '#1E40AF', fontWeight: 600 }}>
                          {(job.approval_status === 'pending' || job.approval_status === 'Pending' || job.is_approved === 0) ? (
                            <>This job post is currently <span style={{ color: "#b45309 ", fontWeight: 700 }}>Pending Approval</span> and visible only with this secure preview token.</>
                          ) : (
                            <>Viewing job post in <span style={{ color: "#0A66C2", fontWeight: 700 }}>Admin Preview Mode</span> (Status: <span style={{ color: job.status === 'Live' || job.approval_status === 'approved' ? '#047857' : '#b45309', fontWeight: 700 }}>{job.approval_status || job.status || 'Active'}</span>).</>
                          )}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '12px', color: '#3B82F6', background: '#FFFFFF', padding: '4px 12px', borderRadius: '10px', border: '1px solid #BFDBFE', fontWeight: 600 }}>
                          Job ID #{job.id}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="njd-header-card">
                    <div className="njd-header-top-row">
                      <div className="njd-header-main-info" style={{ flex: 1, minWidth: 0 }}>
                        <h1 className="njd-job-title">{job.title}</h1>
                        <a href="#" className="njd-company-link">{job.company}</a>

                        <div className="njd-header-stats" style={job.is_walk_in ? { borderBottom: 'none', paddingBottom: '10px' } : {}}>
                          <div className="njd-stat-item">
                            <MdOutlineWorkOutline className="njd-stat-icon" />
                            <span>{isInternshipOpportunity(job) ? "Internship" : (job.eligibility || formatExperienceDisplay(job.experience_required, job.experience_type, job))}</span>
                          </div>
                          <div className="njd-stat-sep"></div>
                          <div className="njd-stat-item">
                            <MdCurrencyRupee className="njd-stat-icon" />
                            <span>{job.salary || "Not Disclosed"}</span>
                          </div>
                          <div className="njd-stat-sep"></div>
                          <div className="njd-stat-item">
                            <MdOutlineLocationOn className="njd-stat-icon" />
                            <span>{job.location}</span>
                          </div>
                        </div>
                      </div>
                      {job.logo && (
                        <div className="njd-header-logo-wrapper">
                          <img src={getImageUrl(job.logo)} alt={job.company} className="njd-header-logo" onError={(e) => { e.target.onerror = null; e.target.style.display = 'none'; }} />
                        </div>
                      )}
                    </div>

                    {Boolean(job.is_walk_in) && (
                      <div className="njd-header-walk-in">
                        <h3 className="njd-walk-in-title">Time and Venue</h3>

                        {(job.walk_in_start_date || job.walk_in_start_time) && (
                          <div className="njd-walk-in-row">
                            <MdOutlineAccessTime className="njd-walk-in-row-icon" />
                            <span>
                              {job.walk_in_start_date && new Date(job.walk_in_start_date).toLocaleDateString("en-GB", { day: 'numeric', month: 'long' })}
                              {job.walk_in_end_date && ` - ${new Date(job.walk_in_end_date).toLocaleDateString("en-GB", { day: 'numeric', month: 'long' })}`}
                              {job.walk_in_start_date && job.walk_in_start_time && ` , `}
                              {job.walk_in_start_time && `${job.walk_in_start_time}`}
                              {job.walk_in_end_time && ` - ${job.walk_in_end_time}`}
                            </span>
                          </div>
                        )}

                        {job.venue_address && (
                          <div className="njd-walk-in-row">
                            <MdOutlineLocationOn className="njd-walk-in-row-icon" />
                            <span>{job.venue_address}</span>
                          </div>
                        )}

                        {(job.recruiter_name || job.mobile_number) && (
                          <div className="njd-walk-in-row">
                            <MdOutlinePhone className="njd-walk-in-row-icon" />
                            <span>Contact - {job.recruiter_name || "HR"} {job.mobile_number && `( ${job.mobile_number} )`}</span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="njd-header-footer" style={job.is_walk_in ? { borderTop: '1px solid var(--njd-border)', paddingTop: '20px', marginTop: '15px' } : {}}>
                      <div className="njd-post-details">
                        <span>Posted: <strong>{job.daysLeft === "Expired" ? "Expired" : job.created_date ? formatDistanceToNow(new Date(job.created_date), { addSuffix: true }) : "Few days ago"}</strong></span>
                        <span>Openings: <strong>{job.openings || 1}</strong></span>
                        <span>Applicants: <strong>{job.applicantsCount}</strong></span>
                      </div>
                      <div className="njd-action-btns">
                        {!loginUserId ? (
                          <button
                            type="button"
                            className="njd-apply-btn"
                            onClick={() => {
                              setPendingAction("apply");
                              setEmailOtpModalOpen(true);
                            }}
                          >
                            Apply Now
                          </button>
                        ) : (
                          <>
                            <Tooltip title={job.status === "Expired" ? "This job has expired and is no longer accepting applications." : isApplied[job.id] ? `Applied on ${new Date(appliedDates[job.id]).toLocaleDateString("en-GB")}` : "Apply for this job"}>
                              <button
                                className={`njd-apply-btn ${isApplied[job.id] ? "applied" : ""}`}
                                onClick={showDrawer}
                                disabled={job.status === "Expired" || isApplied[job.id]}
                                style={
                                  job.status === "Expired"
                                    ? { cursor: 'not-allowed', opacity: 0.6, background: '#a0a0a0', borderColor: '#a0a0a0' }
                                    : isApplied[job.id]
                                      ? { background: '#10b981', backgroundColor: '#10b981', borderColor: '#10b981', color: '#ffffff', opacity: 1, cursor: 'default' }
                                      : {}
                                }
                              >
                                {job.status === "Expired" ? (
                                  <span>Expired</span>
                                ) : isApplied[job.id] ? (
                                  <span>Applied</span>
                                ) : job.apply_link ? (
                                  <>
                                    <span>Apply on Employer Site</span>
                                    <ExternalLink size={14} />
                                  </>
                                ) : (
                                  "Apply"
                                )}
                              </button>
                            </Tooltip>
                            <Tooltip title={isSaved[job.id] ? "Unsave this job" : "Save this job"}>
                              <button
                                className={`njd-save-btn ${isSaved[job.id] ? "is-saved" : ""}`}
                                onClick={() => handleWishlistToggle(job.id)}
                              >
                                <Bookmark
                                  size={15}
                                  strokeWidth={2}
                                  fill={isSaved[job.id] ? "currentColor" : "none"}
                                />
                                <span>{isSaved[job.id] ? "Saved" : "Save"}</span>
                              </button>
                            </Tooltip>
                            <Tooltip title="Share this job">
                              <button className="njd-save-btn-share" onClick={() => handleShare(job)}>
                                <Share2 size={17} strokeWidth={2} />
                              </button>
                            </Tooltip>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <CriticalProfileAlert variant="job-details" />

                  <div className="njd-main-card">
                    <h2 className="njd-section-title">Job description</h2>
                    <div
                      className="njd-jd-text ql-editor rich-text"
                      dangerouslySetInnerHTML={{
                        __html: sanitizeHtml(
                          (job.job_description && job.job_description.trim())
                            ? job.job_description
                            : (job.seo_description ? `<p>${job.seo_description}</p>` : '<p class="text-slate-500 italic">No detailed description available.</p>')
                        )
                      }}
                    />
                    <div className="njd-section-divider"></div>
                    <h3 className="njd-section-title">Job Details</h3>
                    <div className="njd-role-details">
                      {job.role && <div className="njd-role-item"><span className="njd-role-label">Role:</span><span className="njd-role-value">{job.role}</span></div>}
                      {job.industry && <div className="njd-role-item"><span className="njd-role-label">Industry Type:</span><span className="njd-role-value">{job.industry}</span></div>}
                      {job.job_category && <div className="njd-role-item"><span className="njd-role-label">Department:</span>
                        <div className="njd-skills-container" style={{ marginTop: '4px', gap: '6px' }}>
                          {(Array.isArray(job.job_category) ? job.job_category : [job.job_category]).map((item, index) => (
                            <span key={index} className="njd-skill-tag" style={{ padding: '4px 12px', fontSize: '12px' }}>{String(item).trim()}</span>
                          ))}
                        </div>
                      </div>}
                      {job.employment_type && <div className="njd-role-item"><span className="njd-role-label">Employment Type:</span><span className="njd-role-value">{job.employment_type}</span></div>}
                      {job.type && <div className="njd-role-item"><span className="njd-role-label">Job Nature:</span><span className="njd-role-value">{job.type}</span></div>}
                      {Boolean(job.duration_period) && job.duration_period !== "Permanent" && job.duration_period !== "0" && <div className="njd-role-item"><span className="njd-role-label">Duration:</span><span className="njd-role-value">{job.duration_period}</span></div>}
                      {Boolean(job.working_days) && job.working_days !== "0" && <div className="njd-role-item"><span className="njd-role-label">Working Days:</span><span className="njd-role-value">{job.working_days}</span></div>}
                      {Boolean(job.willing_to_relocate) && <div className="njd-role-item"><span className="njd-role-label">Willing to Relocate:</span><span className="njd-role-value">Yes</span></div>}
                      {job.raw_workplace_type === "Hybrid" && job.hybrid_policy && <div className="njd-role-item"><span className="njd-role-label">Hybrid Policy:</span><span className="njd-role-value">{job.hybrid_policy}</span></div>}
                      {job.diversity_hiring && job.diversity_hiring.length > 0 && <div className="njd-role-item"><span className="njd-role-label">Diversity Hiring:</span><span className="njd-role-value">{Array.isArray(job.diversity_hiring) ? job.diversity_hiring.join(", ") : job.diversity_hiring}</span></div>}
                      {job.educational_qualification && job.educational_qualification.length > 0 && <div className="njd-role-item" style={{ gridColumn: '1 / -1' }}><span className="njd-role-label">Education:</span>
                        <div className="njd-skills-container" style={{ marginTop: '4px', gap: '6px' }}>
                          {(Array.isArray(job.educational_qualification) ? job.educational_qualification : [job.educational_qualification]).map((item, index) => (
                            <span key={index} className="njd-skill-tag" style={{ padding: '4px 12px', fontSize: '12px' }}>{String(item).trim()}</span>
                          ))}
                        </div>
                      </div>}
                      {job.languages && job.languages.length > 0 && <div className="njd-role-item" style={{ gridColumn: '1 / -1' }}><span className="njd-role-label">Languages Known:</span>
                        <div className="njd-skills-container" style={{ marginTop: '4px', gap: '6px' }}>
                          {(Array.isArray(job.languages) ? job.languages : [job.languages]).map((item, index) => (
                            <span key={index} className="njd-skill-tag" style={{ padding: '4px 12px', fontSize: '12px' }}>{String(item).trim()}</span>
                          ))}
                        </div>
                      </div>}
                      {job.candidate_industry && job.candidate_industry.length > 0 && <div className="njd-role-item" style={{ gridColumn: '1 / -1' }}><span className="njd-role-label">Candidate Industry:</span>
                        <div className="njd-skills-container" style={{ marginTop: '4px', gap: '6px' }}>
                          {(Array.isArray(job.candidate_industry) ? job.candidate_industry : [job.candidate_industry]).map((item, index) => (
                            <span key={index} className="njd-skill-tag" style={{ padding: '4px 12px', fontSize: '12px' }}>{String(item).trim()}</span>
                          ))}
                        </div>
                      </div>}
                      {job.variable_amount && <div className="njd-role-item"><span className="njd-role-label">Variable Component:</span><span className="njd-role-value">{job.variable_amount}</span></div>}
                      {job.bonus_amount && <div className="njd-role-item"><span className="njd-role-label">Bonus/Perks:</span><span className="njd-role-value">{job.bonus_amount}</span></div>}
                    </div>
                    {job.skills && job.skills.length > 0 && (
                      <div className="njd-key-skills" style={{ marginTop: '30px' }}>
                        <h3 className="njd-section-title">Key Skills</h3>
                        <div className="njd-skills-container">
                          {(Array.isArray(job.skills) ? job.skills : job.skills.split(',')).map((skill, index) => (
                            <span key={index} className="njd-skill-tag">{String(skill).trim()}</span>
                          ))}
                        </div>
                      </div>
                    )}


                  </div>


                  <div>
                    <div className="njd-sidebar-card">
                      <h3 className="njd-sidebar-title">About Company</h3>
                      {job?.logo && <img src={getImageUrl(job.logo)} alt={job.company} className="njd-sidebar-logo" onError={(e) => { e.target.onerror = null; e.target.style.display = 'none'; }} />}
                      {job?.company && <div className="njd-company-name">{job.company}</div>}
                      <div className="njd-company-desc">{job?.company_description || job?.about_us ? <span dangerouslySetInnerHTML={{ __html: job.company_description || job.about_us }}></span> : `${job?.company ? job.company + " " : ""}is a global leader in digital transformation, providing a range of services from consulting to technology solutions.`}</div>
                      <a href="#" style={{ color: '#5f2eea', fontWeight: '600', fontSize: '13px' }}>Company Info</a>
                    </div>
                    {job.benefits && job.benefits.length > 0 && (
                      <div className="njd-sidebar-card" style={{ background: '#fdfaff' }}>
                        <h3 className="njd-sidebar-title">Job Benefits</h3>
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                          {Array.isArray(job.benefits) ? job.benefits.map((benefit, index) => (
                            <div key={index} className="njd-stat-item" style={{ fontSize: '14px', alignItems: 'center' }}>
                              <FaCheckCircle style={{ color: '#52c41a', marginRight: '5px' }} /> {benefit}
                            </div>
                          )) : (
                            <div className="njd-stat-item" style={{ fontSize: '14px', alignItems: 'center' }}>
                              <FaCheckCircle style={{ color: '#52c41a', marginRight: '5px' }} /> {job.benefits}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                    <div className="njd-sidebar-card">
                      <h3 className="njd-sidebar-title">Beware of Impostors!</h3>
                      <div className="njd-company-desc">Careerfast never charges candidates any fee to apply for jobs, attend interviews, receive an offer, or secure employment. If anyone asks you for money, bank details, OTPs, or other sensitive information in exchange for a job opportunity, do not make any payment or share your details. It may be a scam. If you receive a suspicious request, please report it to Careerfast immediately.</div>
                    </div>
                  </div>

                  <div className="njd-main-card">
                    <h2 className="njd-section-title">FAQs & Discussions</h2>
                    <Collapse items={items} expandIconPosition="end" bordered={false} style={{ background: "transparent" }}
                      expandIcon={({ isActive }) => isActive ? (<MinusCircleFilled style={{ color: "#5f2eea", fontSize: "18px" }} />) : (<PlusCircleFilled style={{ color: "#5f2eea", fontSize: "18px" }} />)}
                    />
                  </div>
                </>
              )}
            </Col>

            {/* Right Column */}
            <Col lg={7} md={24}>
              <div className="njd-sidebar-sticky">
                {sidebarLoading ? (
                  <>
                    <div className="njd-sidebar-card njd-skeleton-card">
                      <div className="njd-shimmer njd-skel-section-title" style={{ width: 120, marginBottom: 18 }} />
                      <div className="njd-skel-related-list">
                        {[1, 2, 3].map((i) => (
                          <div key={i} className="njd-skel-related-item">
                            <div className="njd-shimmer njd-skel-related-logo" />
                            <div className="njd-skel-related-body">
                              <div className="njd-shimmer njd-skel-line" style={{ width: '85%', height: 14, marginBottom: 6 }} />
                              <div className="njd-shimmer njd-skel-line" style={{ width: '60%', height: 12, marginBottom: 6 }} />
                              <div className="njd-shimmer njd-skel-line" style={{ width: '70%', height: 11 }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="njd-sidebar-card njd-skeleton-card" style={{ marginTop: '16px' }}>
                      <div className="njd-shimmer njd-skel-section-title" style={{ width: 160, marginBottom: 18 }} />
                      <div className="njd-skel-related-list">
                        {[1, 2].map((i) => (
                          <div key={i} className="njd-skel-related-item">
                            <div className="njd-shimmer njd-skel-course-img" />
                            <div className="njd-skel-related-body">
                              <div className="njd-shimmer njd-skel-line" style={{ width: '90%', height: 14, marginBottom: 6 }} />
                              <div className="njd-shimmer njd-skel-line" style={{ width: '50%', height: 12, marginBottom: 6 }} />
                              <div className="njd-shimmer njd-skel-line" style={{ width: '65%', height: 11 }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Get your dream job in 3 simple steps */}
                    <div className="njd-steps-card">
                      <h3 className="njd-steps-title">Get your dream job in 3 simple steps:</h3>
                      <div className="njd-steps-track">
                        <div className="njd-steps-line" />
                        <div className="njd-step-node">
                          <div className="njd-step-circle">
                            <Briefcase size={17} />
                          </div>
                          <span className="njd-step-label">Apply for job</span>
                        </div>
                        <div className="njd-step-node">
                          <div className="njd-step-circle">
                            <User size={17} />
                          </div>
                          <span className="njd-step-label">Create profile</span>
                        </div>
                        <div className="njd-step-node">
                          <div className="njd-step-circle">
                            <Phone size={17} />
                          </div>
                          <span className="njd-step-label">Schedule interview</span>
                        </div>
                        <div className="njd-step-node">
                          <div className="njd-step-circle njd-step-circle-rocket">
                            <Rocket size={18} />
                          </div>
                          <span className="njd-step-label">Get hired</span>
                        </div>
                      </div>
                    </div>

                    {relatedJobs.length > 0 && (
                      <div className="njd-sidebar-card njd-similar-card">
                        <h3 className="njd-sidebar-title">Related Jobs</h3>
                        <div className="njd-similar-list">
                          {relatedJobs.slice(0, visibleJobsCount).map((rJob, idx) => {
                            const cleanCityLoc = rJob.location
                              ? rJob.location.replace(/^(In Office|Hybrid|Remote|Work from Home|On Field)\s*•\s*/i, "").trim()
                              : "Location not specified";
                            const shortEmpType = rJob.employment_type
                              ? String(rJob.employment_type).split(",")[0].trim()
                              : (rJob.type || "Full Time");
                            const workplaceLabel = rJob.raw_workplace_type || "In Office";
                            const isRemote = workplaceLabel.toLowerCase().includes("remote");

                            return (
                              <a href={getJobDetailsUrl(rJob)} key={rJob.id || idx} className="njd-similar-item">
                                <div className="njd-similar-top">
                                  <div className="njd-similar-logo-box">
                                    {rJob.logo ? (
                                      <img
                                        src={getImageUrl(rJob.logo)}
                                        alt={rJob.company}
                                        className="njd-similar-logo"
                                        onError={(e) => {
                                          e.target.onerror = null;
                                          e.target.style.display = 'none';
                                        }}
                                      />
                                    ) : (
                                      <div className="njd-similar-logo-fallback">
                                        {rJob.company ? rJob.company.charAt(0).toUpperCase() : "C"}
                                      </div>
                                    )}
                                  </div>
                                  <div className="njd-similar-head">
                                    <h4 className="njd-similar-title">{rJob.title}</h4>
                                    <div className="njd-similar-company">{rJob.company}</div>
                                  </div>
                                  <ChevronRight size={18} className="njd-similar-chevron" />
                                </div>

                                <div className="njd-similar-meta">
                                  <div className="njd-similar-meta-row">
                                    <MapPin size={13} className="njd-similar-meta-icon" />
                                    <span className="njd-similar-meta-text">{cleanCityLoc}</span>
                                  </div>
                                  <div className="njd-similar-meta-row">
                                    <Banknote size={13} className="njd-similar-meta-icon" />
                                    <span className="njd-similar-meta-text">{rJob.salary || "Not Disclosed"}</span>
                                  </div>
                                </div>

                                <div className="njd-similar-pills">
                                  <span className="njd-similar-pill">
                                    {isRemote ? <Laptop size={11} /> : <Building2 size={11} />}
                                    <span>{workplaceLabel}</span>
                                  </span>
                                  <span className="njd-similar-pill">
                                    <Briefcase size={11} />
                                    <span>{shortEmpType}</span>
                                  </span>
                                  {rJob.eligibility && (
                                    <span className="njd-similar-pill">
                                      <Clock size={11} />
                                      <span>{rJob.eligibility}</span>
                                    </span>
                                  )}
                                </div>
                              </a>
                            );
                          })}
                        </div>

                        {relatedJobs.length > 3 && (
                          <div className="njd-similar-toggle-row">
                            {visibleJobsCount < relatedJobs.length && (
                              <button
                                type="button"
                                className="njd-similar-toggle-btn"
                                onClick={() => setVisibleJobsCount((prev) => Math.min(prev + 2, relatedJobs.length))}
                              >
                                <span>Show More</span>
                                <ChevronDown size={15} />
                              </button>
                            )}
                            {visibleJobsCount > 3 && (
                              <button
                                type="button"
                                className="njd-similar-toggle-btn njd-similar-toggle-less"
                                onClick={() => setVisibleJobsCount(3)}
                              >
                                <span>Show Less</span>
                                <ChevronUp size={15} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {courses.length > 0 && (
                      <div className="njd-sidebar-card njd-similar-card" style={{ marginTop: '16px' }}>
                        <h3 className="njd-sidebar-title">Related Courses</h3>
                        <div className="njd-similar-list">
                          {courses.slice(0, visibleCoursesCount).map((course, idx) => {
                            const courseLink = `/courses/${course.slug || generateSlug(course.title) + '-' + course.id}`;
                            return (
                              <a href={courseLink} key={course.id || idx} className="njd-similar-item">
                                <div className="njd-similar-top">
                                  <div className="njd-similar-logo-box njd-similar-course-box">
                                    {course.image ? (
                                      <img
                                        src={getImageUrl(course.image)}
                                        alt={course.title}
                                        className="njd-similar-course-img"
                                        onError={(e) => {
                                          e.target.onerror = null;
                                          e.target.style.display = 'none';
                                        }}
                                      />
                                    ) : (
                                      <div className="njd-similar-logo-fallback">
                                        <GraduationCap size={18} />
                                      </div>
                                    )}
                                  </div>
                                  <div className="njd-similar-head">
                                    <h4 className="njd-similar-title njd-similar-course-title">{course.title}</h4>
                                    {course.category && (
                                      <div className="njd-similar-company">{course.category}</div>
                                    )}
                                  </div>
                                  <ChevronRight size={18} className="njd-similar-chevron" />
                                </div>

                                <div className="njd-similar-pills">
                                  {course.category && (
                                    <span className="njd-similar-pill njd-similar-pill-accent">
                                      <BookOpen size={11} />
                                      <span>{course.category}</span>
                                    </span>
                                  )}
                                  <span className="njd-similar-pill">
                                    <Award size={11} />
                                    <span>Explore Course</span>
                                  </span>
                                </div>
                              </a>
                            );
                          })}
                        </div>

                        {courses.length > 3 && (
                          <div className="njd-similar-toggle-row">
                            {visibleCoursesCount < courses.length && (
                              <button
                                type="button"
                                className="njd-similar-toggle-btn"
                                onClick={() => setVisibleCoursesCount((prev) => Math.min(prev + 2, courses.length))}
                              >
                                <span>Show More</span>
                                <ChevronDown size={15} />
                              </button>
                            )}
                            {visibleCoursesCount > 3 && (
                              <button
                                type="button"
                                className="njd-similar-toggle-btn njd-similar-toggle-less"
                                onClick={() => setVisibleCoursesCount(3)}
                              >
                                <span>Show Less</span>
                                <ChevronUp size={15} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </Col>
          </Row>
        </div>
      </main>

      {/* Conversational Apply Drawer with Resume Upload */}
      <ConversationalApplyDrawer
        open={openApplyNow}
        onClose={onClose}
        job={postDetails[0]}
        userId={getCleanUserId()}
        userResume={userResume}
        onApplySuccess={(appliedDate) => {
          const currentJobId = postDetails[0]?.id;
          if (currentJobId) {
            setIsApplied((prev) => ({ ...prev, [currentJobId]: true }));
            setAppliedDates((prev) => ({ ...prev, [currentJobId]: appliedDate || new Date().toISOString() }));
          }
          setOpenApplyNow(false);
        }}
        onUploadResumeSuccess={(resumeName) => {
          setUserResume(resumeName);
        }}
      />

      <EmailOtpAuthModal
        open={emailOtpModalOpen}
        onClose={() => {
          setEmailOtpModalOpen(false);
          setEmailOtpMode("apply");
          setPendingAction(null);
        }}
        job={postDetails[0]}
        mode={emailOtpMode}
        onLoginSuccess={handleLoginSuccess}
      />

      <LoginDrawer
        open={authDrawerOpen}
        onClose={() => {
          setAuthDrawerOpen(false);
          setPendingAction(null);
        }}
        job={postDetails[0]}
        actionType={pendingAction || "apply"}
        onLoginSuccess={handleLoginSuccess}
        onCreateAccount={() => {
          setAuthDrawerOpen(false);
          setEmailOtpMode("register");
          setEmailOtpModalOpen(true);
        }}
      />
    </>
  );
}
