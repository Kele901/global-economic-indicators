import ThemeToggle from '../components/ThemeToggle';
import { CONTACT_EMAIL, SITE_NAME, SITE_URL } from '../lib/site';
import { AUTHOR } from '../lib/author';

const LAST_UPDATED = '30 November 2026';
const GA_MEASUREMENT_ID = 'G-8XQK4Z8QH6';

const linkClass = 'text-blue-600 dark:text-blue-400 hover:underline';

function ExtLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className={linkClass} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white transition-colors duration-200">
      <div className="max-w-4xl mx-auto p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold">Privacy Policy</h1>
          <ThemeToggle className="mt-2" />
        </div>

        <div className="space-y-8 leading-relaxed">
          <section>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
              <strong>Last updated:</strong> {LAST_UPDATED}
            </p>
            <p className="mb-4">
              This policy explains what personal data is collected when you use {SITE_NAME} ({SITE_URL.replace(/^https?:\/\//, '')}),
              who collects it, why, and the choices you have. The site does not need an account and does not ask you
              to sign in.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">1. Who is responsible for your data</h2>
            <p className="mb-3">
              The site is run by {AUTHOR.name}, an individual based in the United Kingdom, who is the data
              controller for the purposes of the UK General Data Protection Regulation (UK GDPR) and the Data
              Protection Act 2018. You can reach the controller at{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>{CONTACT_EMAIL}</a>.
            </p>
            <p className="mb-3">
              Google and Vercel, described below, process some data on the site&apos;s behalf. For advertising,
              Google also acts as an independent controller under its own privacy policy.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">2. What is collected and why</h2>

            <h3 className="text-xl font-semibold mb-3 mt-4">2.1 Google Analytics</h3>
            <p className="mb-3">
              The site uses Google Analytics 4 (measurement ID <code>{GA_MEASUREMENT_ID}</code>) to understand which
              pages are read and how visitors find them. When analytics is permitted, Google sets first-party cookies
              (such as <code>_ga</code>) and records the pages you view, how you arrived, your approximate location
              (country and city, derived from your IP address), and your device, browser and screen size. Google
              Analytics 4 does not log or store full IP addresses. Event data is kept for no longer than 14 months.
            </p>
            <p className="mb-3">
              In the UK, EEA and Switzerland, Google Consent Mode keeps analytics cookies off until you agree through
              the consent message (section 3). Without consent, Google receives only cookieless signals that it uses
              for aggregate modelling.
            </p>

            <h3 className="text-xl font-semibold mb-3 mt-4">2.2 Vercel Web Analytics and Speed Insights</h3>
            <p className="mb-3">
              The site is hosted by Vercel, Inc., and uses Vercel Web Analytics and Speed Insights to count page views
              and measure loading performance (for example, how long the largest element takes to appear). These tools
              do not use cookies. Vercel identifies a visit with a hash of request data that changes every day, so it
              cannot follow you across days or across other websites.
            </p>

            <h3 className="text-xl font-semibold mb-3 mt-4">2.3 Hosting logs</h3>
            <p className="mb-3">
              Like any web server, Vercel&apos;s infrastructure receives your IP address, browser user agent, the page
              requested and the time of the request. These logs are used to deliver the site, detect abuse and fix
              errors, and are kept for a short period under Vercel&apos;s retention policy.
            </p>

            <h3 className="text-xl font-semibold mb-3 mt-4">2.4 Google AdSense</h3>
            <p className="mb-3">
              The site shows advertising through Google AdSense. Google and its partners may use cookies, device
              identifiers and your IP address to serve ads, limit how often you see them, measure their performance and
              prevent fraud. Where you have agreed, or outside the regions listed in section 3, ads may be personalised
              based on your visits to this and other websites. If you decline in the UK, EEA or Switzerland, Google
              serves non-personalised or limited ads. See{' '}
              <ExtLink href="https://policies.google.com/technologies/partner-sites">
                how Google uses information from sites that use its services
              </ExtLink>
              .
            </p>

            <h3 className="text-xl font-semibold mb-3 mt-4">2.5 Preferences stored in your browser</h3>
            <p className="mb-3">
              Your theme (light or dark), selected countries, chart settings and similar choices are saved in your
              browser&apos;s local storage so they persist between visits. This information stays on your device and is
              not sent to the site. You can delete it at any time by clearing this site&apos;s data in your browser.
            </p>

            <h3 className="text-xl font-semibold mb-3 mt-4">2.6 Email</h3>
            <p className="mb-3">
              If you email {CONTACT_EMAIL}, the message, your email address and any other details you include are used
              only to reply to you. Correspondence is deleted once it is no longer needed, and normally within two
              years.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">3. Consent and your cookie choices</h2>
            <p className="mb-3">
              Visitors in the UK, EEA and Switzerland are shown a consent message provided by Google, a certified
              consent management platform under the IAB Transparency and Consent Framework. Until you make a choice
              there, analytics and advertising storage is denied by default. You can change or withdraw your choice at
              any time through the &ldquo;Privacy and cookie settings&rdquo; link that the message adds to the page, or
              by clearing this site&apos;s cookies.
            </p>
            <p className="mb-3">You can also control advertising through these tools:</p>
            <ul className="list-disc ml-6 mb-4 space-y-2">
              <li><ExtLink href="https://adssettings.google.com/">Google My Ad Center</ExtLink> to turn off personalised ads from Google</li>
              <li><ExtLink href="https://tools.google.com/dlpage/gaoptout">Google Analytics opt-out browser add-on</ExtLink></li>
              <li><ExtLink href="https://www.youronlinechoices.eu/">Your Online Choices</ExtLink> (UK and EU)</li>
              <li><ExtLink href="https://www.aboutads.info/choices/">AboutAds.info</ExtLink> (United States)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">4. Lawful bases</h2>
            <p className="mb-3">Under the UK GDPR (and the EU GDPR for visitors in the EEA), the site relies on:</p>
            <ul className="list-disc ml-6 mb-4 space-y-2">
              <li>
                <strong>Consent</strong> for analytics and advertising cookies in the UK, EEA and Switzerland, as also
                required by the Privacy and Electronic Communications Regulations (PECR).
              </li>
              <li>
                <strong>Legitimate interests</strong> for hosting logs, cookieless Vercel analytics, fraud prevention,
                and replying to emails. These uses are limited to running and improving the site, and you can object to
                them (section 7).
              </li>
            </ul>
            <p className="mb-3">Preferences kept in local storage are strictly necessary for the features you choose to use.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">5. Who receives data</h2>
            <ul className="list-disc ml-6 mb-4 space-y-2">
              <li>
                <strong>Google LLC and Google Ireland Limited</strong>: Analytics and AdSense.{' '}
                <ExtLink href="https://policies.google.com/privacy">Google Privacy Policy</ExtLink>.
              </li>
              <li>
                <strong>Vercel, Inc.</strong>: hosting, Web Analytics and Speed Insights.{' '}
                <ExtLink href="https://vercel.com/legal/privacy-policy">Vercel Privacy Policy</ExtLink>.
              </li>
              <li>
                <strong>The email provider</strong> that hosts {CONTACT_EMAIL}, for correspondence.
              </li>
            </ul>
            <p className="mb-3">Personal data is not sold, and it is not shared with anyone else unless the law requires it.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">6. International transfers</h2>
            <p className="mb-3">
              Google and Vercel are based in the United States and may process data there and in other countries. Where
              a recipient is certified under the UK Extension to the EU–US Data Privacy Framework (the &ldquo;UK–US data
              bridge&rdquo;), transfers rely on UK adequacy regulations. Otherwise they rely on the International Data
              Transfer Addendum to the EU Standard Contractual Clauses, which these providers include in their data
              processing terms.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">7. Your rights</h2>
            <p className="mb-3">Under the UK GDPR you have the right to:</p>
            <ul className="list-disc ml-6 mb-4 space-y-2">
              <li>access the personal data held about you</li>
              <li>have inaccurate data corrected</li>
              <li>have data erased</li>
              <li>restrict or object to processing, including processing based on legitimate interests</li>
              <li>data portability</li>
              <li>withdraw consent at any time, without affecting processing that took place before</li>
            </ul>
            <p className="mb-3">
              Because the site does not hold accounts, most data sits with Google and Vercel and is not linked to your
              name. To exercise a right, email{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>{CONTACT_EMAIL}</a>; you will get a reply
              within one month.
            </p>
            <p className="mb-3">
              If you are unhappy with how your data has been handled, you can complain to the Information
              Commissioner&apos;s Office (<ExtLink href="https://ico.org.uk/make-a-complaint/">ico.org.uk</ExtLink>,
              0303 123 1113). Visitors in the EEA can contact their local data protection authority.
            </p>

            <h3 className="text-xl font-semibold mb-3 mt-4">7.1 California residents (CCPA / CPRA)</h3>
            <p className="mb-3">
              California residents have the right to know what personal information is collected, to request its
              deletion, to opt out of its sale or sharing, and not to be discriminated against for exercising these
              rights. Personal information is not sold for money. Google&apos;s use of advertising identifiers to
              personalise ads may count as &ldquo;sharing&rdquo; under California law; you can opt out through Google My
              Ad Center or by emailing {CONTACT_EMAIL} with the subject &quot;California privacy request&quot;.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">8. Children</h2>
            <p className="mb-3">
              The site is not aimed at children under 13, and personal data from children is not knowingly collected.
              If you believe a child has sent personal information, please get in touch and it will be deleted.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">9. Changes to this policy</h2>
            <p className="mb-3">
              This policy is updated when the tools or practices it describes change. The date at the top shows when it
              was last revised.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">10. Contact</h2>
            <div className="p-4 rounded-lg bg-gray-100 dark:bg-gray-800">
              <p className="mb-2"><strong>Controller:</strong> {AUTHOR.name}</p>
              <p className="mb-2">
                <strong>Email:</strong>{' '}
                <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>{CONTACT_EMAIL}</a>
              </p>
              <p>
                <strong>Website:</strong>{' '}
                <a href={SITE_URL} className={linkClass}>{SITE_URL.replace(/^https?:\/\//, '')}</a>
              </p>
            </div>
          </section>

          <section className="mt-8 p-6 rounded-lg bg-blue-50 border border-blue-200 dark:bg-blue-900/20 dark:border-blue-700">
            <h2 className="text-xl font-semibold mb-3">Summary</h2>
            <ul className="list-disc ml-6 space-y-2">
              <li>No account is needed, and your preferences stay in your browser.</li>
              <li>Google Analytics and Google AdSense use cookies; in the UK, EEA and Switzerland they wait for your consent.</li>
              <li>Vercel Web Analytics and Speed Insights are cookieless.</li>
              <li>Data is processed by Google and Vercel, including in the United States, under recognised transfer safeguards.</li>
              <li>You can withdraw consent, use your UK GDPR rights by emailing {CONTACT_EMAIL}, or complain to the ICO.</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
