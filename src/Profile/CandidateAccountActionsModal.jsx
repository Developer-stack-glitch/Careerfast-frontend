'use client';
import React, { useState } from "react";
import { Modal, Input, Button } from "antd";
import { AlertTriangle, PauseCircle, Trash2, CheckCircle2, ShieldAlert, Loader2, ChevronDown } from "lucide-react";
import { updateCandidateProfileStatus, deleteCandidateProfile } from "../ApiService/action";
import { CommonToaster } from "../Common/CommonToaster";

const DEACTIVATION_REASONS = [
  { value: "Found a job", label: "I found a job" },
  { value: "Taking a break", label: "Taking a break from job hunting" },
  { value: "Too many messages", label: "Receiving too many recruiter calls/messages" },
  { value: "Privacy", label: "Privacy concerns" },
  { value: "Other", label: "Other reason" },
];

export const syncLoginDetailsProfileStatus = (isProfileActive, deactivatedAt = null) => {
  try {
    const raw = localStorage.getItem("loginDetails");
    if (raw) {
      const parsed = JSON.parse(raw);
      parsed.is_profile_active = isProfileActive ? 1 : 0;
      parsed.profile_deactivated_at = deactivatedAt || null;
      const serialized = JSON.stringify(parsed);
      localStorage.setItem("loginDetails", serialized);
      document.cookie = `loginDetails=${encodeURIComponent(serialized)}; path=/; max-age=2592000; SameSite=Lax`;
      window.dispatchEvent(new CustomEvent("authChange", { detail: parsed }));
    }
  } catch (_) {}
};

export const clearCandidateAuthSession = () => {
  try {
    const toRemove = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (
        k &&
        (k.startsWith("careerfast_profile_draft_") ||
          k.startsWith("careerfast_profile_step_"))
      ) {
        toRemove.push(k);
      }
    }
    toRemove.forEach((k) => sessionStorage.removeItem(k));
    localStorage.removeItem("loginDetails");
    localStorage.removeItem("AccessToken");
    localStorage.removeItem("profileProgress");
    localStorage.removeItem("profileImage");
    localStorage.removeItem("user_id");
    document.cookie = "AccessToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    document.cookie = "loginDetails=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    window.dispatchEvent(new Event("storage"));
    window.dispatchEvent(new CustomEvent("authChange", { detail: null }));
  } catch (_) {}
};

export const activateCandidateProfile = async () => {
  const res = await updateCandidateProfileStatus({ is_profile_active: true });
  const data = res?.data?.data || { is_profile_active: true, profile_deactivated_at: null };
  syncLoginDetailsProfileStatus(true, null);
  return data;
};

