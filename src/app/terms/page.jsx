import Link from 'next/link';
import Header from '@/Header/Header';
import Footer from '@/Footer/Footer';
import '@/css/InfoPages.css';
import { FileText, Calendar } from 'lucide-react';

export const metadata = {
  title: 'Terms and Conditions',
  description:
    'Read CareerFast Services Terms and Conditions governing job seekers, students, recruiters, courses, and platform usage on careerfast.in.',
  keywords: [
    'CareerFast terms and conditions',
    'CareerFast terms of service',
    'CareerFast user agreement',
  ],
  alternates: {
    canonical: 'https://www.careerfast.in/terms',
  },
  openGraph: {
    title: 'Terms and Conditions | CareerFast',
    description:
      'Review the Terms and Conditions for using CareerFast Services (careerfast.in).',
    url: 'https://www.careerfast.in/terms',
    siteName: 'CareerFast',
    images: ['https://www.careerfast.in/og-image.png'],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Terms and Conditions | CareerFast',
    description: 'Terms and Conditions governing use of CareerFast Services.',
    images: ['https://www.careerfast.in/og-image.png'],
  },
};

const SECTIONS = [
  { id: 'acceptance', title: 'Acceptance of Terms' },
  { id: 'accounts', title: 'Eligibility & User Accounts' },
  { id: 'candidates', title: 'Candidate Responsibilities' },
  { id: 'recruiters', title: 'Recruiter & Employer Obligations' },
  { id: 'listings', title: 'Job, Internship & Scholarship Listings' },
  { id: 'services', title: 'Courses, Mentorship & Paid Plans' },
  { id: 'ip', title: 'Intellectual Property' },
  { id: 'prohibited', title: 'Prohibited Activities' },
  { id: 'privacy', title: 'Privacy & Data Protection' },
  { id: 'liability', title: 'Disclaimers & Limitation of Liability' },
  { id: 'termination', title: 'Account Suspension & Termination' },
  { id: 'law', title: 'Governing Law & Disputes' },
  { id: 'contact', title: 'Contact Information' },
];

const termsJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Terms and Conditions | CareerFast',
  url: 'https://www.careerfast.in/terms',
  description:
    'Terms and Conditions governing access to and use of CareerFast Services (careerfast.in).',
};

const breadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.careerfast.in' },
    { '@type': 'ListItem', position: 2, name: 'Terms and Conditions', item: 'https://www.careerfast.in/terms' },
  ],
};

