'use client';

import React, { useEffect, useState } from "react";
import {
  ChevronRight,
  GraduationCap,
  Award,
  Sparkles,
  Briefcase,
  UserCheck,
  Video,
  MapPin,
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

const ADD_ON_BULLETS = [
  {
    icon: Sparkles,
    strong: "AI & Aptitude Training",
    text: "Worth (40k)",
  },
  {
    icon: Briefcase,
    strong: "Job Preparation Training",
    text: "",
  },
  {
    icon: Video,
    strong: "LMS & Recorded Videos",
    text: "",
  },
  {
    icon: GraduationCap,
    strong: "Expert Training",
    text: "",
  },
  {
    icon: Award,
    strong: "Top 3 Certification",
    text: "",
  },
  {
    icon: UserCheck,
    strong: "Dedicated HR",
    text: "for Placement Support",
  },
];

const PROMO_CARDS = [
  {
    id: "addon-benefits-primary",
    theme: "violet-clean",
    title: "Exclusive Course Add-On Benefits",
    badge: "100% Placement Support",
    modeNote: "Online / Classroom · Chennai & Bangalore",
    placementNote: "Placing 250+ candidates monthly in Chennai & Bangalore",
    bullets: ADD_ON_BULLETS,
    footerLabel: "Top 3 certified partners",
    logos: [
      { ...PARTNER_LOGOS.acte, href: "/courses" },
      { ...PARTNER_LOGOS.qubinex, href: "/courses" },
      { ...PARTNER_LOGOS.careerfast, href: "/courses" },
    ],
    extraLabel: "+ 50 Courses",
    ctaLabel: "Enrol Now!",
    ctaHref: "/courses",
    ctaVariant: "solid",
  },
  {
    id: "addon-benefits-placement",
    theme: "violet-tint",
    title: "Job-Ready Training & Add-On Benefits",
    badge: "100% Placement Support",
    modeNote: "Online / Classroom · Chennai & Bangalore",
    placementNote: "Placing 250+ candidates monthly in Chennai & Bangalore",
    bullets: ADD_ON_BULLETS,
    footerLabel: "Sponsored & certified by",
    logos: [
      { ...PARTNER_LOGOS.careerfast, href: "/courses" },
      { ...PARTNER_LOGOS.qubinex, href: "/courses" },
      { ...PARTNER_LOGOS.acte, href: "/courses" },
    ],
    extraLabel: "+ 50 Courses",
    ctaLabel: "Enrol Now!",
    ctaHref: "/courses",
    ctaVariant: "solid",
  },
  {
    id: "addon-benefits-training",
    theme: "violet-clean",
    title: "Unlock Career-Boosting Add-On Benefits",
    badge: "100% Placement Support",
    modeNote: "Online / Classroom · Chennai & Bangalore",
    placementNote: "Placing 250+ candidates monthly in Chennai & Bangalore",
    bullets: ADD_ON_BULLETS,
    footerLabel: "Course sponsors & partners",
    logos: [
      { ...PARTNER_LOGOS.qubinex, href: "/courses" },
      { ...PARTNER_LOGOS.acte, href: "/courses" },
      { ...PARTNER_LOGOS.careerfast, href: "/courses" },
    ],
    extraLabel: "+ 50 Courses",
    ctaLabel: "Enquire Now",
    ctaHref: "/courses",
    ctaVariant: "solid",
  },
  {
    id: "addon-benefits-certified",
    theme: "violet-tint",
    title: "Skills & Placement Add-On Benefits",
    badge: "100% Placement Support",
    modeNote: "Online / Classroom · Chennai & Bangalore",
    placementNote: "Placing 250+ candidates monthly in Chennai & Bangalore",
    bullets: ADD_ON_BULLETS,
    footerLabel: "Certified training partners",
    logos: [
      { ...PARTNER_LOGOS.careerfast, href: "/courses" },
      { ...PARTNER_LOGOS.acte, href: "/courses" },
      { ...PARTNER_LOGOS.qubinex, href: "/courses" },
    ],
    extraLabel: "+ 50 Courses",
    ctaLabel: "Enrol Now!",
    ctaHref: "/courses",
    ctaVariant: "solid",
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
    jobNatureSelected === "Internship"
      ? "100% Internship & Placement Support"
      : card.badge;

  return (
    <section
      className={`cf-refresh-promo-card cf-refresh-promo-${card.theme}`}
      aria-label={card.title}
    >
      <span className="cf-refresh-promo-watermark" aria-label="Promoted content">
        Promoted
      </span>

      <div className="cf-refresh-promo-header">
        <h3 className="cf-refresh-promo-title">{card.title}</h3>
        <div className="cf-refresh-promo-badges">
          <span className="cf-refresh-promo-badge">{badgeText}</span>
          {card.modeNote && (
            <span className="cf-refresh-promo-placement-pill">
              <MapPin size={13} className="cf-refresh-promo-placement-icon" />
              <span>Mode: {card.modeNote}</span>
            </span>
          )}
        </div>
      </div>

      <ul className="cf-refresh-promo-bullets">
        {card.bullets.map((item, idx) => {
          const BulletIcon = item.icon;
          return (
            <li key={idx} className="cf-refresh-promo-bullet">
              <BulletIcon size={16} className="cf-refresh-promo-bullet-icon" />
              <span>
                <strong>{item.strong}</strong>
                {item.text ? ` ${item.text}` : ""}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="cf-refresh-promo-divider" />

      {(card.footerLabel || card.placementNote) && (
        <div className="cf-refresh-promo-footer-top">
          {card.footerLabel && (
            <div className="cf-refresh-promo-footer-label">{card.footerLabel}</div>
          )}
          {card.placementNote && (
            <span className="cf-refresh-promo-live-badge">
              <span className="cf-refresh-promo-live-dot" aria-hidden="true" />
              <span>
                Placing <strong>250+</strong> candidates monthly &middot; Chennai &amp; Bangalore
              </span>
            </span>
          )}
        </div>
      )}

      <div className="cf-refresh-promo-footer">
        <div className="cf-refresh-promo-partners-wrap">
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
