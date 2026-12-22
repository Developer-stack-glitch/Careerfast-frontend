'use client';

import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, Send, Loader2 } from 'lucide-react';
import { createSupportTicket } from '@/ApiService/action';

const CATEGORIES = [
  'General Inquiry',
  'Account & Login',
  'Job Applications',
  'Employer / Verification',
  'Courses & Mentorship',
  'Payment & Billing',
];

export default function ContactForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    category: 'General Inquiry',
    subject: '',
    description: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '', ticketId: '' });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', message: '', ticketId: '' });

    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.subject.trim() ||
      !formData.description.trim()
    ) {
      setStatus({
        type: 'error',
        message: 'Please fill in your name, email, subject, and message.',
        ticketId: '',
      });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      setStatus({
        type: 'error',
        message: 'Please enter a valid email address.',
        ticketId: '',
      });
      return;
    }

    try {
      setSubmitting(true);
      const res = await createSupportTicket({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        category: formData.category,
        subject: formData.subject.trim(),
        description: formData.description.trim(),
      });

      if (res?.data?.success) {
        const refId = res?.data?.data?.ticket_id || res?.data?.data?.id || '';
        setStatus({
          type: 'success',
          message:
            'Thank you for reaching out! Your message has been received and our team will respond shortly.',
          ticketId: refId ? String(refId) : '',
        });
        setFormData({
          name: '',
          email: '',
          phone: '',
          category: 'General Inquiry',
          subject: '',
          description: '',
        });
      } else {
        setStatus({
          type: 'error',
          message:
            res?.data?.message ||
            'Could not send your message right now. Please email us at careerfastcontact@gmail.com.',
          ticketId: '',
        });
      }
    } catch (err) {
      setStatus({
        type: 'error',
        message:
          err?.response?.data?.message ||
          'Something went wrong while sending your message. Please try emailing careerfastcontact@gmail.com.',
        ticketId: '',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="ip-form" noValidate>
      {status.type === 'success' && (
        <div className="ip-alert ip-alert--success" role="status">
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <div>{status.message}</div>
            {status.ticketId && (
              <div style={{ marginTop: 4, fontWeight: 700 }}>
                Reference ID: {status.ticketId}
              </div>
            )}
          </div>
        </div>
      )}

      {status.type === 'error' && (
        <div className="ip-alert ip-alert--error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{status.message}</span>
        </div>
      )}

      <div className="ip-form-row">
        <div className="ip-field">
          <label htmlFor="contact-name" className="ip-label">
            Full Name *
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleChange}
            placeholder="Enter your full name"
            autoComplete="name"
            className="ip-input"
            required
          />
        </div>

        <div className="ip-field">
          <label htmlFor="contact-email" className="ip-label">
            Email Address *
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="you@example.com"
            autoComplete="email"
            className="ip-input"
            required
          />
        </div>
      </div>

      <div className="ip-form-row">
        <div className="ip-field">
          <label htmlFor="contact-phone" className="ip-label">
            Phone Number (Optional)
          </label>
          <input
            id="contact-phone"
            name="phone"
            type="tel"
            value={formData.phone}
            onChange={handleChange}
            placeholder="+91 98765 43210"
            autoComplete="tel"
            className="ip-input"
          />
        </div>

        <div className="ip-field">
          <label htmlFor="contact-category" className="ip-label">
            Topic
          </label>
          <select
            id="contact-category"
            name="category"
            value={formData.category}
            onChange={handleChange}
            className="ip-select"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="ip-field">
        <label htmlFor="contact-subject" className="ip-label">
          Subject *
        </label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          value={formData.subject}
          onChange={handleChange}
          placeholder="Brief summary of your question"
          className="ip-input"
          required
        />
      </div>

      <div className="ip-field">
        <label htmlFor="contact-message" className="ip-label">
          Message *
        </label>
        <textarea
          id="contact-message"
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="Tell us how we can help you..."
          className="ip-textarea"
          required
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-start', marginTop: 4 }}>
        <button type="submit" disabled={submitting} className="ip-btn-primary">
          {submitting ? (
            <>
              <Loader2 size={17} className="animate-spin" />
              <span>Sending Message...</span>
            </>
          ) : (
            <>
              <Send size={16} />
              <span>Send Message</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
