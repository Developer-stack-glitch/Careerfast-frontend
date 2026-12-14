'use client';
import React, { useEffect, useState } from "react";
import {
    FaChevronDown,
    FaChevronUp,
    FaCommentDots,
    FaEnvelope,
    FaGraduationCap,
    FaHeadset,
    FaPaperPlane,
    FaPhoneAlt,
    FaUser,
} from "react-icons/fa";
import { submitWebsiteLead } from "../ApiService/action";
import TrainingModeSelect from "./TrainingModeSelect";
import { buildWebsiteLeadPayload, createEmptyCounsellingForm } from "./courseLeadUtils";
import "../css/CareerAdvisorWidget.css";

/**
 * Floating bottom-right "Talk To Career Advisor" counselling widget shared across course pages.
 */
export default function CareerAdvisorWidget({ defaultCourse = "" }) {
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState({ type: "", text: "" });
    const [formData, setFormData] = useState(() => createEmptyCounsellingForm(defaultCourse));
    const [visible, setVisible] = useState(false);
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            setVisible(true);
            setExpanded(true);
        }, 2500);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (defaultCourse) {
            setFormData((prev) => (prev.course ? prev : { ...prev, course: defaultCourse }));
        }
    }, [defaultCourse]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setStatus({ type: "", text: "" });
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus({ type: "", text: "" });

        if (!formData.name.trim()) {
            setStatus({ type: "error", text: "Please enter your name." });
            return;
        }
        if (!formData.email.trim() && !formData.phone.trim()) {
            setStatus({ type: "error", text: "Please enter your email or mobile number." });
            return;
        }

        setLoading(true);
        try {
            const payload = buildWebsiteLeadPayload({
                name: formData.name,
                phone: formData.phone,
                email: formData.email,
                course: formData.course,
                comments: formData.comments,
                trainingMode: formData.trainingMode,
                fallbackCourse: defaultCourse,
            });
            const res = await submitWebsiteLead(payload);
            if (!res?.success) {
                setStatus({
                    type: "error",
                    text: res?.message || "Failed to submit enquiry. Please try again.",
                });
                return;
            }
            setStatus({
                type: "success",
                text: res?.message || "Thank you! Our team will contact you soon.",
            });
            setFormData(createEmptyCounsellingForm(defaultCourse));
        } catch (err) {
            setStatus({
                type: "error",
                text: err?.response?.data?.message || "Failed to submit enquiry. Please try again.",
            });
        } finally {
            setLoading(false);
        }
    };

    if (!visible) return null;

    return (
        <div className={`advisor-floating-widget ${expanded ? "expanded" : "collapsed"}`}>
            <button
                type="button"
                className="advisor-widget-header"
                onClick={() => setExpanded((prev) => !prev)}
                aria-expanded={expanded}
            >
                <span className="advisor-header-left">
                    <FaHeadset className="advisor-header-icon" />
                    <span>Talk To Career Advisor</span>
                </span>
                {expanded ? (
                    <FaChevronDown className="advisor-toggle-icon" />
                ) : (
                    <FaChevronUp className="advisor-toggle-icon" />
                )}
            </button>

            {expanded && (
                <div className="advisor-widget-body">
                    <div className="advisor-widget-heading">
                        <h4>
                            Book a <span>FREE</span> Counseling
                        </h4>
                        <p>Lowest fees with top quality trainers</p>
                    </div>
                    <form className="advisor-widget-form" onSubmit={handleSubmit}>
                        <div className="form-group-compact cf-input-with-icon">
                            <FaUser className="cf-field-icon" />
                            <input
                                type="text"
                                name="name"
                                placeholder="Your Name"
                                value={formData.name}
                                onChange={handleInputChange}
                                disabled={loading}
                                required
                            />
                        </div>
                        <div className="form-group-compact cf-input-with-icon">
                            <FaEnvelope className="cf-field-icon" />
                            <input
                                type="email"
                                name="email"
                                placeholder="Your Email"
                                value={formData.email}
                                onChange={handleInputChange}
                                disabled={loading}
                                required
                            />
                        </div>
                        <div className="form-row-compact">
                            <div className="form-group-compact cf-input-with-icon">
                                <FaPhoneAlt className="cf-field-icon" />
                                <input
                                    type="tel"
                                    name="phone"
                                    placeholder="Mobile Number"
                                    value={formData.phone}
                                    onChange={handleInputChange}
                                    disabled={loading}
                                    required
                                />
                            </div>
                            <div className="form-group-compact">
                                <TrainingModeSelect
                                    value={formData.trainingMode}
                                    onChange={handleInputChange}
                                    disabled={loading}
                                    variant="compact"
                                />
                            </div>
                        </div>
                        <div className="form-group-compact cf-input-with-icon">
                            <FaGraduationCap className="cf-field-icon" />
                            <input
                                type="text"
                                name="course"
                                placeholder="Course Interested In"
                                value={formData.course}
                                onChange={handleInputChange}
                                disabled={loading}
                            />
                        </div>
                        <div className="form-group-compact cf-input-with-icon cf-textarea-with-icon">
                            <FaCommentDots className="cf-field-icon" />
                            <textarea
                                name="comments"
                                placeholder="Message"
                                rows="2"
                                value={formData.comments}
                                onChange={handleInputChange}
                                disabled={loading}
                            />
                        </div>
                        {status.text && (
                            <div
                                style={{
                                    fontSize: "12.5px",
                                    padding: "8px 10px",
                                    borderRadius: "6px",
                                    marginBottom: "10px",
                                    backgroundColor: status.type === "success" ? "#ecfdf5" : "#fef2f2",
                                    color: status.type === "success" ? "#047857" : "#b91c1c",
                                    border: `1px solid ${status.type === "success" ? "#a7f3d0" : "#fecaca"}`,
                                }}
                            >
                                {status.text}
                            </div>
                        )}
                        <button type="submit" className="advisor-widget-submit-btn" disabled={loading}>
                            {loading ? "SUBMITTING..." : "SUBMIT"} <FaPaperPlane style={{ fontSize: "13px" }} />
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
}
