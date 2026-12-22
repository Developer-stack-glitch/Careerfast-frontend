import Link from 'next/link';
import Header from '@/Header/Header';
import Footer from '@/Footer/Footer';
import FaqAccordion from '@/InfoPages/FaqAccordion';
import '@/css/InfoPages.css';
import { HelpCircle } from 'lucide-react';

export const metadata = {
  title: 'Frequently Asked Questions (FAQs)',
  description:
    'Find answers to common questions about creating a CareerFast profile, applying for jobs and internships, recruiter verification, resumes, and account security.',
  keywords: [
    'CareerFast FAQs',
    'CareerFast help',
    'how to apply jobs on CareerFast',
    'recruiter verification CareerFast',
    'resume upload help',
  ],
  alternates: {
    canonical: 'https://www.careerfast.in/faqs',
  },
  openGraph: {
    title: 'FAQs | CareerFast',
    description:
      'Quick answers to frequently asked questions for candidates, students, and recruiters on CareerFast.',
    url: 'https://www.careerfast.in/faqs',
    siteName: 'CareerFast',
    images: ['https://www.careerfast.in/og-image.png'],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FAQs | CareerFast',
    description: 'Browse answers to common questions about CareerFast.',
    images: ['https://www.careerfast.in/og-image.png'],
  },
};

const FAQ_CATEGORIES = [
  'Job Seekers',
  'Profile & Resume',
  'Applications',
  'Recruiters',
  'Account & Safety',
];

const FAQS = [
  {
    category: 'Job Seekers',
    question: 'Is CareerFast free for job seekers and students?',
    answer:
      'Yes. Creating a candidate profile, uploading your resume, and applying to jobs, internships, and scholarships on CareerFast is completely free for job seekers.',
  },
  {
    category: 'Job Seekers',
    question: 'How do I find jobs or internships matching my skills and location?',
    answer:
      'Complete your profile with your preferred city, education, skills, and job roles. You can also filter opportunities by location, work mode (Remote, Hybrid, On-site), experience level, and category across our Jobs and Internships pages.',
  },
  {
    category: 'Job Seekers',
    question: 'Can freshers and college students apply on CareerFast?',
    answer:
      'Absolutely. When setting up your profile, select "I am a fresher / student / Intern" to receive skill suggestions based on your education and discover fresher-friendly roles, internships, and scholarships.',
  },
  {
    category: 'Profile & Resume',
    question: 'What file formats and size are supported for resume upload?',
    answer:
      'You can upload your resume in .pdf, .doc, or .docx format with a maximum file size of 5 MB. Keeping your resume updated helps recruiters shortlist your profile faster.',
  },
  {
    category: 'Profile & Resume',
    question: 'Can I update my profile details after completing onboarding?',
    answer:
      'Yes. Visit your Candidate Dashboard (/candidate-profile/mainprofile) anytime to edit your basic details, education, work experience, skills, career preferences, profile photo, or resume.',
  },
  {
    category: 'Profile & Resume',
    question: 'Can I hide my profile or control who sees it?',
    answer:
      'Yes. You can manage profile visibility and account status from your Candidate Profile and Account Settings pages, including deactivating your profile temporarily whenever you are not actively job hunting.',
  },
  {
    category: 'Applications',
    question: 'How do I track jobs and internships I have applied to?',
    answer:
      'Open your Candidate Dashboard and go to the Applied Jobs tab. You can view every submitted application along with its current status and any recruiter updates.',
  },
  {
    category: 'Applications',
    question: 'Will I receive notifications when a recruiter shortlists or invites me?',
    answer:
      'Yes. Shortlist updates and recruiter invitations appear in your Job Invites section and notifications, and important updates can be sent to your registered email or WhatsApp if opted in.',
  },
  {
    category: 'Applications',
    question: 'Can I withdraw an application or save a job for later?',
    answer:
      'You can bookmark any job or internship to your Wishlist to review and apply later. If you need help with a submitted application, reach out through our Help Center.',
  },
  {
    category: 'Recruiters',
    question: 'How do recruiters get verified on CareerFast?',
    answer:
      'Recruiters can submit verification details through our Help Center (/support) using an official company domain email and registered business documents (such as GST or CIN). Verification typically takes under 3 business hours.',
  },
  {
    category: 'Recruiters',
    question: 'How do I post a job or internship on CareerFast?',
    answer:
      'Sign up or log in with a Recruiter account, complete your company profile, and navigate to the Recruiter Dashboard to post verified job or internship listings and manage applicants.',
  },
  {
    category: 'Recruiters',
    question: 'Where can I view recruiter plans and billing details?',
    answer:
      'Visit the Recruiter Pricing page (/recruiter-pricing) to compare available hiring plans. For failed payments or invoice questions, raise a ticket under "Payment & Billing" in our Help Center.',
  },
  {
    category: 'Account & Safety',
    question: 'How does CareerFast protect my personal information?',
    answer:
      'We follow strict security practices to protect your personal data, resume, and account credentials. Your contact information is only shared in connection with job opportunities and preferences you approve. Read our Privacy Policy for full details.',
  },
  {
    category: 'Account & Safety',
    question: 'What should I do if I spot a suspicious or fraudulent job listing?',
    answer:
      'Never pay money to apply for a job or attend an interview. If you encounter a suspicious listing or message, report it immediately via our Contact Us page (/contact) or Help Center (/support) so our moderation team can investigate and take action.',
  },
  {
    category: 'Account & Safety',
    question: 'How do I reset my password or update my phone number?',
    answer:
      'You can update your account details in Account Settings or submit a ticket under "Account & Login" in our Help Center (/support) for secure assistance from our verification team.',
  },
];

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.answer,
    },
  })),
};

const breadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.careerfast.in' },
    { '@type': 'ListItem', position: 2, name: 'FAQs', item: 'https://www.careerfast.in/faqs' },
  ],
};

export default function FaqsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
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
                <li aria-current="page">FAQs</li>
              </ol>
            </nav>

            <span className="ip-hero-badge">
              <HelpCircle size={13} />
              <span>Help &amp; Answers</span>
            </span>
            <h1 className="ip-hero-title">Frequently Asked Questions</h1>
            <p className="ip-hero-desc">
              Everything you need to know about building your profile, applying for jobs and internships, recruiter verification, and staying safe on CareerFast.
            </p>
          </div>
        </section>

        <div className="ip-container">
          <FaqAccordion faqs={FAQS} categories={FAQ_CATEGORIES} />

          <section className="ip-cta-card" aria-label="Need more help">
            <div>
              <h2 className="ip-cta-title">Still have questions?</h2>
              <p className="ip-cta-sub">
                Our support team is happy to help you with anything not covered above.
              </p>
            </div>
            <div className="ip-cta-actions">
              <Link href="/contact" className="ip-btn-outline">
                Contact Us
              </Link>
              <Link href="/support" className="ip-btn-primary">
                Raise a Support Ticket
              </Link>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
