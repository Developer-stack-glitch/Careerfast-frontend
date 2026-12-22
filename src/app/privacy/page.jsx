import Link from 'next/link';
import Header from '@/Header/Header';
import Footer from '@/Footer/Footer';
import '@/css/InfoPages.css';
import { ShieldCheck, Calendar } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy',
  description:
    'Read the CareerFast Privacy Policy to learn how we collect, use, share, and protect your personal information, resume, and job application data.',
  keywords: [
    'CareerFast privacy policy',
    'CareerFast data protection',
    'candidate data privacy India',
    'resume privacy policy',
  ],
  alternates: {
    canonical: 'https://www.careerfast.in/privacy',
  },
  openGraph: {
    title: 'Privacy Policy | CareerFast',
    description:
      'Learn how CareerFast Services collects, uses, and protects your personal information.',
    url: 'https://www.careerfast.in/privacy',
    siteName: 'CareerFast',
    images: ['https://www.careerfast.in/og-image.png'],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Privacy Policy | CareerFast',
    description: 'How CareerFast collects, uses, and protects your data.',
    images: ['https://www.careerfast.in/og-image.png'],
  },
};

const SECTIONS = [
  { id: 'overview', title: 'Overview' },
  { id: 'collect', title: 'Information We Collect' },
  { id: 'use', title: 'How We Use Your Information' },
  { id: 'sharing', title: 'Information Sharing & Disclosure' },
  { id: 'cookies', title: 'Cookies & Tracking Technologies' },
  { id: 'security', title: 'Data Retention & Security' },
  { id: 'rights', title: 'Your Privacy Rights & Controls' },
  { id: 'children', title: "Children's Privacy" },
  { id: 'changes', title: 'Updates to This Policy' },
  { id: 'contact', title: 'Contact & Privacy Requests' },
];

const privacyJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Privacy Policy | CareerFast',
  url: 'https://www.careerfast.in/privacy',
  description:
    'Privacy Policy explaining how CareerFast Services collects, uses, shares, and protects personal data.',
};

const breadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.careerfast.in' },
    { '@type': 'ListItem', position: 2, name: 'Privacy Policy', item: 'https://www.careerfast.in/privacy' },
  ],
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(privacyJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <Header />
      <main className="ip-page">
        <section className="ip-hero">
          <div className="ip-hero-inner">
            <nav aria-label="Breadcrumb">
              <ol className="ip-breadcrumb">
                <li>
                  <Link href="/">Home</Link>
                </li>
                <li className="ip-breadcrumb-sep" aria-hidden="true">
                  /
                </li>
                <li aria-current="page">Privacy Policy</li>
              </ol>
            </nav>

            <span className="ip-hero-badge">
              <ShieldCheck size={13} />
              <span>Data Protection</span>
            </span>
            <h1 className="ip-hero-title">Privacy Policy</h1>
            <p className="ip-hero-desc">
              Your privacy matters to us. This policy clearly explains what information CareerFast collects, why we collect it, and the controls you have over your data.
            </p>
            <div className="ip-hero-meta">
              <span className="ip-hero-meta-item">
                <Calendar size={14} />
                <span>Last updated: December 2026</span>
              </span>
            </div>
          </div>
        </section>

        <div className="ip-container">
          <div className="ip-legal-grid">
            {/* Table of Contents */}
            <aside className="ip-toc" aria-label="Table of contents">
              <p className="ip-toc-title">On this page</p>
              <ol className="ip-toc-list">
                {SECTIONS.map((sec, idx) => (
                  <li key={sec.id}>
                    <a href={`#${sec.id}`} className="ip-toc-link">
                      {idx + 1}. {sec.title}
                    </a>
                  </li>
                ))}
              </ol>
            </aside>

            {/* Policy Content */}
            <article className="ip-article">
              <p className="ip-article-intro">
                <strong>CareerFast Services</strong> (&ldquo;CareerFast&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) is committed to safeguarding the personal data you share when using <strong>careerfast.in</strong> and our candidate, recruiter, and learning portals.
              </p>

              <section id="overview" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">1.</span> Overview
                </h2>
                <p>
                  This Privacy Policy applies to all visitors, job seekers, students, mentors, and recruiters accessing careerfast.in. By using our services, you acknowledge the collection and use of information in accordance with this policy.
                </p>
              </section>

              <section id="collect" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">2.</span> Information We Collect
                </h2>
                <p>Depending on how you interact with CareerFast, we may collect:</p>
                <ul>
                  <li>
                    <strong>Account &amp; Profile Details:</strong> Full name, email address, phone number, date of birth, gender, city/area/pincode, and profile photo.
                  </li>
                  <li>
                    <strong>Career &amp; Education Information:</strong> Highest education level, college/university, degree, specialization, work experience, company history, roles, current/expected salary, skills, preferred job roles, preferred cities, and uploaded resume files.
                  </li>
                  <li>
                    <strong>Recruiter Information:</strong> Business name, work email, verification details (such as GST/CIN), and job listings submitted.
                  </li>
                  <li>
                    <strong>Usage &amp; Technical Data:</strong> Device/browser type, IP address, pages visited, search queries, and cookies used to keep your session secure and improve performance.
                  </li>
                </ul>
              </section>

              <section id="use" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">3.</span> How We Use Your Information
                </h2>
                <ul>
                  <li>Create, authenticate, and manage your CareerFast account.</li>
                  <li>Match candidates with relevant jobs, internships, scholarships, and courses.</li>
                  <li>Transmit job applications and resumes to recruiters for opportunities you apply to.</li>
                  <li>Provide personalized skill and role suggestions during profile onboarding.</li>
                  <li>Send essential account notices, application updates, and optional WhatsApp/email job alerts you opt into.</li>
                  <li>Detect fraud, verify recruiters, maintain security, and improve platform reliability.</li>
                </ul>
              </section>

              <section id="sharing" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">4.</span> Information Sharing &amp; Disclosure
                </h2>
                <p>
                  We do <strong>not</strong> sell your personal information to third-party data brokers. We share data only when necessary:
                </p>
                <ul>
                  <li>
                    <strong>With Employers &amp; Recruiters:</strong> When you apply to an opportunity or enable profile visibility for hiring teams.
                  </li>
                  <li>
                    <strong>With Trusted Service Providers:</strong> Hosting, email/notification delivery, analytics, and payment partners bound by confidentiality obligations.
                  </li>
                  <li>
                    <strong>For Legal &amp; Safety Reasons:</strong> When required by law, court order, or to protect CareerFast users from fraud or abuse.
                  </li>
                </ul>
              </section>

              <section id="cookies" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">5.</span> Cookies &amp; Tracking Technologies
                </h2>
                <p>
                  We use essential cookies and browser storage to maintain login sessions, remember preferences, and improve site speed. You can review or manage cookie settings in our{' '}
                  <Link href="/cookies" className="ip-inline-link">
                    Cookie Policy
                  </Link>{' '}
                  or adjust preferences directly in your browser.
                </p>
              </section>

              <section id="security" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">6.</span> Data Retention &amp; Security
                </h2>
                <p>
                  We use industry-standard encryption, authenticated API access controls, and secure storage practices to safeguard your data. We retain personal information only as long as your account remains active or as needed to fulfill legal, regulatory, or dispute-resolution obligations.
                </p>
              </section>

              <section id="rights" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">7.</span> Your Privacy Rights &amp; Controls
                </h2>
                <ul>
                  <li>Access, review, and update your profile information anytime from your dashboard.</li>
                  <li>Replace or remove your uploaded resume and manage profile visibility settings.</li>
                  <li>Opt out of promotional emails or WhatsApp job updates at any time.</li>
                  <li>Deactivate or request permanent deletion of your account and associated personal data.</li>
                </ul>
              </section>

              <section id="children" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">8.</span> Children&rsquo;s Privacy
                </h2>
                <p>
                  CareerFast is intended for individuals seeking career, educational, or hiring opportunities in accordance with applicable age laws. If you believe a child has submitted personal data without appropriate consent, please contact us so we can review and remove it promptly.
                </p>
              </section>

              <section id="changes" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">9.</span> Updates to This Policy
                </h2>
                <p>
                  We may update this Privacy Policy periodically as our platform evolves. Material changes will be reflected by updating the &ldquo;Last updated&rdquo; date above.
                </p>
              </section>

              <section id="contact" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">10.</span> Contact &amp; Privacy Requests
                </h2>
                <p>
                  For privacy questions, data access requests, or account deletion inquiries, reach out to our team:
                </p>
                <div className="ip-highlight-box">
                  <strong>CareerFast Services &mdash; Privacy Team</strong>
                  <br />
                  Email:{' '}
                  <a href="mailto:careerfastcontact@gmail.com" className="ip-inline-link">
                    careerfastcontact@gmail.com
                  </a>
                  <br />
                  Phone:{' '}
                  <a href="tel:+918122738034" className="ip-inline-link">
                    +91 81227 38034
                  </a>
                  <br />
                  Contact Form:{' '}
                  <Link href="/contact" className="ip-inline-link">
                    careerfast.in/contact
                  </Link>
                </div>
              </section>
            </article>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
