'use client';
import React, { useState, useEffect } from "react";
import { Modal, Input } from "antd";
import { MailOutlined } from "@ant-design/icons";
import { Briefcase, ArrowRight, CheckCircle2, ShieldCheck, Clock } from "lucide-react";
import { useDispatch } from "react-redux";
import { useNavigate } from "@/routing-shim";
import { storeLoginStatus } from "../../Redux/Slice";
import { CommonToaster } from "../../Common/CommonToaster";
import { emailValidator } from "../../Common/Validation";
import { getImageUrl } from "../../utils/getImageUrl";
import { sendApplyEmailOTP, verifyApplyEmailOTP } from "../../ApiService/action";
import { requestForToken } from "../../firebase/fireBase";
import logo from "../../images/careerfastlogofinal.png";
import "./EmailOtpAuthModal.css";

const MODAL_COPY = {
  apply: {
    heading: "Sign in to Apply",
    subheading: "Enter your email address and verify with the 6-digit OTP to continue.",
    verifyCta: "Verify OTP & Continue",
    trustText: "100% Free & Verified CareerFast Job Application",
  },
  register: {
    heading: "Create your CareerFast Account",
    subheading: "Enter your email address and verify with the 6-digit OTP to register.",
    verifyCta: "Verify OTP & Continue",
    trustText: "100% Free & Verified CareerFast Candidate Account",
  },
  save: {
    heading: "Sign in to Save Job",
    subheading: "Enter your email address and verify with the 6-digit OTP to continue.",
    verifyCta: "Verify OTP & Continue",
    trustText: "100% Free & Verified CareerFast Candidate Account",
  },
};

