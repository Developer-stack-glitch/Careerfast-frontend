'use client';

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  BookOpen,
  Award,
  Sparkles,
  Layers,
  ShieldCheck,
  Briefcase,
  Rocket,
  Clock,
} from "lucide-react";

const STORAGE_KEY = "cf_jobs_refresh_promo_idx";
const STRICT_MODE_DEBOUNCE_MS = 1500;

const PARTNER_LOGOS = {
  acte: {
    name: "ACTE",
    src: "/logos/acte-logo.png",
    height: 18,
  },
  qubinex: {
    name: "QUBINEX",
    src: "/logos/qubinex-logo.png",
    height: 22,
  },
  careerfast: {
    name: "CareerFast",
    src: "/logos/careerfast-logo.png",
    height: 24,
  },
};

const PROMO_CARDS = [
  {
    id: "get-hired-faster",
    theme: "violet-tint",
    title: "Get hired faster",
    badge: "Online courses with placement assistance",
    bullets: [
      {
        icon: CheckCircle2,
        strong: "Interview prep",
        text: "with hands-on real-world industry projects",
      },
      {
        icon: CheckCircle2,
        strong: "Priority access",
        text: "to top hiring roles and curated job opportunities",
      },
      {
        icon: CheckCircle2,
        strong: "Boost recruiter visibility",
        text: "with verified job-ready skill certifications",
      },
    ],
    footerLabel: "Earn certifications from",
    logos: [
      { ...PARTNER_LOGOS.acte, href: "/courses" },
      { ...PARTNER_LOGOS.qubinex, href: "/courses" },
      { ...PARTNER_LOGOS.careerfast, href: "/courses" },
    ],
    ctaLabel: "Apply now",
    ctaHref: "/courses",
    ctaVariant: "solid",
  },
  {
    id: "next-career-move",
    theme: "violet-clean",
    title: "Make your next career move",
    badge: "100% online & flexible learning",
    bullets: [
      {
        icon: ShieldCheck,
        strong: "Self-paced programs",
        text: "built for freshers, students & working professionals",
      },
      {
        icon: GraduationCap,
        strong: "Job-ready certifications",
        text: "in Software, Data Science, Design & Marketing",
      },
      {
        icon: BookOpen,
        strong: "Industry-relevant",
        text: "curriculum and real-world portfolio case studies",
      },
    ],
    footerLabel: null,
    logos: [
      { ...PARTNER_LOGOS.acte, href: "/courses" },
      { ...PARTNER_LOGOS.qubinex, href: "/courses" },
      { ...PARTNER_LOGOS.careerfast, href: "/courses" },
    ],
    extraLabel: "+ 50 Courses",
    ctaLabel: "Explore now",
    ctaHref: "/courses",
    ctaVariant: "link",
  },
  {
    id: "master-job-ready-skills",
    theme: "violet-tint",
    title: "Master job-ready skills faster",
    badge: "Beginner-friendly courses with mentor support",
    bullets: [
      {
        icon: Rocket,
        strong: "Learn from scratch",
        text: "with step-by-step guided projects and practical labs",
      },
      {
        icon: Layers,
        strong: "Portfolio-ready work",
        text: "in Full Stack, AI/ML, Data Analytics & UI/UX Design",
      },
      {
        icon: Briefcase,
        strong: "Placement assistance",
        text: "including resume polishing and interview preparation",
      },
    ],
    footerLabel: "Earn certifications from",
    logos: [
      { ...PARTNER_LOGOS.careerfast, href: "/courses" },
      { ...PARTNER_LOGOS.qubinex, href: "/courses" },
      { ...PARTNER_LOGOS.acte, href: "/courses" },
    ],
    ctaLabel: "Enquire now",
    ctaHref: "/courses",
    ctaVariant: "solid",
  },
  {
    id: "stand-out-to-recruiters",
    theme: "violet-clean",
    title: "Stand out to top recruiters",
    badge: "Industry-recognized certification courses",
    bullets: [
      {
        icon: Award,
        strong: "Verified certificates",
        text: "that strengthen your resume and LinkedIn profile",
      },
      {
        icon: Sparkles,
        strong: "Real-world capstones",
        text: "designed around skills top hiring managers look for",
      },
      {
        icon: Clock,
        strong: "Student-friendly schedule",
        text: "with flexible weekend, evening & self-paced batches",
      },
    ],
    footerLabel: "Certified training partners",
    logos: [
      { ...PARTNER_LOGOS.careerfast, href: "/courses" },
      { ...PARTNER_LOGOS.acte, href: "/courses" },
      { ...PARTNER_LOGOS.qubinex, href: "/courses" },
    ],
    extraLabel: "+ 50 Courses",
    ctaLabel: "View courses",
    ctaHref: "/courses",
    ctaVariant: "link",
  },
];