export default function TermsAndConditionsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(termsJsonLd) }}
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
                <li aria-current="page">Terms and Conditions</li>
              </ol>
            </nav>

            <span className="ip-hero-badge">
              <FileText size={13} />
              <span>Legal Agreement</span>
            </span>
            <h1 className="ip-hero-title">Terms and Conditions</h1>
            <p className="ip-hero-desc">
              These Terms and Conditions govern your access to and use of CareerFast (careerfast.in) and all related candidate, recruiter, and learning services.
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

            {/* Legal Content */}
            <article className="ip-article">
              <p className="ip-article-intro">
                Welcome to <strong>CareerFast Services</strong>. By creating an account, browsing listings, submitting applications, posting opportunities, or otherwise using{' '}
                <strong>careerfast.in</strong>, you agree to be bound by these Terms and Conditions. If you do not agree with any part of these terms, please refrain from using the platform.
              </p>

              <section id="acceptance" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">1.</span> Acceptance of Terms
                </h2>
                <p>
                  These terms constitute a legally binding agreement between you and CareerFast Services (&ldquo;CareerFast&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;). We may update these terms from time to time to reflect new features, regulatory requirements, or operational changes. Continued use of the platform after updates constitutes acceptance of the revised terms.
                </p>
              </section>

              <section id="accounts" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">2.</span> Eligibility &amp; User Accounts
                </h2>
                <p>
                  You must be legally capable of entering into a binding agreement under applicable law to register for an account. You agree to provide accurate, complete, and current registration details and to keep your login credentials confidential.
                </p>
                <p>
                  You are responsible for all activities conducted under your account. Notify us immediately via{' '}
                  <a href="mailto:careerfastcontact@gmail.com" className="ip-inline-link">
                    careerfastcontact@gmail.com
                  </a>{' '}
                  if you suspect unauthorized access.
                </p>
              </section>

              <section id="candidates" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">3.</span> Candidate Responsibilities
                </h2>
                <ul>
                  <li>Provide truthful educational qualifications, work experience, skills, contact details, and resume content.</li>
                  <li>Apply only to roles that genuinely match your interest and eligibility.</li>
                  <li>Do not upload files containing malware, infringing material, or false credentials.</li>
                  <li>Exercise reasonable caution when communicating with third parties and never make unauthorized payments to secure employment.</li>
                </ul>
              </section>

              <section id="recruiters" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">4.</span> Recruiter &amp; Employer Obligations
                </h2>
                <ul>
                  <li>Post only genuine, lawful, and accurately described job, internship, or scholarship opportunities.</li>
                  <li>Complete business verification honestly using authorized company credentials when requested.</li>
                  <li>Do not charge job seekers fees for interviews, applications, or job placements.</li>
                  <li>Use candidate profiles and resumes strictly for legitimate recruitment purposes and respect candidate privacy.</li>
                </ul>
              </section>

              <section id="listings" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">5.</span> Job, Internship &amp; Scholarship Listings
                </h2>
                <p>
                  CareerFast acts as a platform connecting candidates with employers, institutions, and mentors. While we make reasonable efforts to verify recruiters and moderate listings, we do not guarantee employment outcomes, interview calls, selection decisions, or the accuracy of third-party offers.
                </p>
              </section>

              <section id="services" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">6.</span> Courses, Mentorship &amp; Paid Plans
                </h2>
                <p>
                  Certain recruiter subscriptions, courses, workshops, or mentorship offerings may be paid. Applicable fees, plan limits, and billing terms are displayed prior to checkout. Unauthorized sharing, reselling, or redistribution of paid content or recruiter seats is strictly prohibited.
                </p>
              </section>

              <section id="ip" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">7.</span> Intellectual Property
                </h2>
                <p>
                  All CareerFast branding, logos, interface designs, software code, and platform content (excluding user-submitted resumes and third-party listings) are owned by or licensed to CareerFast Services and protected under applicable intellectual property laws.
                </p>
                <p>
                  By submitting content (such as resumes, profile details, or job postings), you grant CareerFast a non-exclusive license to host, display, and process that content as needed to deliver the platform services.
                </p>
              </section>

              <section id="prohibited" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">8.</span> Prohibited Activities
                </h2>
                <ul>
                  <li>Scraping, crawling, reverse-engineering, or attempting unauthorized access to platform APIs or databases.</li>
                  <li>Posting spam, misleading advertisements, discriminatory listings, or fraudulent schemes.</li>
                  <li>Impersonating another individual, recruiter, or organization.</li>
                  <li>Interfering with the normal operation, performance, or security of careerfast.in.</li>
                </ul>
              </section>

              <section id="privacy" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">9.</span> Privacy &amp; Data Protection
                </h2>
                <p>
                  Your use of CareerFast is also governed by our{' '}
                  <Link href="/privacy" className="ip-inline-link">
                    Privacy Policy
                  </Link>
                  , which explains how we collect, store, use, and protect your personal information.
                </p>
              </section>

              <section id="liability" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">10.</span> Disclaimers &amp; Limitation of Liability
                </h2>
                <p>
                  CareerFast is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of any kind, whether express or implied. To the fullest extent permitted by law, CareerFast Services shall not be liable for any indirect, incidental, consequential, or punitive damages arising from your use of the platform or interactions with third parties.
                </p>
              </section>

              <section id="termination" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">11.</span> Account Suspension &amp; Termination
                </h2>
                <p>
                  We reserve the right to suspend, restrict, or terminate accounts that violate these Terms and Conditions, pose safety risks, or engage in fraudulent activity. You may also deactivate or request deletion of your account at any time through your profile settings or by contacting support.
                </p>
              </section>

              <section id="law" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">12.</span> Governing Law &amp; Disputes
                </h2>
                <p>
                  These Terms and Conditions shall be governed by and construed in accordance with the laws of India. Any disputes arising in connection with these terms shall be subject to the exclusive jurisdiction of the competent courts in India.
                </p>
              </section>

              <section id="contact" className="ip-legal-section">
                <h2>
                  <span className="ip-sec-num">13.</span> Contact Information
                </h2>
                <p>
                  If you have questions or concerns about these Terms and Conditions, please contact us:
                </p>
                <div className="ip-highlight-box">
                  <strong>CareerFast Services</strong>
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
                  Help Center:{' '}
                  <Link href="/support" className="ip-inline-link">
                    careerfast.in/support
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
