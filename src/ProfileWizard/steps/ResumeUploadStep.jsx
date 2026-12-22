import React, { useEffect, useRef, useState } from 'react';
import { Modal, message } from 'antd';
import { CheckOutlined, LoadingOutlined } from '@ant-design/icons';
import { motion } from 'framer-motion';
import { FileText, Zap } from 'lucide-react';
import { useProfile } from '../ProfileContext';
import { updateBasicDetails, updateResume } from '../../ApiService/action';
import { useNavigate } from '@/routing-shim';

const ResumeFolderIllustration = () => (
  <svg
    width="104"
    height="86"
    viewBox="0 0 112 92"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Paper sticking out */}
    <g transform="rotate(10 66 44)">
      <rect x="44" y="8" width="46" height="58" rx="6" fill="#FFFFFF" stroke="#E5E0EE" strokeWidth="1.5" />
      <circle cx="67" cy="25" r="8" fill="#F3EAFB" />
      <circle cx="67" cy="22.5" r="3" fill="#6800AD" />
      <path d="M61 30.5C62.2 28.2 64.4 27 67 27C69.6 27 71.8 28.2 73 30.5" fill="#6800AD" />
      <rect x="52" y="39" width="30" height="3.5" rx="1.75" fill="#FFD8BB" />
      <rect x="52" y="47" width="24" height="3" rx="1.5" fill="#E5E0EE" />
      <rect x="52" y="54" width="28" height="3" rx="1.5" fill="#E5E0EE" />
    </g>
    {/* Folder back */}
    <path
      d="M14 26C14 22.686 16.686 20 20 20H37L43 27H72C75.314 27 78 29.686 78 33V76C78 79.314 75.314 82 72 82H20C16.686 82 14 79.314 14 76V26Z"
      fill="#520089"
    />
    {/* Folder front */}
    <rect x="14" y="31" width="64" height="51" rx="7" fill="#6800AD" />
    {/* Brand badge */}
    <rect x="31" y="46" width="30" height="22" rx="5" fill="#FFFFFF" />
    <text
      x="46"
      y="61"
      textAnchor="middle"
      fill="#6800AD"
      fontSize="11"
      fontWeight="800"
      fontFamily="Geist, system-ui, sans-serif"
    >
      CF
    </text>
    {/* Orange bottom accent bar inside badge */}
    <rect x="36" y="64" width="20" height="2" rx="1" fill="#FF7300" />
  </svg>
);

const BENEFITS = [
  'Unlock jobs from top companies faster',
  'Get direct calls from top HRs',
  'Get jobs specifically suited for your role and experience level',
];