export function DeactivateProfileModal({ open, onClose, onSuccess }) {
  const [selectedReason, setSelectedReason] = useState("Taking a break");
  const [customReason, setCustomReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    const finalReason =
      selectedReason === "Other"
        ? customReason.trim() || "Temporarily deactivated by candidate"
        : selectedReason;

    try {
      setSubmitting(true);
      const res = await updateCandidateProfileStatus({
        is_profile_active: false,
        reason: finalReason,
      });
      const updated = res?.data?.data || {
        is_profile_active: false,
        profile_deactivated_at: new Date().toISOString(),
        profile_deactivation_reason: finalReason,
      };
      syncLoginDetailsProfileStatus(false, updated.profile_deactivated_at);
      CommonToaster("Your profile has been temporarily deactivated.", "success");
      if (onSuccess) onSuccess(updated);
      if (onClose) onClose();
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to deactivate profile. Please try again.";
      CommonToaster(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={() => !submitting && onClose && onClose()}
      footer={null}
      centered
      width={480}
      destroyOnHidden
      zIndex={1200}
    >
      <div style={{ padding: "6px 2px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: "#fff7ed",
              border: "1px solid #fed7aa",
              color: "#ea580c",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <PauseCircle size={22} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "#0f172a" }}>
              Temporarily Deactivate Profile?
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 13, color: "#64748b" }}>
              Take a break without losing your profile or application history.
            </p>
          </div>
        </div>

        <div
          style={{
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: "12px 14px",
            marginBottom: 16,
            fontSize: 13,
            color: "#334155",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
            <CheckCircle2 size={15} color="#0ea5e9" style={{ marginTop: 2, flexShrink: 0 }} />
            <span>Your profile will be hidden from recruiter searches and job invites.</span>
          </div>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
            <CheckCircle2 size={15} color="#0ea5e9" style={{ marginTop: 2, flexShrink: 0 }} />
            <span>Your resume, skills, saved jobs, and past applications stay safely saved.</span>
          </div>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
            <CheckCircle2 size={15} color="#0ea5e9" style={{ marginTop: 2, flexShrink: 0 }} />
            <span>You can log in and reactivate your profile anytime in one click.</span>
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label
            htmlFor="deactivate-reason-select"
            style={{
              display: "block",
              fontSize: 13,
              fontWeight: 600,
              color: "#334155",
              marginBottom: 6,
            }}
          >
            Reason for deactivating (optional)
          </label>
          <div style={{ position: "relative" }}>
            <select
              id="deactivate-reason-select"
              value={selectedReason}
              onChange={(e) => setSelectedReason(e.target.value)}
              disabled={submitting}
              style={{
                width: "100%",
                height: 42,
                padding: "0 36px 0 12px",
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                backgroundColor: "#ffffff",
                color: "#0f172a",
                fontSize: 13.5,
                fontWeight: 500,
                outline: "none",
                appearance: "none",
                WebkitAppearance: "none",
                cursor: "pointer",
              }}
            >
              {DEACTIVATION_REASONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={16}
              color="#64748b"
              style={{
                position: "absolute",
                right: 12,
                top: "50%",
                transform: "translateY(-50%)",
                pointerEvents: "none",
              }}
            />
          </div>
          {selectedReason === "Other" && (
            <Input.TextArea
              rows={2}
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              placeholder="Tell us why you're pausing your profile..."
              maxLength={300}
              style={{ marginTop: 10, borderRadius: 10, border: "1px solid #cbd5e1" }}
            />
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
          <Button onClick={onClose} disabled={submitting} size="large">
            Cancel
          </Button>
          <Button
            type="primary"
            onClick={handleConfirm}
            loading={submitting}
            size="large"
            style={{
              background: "#ea580c",
              borderColor: "#ea580c",
              fontWeight: 600,
            }}
          >
            {submitting ? "Deactivating..." : "Deactivate Profile"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function DeleteProfileModal({ open, onClose, userEmail, onDeleted }) {
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  const isConfirmed = confirmText.trim() === "DELETE";

  const handleClose = () => {
    if (deleting) return;
    setConfirmText("");
    if (onClose) onClose();
  };

  const handleConfirmDelete = async () => {
    if (!isConfirmed) return;
    try {
      setDeleting(true);
      await deleteCandidateProfile();
      clearCandidateAuthSession();
      CommonToaster("Your profile and account have been permanently deleted.", "success");
      setConfirmText("");
      if (onDeleted) {
        onDeleted();
      } else if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error?.response?.data?.details ||
        error?.message ||
        "Failed to delete profile. Please try again.";
      CommonToaster(msg, "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      footer={null}
      centered
      width={490}
      destroyOnHidden
      zIndex={1200}
    >
      <div style={{ padding: "6px 2px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#dc2626",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Trash2 size={22} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "#0f172a" }}>
              Permanently Delete Profile?
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 13, color: "#64748b" }}>
              {userEmail ? `Account: ${userEmail}` : "This action cannot be undone."}
            </p>
          </div>
        </div>

        <div
          style={{
            background: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: 12,
            padding: "12px 14px",
            marginBottom: 16,
            fontSize: 13,
            color: "#991b1b",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 6, fontWeight: 600 }}>
            <AlertTriangle size={16} style={{ marginTop: 2, flexShrink: 0 }} />
            <span>All of your data will be permanently deleted from our database:</span>
          </div>
          <ul style={{ margin: 0, paddingLeft: 24, lineHeight: 1.65 }}>
            <li>Personal profile, resume, skills, education, experience & projects</li>
            <li>Job applications, saved jobs, job alerts & recruiter invites</li>
            <li>Login credentials and active sessions</li>
          </ul>
        </div>

        <div
          style={{
            background: "#fffbeb",
            border: "1px solid #fde68a",
            borderRadius: 10,
            padding: "10px 12px",
            marginBottom: 14,
            fontSize: 12.5,
            color: "#92400e",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <ShieldAlert size={15} style={{ flexShrink: 0 }} />
          <span>
            Just want a break? You can <strong>Temporarily Deactivate</strong> your profile instead.
          </span>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label
            style={{
              display: "block",
              fontSize: 13,
              fontWeight: 600,
              color: "#334155",
              marginBottom: 6,
            }}
          >
            Type <span style={{ fontFamily: "monospace", color: "#dc2626", fontWeight: 700 }}>DELETE</span> to confirm permanent deletion
          </label>
          <Input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="Type DELETE"
            size="large"
            disabled={deleting}
            status={confirmText && !isConfirmed ? "warning" : ""}
            style={{ borderRadius: 10, border: "1px solid #cbd5e1" }}
          />
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <Button onClick={handleClose} disabled={deleting} size="large">
            Cancel
          </Button>
          <Button
            danger
            type="primary"
            onClick={handleConfirmDelete}
            disabled={!isConfirmed || deleting}
            size="large"
            style={{ fontWeight: 600 }}
          >
            {deleting ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Loader2 size={14} className="animate-spin" />
                Deleting Profile...
              </span>
            ) : (
              "Permanently Delete Profile"
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
