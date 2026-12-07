'use client';
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
    FaBuilding,
    FaCheck,
    FaChevronDown,
    FaCity,
    FaGlobe,
    FaLayerGroup,
    FaMapMarkerAlt,
    FaSearch,
    FaTimes,
    FaVideo,
} from "react-icons/fa";

export const CHENNAI_AREAS = [
    { value: "velachery", label: "Velachery", fullLabel: "Velachery, Chennai" },
    { value: "anna_nagar", label: "Anna Nagar", fullLabel: "Anna Nagar, Chennai" },
    { value: "tambaram", label: "Tambaram", fullLabel: "Tambaram, Chennai" },
    { value: "porur", label: "Porur", fullLabel: "Porur, Chennai" },
    { value: "t_nagar", label: "T Nagar", fullLabel: "T Nagar, Chennai" },
    { value: "omr", label: "OMR", fullLabel: "OMR, Chennai" },
    { value: "siruseri", label: "Siruseri", fullLabel: "Siruseri, Chennai" },
    { value: "thiruvanmiyur", label: "Thiruvanmiyur", fullLabel: "Thiruvanmiyur, Chennai" },
    { value: "maraimalai_nagar", label: "Maraimalai Nagar", fullLabel: "Maraimalai Nagar, Chennai" },
];

export const BANGALORE_AREAS = [
    { value: "electronic_city", label: "Electronic City", fullLabel: "Electronic City, Bangalore" },
    { value: "btm_layout", label: "BTM Layout", fullLabel: "BTM Layout, Bangalore" },
    { value: "marathahalli", label: "Marathahalli", fullLabel: "Marathahalli, Bangalore" },
    { value: "hebbal", label: "Hebbal", fullLabel: "Hebbal, Bangalore" },
    { value: "rajaji_nagar", label: "Rajaji Nagar", fullLabel: "Rajaji Nagar, Bangalore" },
    { value: "jayanagar", label: "Jayanagar", fullLabel: "Jayanagar, Bangalore" },
    { value: "kalyan_nagar", label: "Kalyan Nagar", fullLabel: "Kalyan Nagar, Bangalore" },
    { value: "indira_nagar", label: "Indira Nagar", fullLabel: "Indira Nagar, Bangalore" },
    { value: "hsr_layout", label: "HSR Layout", fullLabel: "HSR Layout, Bangalore" },
];

const FEATURED_MODES = [
    {
        value: "online",
        group: "Online Training",
        groupIcon: "globe",
        title: "Online Live Training",
        subtitle: "Interactive instructor-led sessions",
        displayLabel: "Online Training",
        tone: "indigo",
    },
    {
        value: "corporate",
        group: "Corporate Training",
        groupIcon: "building",
        title: "Corporate Team Training",
        subtitle: "Customized upskilling for teams",
        displayLabel: "Corporate Training",
        tone: "amber",
    },
];

const ALL_OPTIONS_MAP = {
    online: { label: "Online Training", kind: "online" },
    corporate: { label: "Corporate Training", kind: "corporate" },
    ...Object.fromEntries(CHENNAI_AREAS.map((a) => [a.value, { label: a.fullLabel, kind: "area" }])),
    ...Object.fromEntries(BANGALORE_AREAS.map((a) => [a.value, { label: a.fullLabel, kind: "area" }])),
};

/**
 * Custom Training Mode & Branch Area selector with category icons and smart portal positioning.
 */