const ResumeUploadStep = ({ onComplete }) => {
  const { profileData, updateProfileSection } = useProfile();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const existingName =
    typeof profileData?.resume === 'string'
      ? profileData.resume.split('/').pop()
      : profileData?.resume?.name || '';

  const [uploadedFileName, setUploadedFileName] = useState(existingName);
  const [isUploading, setIsUploading] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const redirectTimerRef = useRef(null);

  const goToDashboard = () => {
    if (redirectTimerRef.current) {
      clearInterval(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
    setShowSuccessModal(false);
    if (onComplete) {
      onComplete();
    } else {
      navigate('/candidate-profile/mainprofile');
    }
  };

  useEffect(() => {
    if (!showSuccessModal) return;
    setCountdown(3);
    redirectTimerRef.current = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => {
      if (redirectTimerRef.current) {
        clearInterval(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
    };
  }, [showSuccessModal]);

  useEffect(() => {
    if (showSuccessModal && countdown === 0) {
      goToDashboard();
    }
  }, [showSuccessModal, countdown]);

  const finalizeProfile = async () => {
    try {
      setIsFinishing(true);
      const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');
      const userId = loginDetails.id || localStorage.getItem('user_id');

      if (userId) {
        await updateBasicDetails({
          user_id: userId,
          is_profile_completed: 1,
        });

        const updatedDetails = {
          ...loginDetails,
          is_profile_completed: 1,
        };
        localStorage.setItem('loginDetails', JSON.stringify(updatedDetails));
        document.cookie = `loginDetails=${encodeURIComponent(
          JSON.stringify(updatedDetails)
        )}; path=/; max-age=2592000; SameSite=Lax`;

        try {
          sessionStorage.removeItem(`careerfast_profile_step_${userId}`);
          sessionStorage.removeItem(`careerfast_profile_draft_${userId}`);
        } catch {}

        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new CustomEvent('authChange', { detail: updatedDetails }));
      }

      setShowSuccessModal(true);
    } catch (error) {
      console.error('Failed to complete profile:', error);
      message.error(error?.response?.data?.message || 'Failed to complete profile');
    } finally {
      setIsFinishing(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const lower = file.name.toLowerCase();
    const isValidType =
      file.type === 'application/pdf' ||
      file.type === 'application/msword' ||
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      lower.endsWith('.pdf') ||
      lower.endsWith('.doc') ||
      lower.endsWith('.docx');

    if (!isValidType) {
      message.error('Please upload a .pdf, .doc, or .docx file only.');
      return;
    }

    if (file.size / 1024 / 1024 > 5) {
      message.error('Resume must be smaller than 5 MB.');
      return;
    }

    try {
      setIsUploading(true);
      const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');
      const userId = loginDetails.id || localStorage.getItem('user_id');

      const formData = new FormData();
      formData.append('resume', file);
      if (userId) {
        formData.append('user_id', userId);
        formData.append('id', userId);
      }

      const res = await updateResume(formData);
      if (res && res.status === 200) {
        setUploadedFileName(file.name);
        updateProfileSection('resume', file.name);
        message.success(`${file.name} uploaded successfully!`);
      } else {
        message.error('Failed to upload resume.');
      }
    } catch (error) {
      console.error('Resume upload failed:', error);
      message.error(error?.response?.data?.message || 'Failed to upload resume.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div>
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      {/* Soft lavender hero section */}
      <div className="ob-resume-hero">
        <h2 className="ob-resume-title">Upload your resume!</h2>
        <p className="ob-resume-sub">Receive 2x job offers after uploading</p>

        <span className="ob-resume-badge">
          <Zap size={13} fill="#FF7300" color="#FF7300" />
          <span>Takes less than a min to upload</span>
        </span>

        <div className="ob-resume-graphic">
          <ResumeFolderIllustration />
        </div>

        <p className="ob-resume-hint">Upload .pdf or .docx file only</p>
        <p className="ob-resume-hint">(Max file size: 5 MB)</p>

        {uploadedFileName && (
          <div className="ob-resume-file-card">
            <div className="ob-resume-file-info">
              <span className="ob-resume-file-icon">
                <FileText size={18} />
              </span>
              <div style={{ minWidth: 0 }}>
                <p className="ob-resume-file-name">{uploadedFileName}</p>
                <p className="ob-resume-file-meta">Ready &bull; Uploaded</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="ob-location-change-btn"
            >
              Change
            </button>
          </div>
        )}

        <ul className="ob-resume-benefits">
          {BENEFITS.map((text) => (
            <li key={text} className="ob-resume-benefit">
              <span className="ob-resume-benefit-icon" aria-hidden="true">
                <CheckOutlined style={{ fontSize: 10, fontWeight: 700 }} />
              </span>
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Bottom Stacked Buttons */}
      <div className="ob-footer-divider" style={{ marginTop: 0 }}>
        <div className="ob-location-actions">
          <button
            type="button"
            onClick={finalizeProfile}
            disabled={isUploading || isFinishing}
            className="ob-btn-outline"
          >
            {isFinishing && !uploadedFileName ? (
              <>
                <LoadingOutlined />
                <span>Finishing...</span>
              </>
            ) : (
              <span>Skip</span>
            )}
          </button>

          {uploadedFileName ? (
            <button
              type="button"
              onClick={finalizeProfile}
              disabled={isUploading || isFinishing}
              className="ob-btn-primary ob-btn-full"
            >
              {isFinishing ? (
                <>
                  <LoadingOutlined />
                  <span>Completing Profile...</span>
                </>
              ) : (
                <span>Complete Profile</span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading || isFinishing}
              className="ob-btn-primary ob-btn-full"
            >
              {isUploading ? (
                <>
                  <LoadingOutlined />
                  <span>Uploading...</span>
                </>
              ) : (
                <span>Select</span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Profile Completed Success Popup */}
      <Modal
        open={showSuccessModal}
        footer={null}
        closable={false}
        maskClosable={false}
        centered
        width="92%"
        style={{ maxWidth: 420 }}
        className="ob-success-modal"
      >
        <div className="ob-success-body">
          <motion.div
            className="ob-success-badge"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 280, damping: 18 }}
          >
            <CheckOutlined style={{ fontSize: 32, fontWeight: 700 }} />
          </motion.div>

          <h3 className="ob-success-title">Profile Completed!</h3>
          <p className="ob-success-desc">
            Your CareerFast profile is all set. You&rsquo;re ready to discover matching jobs and connect with top HRs.
          </p>

          <button
            type="button"
            onClick={goToDashboard}
            className="ob-btn-primary ob-btn-full"
          >
            Go to Dashboard
          </button>

          <p className="ob-success-note">
            Redirecting to your dashboard in {countdown}s...
          </p>
        </div>
      </Modal>
    </div>
  );
};

export default ResumeUploadStep;
