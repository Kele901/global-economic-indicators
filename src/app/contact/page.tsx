'use client';

import { useLocalStorage } from '../hooks/useLocalStorage';
import ThemeToggle from '../components/ThemeToggle';
import { useEffect, useState } from 'react';
import { CONTACT_EMAIL } from '../lib/site';

// Hosted form endpoint (Formspree or compatible). When it is unset the form is
// replaced by a mailto link rather than silently swallowing the message.
const FORM_ENDPOINT = process.env.NEXT_PUBLIC_FORMSPREE_ENDPOINT ?? '';

export default function ContactPage() {
  const [isDarkMode] = useLocalStorage('isDarkMode', false);
  const [submitted, setSubmitted] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [honeypot, setHoneypot] = useState('');
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      document.body.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
      document.body.classList.remove('dark');
    }
  }, [isDarkMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;

    // Bots fill the hidden field; humans never see it. Show success either way so
    // the bot learns nothing, but skip the network call.
    if (honeypot) {
      setSubmitted(true);
      return;
    }

    setStatus('sending');
    setErrorMessage('');

    try {
      const res = await fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          message: form.message,
          _subject: `Contact form: ${form.name}`,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.errors?.[0]?.message ?? `Request failed (${res.status})`);
      }

      setStatus('idle');
      setSubmitted(true);
    } catch (err) {
      setStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'Something went wrong.');
    }
  };

  const faqs = [
    {
      q: 'How often is the data updated?',
      a: 'A scheduled job downloads every series from the source APIs once a day and saves a checked snapshot, which is what the dashboards display. Most World Bank and IMF indicators are annual and published with a lag of one to two years. Central bank policy rates from the BIS and FRED change monthly, so the latest year on those charts is an average of the months published so far.'
    },
    {
      q: 'Where does the data come from?',
      a: 'All data is sourced from internationally recognised institutions including the World Bank, IMF, FRED (Federal Reserve Bank of St. Louis), OECD, WIPO, ITU, Eurostat, and the Bank for International Settlements. Where live API data is unavailable, we use curated fallback datasets compiled from official reports.'
    },
    {
      q: 'Can I use the charts and data for my research or publication?',
      a: 'Yes. The underlying data is sourced from publicly available databases. You are free to reference our visualisations with appropriate attribution to both Global Economic Indicators and the original data source. We encourage academic and journalistic use of the platform.'
    },
    {
      q: 'Why is some data missing for certain countries or years?',
      a: 'Data availability varies by country and indicator. Some nations do not report certain metrics, and many indicators have a one- to two-year reporting lag. We display all available data and clearly indicate when values are unavailable. Our fallback datasets help fill gaps for key technology and innovation metrics.'
    },
    {
      q: 'Is the site free to use?',
      a: 'Completely free. There are no subscriptions, premium tiers, or registration requirements. The site is supported by non-intrusive advertising to cover hosting and development costs.'
    },
    {
      q: 'How can I report an error or suggest a feature?',
      a: `Email ${CONTACT_EMAIL} to report a figure that looks wrong, suggest a feature or ask a question. Every message is read, and fixes are prioritised by how many readers they affect.`
    }
  ];

  return (
    <div className={`min-h-screen transition-colors duration-200 ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <div className="max-w-4xl mx-auto p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold">Contact Us</h1>
          <ThemeToggle isDarkMode={isDarkMode} className="mt-2" />
        </div>

        <div className="space-y-8">
          <section>
            <p className="mb-4 text-base leading-relaxed">
              We welcome your questions, feedback, and suggestions. Whether you have spotted a data
              discrepancy, want to request a new feature, or simply want to learn more about the
              platform, we would be happy to hear from you.
            </p>
          </section>

          {/* Contact Form */}
          <section>
            <h2 className="text-2xl font-semibold mb-4">{FORM_ENDPOINT ? 'Send Us a Message' : 'Email Us'}</h2>
            {!FORM_ENDPOINT ? (
              <div className={`p-6 rounded-lg ${isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'}`}>
                <p className={`mb-4 text-sm leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  Every message is read, and data corrections are usually fixed within a few days.
                  Please include the page and chart if you are reporting a figure that looks wrong.
                </p>
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Global Economic Indicators enquiry')}`}
                  className="inline-flex items-center px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Email {CONTACT_EMAIL}
                </a>
              </div>
            ) : submitted ? (
              <div className={`p-6 rounded-lg ${isDarkMode ? 'bg-green-900/30 border border-green-700' : 'bg-green-50 border border-green-200'}`}>
                <h3 className={`text-lg font-semibold mb-2 ${isDarkMode ? 'text-green-400' : 'text-green-700'}`}>
                  Thank you for your message!
                </h3>
                <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  We have received your message and will review it shortly. If your inquiry
                  requires a response, we will get back to you at the email address you provided.
                </p>
                <button
                  onClick={() => { setSubmitted(false); setStatus('idle'); setErrorMessage(''); setHoneypot(''); setForm({ name: '', email: '', message: '' }); }}
                  className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate={false}>
                {/* Honeypot: visually hidden and skipped by keyboard and screen readers. */}
                <div aria-hidden="true" className="absolute left-[-9999px] w-px h-px overflow-hidden">
                  <label htmlFor="company">Company (leave blank)</label>
                  <input
                    type="text"
                    id="company"
                    name="company"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="name" className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Name
                  </label>
                  <input
                    type="text"
                    id="name"
                    required
                    value={form.name}
                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                    className={`w-full px-4 py-2 rounded-lg border transition-colors ${
                      isDarkMode
                        ? 'bg-gray-800 border-gray-600 text-white focus:border-blue-500'
                        : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500'
                    } focus:outline-none focus:ring-2 focus:ring-blue-500/20`}
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label htmlFor="email" className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Email
                  </label>
                  <input
                    type="email"
                    id="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                    className={`w-full px-4 py-2 rounded-lg border transition-colors ${
                      isDarkMode
                        ? 'bg-gray-800 border-gray-600 text-white focus:border-blue-500'
                        : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500'
                    } focus:outline-none focus:ring-2 focus:ring-blue-500/20`}
                    placeholder="your@email.com"
                  />
                </div>
                <div>
                  <label htmlFor="message" className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Message
                  </label>
                  <textarea
                    id="message"
                    required
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm(prev => ({ ...prev, message: e.target.value }))}
                    className={`w-full px-4 py-2 rounded-lg border transition-colors ${
                      isDarkMode
                        ? 'bg-gray-800 border-gray-600 text-white focus:border-blue-500'
                        : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500'
                    } focus:outline-none focus:ring-2 focus:ring-blue-500/20`}
                    placeholder="How can we help you?"
                  />
                </div>
                {status === 'error' && (
                  <div
                    role="alert"
                    className={`p-4 rounded-lg text-sm ${isDarkMode ? 'bg-red-900/30 border border-red-700 text-red-300' : 'bg-red-50 border border-red-200 text-red-700'}`}
                  >
                    <p className="font-medium mb-1">We could not send that message.</p>
                    <p>
                      {errorMessage} You can email us directly at{' '}
                      <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
                        {CONTACT_EMAIL}
                      </a>
                      .
                    </p>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={status === 'sending'}
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {status === 'sending' ? 'Sending…' : 'Send Message'}
                </button>
              </form>
            )}
          </section>

          {/* FAQ */}
          <section>
            <h2 className="text-2xl font-semibold mb-4">Frequently Asked Questions</h2>
            <p className="mb-4 text-base leading-relaxed">
              Below are answers to the questions we receive most often. If your question is not
              covered here, email{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-blue-600 dark:text-blue-400 hover:underline">
                {CONTACT_EMAIL}
              </a>
              .
            </p>
            <div className="space-y-3">
              {faqs.map((faq) => (
                <details
                  key={faq.q}
                  className={`group rounded-lg border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}
                >
                  <summary
                    className={`cursor-pointer list-none px-4 py-3 flex items-center justify-between rounded-lg transition-colors ${
                      isDarkMode ? 'hover:bg-gray-800' : 'hover:bg-gray-50'
                    }`}
                  >
                    <span className="font-medium pr-4">{faq.q}</span>
                    <span className="flex-shrink-0 transition-transform group-open:rotate-180">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </span>
                  </summary>
                  <div className={`px-4 pb-4 text-sm leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    {faq.a}
                  </div>
                </details>
              ))}
            </div>
          </section>

          <section className={`mt-8 p-6 rounded-lg ${isDarkMode ? 'bg-blue-900/20 border border-blue-700' : 'bg-blue-50 border border-blue-200'}`}>
            <h2 className="text-xl font-semibold mb-3">Other Resources</h2>
            <ul className="space-y-2">
              <li>
                <a href="/about" className="text-blue-600 dark:text-blue-400 hover:underline">About Us</a> &mdash; Learn more about the platform and our data sources
              </li>
              <li>
                <a href="/methodology" className="text-blue-600 dark:text-blue-400 hover:underline">Methodology</a> &mdash; Understand how we collect, process, and display economic data
              </li>
              <li>
                <a href="/privacy" className="text-blue-600 dark:text-blue-400 hover:underline">Privacy Policy</a> &mdash; How we handle your data and privacy
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
