import React, { useEffect, useRef, useState } from 'react';
import { Modal, Slider, message } from 'antd';
import { LoadingOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { Camera, CheckCircle2, RotateCcw, Sparkles, Trash2, Upload, User, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useProfile } from '../ProfileContext';
import { updateBasicDetails, updateProfileImage } from '../../ApiService/action';

const CROP_VIEW_SIZE = 240;
const CROP_OUTPUT_SIZE = 400;

const clampOffset = (offset, imgSize, zoom) => {
  if (!imgSize.width || !imgSize.height) return { x: 0, y: 0 };
  const baseScale = Math.max(CROP_VIEW_SIZE / imgSize.width, CROP_VIEW_SIZE / imgSize.height);
  const renderedW = imgSize.width * baseScale * zoom;
  const renderedH = imgSize.height * baseScale * zoom;
  const maxX = Math.max(0, (renderedW - CROP_VIEW_SIZE) / 2);
  const maxY = Math.max(0, (renderedH - CROP_VIEW_SIZE) / 2);
  return {
    x: Math.min(maxX, Math.max(-maxX, offset.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.y)),
  };
};

const EDUCATION_LEVELS = [
  '10th or Below 10th',
  '12th Pass',
  'Diploma',
  'ITI',
  'Graduate',
  'Post Graduate',
];

const BasicDetailsStep = ({ onNext, isLastStep = false }) => {
  const { profileData, updateProfileSection } = useProfile();

  const initialFullName = [profileData?.basic?.firstName, profileData?.basic?.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();

  const [fullName, setFullName] = useState(initialFullName);
  const [highestEducation, setHighestEducation] = useState(
    profileData?.basic?.highestEducation || ''
  );
  const [photoPreview, setPhotoPreview] = useState(profileData?.basic?.profilePhoto || '');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef(null);
  const dragStateRef = useRef(null);

  // Interactive crop modal state
  const [cropSrc, setCropSrc] = useState('');
  const [isCropOpen, setIsCropOpen] = useState(false);
  const [cropNaturalSize, setCropNaturalSize] = useState({ width: 0, height: 0 });
  const [cropZoom, setCropZoom] = useState(1);
  const [cropOffset, setCropOffset] = useState({ x: 0, y: 0 });
  const [cropMimeType, setCropMimeType] = useState('image/jpeg');

  // Hydrate when profile loads asynchronously (only if user hasn't typed yet)
  useEffect(() => {
    const loadedName = [profileData?.basic?.firstName, profileData?.basic?.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();
    if (loadedName && !fullName) {
      setFullName(loadedName);
    }
    if (profileData?.basic?.highestEducation && !highestEducation) {
      setHighestEducation(profileData.basic.highestEducation);
    }
    if (profileData?.basic?.profilePhoto && !photoPreview) {
      setPhotoPreview(profileData.basic.profilePhoto);
    }
  }, [
    profileData?.basic?.firstName,
    profileData?.basic?.lastName,
    profileData?.basic?.highestEducation,
    profileData?.basic?.profilePhoto,
  ]);

  const openCropperWithSrc = (dataUrl, mime = 'image/jpeg') => {
    setCropSrc(dataUrl);
    setCropMimeType(mime === 'image/png' ? 'image/png' : 'image/jpeg');
    setCropZoom(1);
    setCropOffset({ x: 0, y: 0 });
    setCropNaturalSize({ width: 0, height: 0 });
    setIsCropOpen(true);
  };

  const openPhotoModal = () => {
    if (photoPreview && photoPreview.startsWith('data:')) {
      openCropperWithSrc(photoPreview);
      return;
    }
    setCropSrc('');
    setCropZoom(1);
    setCropOffset({ x: 0, y: 0 });
    setCropNaturalSize({ width: 0, height: 0 });
    setIsCropOpen(true);
  };

  const closePhotoModal = () => {
    if (isUploadingPhoto) return;
    setIsCropOpen(false);
    setCropSrc('');
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      message.error('Please upload a JPG, PNG, or WebP image.');
      return;
    }

    if (file.size / 1024 / 1024 > 5) {
      message.error('Image must be smaller than 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        message.error('Could not read the selected image.');
        return;
      }
      openCropperWithSrc(dataUrl, file.type);
    };
    reader.readAsDataURL(file);
  };

  const handleCropImageLoad = (e) => {
    const img = e.currentTarget;
    setCropNaturalSize({ width: img.naturalWidth || 1, height: img.naturalHeight || 1 });
    setCropOffset({ x: 0, y: 0 });
  };

  const handleCropZoomChange = (val) => {
    const nextZoom = Number(val) || 1;
    setCropZoom(nextZoom);
    setCropOffset((prev) => clampOffset(prev, cropNaturalSize, nextZoom));
  };

  const handleCropPointerDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: cropOffset.x,
      originY: cropOffset.y,
    };
  };

  const handleCropPointerMove = (e) => {
    if (!dragStateRef.current) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    setCropOffset(
      clampOffset(
        { x: dragStateRef.current.originX + dx, y: dragStateRef.current.originY + dy },
        cropNaturalSize,
        cropZoom
      )
    );
  };

  const handleCropPointerUp = () => {
    dragStateRef.current = null;
  };

  const handleDeletePhoto = async () => {
    if (!photoPreview) return;
    try {
      setIsUploadingPhoto(true);
      const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');
      const userId = loginDetails.id || localStorage.getItem('user_id');

      if (userId) {
        await updateProfileImage({
          user_id: userId,
          profile_image: null,
          remove: true,
        });
      }

      setPhotoPreview('');
      updateProfileSection('basic', { profilePhoto: '' });
      try {
        const updatedDetails = { ...loginDetails, profile_image: '' };
        localStorage.setItem('loginDetails', JSON.stringify(updatedDetails));
      } catch {}
      setIsCropOpen(false);
      setCropSrc('');
      message.success('Profile photo removed.');
    } catch (err) {
      console.error('Profile photo delete error:', err);
      message.error(err?.response?.data?.message || 'Failed to delete profile photo.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSaveCroppedPhoto = async () => {
    if (!cropSrc || !cropNaturalSize.width || !cropNaturalSize.height) return;
    try {
      setIsUploadingPhoto(true);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = cropSrc;
      });

      const canvas = document.createElement('canvas');
      canvas.width = CROP_OUTPUT_SIZE;
      canvas.height = CROP_OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');

      if (cropMimeType === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, CROP_OUTPUT_SIZE, CROP_OUTPUT_SIZE);
      }

      const baseScale = Math.max(
        CROP_VIEW_SIZE / cropNaturalSize.width,
        CROP_VIEW_SIZE / cropNaturalSize.height
      );
      const displayScale = baseScale * cropZoom;
      const outRatio = CROP_OUTPUT_SIZE / CROP_VIEW_SIZE;

      const drawW = cropNaturalSize.width * displayScale * outRatio;
      const drawH = cropNaturalSize.height * displayScale * outRatio;
      const drawX = (CROP_OUTPUT_SIZE - drawW) / 2 + cropOffset.x * outRatio;
      const drawY = (CROP_OUTPUT_SIZE - drawH) / 2 + cropOffset.y * outRatio;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      const outputMime = cropMimeType === 'image/png' ? 'image/png' : 'image/jpeg';
      const outputExt = outputMime === 'image/png' ? 'png' : 'jpg';
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, outputMime, 0.9)
      );
      if (!blob) throw new Error('Failed to generate cropped image.');
      const croppedDataUrl = canvas.toDataURL(outputMime, 0.9);

      const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');
      const userId = loginDetails.id || localStorage.getItem('user_id');

      const formData = new FormData();
      formData.append('profile_image', blob, `profile.${outputExt}`);
      if (userId) formData.append('user_id', userId);

      const res = await updateProfileImage(formData);
      if (res && res.status === 200) {
        setPhotoPreview(croppedDataUrl);
        updateProfileSection('basic', { profilePhoto: croppedDataUrl });
        try {
          const updatedDetails = { ...loginDetails, profile_image: croppedDataUrl };
          localStorage.setItem('loginDetails', JSON.stringify(updatedDetails));
        } catch {}
        setIsCropOpen(false);
        setCropSrc('');
        message.success('Profile photo updated!');
      } else {
        message.error('Failed to upload profile photo.');
      }
    } catch (err) {
      console.error('Profile photo crop/upload error:', err);
      message.error(err?.response?.data?.message || 'Failed to save cropped photo.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleNameChange = (e) => {
    const value = e.target.value;
    setFullName(value);
    if (errors.fullName && value.trim()) {
      setErrors((prev) => ({ ...prev, fullName: '' }));
    }

    const parts = value.trim().split(/\s+/);
    updateProfileSection('basic', {
      firstName: parts[0] || '',
      lastName: parts.slice(1).join(' ') || '',
    });
  };

  const handleEducationSelect = (level) => {
    setHighestEducation(level);
    if (errors.highestEducation) {
      setErrors((prev) => ({ ...prev, highestEducation: '' }));
    }
    updateProfileSection('basic', {
      highestEducation: level,
    });
  };

  const handleContinue = async () => {
    const trimmedName = fullName.trim();
    const newErrors = {};

    if (!trimmedName) {
      newErrors.fullName = 'Please enter your full name';
    }
    if (!highestEducation) {
      newErrors.highestEducation = 'Please select your highest level of education';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const nameParts = trimmedName.split(/\s+/);
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    updateProfileSection('basic', {
      firstName,
      lastName,
      highestEducation,
    });

    try {
      setIsSaving(true);
      const loginDetails = JSON.parse(localStorage.getItem('loginDetails') || '{}');
      const userId = loginDetails.id || localStorage.getItem('user_id');

      if (userId) {
        const res = await updateBasicDetails({
          first_name: firstName,
          last_name: lastName,
          name: trimmedName,
          highest_education: highestEducation,
          user_id: userId,
        });

        if (res && res.status === 200) {
          try {
            const updatedDetails = {
              ...loginDetails,
              first_name: firstName,
              last_name: lastName,
            };
            localStorage.setItem('loginDetails', JSON.stringify(updatedDetails));
            document.cookie = `loginDetails=${encodeURIComponent(
              JSON.stringify(updatedDetails)
            )}; path=/; max-age=2592000; SameSite=Lax`;
          } catch {}
        }
      }

      if (onNext) {
        onNext();
      } else if (isLastStep) {
        message.success('Basic details saved!');
      }
    } catch (error) {
      console.error('Failed to save basic details:', error);
      message.error(error?.response?.data?.message || 'Failed to save basic details');
    } finally {
      setIsSaving(false);
    }
  };

  const canContinue = Boolean(fullName.trim() && highestEducation);

  return (
    <div>
      {/* Compact Profile Photo Upload */}
      <div className="ob-photo-row">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          style={{ display: 'none' }}
          onChange={handlePhotoChange}
        />

        <button
          type="button"
          onClick={openPhotoModal}
          disabled={isUploadingPhoto}
          className={`ob-photo-avatar-btn${photoPreview ? ' ob-photo-avatar-btn--has-img' : ''}`}
          aria-label={photoPreview ? 'Change or crop profile photo' : 'Upload profile photo'}
        >
          {isUploadingPhoto ? (
            <LoadingOutlined style={{ fontSize: 22 }} />
          ) : photoPreview ? (
            <img src={photoPreview} alt="Profile preview" className="ob-photo-img" />
          ) : (
            <User size={28} strokeWidth={1.7} />
          )}

          <span className="ob-photo-cam-badge" aria-hidden="true">
            <Camera size={12} />
          </span>
        </button>

        <div className="ob-photo-meta">
          <button
            type="button"
            onClick={openPhotoModal}
            disabled={isUploadingPhoto}
            className="ob-photo-link-btn"
          >
            {isUploadingPhoto
              ? 'Uploading...'
              : photoPreview
              ? 'Change photo'
              : 'Add profile photo'}
          </button>
          <p className="ob-photo-hint">Optional &middot; JPG, PNG or WebP (max 5 MB)</p>

          <div className={`ob-photo-boost-badge${photoPreview ? ' ob-photo-boost-badge--done' : ''}`}>
            {photoPreview ? (
              <>
                <CheckCircle2 size={13} aria-hidden="true" />
                <span>Looking great &middot; <strong>3&times; more recruiter views</strong> unlocked</span>
              </>
            ) : (
              <>
                <Sparkles size={13} aria-hidden="true" />
                <span>Add a photo to get <strong>3&times; boost</strong> in recruiter views</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Full Name Question */}
      <div className="ob-field-group">
        <label htmlFor="profile-full-name" className="ob-question">
          Tell us your full name
        </label>
        <input
          id="profile-full-name"
          type="text"
          value={fullName}
          onChange={handleNameChange}
          placeholder="Enter full name"
          autoComplete="name"
          className={`ob-input${errors.fullName ? ' ob-input--error' : ''}`}
        />
        {errors.fullName && <p className="ob-error">{errors.fullName}</p>}
      </div>

      {/* Highest Education Level Question */}
      <div className="ob-field-group">
        <p className="ob-label">What is your highest level of education?</p>
        <p className="ob-helper">Select highest education level even if not completed</p>

        <div
          className="ob-pills"
          role="radiogroup"
          aria-label="Highest level of education"
        >
          {EDUCATION_LEVELS.map((level) => {
            const isSelected = highestEducation === level;
            return (
              <button
                key={level}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleEducationSelect(level)}
                className={`ob-pill${isSelected ? ' ob-pill--selected' : ''}`}
              >
                {level}
              </button>
            );
          })}
        </div>

        {errors.highestEducation && (
          <p className="ob-error">{errors.highestEducation}</p>
        )}
      </div>

      {/* Action Button (shown once both fields are filled or while saving) */}
      {(canContinue || isSaving) && (
        <div className="ob-actions">
          <button
            type="button"
            onClick={handleContinue}
            disabled={isSaving}
            className="ob-btn-primary ob-btn-full"
          >
            {isSaving ? (
              <>
                <LoadingOutlined />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <span>{isLastStep ? 'Save & Continue' : 'Next'}</span>
                <ArrowRightOutlined style={{ fontSize: 12 }} />
              </>
            )}
          </button>
        </div>
      )}

      {/* Unified Profile Photo Upload & Crop Modal */}
      <Modal
        open={isCropOpen}
        onCancel={closePhotoModal}
        footer={null}
        closable={false}
        centered
        width="92%"
        style={{ maxWidth: 420 }}
        className="ob-city-modal"
        destroyOnHidden
      >
        <div className="ob-city-modal-header">
          <h3 className="ob-city-modal-title">
            {cropSrc ? 'Crop profile photo' : 'Profile photo'}
          </h3>
          <button
            type="button"
            onClick={closePhotoModal}
            className="ob-city-modal-close"
            aria-label="Close photo modal"
          >
            <X size={20} />
          </button>
        </div>

        <div className="ob-crop-body">
          {cropSrc ? (
            <>
              <p className="ob-crop-hint">Drag to reposition and use the slider to zoom</p>

              <div
                className="ob-crop-stage"
                onPointerDown={handleCropPointerDown}
                onPointerMove={handleCropPointerMove}
                onPointerUp={handleCropPointerUp}
                onPointerCancel={handleCropPointerUp}
                style={{ width: CROP_VIEW_SIZE, height: CROP_VIEW_SIZE }}
              >
                <img
                  src={cropSrc}
                  alt="Crop preview"
                  draggable={false}
                  onLoad={handleCropImageLoad}
                  className="ob-crop-img"
                  style={{
                    width: cropNaturalSize.width
                      ? `${
                          cropNaturalSize.width *
                          Math.max(
                            CROP_VIEW_SIZE / cropNaturalSize.width,
                            CROP_VIEW_SIZE / cropNaturalSize.height
                          ) *
                          cropZoom
                        }px`
                      : '100%',
                    height: cropNaturalSize.height
                      ? `${
                          cropNaturalSize.height *
                          Math.max(
                            CROP_VIEW_SIZE / cropNaturalSize.width,
                            CROP_VIEW_SIZE / cropNaturalSize.height
                          ) *
                          cropZoom
                        }px`
                      : 'auto',
                    transform: `translate(calc(-50% + ${cropOffset.x}px), calc(-50% + ${cropOffset.y}px))`,
                  }}
                />
                <div className="ob-crop-ring" aria-hidden="true" />
              </div>

              <div className="ob-crop-controls">
                <ZoomOut size={16} className="ob-crop-zoom-icon" aria-hidden="true" />
                <Slider
                  min={1}
                  max={3}
                  step={0.05}
                  value={cropZoom}
                  onChange={handleCropZoomChange}
                  tooltip={{ formatter: (v) => `${Math.round((v || 1) * 100)}%` }}
                  style={{ flex: 1, margin: '0 4px' }}
                />
                <ZoomIn size={16} className="ob-crop-zoom-icon" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => {
                    setCropZoom(1);
                    setCropOffset({ x: 0, y: 0 });
                  }}
                  className="ob-crop-reset-btn"
                  title="Reset crop"
                >
                  <RotateCcw size={14} />
                </button>
              </div>

              <div className="ob-crop-quick-actions">
                <button
                  type="button"
                  disabled={isUploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="ob-photo-crop-btn"
                >
                  <Upload size={13} />
                  <span>Choose another photo</span>
                </button>
                {photoPreview && (
                  <button
                    type="button"
                    disabled={isUploadingPhoto}
                    onClick={handleDeletePhoto}
                    className="ob-photo-delete-btn"
                  >
                    <Trash2 size={13} />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="ob-photo-boost-badge ob-photo-boost-badge--modal">
                <Sparkles size={14} aria-hidden="true" />
                <span>Candidates with a clear photo get a <strong>3&times; boost</strong> in recruiter views</span>
              </div>

              {photoPreview ? (
                <div className="ob-modal-preview-wrap">
                  <div className="ob-modal-preview-circle">
                    <img src={photoPreview} alt="Current profile" className="ob-photo-img" />
                  </div>
                  <p className="ob-crop-hint">
                    Upload a new photo to crop, reposition, and update your avatar.
                  </p>
                  <button
                    type="button"
                    disabled={isUploadingPhoto}
                    onClick={handleDeletePhoto}
                    className="ob-photo-delete-btn"
                  >
                    <Trash2 size={13} />
                    <span>Remove photo</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="ob-photo-dropzone"
                >
                  <span className="ob-photo-dropzone-icon">
                    <Camera size={22} />
                  </span>
                  <span className="ob-photo-dropzone-title">Click to upload a photo</span>
                  <span className="ob-photo-dropzone-sub">JPG, PNG or WebP &middot; Max 5 MB</span>
                </button>
              )}
            </>
          )}
        </div>

        <div className="ob-crop-footer">
          {cropSrc ? (
            <>
              <button
                type="button"
                disabled={isUploadingPhoto}
                onClick={closePhotoModal}
                className="ob-btn-outline"
                style={{ flex: 1 }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isUploadingPhoto || !cropNaturalSize.width}
                onClick={handleSaveCroppedPhoto}
                className="ob-btn-primary"
                style={{ flex: 1 }}
              >
                {isUploadingPhoto ? (
                  <>
                    <LoadingOutlined />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Photo</span>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={closePhotoModal}
                className="ob-btn-outline"
                style={{ flex: 1 }}
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="ob-btn-primary"
                style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                <Upload size={15} />
                <span>{photoPreview ? 'Upload New Photo' : 'Choose Photo'}</span>
              </button>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default BasicDetailsStep;
