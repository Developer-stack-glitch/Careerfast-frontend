'use client';
import React, { useState, useEffect } from "react";
import logo from "../images/careerfastlogofinal.png";
import { useNavigate } from "@/routing-shim";
// Footer.css already in layout.jsx
import { getImageUrl } from "../utils/getImageUrl";
import { getAllCourses } from "../ApiService/action";
import {
  MailOutlined,
  PhoneOutlined,
  CustomerServiceOutlined,
  GlobalOutlined,
  ArrowRightOutlined,
} from "@ant-design/icons";
import { FaInstagram, FaYoutube, FaFacebookF, FaLinkedinIn, FaThreads, FaXTwitter } from "react-icons/fa6";

const FOOTER_SOCIAL_LINKS = [
  {
    name: "LinkedIn",
    href: "https://www.linkedin.com/company/career-fast/",
    className: "footer-social-linkedin",
    ariaLabel: "Follow CareerFast on LinkedIn",
    Icon: FaLinkedinIn,
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/careerfast.in/",
    className: "footer-social-instagram",
    ariaLabel: "Follow CareerFast on Instagram",
    Icon: FaInstagram,
  },
  {
    name: "YouTube",
    href: "https://www.youtube.com/channel/UCCm23KdVbYVkQg8-Nb3HjSw",
    className: "footer-social-youtube",
    ariaLabel: "Subscribe to CareerFast on YouTube",
    Icon: FaYoutube,
  },
  {
    name: "Facebook",
    href: "https://www.facebook.com/profile.php?id=61591538493239",
    className: "footer-social-facebook",
    ariaLabel: "Follow CareerFast on Facebook",
    Icon: FaFacebookF,
  },
  {
    name: "Threads",
    href: "https://www.threads.com/@careerfast.in",
    className: "footer-social-threads",
    ariaLabel: "Follow CareerFast on Threads",
    Icon: FaThreads,
  },
  {
    name: "X (Twitter)",
    href: "https://x.com/careerfast_in",
    className: "footer-social-twitter",
    ariaLabel: "Follow CareerFast on X",
    Icon: FaXTwitter,
  },
];