export default function EmailOtpAuthModal({
  open,
  onClose,
  job = null,
  initialEmail = "",
  mode = "apply",
  onLoginSuccess,
}) {
  const copy = MODAL_COPY[mode] || MODAL_COPY.apply;
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sentEmail, setSentEmail] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errors, setErrors] = useState({ email: "", otp: "" });

  useEffect(() => {
    if (open) {
      try {
        const storedEmail = localStorage.getItem("rememberedEmail");
        if (initialEmail && initialEmail.trim()) {
          setEmail(initialEmail.trim());
        } else if (storedEmail && !email) {
          setEmail(storedEmail);
        }
      } catch (_) {}
      setErrors({ email: "", otp: "" });
    } else {
      setOtp("");
      setErrors({ email: "", otp: "" });
    }
  }, [open, initialEmail]);

  useEffect(() => {
    if (!otpSent || countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpSent, countdown]);

  const handleEmailChange = (val) => {
    setEmail(val);
    if (errors.email) {
      setErrors((prev) => ({ ...prev, email: "" }));
    }
    if (otpSent && val.trim().toLowerCase() !== sentEmail) {
      setOtpSent(false);
      setOtp("");
      setCountdown(0);
    }
  };

  const handleSendOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const emailErr = emailValidator(cleanEmail);
    if (emailErr) {
      setErrors((prev) => ({ ...prev, email: emailErr }));
      return;
    }

    try {
      setSendingOtp(true);
      setErrors({ email: "", otp: "" });
      const res = await sendApplyEmailOTP({ email: cleanEmail });
      setOtpSent(true);
      setSentEmail(cleanEmail);
      setCountdown(30);
      setOtp("");
      CommonToaster(res?.data?.message || `OTP sent to ${cleanEmail}`, "success");
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error?.response?.data?.details ||
        "Failed to send OTP. Please try again.";
      setErrors((prev) => ({ ...prev, email: msg }));
      CommonToaster(msg, "error");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyAndContinue = async (e) => {
    if (e && typeof e.preventDefault === "function") {
      e.preventDefault();
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailErr = emailValidator(cleanEmail);
    if (emailErr) {
      setErrors((prev) => ({ ...prev, email: emailErr }));
      return;
    }

    if (!otpSent || cleanEmail !== sentEmail) {
      await handleSendOtp();
      return;
    }

    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length < 6) {
      setErrors((prev) => ({ ...prev, otp: "Please enter the 6-digit OTP sent to your email." }));
      return;
    }

    try {
      setVerifying(true);
      setErrors({ email: "", otp: "" });

      let fcm_token = null;
      try {
        fcm_token = await requestForToken();
        if (fcm_token) localStorage.setItem("fcm_token", fcm_token);
      } catch (_) {}

      const response = await verifyApplyEmailOTP({
        email: cleanEmail,
        otp: cleanOtp,
        fcm_token: fcm_token || localStorage.getItem("fcm_token") || "",
      });

      const token = response?.data?.token;
      const userDetails = response?.data?.user || response?.data?.data?.[0];

      if (!token || !userDetails) {
        throw new Error("Invalid response from server");
      }

      const isProfileCompleted = Boolean(
        response?.data?.is_profile_completed ??
        Number(userDetails?.is_profile_completed) === 1
      );

      const normalizedUser = {
        ...userDetails,
        is_profile_completed: isProfileCompleted ? 1 : 0,
      };

      localStorage.setItem("AccessToken", token);
      localStorage.setItem("loginDetails", JSON.stringify(normalizedUser));

      document.cookie = `AccessToken=${token}; path=/; max-age=2592000; SameSite=Lax`;
      document.cookie = `loginDetails=${encodeURIComponent(
        JSON.stringify(normalizedUser)
      )}; path=/; max-age=2592000; SameSite=Lax`;

      dispatch(storeLoginStatus(true));
      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new CustomEvent("authChange", { detail: normalizedUser }));

      onClose();

      if (!isProfileCompleted) {
        CommonToaster("Email verified! Please complete your profile to continue.", "success");
        navigate("/profiledetails");
        return;
      }

      CommonToaster("Verified & signed in successfully! 🚀", "success");
      if (onLoginSuccess) {
        onLoginSuccess(normalizedUser);
      }
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error?.response?.data?.details ||
        "Invalid or expired OTP. Please try again.";
      setErrors((prev) => ({ ...prev, otp: msg }));
      CommonToaster(msg, "error");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      width={440}
      zIndex={10000}
      destroyOnHidden={false}
      className="cf-otp-modal"
    >
      <div className="cf-otp-modal-header">
        <img src={getImageUrl(logo)} alt="CareerFast" className="cf-otp-modal-logo" />
      </div>

      <div className="cf-otp-modal-body">
        {job && (
          <div className="cf-otp-modal-job-pill">
            <div className="cf-otp-job-icon">
              <Briefcase size={16} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="cf-otp-job-title">{job.title}</div>
              {job.company && <div className="cf-otp-job-company">{job.company}</div>}
            </div>
          </div>
        )}

        <h3 className="cf-otp-heading">{copy.heading}</h3>
        <p className="cf-otp-subheading">{copy.subheading}</p>

        <form onSubmit={handleVerifyAndContinue} noValidate>
          {/* Email Input + Send OTP Button */}
          <div className="cf-otp-field">
            <label className="cf-otp-label" htmlFor="cf-apply-otp-email">
              <span>
                Email Address <span className="cf-otp-required">*</span>
              </span>
            </label>
            <div className="cf-otp-email-row">
              <div className={`cf-otp-email-input-wrap ${errors.email ? "cf-has-error" : ""}`}>
                <MailOutlined className="cf-otp-email-icon" />
                <input
                  id="cf-apply-otp-email"
                  type="email"
                  className="cf-otp-email-input"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  autoComplete="email"
                />
              </div>
              <button
                type="button"
                className="cf-otp-send-btn"
                onClick={handleSendOtp}
                disabled={sendingOtp || (otpSent && countdown > 0)}
              >
                {sendingOtp
                  ? "Sending..."
                  : otpSent
                    ? countdown > 0
                      ? `Resend (${countdown}s)`
                      : "Resend OTP"
                    : "Send OTP"}
              </button>
            </div>
            {errors.email && <span className="cf-otp-error">{errors.email}</span>}
          </div>

          {/* 6-Digit OTP Input */}
          <div className="cf-otp-field">
            <label className="cf-otp-label">
              <span>
                Verification OTP <span className="cf-otp-required">*</span>
              </span>
              {otpSent && countdown > 0 && (
                <span style={{ fontSize: 11.5, color: "#64748b", fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Clock size={12} /> Expires in 5m
                </span>
              )}
            </label>
            <div className="cf-otp-input-box">
              <Input.OTP
                length={6}
                value={otp}
                onChange={(val) => {
                  setOtp(val);
                  if (errors.otp) setErrors((prev) => ({ ...prev, otp: "" }));
                }}
                size="large"
              />
            </div>

            {otpSent ? (
              <div className="cf-otp-hint cf-sent">
                <CheckCircle2 size={14} />
                <span>OTP sent to {sentEmail}</span>
              </div>
            ) : (
              <div className="cf-otp-hint">
                <span>Click &quot;Send OTP&quot; to receive your 6-digit verification code.</span>
              </div>
            )}
            {errors.otp && <span className="cf-otp-error">{errors.otp}</span>}
          </div>

          <button
            type="submit"
            className="cf-otp-submit-btn"
            disabled={verifying || sendingOtp}
          >
            {verifying ? (
              <span>Verifying...</span>
            ) : (
              <>
                <span>{otpSent ? copy.verifyCta : "Send OTP"}</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <div className="cf-otp-trust">
          <ShieldCheck size={14} color="#10b981" />
          <span>{copy.trustText}</span>
        </div>
      </div>
    </Modal>
  );
}