export default function TrainingModeSelect({
    value = "Training Mode",
    onChange,
    disabled = false,
    variant = "default",
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [menuPosition, setMenuPosition] = useState(null);

    const triggerRef = useRef(null);
    const menuRef = useRef(null);
    const searchInputRef = useRef(null);

    const selectedMeta = ALL_OPTIONS_MAP[value] || null;
    const displayLabel = selectedMeta ? selectedMeta.label : "Training Mode";

    const updatePosition = () => {
        if (!triggerRef.current || typeof window === "undefined") return;
        const rect = triggerRef.current.getBoundingClientRect();
        const viewportW = window.innerWidth;
        const viewportH = window.innerHeight;
        const menuWidth = Math.min(Math.max(rect.width, 330), viewportW - 24);

        let left = rect.right - menuWidth;
        if (left < 12) {
            left = Math.min(rect.left, viewportW - menuWidth - 12);
        }
        left = Math.max(12, left);

        const spaceBelow = viewportH - rect.bottom - 12;
        const spaceAbove = rect.top - 12;
        const openUpward = spaceBelow < 280 && spaceAbove > spaceBelow;
        const maxHeight = Math.min(390, Math.max(200, openUpward ? spaceAbove : spaceBelow));

        setMenuPosition({
            left,
            width: menuWidth,
            maxHeight,
            ...(openUpward
                ? { bottom: viewportH - rect.top + 6, top: "auto" }
                : { top: rect.bottom + 6, bottom: "auto" }),
        });
    };

    useEffect(() => {
        if (!isOpen) {
            setSearchTerm("");
            return;
        }
        updatePosition();
        const focusTimer = setTimeout(() => {
            if (searchInputRef.current) searchInputRef.current.focus();
        }, 20);

        const handleOutside = (e) => {
            if (
                triggerRef.current?.contains(e.target) ||
                menuRef.current?.contains(e.target)
            ) {
                return;
            }
            setIsOpen(false);
        };

        const handleKey = (e) => {
            if (e.key === "Escape") setIsOpen(false);
        };

        const handleScrollOrResize = (e) => {
            if (menuRef.current && e?.target && menuRef.current.contains(e.target)) {
                return;
            }
            updatePosition();
        };

        document.addEventListener("mousedown", handleOutside);
        document.addEventListener("touchstart", handleOutside);
        document.addEventListener("keydown", handleKey);
        window.addEventListener("resize", handleScrollOrResize);
        window.addEventListener("scroll", handleScrollOrResize, true);

        return () => {
            clearTimeout(focusTimer);
            document.removeEventListener("mousedown", handleOutside);
            document.removeEventListener("touchstart", handleOutside);
            document.removeEventListener("keydown", handleKey);
            window.removeEventListener("resize", handleScrollOrResize);
            window.removeEventListener("scroll", handleScrollOrResize, true);
        };
    }, [isOpen]);

    const normalizedQuery = searchTerm.trim().toLowerCase();

    const filteredOnline = useMemo(() => {
        const opt = FEATURED_MODES[0];
        if (!normalizedQuery) return true;
        return `${opt.title} ${opt.subtitle} ${opt.group}`.toLowerCase().includes(normalizedQuery);
    }, [normalizedQuery]);

    const filteredCorporate = useMemo(() => {
        const opt = FEATURED_MODES[1];
        if (!normalizedQuery) return true;
        return `${opt.title} ${opt.subtitle} ${opt.group}`.toLowerCase().includes(normalizedQuery);
    }, [normalizedQuery]);

    const filteredChennai = useMemo(() => {
        if (!normalizedQuery) return CHENNAI_AREAS;
        return CHENNAI_AREAS.filter((a) =>
            `${a.label} chennai classroom`.toLowerCase().includes(normalizedQuery)
        );
    }, [normalizedQuery]);

    const filteredBangalore = useMemo(() => {
        if (!normalizedQuery) return BANGALORE_AREAS;
        return BANGALORE_AREAS.filter((a) =>
            `${a.label} bangalore bengaluru classroom`.toLowerCase().includes(normalizedQuery)
        );
    }, [normalizedQuery]);

    const hasAnyResults =
        filteredOnline ||
        filteredCorporate ||
        filteredChennai.length > 0 ||
        filteredBangalore.length > 0;

    const handleSelect = (val) => {
        if (onChange) {
            onChange({ target: { name: "trainingMode", value: val } });
        }
        setIsOpen(false);
    };

    const renderTriggerIcon = () => {
        if (!selectedMeta) {
            return <FaLayerGroup className="tm-trigger-icon tm-icon-muted" />;
        }
        if (selectedMeta.kind === "online") {
            return <FaVideo className="tm-trigger-icon tm-icon-indigo" />;
        }
        if (selectedMeta.kind === "corporate") {
            return <FaBuilding className="tm-trigger-icon tm-icon-amber" />;
        }
        return <FaMapMarkerAlt className="tm-trigger-icon tm-icon-orange" />;
    };

    return (
        <div className={`tm-select-wrapper tm-variant-${variant}`}>
            <button
                ref={triggerRef}
                type="button"
                className={`tm-select-trigger ${isOpen ? "is-open" : ""} ${!selectedMeta ? "is-placeholder" : ""}`}
                onClick={() => !disabled && setIsOpen((prev) => !prev)}
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                title={displayLabel}
            >
                <span className="tm-trigger-left">
                    {renderTriggerIcon()}
                    <span className="tm-trigger-text">{displayLabel}</span>
                </span>
                <FaChevronDown className="tm-trigger-chevron" />
            </button>

            {isOpen &&
                menuPosition &&
                typeof document !== "undefined" &&
                createPortal(
                    <div
                        ref={menuRef}
                        className="tm-select-menu"
                        role="listbox"
                        aria-label="Select Training Mode or Branch Area"
                        style={{
                            position: "fixed",
                            left: `${menuPosition.left}px`,
                            width: `${menuPosition.width}px`,
                            top: menuPosition.top !== undefined ? `${menuPosition.top}px` : "auto",
                            bottom: menuPosition.bottom !== undefined ? `${menuPosition.bottom}px` : "auto",
                            maxHeight: `${menuPosition.maxHeight}px`,
                        }}
                    >
                        <div className="tm-menu-search">
                            <FaSearch className="tm-search-icon" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search Online, Chennai, Bangalore..."
                                aria-label="Search training mode or location"
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    className="tm-search-clear"
                                    onClick={() => setSearchTerm("")}
                                    aria-label="Clear search"
                                >
                                    <FaTimes />
                                </button>
                            )}
                        </div>

                        <div className="tm-menu-scroll">
                            {!hasAnyResults ? (
                                <div className="tm-empty-state">
                                    No matching training mode or branch area found.
                                </div>
                            ) : (
                                <>
                                    {filteredOnline && (
                                        <div className="tm-group">
                                            <div className="tm-group-header">
                                                <span className="tm-group-title">
                                                    <FaGlobe className="tm-group-icon tm-indigo" />
                                                    <span>Online Training</span>
                                                </span>
                                                <span className="tm-group-pill tm-pill-indigo">Live</span>
                                            </div>
                                            <button
                                                type="button"
                                                role="option"
                                                aria-selected={value === "online"}
                                                className={`tm-featured-option ${value === "online" ? "is-selected" : ""}`}
                                                onClick={() => handleSelect("online")}
                                            >
                                                <span className="tm-opt-badge tm-badge-indigo">
                                                    <FaVideo />
                                                </span>
                                                <span className="tm-opt-copy">
                                                    <span className="tm-opt-title">Yes, I&apos;m Interested in Online Training</span>
                                                    <span className="tm-opt-sub">Live instructor-led virtual classes</span>
                                                </span>
                                                {value === "online" && <FaCheck className="tm-check-icon" />}
                                            </button>
                                        </div>
                                    )}

                                    {filteredChennai.length > 0 && (
                                        <div className="tm-group">
                                            <div className="tm-group-header">
                                                <span className="tm-group-title">
                                                    <FaCity className="tm-group-icon tm-orange" />
                                                    <span>Classroom · Chennai</span>
                                                </span>
                                                <span className="tm-group-pill">{filteredChennai.length} centers</span>
                                            </div>
                                            <div className="tm-area-grid">
                                                {filteredChennai.map((area) => {
                                                    const active = value === area.value;
                                                    return (
                                                        <button
                                                            key={area.value}
                                                            type="button"
                                                            role="option"
                                                            aria-selected={active}
                                                            className={`tm-area-option ${active ? "is-selected" : ""}`}
                                                            onClick={() => handleSelect(area.value)}
                                                        >
                                                            <FaMapMarkerAlt className="tm-area-pin" />
                                                            <span className="tm-area-label">{area.label}</span>
                                                            {active && <FaCheck className="tm-area-check" />}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {filteredBangalore.length > 0 && (
                                        <div className="tm-group">
                                            <div className="tm-group-header">
                                                <span className="tm-group-title">
                                                    <FaCity className="tm-group-icon tm-orange" />
                                                    <span>Classroom · Bangalore</span>
                                                </span>
                                                <span className="tm-group-pill">{filteredBangalore.length} centers</span>
                                            </div>
                                            <div className="tm-area-grid">
                                                {filteredBangalore.map((area) => {
                                                    const active = value === area.value;
                                                    return (
                                                        <button
                                                            key={area.value}
                                                            type="button"
                                                            role="option"
                                                            aria-selected={active}
                                                            className={`tm-area-option ${active ? "is-selected" : ""}`}
                                                            onClick={() => handleSelect(area.value)}
                                                        >
                                                            <FaMapMarkerAlt className="tm-area-pin" />
                                                            <span className="tm-area-label">{area.label}</span>
                                                            {active && <FaCheck className="tm-area-check" />}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {filteredCorporate && (
                                        <div className="tm-group">
                                            <div className="tm-group-header">
                                                <span className="tm-group-title">
                                                    <FaBuilding className="tm-group-icon tm-amber" />
                                                    <span>Corporate Training</span>
                                                </span>
                                                <span className="tm-group-pill tm-pill-amber">Teams</span>
                                            </div>
                                            <button
                                                type="button"
                                                role="option"
                                                aria-selected={value === "corporate"}
                                                className={`tm-featured-option ${value === "corporate" ? "is-selected" : ""}`}
                                                onClick={() => handleSelect("corporate")}
                                            >
                                                <span className="tm-opt-badge tm-badge-amber">
                                                    <FaBuilding />
                                                </span>
                                                <span className="tm-opt-copy">
                                                    <span className="tm-opt-title">Yes, We&apos;re Interested in Corporate Training</span>
                                                    <span className="tm-opt-sub">Custom enterprise team batches</span>
                                                </span>
                                                {value === "corporate" && <FaCheck className="tm-check-icon" />}
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
}