export default function Footer() {
  const navigate = useNavigate();

  const [internshipLocations, setInternshipLocations] = useState([]);
  const [internshipStreams, setInternshipStreams] = useState([]);
  const [jobLocations, setJobLocations] = useState([]);
  const [jobStreams, setJobStreams] = useState([]);
  const [coursesList, setCoursesList] = useState([]);

  // Generate URL slugs
  const generateSlug = (text = "") => {
    return String(text)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const coursesRes = await getAllCourses({ limit: 8 }).catch(() => null);
        const courses = coursesRes?.data || coursesRes || [];
        const formattedCourses = Array.isArray(courses) ? courses : (courses.data || []);
        if (formattedCourses.length > 0) {
          setCoursesList(formattedCourses.slice(0, 8));
        }
      } catch (err) {
        console.error("Error fetching footer data:", err);
      }
    };

    fetchData();
  }, []);

  const fallbackInternshipLocations = ["Bangalore", "Delhi", "Hyderabad", "Mumbai", "Chennai", "Pune", "Kolkata", "Gurgaon"];
  const fallbackInternshipStreams = ["Full Stack Development", "DevOps & Cloud Computing", "Data Science & Analytics", "Frontend Development", "Software Development", "UI/UX Design"];
  const fallbackJobLocations = ["Bangalore", "Delhi", "Hyderabad", "Gurgaon", "Kolkata", "Mumbai", "Pune", "Noida", "Chennai"];
  const fallbackJobStreams = ["Full Stack Development", "DevOps & Cloud Computing", "Data Science & Analytics", "Frontend Development", "HR Analytics", "Software Development", "UI/UX Design"];
  const fallbackCourses = [
    { title: "Full Stack Web Development", slug: "full-stack-web-development" },
    { title: "Data Science & Machine Learning", slug: "data-science-machine-learning" },
    { title: "Digital Marketing Masterclass", slug: "digital-marketing-masterclass" },
    { title: "UI/UX Design Professional", slug: "ui-ux-design-professional" },
    { title: "Product Management 101", slug: "product-management-101" },
    { title: "Artificial Intelligence for Business", slug: "ai-for-business" }
  ];

  const displayIntLocations = internshipLocations.length > 0 ? internshipLocations : fallbackInternshipLocations;
  const displayIntStreams = internshipStreams.length > 0 ? internshipStreams : fallbackInternshipStreams;
  const displayJobLocations = jobLocations.length > 0 ? jobLocations : fallbackJobLocations;
  const displayJobStreams = jobStreams.length > 0 ? jobStreams : fallbackJobStreams;
  const displayCourses = coursesList.length > 0 ? coursesList : fallbackCourses;

  return (
    <footer className="footer">
      <div className="footer-container">
        {/* Dynamic Footer Links Categorization Section */}
        <div className="footer-categorization">
          <div className="footer-cat-grid">
            {/* Column 1: Internship by Places */}
            <div className="footer-cat-col">
              <h3 className="footer-cat-title">Internship by Places</h3>
              <ul className="footer-cat-list">
                {displayIntLocations.map((loc, idx) => {
                  const href = loc.toLowerCase() === "work from home" ? "/internships/work-from-home" : `/internships/internships-in-${generateSlug(loc)}`;
                  return (
                    <li key={idx}>
                      <a
                        href={href}
                        onClick={(e) => { e.preventDefault(); navigate(href); }}
                        className="footer-cat-link"
                      >
                        Internship in {loc}
                      </a>
                    </li>
                  );
                })}
                <li>
                  <a href="/internships" onClick={(e) => { e.preventDefault(); navigate("/job-filter?job_nature=Internship"); }} className="footer-cat-view-all">
                    View all internships &gt;
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 2: Internship by Stream */}
            <div className="footer-cat-col">
              <h3 className="footer-cat-title">Internship by Stream</h3>
              <ul className="footer-cat-list">
                {displayIntStreams.map((stream, idx) => {
                  const href = `/internships/${generateSlug(stream)}-jobs`;
                  return (
                    <li key={idx}>
                      <a
                        href={href}
                        onClick={(e) => { e.preventDefault(); navigate(href); }}
                        className="footer-cat-link"
                      >
                        {stream} Internship
                      </a>
                    </li>
                  );
                })}
                <li>
                  <a href="/internships" onClick={(e) => { e.preventDefault(); navigate("/job-filter?job_nature=Internship"); }} className="footer-cat-view-all">
                    View all internships &gt;
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 3: Jobs by Places */}
            <div className="footer-cat-col">
              <h3 className="footer-cat-title">Jobs by Places</h3>
              <ul className="footer-cat-list">
                {displayJobLocations.map((loc, idx) => {
                  const href = loc.toLowerCase() === "work from home" ? "/jobs/work-from-home" : `/jobs/jobs-in-${generateSlug(loc)}`;
                  return (
                    <li key={idx}>
                      <a
                        href={href}
                        onClick={(e) => { e.preventDefault(); navigate(href); }}
                        className="footer-cat-link"
                      >
                        Jobs in {loc}
                      </a>
                    </li>
                  );
                })}
                <li>
                  <a href="/jobs" onClick={(e) => { e.preventDefault(); navigate("/jobs"); }} className="footer-cat-view-all">
                    View all jobs &gt;
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 4: Jobs by Stream */}
            <div className="footer-cat-col">
              <h3 className="footer-cat-title">Jobs by Stream</h3>
              <ul className="footer-cat-list">
                {displayJobStreams.map((stream, idx) => {
                  const href = `/jobs/${generateSlug(stream)}-jobs`;
                  return (
                    <li key={idx}>
                      <a
                        href={href}
                        onClick={(e) => { e.preventDefault(); navigate(href); }}
                        className="footer-cat-link"
                      >
                        {stream} Jobs
                      </a>
                    </li>
                  );
                })}
                <li>
                  <a href="/jobs" onClick={(e) => { e.preventDefault(); navigate("/jobs"); }} className="footer-cat-view-all">
                    View all jobs &gt;
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 5: Explore Courses */}
            <div className="footer-cat-col">
              <h3 className="footer-cat-title">Explore Courses</h3>
              <ul className="footer-cat-list">
                {displayCourses.map((course, idx) => {
                  const href = `/courses/${course.slug}`;
                  return (
                    <li key={idx}>
                      <a
                        href={href}
                        onClick={(e) => { e.preventDefault(); navigate(href); }}
                        className="footer-cat-link"
                      >
                        {course.title}
                      </a>
                    </li>
                  );
                })}
                <li>
                  <a href="/courses" onClick={(e) => { e.preventDefault(); navigate("/courses"); }} className="footer-cat-view-all">
                    View all courses &gt;
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="footer-grid">
          {/* Brand Section */}
          <div className="footer-brand">
            <div className="footer-logo">
              <img
                style={{ cursor: "pointer" }}
                onClick={() => navigate("/")}
                src={getImageUrl(logo)}
                alt="CareerFast Logo"
                className="main-logo"
              />
            </div>
            <p className="footer-description">
              Crafting digital excellence for tomorrow's visionaries.
            </p>
          </div>

          {/* Navigation Links */}
          <div className="footer-nav-col">
            <h4 className="footer-menu-title">Company</h4>
            <ul className="footer-menu-list">
              <li><a href="/about" onClick={(e) => { e.preventDefault(); navigate("/about"); }} className="footer-menu-link">About Us</a></li>
              <li><a href="/contact" onClick={(e) => { e.preventDefault(); navigate("/contact"); }} className="footer-menu-link">Contact Us</a></li>
              <li><a href="/jobs" onClick={(e) => { e.preventDefault(); navigate("/jobs"); }} className="footer-menu-link">Careers</a></li>
              <li><a href="/recruiter-pricing" onClick={(e) => { e.preventDefault(); navigate("/recruiter-pricing"); }} className="footer-menu-link">Recruiter Pricing</a></li>
              <li><a href="/blogs" onClick={(e) => { e.preventDefault(); navigate("/blogs"); }} className="footer-menu-link">Blog</a></li>
            </ul>
          </div>

          <div className="footer-nav-col">
            <h4 className="footer-menu-title">Apply</h4>
            <ul className="footer-menu-list">
              <li><a href="/jobs" onClick={(e) => { e.preventDefault(); navigate("/jobs"); }} className="footer-menu-link">Jobs</a></li>
              <li><a href="/internships" onClick={(e) => { e.preventDefault(); navigate("/internships"); }} className="footer-menu-link">Internship</a></li>
              <li><a href="/scholarship" onClick={(e) => { e.preventDefault(); navigate("/scholarship"); }} className="footer-menu-link">Scholarship</a></li>
            </ul>
          </div>

          <div className="footer-nav-col">
            <h4 className="footer-menu-title">Resources</h4>
            <ul className="footer-menu-list">
              <li><a href="/faqs" onClick={(e) => { e.preventDefault(); navigate("/faqs"); }} className="footer-menu-link">FAQs</a></li>
              <li><a href="/support" onClick={(e) => { e.preventDefault(); navigate("/support"); }} className="footer-menu-link">Help Center</a></li>
              <li><a href="/courses" onClick={(e) => { e.preventDefault(); navigate("/courses"); }} className="footer-menu-link">Courses</a></li>
              <li><a href="/mentors" onClick={(e) => { e.preventDefault(); navigate("/mentors"); }} className="footer-menu-link">Mentors</a></li>
            </ul>
          </div>

          {/* Newsletter Section */}
          <div className="footer-newsletter">
            <h4 className="newsletter-title">Stay Updated</h4>
            <p className="newsletter-description">
              Subscribe to our newsletter for the latest updates.
            </p>
            <form className="newsletter-form" onSubmit={(e) => e.preventDefault()}>
              <input
                type="email"
                placeholder="Your email"
                className="newsletter-input"
                required
              />
              <button type="submit" className="newsletter-button">
                Join
              </button>
            </form>
          </div>
        </div>

        {/* Quick Connect & 24/7 Support Strip */}
        <div className="footer-quick-connect-bar">
          <div className="fqc-card fqc-support-card" onClick={() => navigate("/support")}>
            <div className="fqc-icon-badge">
              <CustomerServiceOutlined />
              <span className="fqc-live-dot"></span>
            </div>
            <div className="fqc-content">
              <div className="fqc-title">
                <span>24/7 Live Support</span>
                <span className="fqc-pill-tag">Online</span>
              </div>
              <div className="fqc-subtitle">Raise a ticket or talk to helpdesk</div>
            </div>
            <button type="button" className="fqc-action-btn">
              Raise Support <ArrowRightOutlined style={{ fontSize: 11 }} />
            </button>
          </div>

          <div className="fqc-card">
            <div className="fqc-icon-badge fqc-email-badge">
              <MailOutlined />
            </div>
            <div className="fqc-content">
              <div className="fqc-label">Official Support Email</div>
              <a href="mailto:careerfastcontact@gmail.com" className="fqc-value">
                careerfastcontact@gmail.com
              </a>
            </div>
          </div>

          <div className="fqc-card">
            <div className="fqc-icon-badge fqc-phone-badge">
              <PhoneOutlined />
            </div>
            <div className="fqc-content">
              <div className="fqc-label">Toll-Free & Helpline</div>
              <a href="tel:+918122738034" className="fqc-value">
                +91 81227 38034
              </a>
            </div>
          </div>

          {/* <div className="fqc-card fqc-lang-card">
            <div className="fqc-icon-badge fqc-lang-badge">
              <GlobalOutlined />
            </div>
            <div className="fqc-content">
              <div className="fqc-label">Language & Region</div>
              <div className="fqc-lang-selector">
                <span className="fqc-flag">🇮🇳</span>
                <span className="fqc-lang-name">English (EN)</span>
                <span className="fqc-region-code">• India</span>
              </div>
            </div>
          </div> */}
        </div>

        {/* Bottom Bar */}
        <div className="footer-bottom">
          <div className="footer-bottom-left">
            <p className="footer-copyright">
              © 2026 All rights reserved by <a href="https://www.careerfast.in" style={{ color: "#818cf8", cursor: "pointer" }} target="_blank" rel="noopener noreferrer">Careerfast.in</a>.
            </p>
          </div>

          <div className="footer-legal">
            <a href="/privacy" onClick={(e) => { e.preventDefault(); navigate("/privacy"); }} className="footer-legal-link">Privacy Policy</a>
            <a href="/terms" onClick={(e) => { e.preventDefault(); navigate("/terms"); }} className="footer-legal-link">Terms and Conditions</a>
            <a href="/cookies" onClick={(e) => { e.preventDefault(); navigate("/cookies"); }} className="footer-legal-link">Cookies</a>
          </div>

          <div className="footer-social">
            {FOOTER_SOCIAL_LINKS.map(({ name, href, className, ariaLabel, Icon }) => (
              <a
                key={name}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={`footer-social-link ${className}`}
                aria-label={ariaLabel}
                title={name}
              >
                <Icon />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