/**
 * Picks and persists the next promotional card index on each page refresh
 * without double-advancing under React 18 StrictMode.
 */
function getNextPromoIndex() {
  if (typeof window === "undefined") return 0;

  const now = Date.now();
  const lastMountTs = window.__cfJobsPromoLastMountTs || 0;

  try {
    const rawSaved = window.localStorage.getItem(STORAGE_KEY);
    const savedIdx = rawSaved !== null ? parseInt(rawSaved, 10) : -1;
    const validPrev = Number.isFinite(savedIdx) && savedIdx >= 0 && savedIdx < PROMO_CARDS.length ? savedIdx : -1;

    if (now - lastMountTs < STRICT_MODE_DEBOUNCE_MS && validPrev >= 0) {
      return validPrev;
    }

    const nextIdx = (validPrev + 1) % PROMO_CARDS.length;
    window.__cfJobsPromoLastMountTs = now;
    window.localStorage.setItem(STORAGE_KEY, String(nextIdx));
    return nextIdx;
  } catch {
    return 0;
  }
}

export default function JobsRefreshHighlightCard({ jobNatureSelected }) {
  const [activeIndex, setActiveIndex] = useState(null);

  useEffect(() => {
    setActiveIndex(getNextPromoIndex());
  }, []);

  if (activeIndex === null) {
    return null;
  }

  const card = PROMO_CARDS[activeIndex] || PROMO_CARDS[0];

  const badgeText =
    card.id === "get-hired-faster" && jobNatureSelected === "Internship"
      ? "Online courses with internship & placement support"
      : card.badge;

  return (
    <section
      className={`cf-refresh-promo-card cf-refresh-promo-${card.theme}`}
      aria-label={card.title}
    >
      <div className="cf-refresh-promo-header">
        <h3 className="cf-refresh-promo-title">{card.title}</h3>
        <span className="cf-refresh-promo-badge">{badgeText}</span>
      </div>

      <ul className="cf-refresh-promo-bullets">
        {card.bullets.map((item, idx) => {
          const BulletIcon = item.icon;
          return (
            <li key={idx} className="cf-refresh-promo-bullet">
              <BulletIcon size={16} className="cf-refresh-promo-bullet-icon" />
              <span>
                <strong>{item.strong}</strong> {item.text}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="cf-refresh-promo-divider" />

      <div className="cf-refresh-promo-footer">
        <div className="cf-refresh-promo-partners-wrap">
          {card.footerLabel && (
            <div className="cf-refresh-promo-footer-label">{card.footerLabel}</div>
          )}
          <div className="cf-refresh-promo-chips">
            {card.logos.map((logo, idx) => (
              <a
                key={idx}
                href={logo.href}
                target="_blank"
                rel="noopener noreferrer"
                className="cf-refresh-promo-chip cf-refresh-promo-logo-box"
                title={logo.name}
              >
                <img
                  src={logo.src}
                  alt={logo.name}
                  className="cf-refresh-promo-logo-img"
                  style={{ height: `${logo.height}px` }}
                />
              </a>
            ))}
            {card.extraLabel && (
              <a
                href={card.ctaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="cf-refresh-promo-extra"
              >
                {card.extraLabel}
              </a>
            )}
          </div>
        </div>

        <a
          href={card.ctaHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`cf-refresh-promo-cta cf-refresh-promo-cta-${card.ctaVariant}`}
        >
          <span>{card.ctaLabel}</span>
          <ChevronRight size={15} />
        </a>
      </div>
    </section>
  );
}
