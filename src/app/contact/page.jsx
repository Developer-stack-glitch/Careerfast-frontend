import Link from 'next/link';
import Header from '@/Header/Header';
import Footer from '@/Footer/Footer';
import ContactForm from '@/InfoPages/ContactForm';
import '@/css/InfoPages.css';
import {
  Mail,
  Phone,
  Headphones,
  Clock,
  ShieldCheck,
  MessageSquare,
} from 'lucide-react';
import {
  FaLinkedinIn,
  FaInstagram,
  FaYoutube,
  FaFacebookF,
  FaThreads,
  FaXTwitter,
} from 'react-icons/fa6';

export const metadata = {
  title: 'Contact Us',
  description:
    'Contact CareerFast for job seeker support, recruiter verification, course inquiries, or partnerships. Reach us via email, phone, or our online contact form.',
  keywords: [
    'Contact CareerFast',
    'CareerFast support',
    'CareerFast helpline',
    'CareerFast email',
    'job portal customer support India',
  ],
  alternates: {
    canonical: 'https://www.careerfast.in/contact',
  },
  openGraph: {
    title: 'Contact Us | CareerFast',
    description:
      'Get in touch with CareerFast Services for candidate support, recruiter onboarding, or general inquiries.',
    url: 'https://www.careerfast.in/contact',
    siteName: 'CareerFast',
    images: ['https://www.careerfast.in/og-image.png'],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contact Us | CareerFast',
    description:
      'Reach CareerFast support via email, phone, or our online contact form.',
    images: ['https://www.careerfast.in/og-image.png'],
  },
};

const SOCIAL_CHANNELS = [
  { name: 'LinkedIn', href: 'https://www.linkedin.com/company/career-fast/', Icon: FaLinkedinIn },
  { name: 'Instagram', href: 'https://www.instagram.com/careerfast.in/', Icon: FaInstagram },
  { name: 'YouTube', href: 'https://www.youtube.com/channel/UCCm23KdVbYVkQg8-Nb3HjSw', Icon: FaYoutube },
  { name: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61591538493239', Icon: FaFacebookF },
  { name: 'Threads', href: 'https://www.threads.com/@careerfast.in', Icon: FaThreads },
  { name: 'X', href: 'https://x.com/careerfast_in', Icon: FaXTwitter },
];

const contactJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ContactPage',
  name: 'Contact CareerFast',
  url: 'https://www.careerfast.in/contact',
  description:
    'Contact CareerFast Services for job seeker support, recruiter verification, partnerships, and general inquiries.',
  mainEntity: {
    '@type': 'Organization',
    name: 'CareerFast Services',
    url: 'https://www.careerfast.in',
    email: 'careerfastcontact@gmail.com',
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+91-81227-38034',
      contactType: 'customer support',
      areaServed: 'IN',
      availableLanguage: ['English'],
    },
  },
};

const breadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.careerfast.in' },
    { '@type': 'ListItem', position: 2, name: 'Contact Us', item: 'https://www.careerfast.in/contact' },
  ],
};

export default function ContactUsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <Header />
      <main className="ip-page">
        {/* Hero */}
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
                <li aria-current="page">Contact Us</li>
              </ol>
            </nav>

            <span className="ip-hero-badge">
              <MessageSquare size={13} />
              <span>We&rsquo;re here to help</span>
            </span>
            <h1 className="ip-hero-title">Contact CareerFast</h1>
            <p className="ip-hero-desc">
              Have a question about job applications, recruiter verification, courses, or your account? Reach out to our team and we&rsquo;ll get back to you promptly.
            </p>
          </div>
        </section>

        <div className="ip-container">
          {/* Quick Contact Cards */}
          <section className="ip-contact-cards" aria-label="Contact options">
            <div className="ip-contact-card">
              <span className="ip-icon-box">
                <Mail size={20} />
              </span>
              <p className="ip-card-label">Email Support</p>
              <a href="mailto:careerfastcontact@gmail.com" className="ip-card-value">
                careerfastcontact@gmail.com
              </a>
              <p className="ip-card-note">Best for account, billing, or partnership queries.</p>
            </div>

            <div className="ip-contact-card">
              <span className="ip-icon-box ip-icon-box--orange">
                <Phone size={20} />
              </span>
              <p className="ip-card-label">Phone Helpline</p>
              <a href="tel:+918122738034" className="ip-card-value">
                +91 81227 38034
              </a>
              <p className="ip-card-note">Speak directly with our support team during business hours.</p>
            </div>

            <div className="ip-contact-card">
              <span className="ip-icon-box">
                <Headphones size={20} />
              </span>
              <p className="ip-card-label">24/7 Help Center</p>
              <Link href="/support" className="ip-card-value">
                Raise &amp; Track a Ticket
              </Link>
              <p className="ip-card-note">Track live updates and message our specialists anytime.</p>
            </div>
          </section>

          {/* Main Form + Sidebar */}
          <section className="ip-contact-grid">
            <div className="ip-card">
              <h2 className="ip-section-heading">Send us a message</h2>
              <p className="ip-section-sub">
                Fill in the form below and we&rsquo;ll create a support request right away.
              </p>
              <ContactForm />
            </div>

            <aside className="ip-side-stack">
              <div className="ip-card">
                <h2 className="ip-section-heading" style={{ fontSize: 17 }}>
                  Support Hours &amp; Response Time
                </h2>
                <ul className="ip-hours-list" style={{ marginTop: 14 }}>
                  <li className="ip-hours-item">
                    <Clock size={17} color="#6800AD" style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Online Helpdesk</strong>
                      Open 24/7 for ticket submissions and tracking.
                    </div>
                  </li>
                  <li className="ip-hours-item">
                    <ShieldCheck size={17} color="#FF7300" style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Recruiter Verification</strong>
                      Typically reviewed within 3 business hours.
                    </div>
                  </li>
                </ul>
              </div>

              <div className="ip-card">
                <h2 className="ip-section-heading" style={{ fontSize: 17 }}>
                  Connect With Us
                </h2>
                <p className="ip-section-sub" style={{ marginBottom: 14 }}>
                  Follow CareerFast for job alerts, hiring updates, and career tips.
                </p>
                <div className="ip-social-grid">
                  {SOCIAL_CHANNELS.map(({ name, href, Icon }) => (
                    <a
                      key={name}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ip-social-pill"
                    >
                      <Icon size={13} />
                      <span>{name}</span>
                    </a>
                  ))}
                </div>
              </div>

              <div className="ip-card">
                <h2 className="ip-section-heading" style={{ fontSize: 17 }}>
                  Looking for quick answers?
                </h2>
                <p className="ip-section-sub" style={{ marginBottom: 14 }}>
                  Explore our FAQs for instant help with profiles, applications, and recruiters.
                </p>
                <Link href="/faqs" className="ip-btn-outline" style={{ width: '100%' }}>
                  Browse FAQs
                </Link>
              </div>
            </aside>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
