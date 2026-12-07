'use client';

import React from 'react';
import '../css/JobInvites.css';

/**
 * Full-page route skeleton displayed while the Candidate Profile / Invites bundle loads.
 */
export default function CandidateProfileSkeleton() {
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      {/* Top Navbar Placeholder */}
      <div
        style={{
          height: 68,
          background: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: 135, height: 28, borderRadius: 8 }} />
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <div className="nvite-skeleton-pill nvite-skeleton-shimmer" style={{ width: 70, height: 18 }} />
          <div className="nvite-skeleton-pill nvite-skeleton-shimmer" style={{ width: 90, height: 18 }} />
          <div className="nvite-skeleton-avatar nvite-skeleton-shimmer" style={{ borderRadius: '50%' }} />
        </div>
      </div>

      {/* Main Master-Detail Content Placeholder */}
      <div className="nvites-split-wrapper" aria-busy="true" aria-label="Loading page">
        <div className="nvites-header-area">
          <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: 210, height: 28, borderRadius: 6, marginBottom: 8 }} />
          <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: 320, height: 15, borderRadius: 4, marginBottom: 16 }} />
          <div className="nvites-filter-pills">
            {[105, 86, 92, 88].map((w, idx) => (
              <div
                key={idx}
                className="nvite-skeleton-pill nvite-skeleton-shimmer"
                style={{ width: w, height: 32 }}
              />
            ))}
          </div>
        </div>

        <div className="nvites-grid-container nvite-skeleton-mode">
          <div className="nvites-sidebar-col">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="nvite-list-item nvite-skeleton-card">
                <div className="nvite-item-top">
                  <div className="nvite-skeleton-avatar nvite-skeleton-shimmer" />
                  <div className="nvite-item-info">
                    <div className="nvite-item-title-row">
                      <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: '68%', height: 16 }} />
                      <div className="nvite-skeleton-pill nvite-skeleton-shimmer" style={{ width: 38, height: 18 }} />
                    </div>
                    <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: '50%', height: 12, marginTop: 7 }} />
                  </div>
                </div>
                <div className="nvite-item-bottom">
                  <div className="nvite-item-tags">
                    <div className="nvite-skeleton-pill nvite-skeleton-shimmer" style={{ width: 58, height: 20 }} />
                    <div className="nvite-skeleton-pill nvite-skeleton-shimmer" style={{ width: 88, height: 20 }} />
                  </div>
                  <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: 64, height: 12 }} />
                </div>
              </div>
            ))}
          </div>

          <div className="nvite-detail-card nvite-skeleton-detail">
            <div className="nvite-detail-header">
              <div className="nvite-detail-company-box">
                <div className="nvite-skeleton-logo nvite-skeleton-shimmer" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: 150, height: 16 }} />
                  <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: 100, height: 12 }} />
                </div>
              </div>
              <div className="nvite-skeleton-pill nvite-skeleton-shimmer" style={{ width: 112, height: 32, borderRadius: 8 }} />
            </div>

            <div className="nvite-detail-role-row">
              <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: '52%', height: 24, borderRadius: 6 }} />
              <div className="nvite-skeleton-pill nvite-skeleton-shimmer" style={{ width: 112, height: 22, borderRadius: 6 }} />
            </div>

            <div className="nvite-detail-specs-row" style={{ marginTop: 12, marginBottom: 18 }}>
              <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: 130, height: 14 }} />
              <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: 115, height: 14 }} />
              <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: 90, height: 14 }} />
            </div>

            <div className="nvite-recruiter-box nvite-skeleton-box">
              <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: 160, height: 14, marginBottom: 12 }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: '95%', height: 12 }} />
                <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: '90%', height: 12 }} />
                <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: '78%', height: 12 }} />
                <div className="nvite-skeleton-line nvite-skeleton-shimmer" style={{ width: '42%', height: 12, marginTop: 4 }} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
              {[70, 84, 96, 74].map((w, idx) => (
                <div key={idx} className="nvite-skeleton-pill nvite-skeleton-shimmer" style={{ width: w, height: 26, borderRadius: 6 }} />
              ))}
            </div>

            <div style={{ display: 'flex', gap: 12, paddingTop: 16, borderTop: '1px solid #f1f5f9' }}>
              <div className="nvite-skeleton-btn nvite-skeleton-shimmer" style={{ width: 140, height: 38 }} />
              <div className="nvite-skeleton-btn nvite-skeleton-shimmer" style={{ width: 96, height: 38 }} />
              <div className="nvite-skeleton-btn nvite-skeleton-shimmer" style={{ width: 96, height: 38 }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
