'use client';
import React, { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { getAllCourses } from "../ApiService/action";
import {
    FaClock,
    FaStar,
    FaUsers,
    FaGlobe,
    FaChevronRight,
    FaChevronDown,
    FaArrowRight,
    FaTelegramPlane,
    FaBolt,
    FaCheck,
    FaBriefcase,
    FaPlayCircle,
    FaLaptopCode,
    FaAward,
    FaCompass,
    FaCode,
    FaRocket,
    FaUserTie,
    FaHeadset,
    FaPhoneAlt,
    FaSearch,
    FaTimes,
    FaGraduationCap,
    FaCalendarAlt
} from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import "../css/PostCourse.css";
import Header from "../Header/Header";
import Footer from "../Footer/Footer";
import CareerAdvisorWidget from "./CareerAdvisorWidget";

import Link from "next/link";

const COURSE_RATINGS = ["4.4", "4.5", "4.6", "4.7", "4.8", "4.9"];
const BATCH_DAY_OFFSETS = [2, 3, 4, 5, 7, 9, 10, 12];
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const getCourseTagLabel = (course = {}) => {
    const rawCat = String(course.category || course.domain || "").trim();
    if (rawCat && rawCat.toLowerCase() !== "general") {
        return rawCat.length > 18 ? `${rawCat.slice(0, 16).trim()}…` : rawCat;
    }
    const title = String(course.title || "").trim();
    const cleaned = title
        .replace(/\b(with\s+ai|training|course|online|certification|program|bootcamp)\b.*$/i, "")
        .replace(/\bin\s+[a-z\s]+$/i, "")
        .trim();
    if (!cleaned) return "Certification";
    return cleaned.length > 18 ? `${cleaned.slice(0, 16).trim()}…` : cleaned;
};

const getUpcomingBatchLabel = (course = {}, courseContent = {}, hash = 0) => {
    const rawBatch =
        course.next_batch ||
        courseContent?.batches?.[0]?.date ||
        courseContent?.hero?.nextBatch ||
        "";
    if (rawBatch) {
        const parsed = new Date(rawBatch);
        if (!Number.isNaN(parsed.getTime()) && parsed.getTime() > Date.now()) {
            const d = String(parsed.getDate()).padStart(2, "0");
            return `${d} ${SHORT_MONTHS[parsed.getMonth()]}`;
        }
    }
    const offset = BATCH_DAY_OFFSETS[(hash >>> 5) % BATCH_DAY_OFFSETS.length];
    const dt = new Date();
    dt.setDate(dt.getDate() + offset);
    const day = String(dt.getDate()).padStart(2, "0");
    return `${day} ${SHORT_MONTHS[dt.getMonth()]}`;
};

const getCourseCardMetrics = (course = {}, index = 0, courseContent = {}) => {
    const seed = String(course.slug || course.id || course.title || index);
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
        hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    const rating =
        course.rating !== undefined && course.rating !== null && course.rating !== ""
            ? String(course.rating)
            : COURSE_RATINGS[hash % COURSE_RATINGS.length];
    const learnersNum =
        Number(course.learners) > 0
            ? Number(course.learners)
            : 12400 + ((hash >>> 3) % 136500);
    return {
        rating,
        learners: learnersNum.toLocaleString("en-IN"),
        tag: getCourseTagLabel(course),
        nextBatch: getUpcomingBatchLabel(course, courseContent, hash),
    };
};

const testimonials = [
    {
        name: "Alex Rivera",
        role: "Full Stack Developer",
        track: "Web Development",
        text: "The web development course was a game-changer for me. The practical projects helped me build a portfolio that landed me my first job at a top tech firm.",
        image: "https://i.pravatar.cc/150?u=alex"
    },
    {
        name: "Sarah Chen",
        role: "Data Scientist",
        track: "Data Science",
        text: "Incredible curriculum! The educators explain complex data science concepts with such clarity. I feel much more confident in my analytical skills now.",
        image: "https://i.pravatar.cc/150?u=sarah"
    },
    {
        name: "Jordan Smith",
        role: "Digital Marketer",
        track: "Digital Marketing",
        text: "The digital marketing training was very comprehensive. From SEO to social media strategies, it covered everything I needed to know to start my agency.",
        image: "https://i.pravatar.cc/150?u=jordan"
    },
    {
        name: "Maya Patel",
        role: "UI/UX Designer",
        track: "UI/UX Design",
        text: "Loved the focus on practical design principles. The mentorship and feedback on my projects were invaluable. Highly recommend for aspiring designers!",
        image: "https://i.pravatar.cc/150?u=maya"
    },
    {
        name: "James Wilson",
        role: "HR Manager",
        track: "HR Management",
        text: "The HR management course provided me with the latest industry insights and tools. It's been instrumental in my recent promotion.",
        image: "https://i.pravatar.cc/150?u=james"
    },
    {
        name: "Elena Rodriguez",
        role: "Business Analyst",
        track: "Business Analytics",
        text: "Great experience! The structured approach to problem-solving and the real-world case studies made learning very engaging and effective.",
        image: "https://i.pravatar.cc/150?u=elena"
    }
];

const COURSES_PAGE_SIZE = 9;

export default function Courses() {
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [page, setPage] = useState(1);
    const [totalCourses, setTotalCourses] = useState(0);
    const [hasMore, setHasMore] = useState(false);
    const [allCategories, setAllCategories] = useState(["All Courses"]);
    const [activeCategory, setActiveCategory] = useState("All Courses");
    const [searchQueries, setSearchQueries] = useState([]);
    const [courseSearchTerm, setCourseSearchTerm] = useState("");
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
    const [filtersReady, setFiltersReady] = useState(false);
    const [openFaqIndex, setOpenFaqIndex] = useState(0);
    const fetchRequestIdRef = useRef(0);

    const scrollToCourses = () => {
        const el = document.getElementById('courses-section');
        if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
        }
    };

    const handleCategoryClick = (categoryName) => {
        setSearchQueries([]);
        setCourseSearchTerm("");
        setDebouncedSearchTerm("");
        const matched = categories.find(
            c => c.toLowerCase() === categoryName.toLowerCase() ||
                c.toLowerCase().includes(categoryName.toLowerCase()) ||
                categoryName.toLowerCase().includes(c.toLowerCase())
        );
        if (matched) {
            setActiveCategory(matched);
        }
        scrollToCourses();
    };

    useEffect(() => {
        if (typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search);
            const qList = params.getAll("q").map((q) => q.trim()).filter(Boolean);
            const cParam = params.get("c");
            if (qList.length > 0) {
                setSearchQueries(qList);
                setTimeout(() => {
                    const el = document.getElementById('courses-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                }, 400);
            }
            if (cParam) {
                setActiveCategory(cParam);
            }
        }
        setFiltersReady(true);
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(courseSearchTerm.trim());
        }, 250);
        return () => clearTimeout(timer);
    }, [courseSearchTerm]);

    const combinedSearchParam = useMemo(() => {
        const parts = [...searchQueries];
        if (debouncedSearchTerm) {
            parts.push(debouncedSearchTerm);
        }
        return parts.join(", ");
    }, [searchQueries, debouncedSearchTerm]);

    const fetchCoursesPage = useCallback(async (targetPage = 1, append = false) => {
        const requestId = ++fetchRequestIdRef.current;
        if (append) {
            setLoadingMore(true);
        } else {
            setLoading(true);
        }

        try {
            const params = {
                page: targetPage,
                limit: COURSES_PAGE_SIZE,
            };
            if (activeCategory && activeCategory !== "All Courses") {
                params.category = activeCategory;
            }
            if (combinedSearchParam) {
                params.q = combinedSearchParam;
            }

            const res = await getAllCourses(params);
            if (requestId !== fetchRequestIdRef.current) return;

            if (res && !Array.isArray(res) && Array.isArray(res.data)) {
                const incoming = res.data;
                const meta = res.meta || {};
                setCourses((prev) => {
                    if (!append) return incoming;
                    const seen = new Set(prev.map((c) => c.id || c.slug || c.title));
                    const next = [...prev];
                    incoming.forEach((c) => {
                        const key = c.id || c.slug || c.title;
                        if (!seen.has(key)) {
                            seen.add(key);
                            next.push(c);
                        }
                    });
                    return next;
                });
                setPage(meta.page || targetPage);
                setTotalCourses(typeof meta.total === "number" ? meta.total : incoming.length);
                setHasMore(Boolean(meta.hasMore));
                if (Array.isArray(meta.categories) && meta.categories.length > 0) {
                    setAllCategories(["All Courses", ...meta.categories]);
                }
            } else {
                // Fallback if API returns an unpaginated array
                let list = Array.isArray(res) ? res : [];
                const catSet = new Set();
                const uniqueCats = [];
                list.forEach((c) => {
                    const cat = String(c.category || "").trim();
                    if (cat && !catSet.has(cat.toLowerCase())) {
                        catSet.add(cat.toLowerCase());
                        uniqueCats.push(cat);
                    }
                });
                if (uniqueCats.length > 0) {
                    setAllCategories(["All Courses", ...uniqueCats]);
                }
                if (activeCategory !== "All Courses") {
                    list = list.filter((c) => String(c.category || "").trim().toLowerCase() === activeCategory.toLowerCase());
                }
                if (searchQueries.length > 0) {
                    list = list.filter((c) => {
                        const haystack = `${c.title || ""} ${c.category || ""} ${c.description || ""} ${c.slug || ""}`.toLowerCase();
                        return searchQueries.some((q) => haystack.includes(q.toLowerCase()));
                    });
                }
                if (debouncedSearchTerm) {
                    const qLower = debouncedSearchTerm.toLowerCase();
                    list = list.filter((c) => {
                        const haystack = `${c.title || ""} ${c.category || ""} ${c.description || ""} ${c.slug || ""}`.toLowerCase();
                        return haystack.includes(qLower);
                    });
                }
                const sliced = list.slice(0, targetPage * COURSES_PAGE_SIZE);
                setCourses(sliced);
                setPage(targetPage);
                setTotalCourses(list.length);
                setHasMore(sliced.length < list.length);
            }
        } catch (error) {
            console.error("❌ Error fetching courses:", error);
            if (!append) {
                setCourses([]);
                setTotalCourses(0);
                setHasMore(false);
            }
        } finally {
            if (requestId === fetchRequestIdRef.current) {
                setLoading(false);
                setLoadingMore(false);
            }
        }
    }, [activeCategory, combinedSearchParam, searchQueries, debouncedSearchTerm]);

    useEffect(() => {
        if (!filtersReady) return;
        fetchCoursesPage(1, false);
    }, [filtersReady, fetchCoursesPage]);

    const handleShowMoreCourses = () => {
        if (loadingMore || !hasMore) return;
        fetchCoursesPage(page + 1, true);
    };

    const categories = allCategories;
    const filteredCourses = courses;

    const instructors = [
        {
            name: "Anuj Kalbalia",
            company: "Ex-IBM",
            role: "Web Development",
            details: ["Ex-CodeChef, Internshala", "NIT Durgapur Alumnus"],
            exp: "12",
            image: "/images/educators/anuj-kalbalia.jpg"
        },
        {
            name: "Tripta Singh",
            company: "Ex-McKinsey",
            role: "Advanced Excel",
            details: ["Ex-Director of Content, Knowledge Platform", "LSE Alumna"],
            exp: "11",
            image: "/images/educators/tripta-singh.jpg"
        },
        {
            name: "Kunal Jain",
            company: "Ex-Capital One",
            role: "Data Science",
            details: ["Founder of Analytics Vidhya", "Ex-Aviva • IIT Bombay Alumnus"],
            exp: "15",
            image: "/images/educators/kunal-jain.jpg"
        },
        {
            name: "Geetika Singh",
            company: "Ex-HSBC",
            role: "HR Management",
            details: ["Ex-Google, Accenture, Uber & Hero", "University of Essex Alumna"],
            exp: "12",
            image: "/images/educators/geetika-singh.jpg"
        }
    ];

    const heroTracks = [
        {
            themeClass: "blue-theme",
            badgeClass: "blue",
            badge: "MOST POPULAR",
            title: "Get certified",
            description: "Master in-demand skills with industry-recognized certifications.",
            tags: ["Web Development", "Python", "Data Science", "Digital Marketing"],
            features: ["100% Online", "Certificate Included", "Practical Projects"],
            ctaLabel: "Explore Certification Courses",
            btnClass: "blue-btn",
            imageSrc: "https://training-uploads.internshala.com/homepage/media/new_stt_banner/banner-1920.png?v=v2",
            imageAlt: "Certified learner holding training certificate"
        },
        {
            themeClass: "yellow-theme",
            badgeClass: "orange",
            badge: "CAREER TRANSFORMATION",
            title: "Get hired faster",
            description: "Accelerate your career journey with Job-Guaranteed programs.",
            tags: ["Full Stack Developer", "Data Science", "Digital Marketing", "HR Management"],
            features: ["Placement Guarantee", "1-on-1 Mentorship", "Mock Interviews"],
            ctaLabel: "Explore Career Launchpads",
            btnClass: "orange-btn",
            imageSrc: "https://training-uploads.internshala.com/homepage/media/new_pgc_banner/banner-1920.png?v=v2",
            imageAlt: "Graduate holding offer letter"
        }
    ];

    const advantages = [
        {
            tag: "01 · Curriculum",
            tone: "indigo",
            icon: <FaLaptopCode />,
            title: "Industry-grade content",
            description: "Structured modules built with practitioners from Google, IBM, and McKinsey so every concept translates directly to real workflows.",
            highlight: "Hands-on practical learning"
        },
        {
            tag: "02 · Career Support",
            tone: "orange",
            icon: <FaBriefcase />,
            title: "100% Placement Assistance",
            description: "Dedicated resume optimization, mock technical interviews, and curated hiring referrals designed to help you land interviews faster.",
            highlight: "To help you launch your career"
        },
        {
            tag: "03 · Credentials",
            tone: "emerald",
            icon: <FaAward />,
            title: "Excellence Certified",
            description: "Earn a verifiable, industry-recognized completion certificate that signals job readiness across technical and business roles.",
            highlight: "Recognized by 180K+ companies"
        }
    ];

    const learningJourney = [
        {
            step: "Step 01",
            icon: <FaCompass />,
            title: "Choose your track",
            description: "Select a certification course or job-ready launchpad aligned with your target role and current skill level.",
            outcome: "Guided skill path"
        },
        {
            step: "Step 02",
            icon: <FaCode />,
            title: "Master core concepts",
            description: "Learn through concise video lessons, interactive exercises, and weekly milestones built for busy schedules.",
            outcome: "Mentor doubt support"
        },
        {
            step: "Step 03",
            icon: <FaRocket />,
            title: "Ship real projects",
            description: "Apply everything by building industry-grade capstone projects and a recruiter-ready portfolio on GitHub or live web.",
            outcome: "Verified capstone work"
        },
        {
            step: "Step 04",
            icon: <FaUserTie />,
            title: "Crack interviews",
            description: "Refine your resume, run 1-on-1 mock interviews, and connect directly with CareerFast hiring partners.",
            outcome: "Placement assistance"
        }
    ];

    const courseFaqs = [
        {
            question: "Are CareerFast courses suitable for complete beginners?",
            answer: "Yes. Every foundational track starts from first principles with step-by-step walkthroughs, downloadable cheat sheets, and guided assignments before progressing to advanced real-world projects."
        },
        {
            question: "Will I receive an industry-recognized certificate upon completion?",
            answer: "Yes. Once you complete the modules and submit your final project or assessment, you receive a verified CareerFast digital certificate that you can attach directly to your LinkedIn profile and resume."
        },
        {
            question: "How does the 100% Placement Assistance work?",
            answer: "Our career services team supports you with ATS-friendly resume reviews, LinkedIn & portfolio audits, mock interview sessions, and priority access to relevant job and internship openings from our 180K+ hiring partner network."
        },
        {
            question: "Are the classes self-paced, and how long can I access the material?",
            answer: "Courses are designed with flexible, 100% online scheduling so college students and working professionals can learn at their own pace without sacrificing depth or project practice."
        },
        {
            question: "What kind of practical projects will I build during training?",
            answer: "Depending on your track, you will build production-style web applications, automated Python workflows, end-to-end data analytics dashboards, or full-funnel digital marketing campaigns."
        },
        {
            question: "How are technical doubts and blockers resolved?",
            answer: "You get dedicated Q&A and mentor support inside the learning portal so you never stay stuck on a bug, assignment, or concept for long."
        }
    ];

    // Animation variants
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: { staggerChildren: 0.05 }
        }
    };

    const itemVariants = {
        hidden: { y: 20, opacity: 0 },
        visible: {
            y: 0,
            opacity: 1,
            transition: { type: "spring", stiffness: 100 }
        }
    };



    return (
        <>
            <Header />

            <div className="courses-page-v2">
                {/* Hero Section */}
                <div className="courses-hero-v2">
                    <div className="hero-container">
                        <div className="hero-header-text">
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.4 }}
                                className="hero-eyebrow"
                            >
                                <span className="eyebrow-dot" />
                                <span>CareerFast Learning Ecosystem</span>
                            </motion.div>
                            <motion.h1
                                initial={{ opacity: 0, y: -16 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.45, delay: 0.05 }}
                                className="main-title-new"
                            >
                                Give the{" "}
                                <span className="highlight-text">
                                    Best Start
                                    <svg className="underline-svg" viewBox="0 0 220 18" preserveAspectRatio="none" aria-hidden="true">
                                        <defs>
                                            <linearGradient id="bestStartUnderline" x1="0%" y1="0%" x2="100%" y2="0%">
                                                <stop offset="0%" stopColor="#5f2eea" />
                                                <stop offset="100%" stopColor="#7c3aed" />
                                            </linearGradient>
                                        </defs>
                                        <path d="M4,13 C58,4 162,4 216,12" fill="none" stroke="url(#bestStartUnderline)" strokeWidth="4.5" strokeLinecap="round" />
                                    </svg>
                                </span>{" "}
                                to your Career
                            </motion.h1>
                            <motion.p
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.45, delay: 0.12 }}
                                className="hero-subtitle-new"
                            >
                                Choose a structured learning path designed with industry mentors to build job-ready skills and accelerate your placement.
                            </motion.p>
                        </div>

                        <motion.div
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.16 }}
                            className="hero-cta-cards-new"
                        >
                            {heroTracks.map((track) => (
                                <div key={track.title} className={`hero-card-new ${track.themeClass}`}>
                                    <div className="card-content-left">
                                        <div className={`card-badge-new ${track.badgeClass}`}>
                                            <span className="badge-dot" />
                                            {track.badge}
                                        </div>
                                        <h2>{track.title}</h2>
                                        <p className="card-desc">{track.description}</p>

                                        <div className="card-tags">
                                            {track.tags.map((tag) => (
                                                <button
                                                    key={tag}
                                                    type="button"
                                                    className="tag-pill"
                                                    onClick={() => handleCategoryClick(tag)}
                                                >
                                                    <span>{tag}</span>
                                                    <FaChevronRight className="tag-chevron" />
                                                </button>
                                            ))}
                                        </div>

                                        <div className="card-features">
                                            {track.features.map((feat) => (
                                                <div key={feat} className="feature-item">
                                                    <span className="feature-check">
                                                        <FaCheck />
                                                    </span>
                                                    <span>{feat}</span>
                                                </div>
                                            ))}
                                        </div>

                                        <button type="button" className={`explore-btn ${track.btnClass}`} onClick={scrollToCourses}>
                                            <span>{track.ctaLabel}</span>
                                            <FaArrowRight className="btn-arrow" />
                                        </button>
                                    </div>
                                    <div className="card-image-right">
                                        <img src={track.imageSrc} alt={track.imageAlt} />
                                    </div>
                                </div>
                            ))}
                        </motion.div>

                        <div className="hiring-banner">
                            <p className="hiring-title">Trusted by graduates hired at leading companies</p>
                            <div className="hiring-logos-container">
                                <div className="hiring-logos">
                                    {/* Original logos */}
                                    <img src="https://upload.wikimedia.org/wikipedia/sco/2/21/Nvidia_logo.svg" alt="Nvidia" />
                                    <img src="https://upload.wikimedia.org/wikipedia/commons/0/0f/Ola_Cabs_logo.svg" alt="Ola" />
                                    <img src="https://upload.wikimedia.org/wikipedia/commons/2/24/Paytm_Logo_%28standalone%29.svg" alt="Paytm" />
                                    <img src="https://training-comp-uploads.internshala.com/homepage/media/top_companies/desktop/redbus.png" alt="redBus" />
                                    <img src="https://training-comp-uploads.internshala.com/homepage/media/top_companies/desktop/deloitte.png" alt="TCS" />
                                    <img src="https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg" alt="Amazon" />
                                    <img src="https://training-comp-uploads.internshala.com/homepage/media/top_companies/desktop/hcl.png" alt="HCL" />

                                    {/* Duplicate logos for seamless loop */}
                                    <img src="https://upload.wikimedia.org/wikipedia/sco/2/21/Nvidia_logo.svg" alt="Nvidia" />
                                    <img src="https://upload.wikimedia.org/wikipedia/commons/0/0f/Ola_Cabs_logo.svg" alt="Ola" />
                                    <img src="https://upload.wikimedia.org/wikipedia/commons/2/24/Paytm_Logo_%28standalone%29.svg" alt="Paytm" />
                                    <img src="https://training-comp-uploads.internshala.com/homepage/media/top_companies/desktop/redbus.png" alt="redBus" />
                                    <img src="https://training-comp-uploads.internshala.com/homepage/media/top_companies/desktop/deloitte.png" alt="TCS" />
                                    <img src="https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg" alt="Amazon" />
                                    <img src="https://training-comp-uploads.internshala.com/homepage/media/top_companies/desktop/hcl.png" alt="HCL" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Stats Section */}
                <section className="stats-section">
                    <div className="stats-card1">
                        <div className="stats-left">
                            <span className="blue-indicator"></span>
                            <h2>Giving flight to your ambitions</h2>
                        </div>
                        <div className="stats-mid">
                            <p>Real success requires the right skillset. Through our online courses, you too can give wings to your dreams.</p>
                        </div>
                        <div className="stats-right">
                            {[
                                { icon: <FaUsers />, value: "600K+", label: "Learners" },
                                { icon: <FaPlayCircle />, value: "200M+", label: "Learning Minutes" },
                                { icon: <FaStar />, value: "4.5/5", label: "Average rating" },
                                { icon: <FaBriefcase />, value: "1.3M+", label: "Placements" }
                            ].map((stat, idx) => (
                                <div key={idx} className="stat-block">
                                    <div className="stat-icon">{stat.icon}</div>
                                    <h3>{stat.value}</h3>
                                    <p>{stat.label}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* CV Section */}
                <section className="cv-section">
                    <div className="cv-container">
                        <div className="cv-top-meta">
                            <span className="meta-tag">CERTIFICATION COURSES</span>
                            <span className="meta-duration">4-8 weeks</span>
                        </div>
                        <div className="cv-title-box">
                            <span className="cv-blue-indicator"></span>
                            <h2>Fastest way to build your CV</h2>
                        </div>
                        <div className="cv-perks">
                            <div className="perk"><FaCheck className="check-icon" /> Learn at your own schedule</div>
                            <div className="perk"><FaCheck className="check-icon" /> Practical learning</div>
                            <div className="perk"><FaCheck className="check-icon" /> Industry recognised certificate</div>
                        </div>

                        <div className="namaste-banner-v2">
                            <img src="/namaste.webp" alt="" />
                        </div>
                    </div>
                </section>

                <section className="courses-section" id="courses-section">
                    <div className="main-content-layout">
                        {/* Sidebar */}
                        <aside className="courses-sidebar">
                            <h3 className="sidebar-title">Categories</h3>
                            <div className="category-list">
                                {categories.map((cat, idx) => (
                                    <button
                                        key={idx}
                                        className={`category-item ${activeCategory === cat ? 'active' : ''}`}
                                        onClick={() => setActiveCategory(cat)}
                                    >
                                        {cat}
                                        {activeCategory === cat && <FaChevronRight className="active-arrow" />}
                                    </button>
                                ))}
                            </div>
                        </aside>

                        {/* Grid Area */}
                        <div className="courses-grid-container">
                            <div className="grid-header">
                                <div className="grid-header-left">
                                    <h2>
                                        {searchQueries.length > 0
                                            ? `Search results for "${searchQueries.join(', ')}" (${totalCourses})`
                                            : `${activeCategory} (${totalCourses})`}
                                    </h2>
                                    {searchQueries.length > 0 && (
                                        <button
                                            type="button"
                                            className="clear-url-search-btn"
                                            onClick={() => {
                                                setSearchQueries([]);
                                                if (typeof window !== "undefined") {
                                                    window.history.replaceState(null, '', '/courses');
                                                }
                                            }}
                                        >
                                            Clear Search &times;
                                        </button>
                                    )}
                                </div>

                                <div className="courses-search-box">
                                    <FaSearch className="courses-search-icon" />
                                    <input
                                        type="text"
                                        value={courseSearchTerm}
                                        onChange={(e) => setCourseSearchTerm(e.target.value)}
                                        placeholder="Search courses (e.g. Python, AWS, UI/UX)..."
                                        aria-label="Search courses"
                                    />
                                    {courseSearchTerm && (
                                        <button
                                            type="button"
                                            className="courses-search-clear"
                                            onClick={() => setCourseSearchTerm("")}
                                            aria-label="Clear course search"
                                            title="Clear search"
                                        >
                                            <FaTimes />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {loading ? (
                                <div className="grid-loader">
                                    <div className="spinner"></div>
                                </div>
                            ) : filteredCourses.length === 0 ? (
                                <div className="no-results">
                                    <div className="no-results-icon">
                                        <FaSearch />
                                    </div>
                                    <h3>
                                        {courseSearchTerm.trim()
                                            ? `No courses matching "${courseSearchTerm.trim()}"`
                                            : "No courses found in this category"}
                                    </h3>
                                    <p>Try a different keyword, switch categories, or reset filters to browse all programs.</p>
                                    {(courseSearchTerm.trim() || searchQueries.length > 0 || activeCategory !== "All Courses") && (
                                        <button
                                            type="button"
                                            className="reset-courses-btn"
                                            onClick={() => {
                                                setCourseSearchTerm("");
                                                setSearchQueries([]);
                                                setActiveCategory("All Courses");
                                                if (typeof window !== "undefined") {
                                                    window.history.replaceState(null, '', '/courses');
                                                }
                                            }}
                                        >
                                            Show All Courses
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <>
                                    <motion.div
                                        variants={containerVariants}
                                        initial="hidden"
                                        animate="visible"
                                        className="courses-grid-v2"
                                    >
                                        <AnimatePresence mode='popLayout'>
                                            {filteredCourses.map((course, index) => {
                                                const courseContent = typeof course.content === 'string' ? JSON.parse(course.content) : course.content;
                                                const discountedPrice = courseContent?.hero?.prices?.discounted || "3,499";
                                                const originalPrice = courseContent?.hero?.prices?.original || "3,999";
                                                const rawDescription = course.description || courseContent?.aboutCourse?.description || "";
                                                const cleanDescription = String(rawDescription)
                                                    .replace(/<[^>]+>/g, " ")
                                                    .replace(/&nbsp;/gi, " ")
                                                    .replace(/&amp;/gi, "&")
                                                    .replace(/&#39;/g, "'")
                                                    .replace(/&quot;/gi, '"')
                                                    .replace(/\s+/g, " ")
                                                    .trim();
                                                const shortDescription = cleanDescription.length > 80
                                                    ? `${cleanDescription.slice(0, 80).trim()}...`
                                                    : cleanDescription;
                                                const metrics = getCourseCardMetrics(course, index, courseContent);

                                                return (
                                                    <motion.div
                                                        key={course.id || index}
                                                        variants={itemVariants}
                                                        layout
                                                        className="course-card-v2"
                                                    >
                                                        <Link href={`/courses/${course.slug}`} className="card-inner" target="_blank">
                                                            <div className="card-banner">
                                                                {index % 3 === 0 && <div className="new-badge">Newly Updated</div>}
                                                                <img
                                                                    src={course.image || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3'}
                                                                    alt={course.title}
                                                                />
                                                            </div>

                                                            <div className="card-body">
                                                                <div className="cc-meta-top">
                                                                    <span className="cc-tag-pill" title={metrics.tag}>
                                                                        {metrics.tag}
                                                                    </span>
                                                                    <div className="cc-ratings-group">
                                                                        <span className="badge rating">
                                                                            <FaStar style={{ fontSize: '10px' }} /> {metrics.rating}
                                                                        </span>
                                                                        <span className="badge learners">
                                                                            <FaUsers style={{ fontSize: '10px' }} /> {metrics.learners}
                                                                        </span>
                                                                    </div>
                                                                </div>

                                                                <h3 className="course-name">{course.title}</h3>
                                                                {shortDescription && (
                                                                    <p className="course-short-desc">
                                                                        {shortDescription}
                                                                    </p>
                                                                )}

                                                                <div className="cc-schedule-row">
                                                                    <span className="cc-batch-pill">
                                                                        <FaCalendarAlt style={{ fontSize: '10px' }} />
                                                                        <span>Batch: {metrics.nextBatch}</span>
                                                                    </span>
                                                                    <span className="cc-duration-pill">
                                                                        <FaClock style={{ fontSize: '10px' }} />
                                                                        <span>{course.duration || "8 weeks"}</span>
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            <div className="card-footer-v2">
                                                                <div className="know-more">
                                                                    Know more <FaChevronRight style={{ fontSize: '10px' }} />
                                                                </div>
                                                            </div>
                                                        </Link>
                                                    </motion.div>
                                                );
                                            })}
                                        </AnimatePresence>
                                    </motion.div>

                                    {hasMore && (
                                        <div className="courses-load-more-wrap">
                                            <p className="courses-showing-count">
                                                Showing <strong>{filteredCourses.length}</strong> of <strong>{totalCourses}</strong> courses
                                            </p>
                                            <button
                                                type="button"
                                                className="show-more-courses-btn"
                                                onClick={handleShowMoreCourses}
                                                disabled={loadingMore}
                                            >
                                                {loadingMore ? (
                                                    <>
                                                        <span className="btn-mini-spinner" aria-hidden="true" />
                                                        <span>Loading more courses...</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <span>Show More Courses</span>
                                                        {/* <span className="show-more-badge">
                                                            +{Math.min(COURSES_PAGE_SIZE, Math.max(0, totalCourses - filteredCourses.length))}
                                                        </span> */}
                                                        <FaChevronDown className="show-more-chevron" />
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </section>


                {/* Advantage Section */}
                <section className="advantage-section">
                    <div className="section-container">
                        <div className="advantage-header">
                            <div className="section-eyebrow">
                                <FaTelegramPlane className="eyebrow-icon" />
                                <span>Why CareerFast</span>
                            </div>
                            <h2>The CareerFast Trainings advantage</h2>
                            <p>100% online courses led in a dynamic, outcome-focused learning environment</p>
                        </div>
                        <div className="advantage-grid">
                            {advantages.map((adv) => (
                                <div key={adv.title} className={`advantage-item adv-tone-${adv.tone}`}>
                                    <div className="adv-card-top">
                                        <div className="adv-icon-box">
                                            {adv.icon}
                                        </div>
                                        <span className="adv-step-tag">{adv.tag}</span>
                                    </div>
                                    <h3>{adv.title}</h3>
                                    <p>{adv.description}</p>
                                    <div className="adv-card-footer">
                                        <span className="adv-check-dot">
                                            <FaCheck />
                                        </span>
                                        <span>{adv.highlight}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Learning Journey Section (New Section 1) */}
                <section className="journey-section">
                    <div className="section-container">
                        <div className="journey-header">
                            <div className="section-eyebrow">
                                <span className="eyebrow-dot" />
                                <span>How It Works</span>
                            </div>
                            <h2>From first lesson to job-ready offer</h2>
                            <p>A clear, structured 4-step roadmap engineered to turn consistent learning into measurable career outcomes.</p>
                        </div>

                        <div className="journey-grid">
                            {learningJourney.map((item, idx) => (
                                <div key={item.step} className="journey-card">
                                    <div className="journey-card-top">
                                        <span className="journey-step-pill">{item.step}</span>
                                        <div className="journey-icon-badge">{item.icon}</div>
                                    </div>
                                    <h3>{item.title}</h3>
                                    <p>{item.description}</p>
                                    <div className="journey-outcome">
                                        <span className="journey-outcome-index">0{idx + 1}</span>
                                        <span>{item.outcome}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Educators Section */}
                <section className="educators-section">
                    <div className="section-container">
                        <div className="educators-header">
                            <div className="section-eyebrow">
                                <FaBolt className="eyebrow-icon" />
                                <span>Industry Mentors</span>
                            </div>
                            <h2>Meet your super-skilled educators</h2>
                            <p>Learn directly from seasoned practitioners with real-world leadership experience across Google, IBM, McKinsey, and more.</p>
                        </div>
                        <div className="educators-grid">
                            {instructors.map((edu, idx) => (
                                <article key={idx} className="educator-card">
                                    <div className="edu-image-box">
                                        <img src={edu.image} alt={edu.name} />
                                        <div className="edu-image-scrim" />
                                        <span className="edu-exp-badge">{edu.exp}+ Yrs Exp</span>
                                        <span className="edu-company-badge">{edu.company}</span>
                                    </div>
                                    <div className="edu-info">
                                        <span className="edu-role-pill">{edu.role}</span>
                                        <h4>{edu.name}</h4>
                                        <ul className="edu-details">
                                            <li>
                                                <FaBriefcase className="edu-detail-icon" />
                                                <span>{edu.details[0]}</span>
                                            </li>
                                            <li>
                                                <FaGraduationCap className="edu-detail-icon" />
                                                <span>{edu.details[1]}</span>
                                            </li>
                                        </ul>
                                        <div className="edu-card-footer">
                                            <span className="edu-verified-dot">
                                                <FaCheck />
                                            </span>
                                            <span>Verified Industry Educator</span>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Testimonials Section */}
                <section className="testimonials-section">
                    <div className="testimonials-container">
                        <div className="testimonials-header">
                            <div className="section-eyebrow">
                                <FaStar className="eyebrow-icon" />
                                <span>Learner Stories</span>
                            </div>
                            <h2>What our learners say</h2>
                            <p>Join thousands of successful professionals who have transformed their careers with CareerFast.</p>
                            <div className="testimonials-trust-row">
                                <span className="testimonials-trust-pill">
                                    <FaStar className="trust-star" /> 4.5/5 Average Rating
                                </span>
                                <span className="testimonials-trust-pill">
                                    <FaUsers className="trust-users" /> 600K+ Alumni
                                </span>
                                <span className="testimonials-trust-pill">
                                    <FaCheck className="trust-check" /> Verified Outcomes
                                </span>
                            </div>
                        </div>

                        <div className="testimonials-grid">
                            {testimonials.map((item, idx) => (
                                <article key={idx} className="testimonial-card">
                                    <div className="testimonial-top-row">
                                        <div className="testimonial-stars" aria-label="5 out of 5 stars">
                                            {[...Array(5)].map((_, sIdx) => (
                                                <FaStar key={sIdx} />
                                            ))}
                                        </div>
                                        <span className="testimonial-track-pill">{item.track}</span>
                                    </div>
                                    <p className="testimonial-text">&ldquo;{item.text}&rdquo;</p>
                                    <div className="testimonial-user">
                                        <img
                                            src={item.image}
                                            alt={item.name}
                                            className="testimonial-avatar"
                                        />
                                        <div className="testimonial-info">
                                            <div className="testimonial-name">{item.name}</div>
                                            <div className="testimonial-role">{item.role}</div>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                {/* FAQ Section (New Section 2) */}
                <section className="faq-section">
                    <div className="section-container">
                        <div className="faq-layout">
                            <div className="faq-sidebar">
                                <div className="section-eyebrow">
                                    <span className="eyebrow-dot" />
                                    <span>Frequently Asked Questions</span>
                                </div>
                                <h2>Everything you need to know before enrolling</h2>
                                <p className="faq-sidebar-desc">
                                    Clear answers on curriculum depth, certificates, schedules, and placement assistance so you can choose with confidence.
                                </p>

                                <div className="faq-support-card">
                                    <div className="faq-support-icon">
                                        <FaHeadset />
                                    </div>
                                    <h3>Need help picking a track?</h3>
                                    <p>Explore our catalog or reach out to our learner support team for tailored course guidance.</p>
                                    <a href="tel:+918122738034" className="faq-support-phone">
                                        <span className="faq-phone-icon">
                                            <FaPhoneAlt />
                                        </span>
                                        <span className="faq-phone-details">
                                            <span className="faq-phone-label">Direct Helpline</span>
                                            <span className="faq-phone-number">+91 81227 38034</span>
                                        </span>
                                    </a>
                                    <div className="faq-support-actions">
                                        <button type="button" className="faq-primary-btn" onClick={scrollToCourses}>
                                            Browse Courses <FaArrowRight />
                                        </button>
                                        <Link href="/support" className="faq-secondary-link">
                                            Contact Support
                                        </Link>
                                    </div>
                                </div>
                            </div>

                            <div className="faq-list">
                                {courseFaqs.map((faq, idx) => {
                                    const isOpen = openFaqIndex === idx;
                                    return (
                                        <div key={faq.question} className={`faq-item ${isOpen ? "open" : ""}`}>
                                            <button
                                                type="button"
                                                className="faq-question-btn"
                                                aria-expanded={isOpen}
                                                onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                                            >
                                                <span className="faq-q-number">0{idx + 1}</span>
                                                <span className="faq-q-text">{faq.question}</span>
                                                <span className="faq-chevron-wrap">
                                                    <FaChevronDown />
                                                </span>
                                            </button>
                                            <AnimatePresence initial={false}>
                                                {isOpen && (
                                                    <motion.div
                                                        initial={{ height: 0, opacity: 0 }}
                                                        animate={{ height: "auto", opacity: 1 }}
                                                        exit={{ height: 0, opacity: 0 }}
                                                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                                                        className="faq-answer-collapse"
                                                    >
                                                        <div className="faq-answer-inner">
                                                            <p>{faq.answer}</p>
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Footer CTA Banner */}
                <section className="footer-cta-section">
                    <div className="footer-cta-banner">
                        <div className="cta-left">
                            <div className="cta-eyebrow">
                                <span className="cta-eyebrow-dot" />
                                <span>Start Your Learning Journey</span>
                            </div>
                            <h2>
                                Kickstart your career with{" "}
                                <span className="cta-brand-accent">CareerFast</span>
                            </h2>
                            <p>
                                Get clarity on your career path, build job-ready practical skills with industry mentors, and unlock placement assistance across 180K+ hiring companies.
                            </p>
                            <div className="cta-highlights">
                                <span className="cta-highlight-item">
                                    <FaCheck /> 600K+ Learners
                                </span>
                                <span className="cta-highlight-item">
                                    <FaCheck /> 100% Online
                                </span>
                                <span className="cta-highlight-item">
                                    <FaCheck /> Placement Support
                                </span>
                            </div>
                            <div className="cta-actions">
                                <button type="button" className="btn-dark" onClick={scrollToCourses}>
                                    <span>Certification Courses</span>
                                    <FaArrowRight className="cta-btn-arrow" />
                                </button>
                                <button type="button" className="btn-white" onClick={scrollToCourses}>
                                    <FaRocket />
                                    <span>Career Launchpads</span>
                                </button>
                            </div>
                        </div>
                        <div className="cta-right-img">
                            <img src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=800&auto=format&fit=crop" alt="Students Learning" />
                            <div className="cta-img-overlay" />
                            <div className="cta-floating-badge">
                                <span className="cta-badge-icon">
                                    <FaStar />
                                </span>
                                <div className="cta-badge-text">
                                    <strong>4.5/5 Learner Rating</strong>
                                    <span>1.3M+ Successful Placements</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            <CareerAdvisorWidget />

            <Footer />

        </>
    );
}
