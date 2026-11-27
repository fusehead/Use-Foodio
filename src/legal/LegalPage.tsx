import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSiteContact } from '../../services/siteSettings';

export interface LegalSection {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

interface LegalPageProps {
  title: string;
  intro: string;
  sections: LegalSection[];
}

export const LAST_UPDATED = '27 October 2026';

const LEGAL_LINKS = [
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/terms', label: 'Terms & Conditions' },
  { to: '/cookies', label: 'Cookie Policy' },
];

export const LegalPage: React.FC<LegalPageProps> = ({ title, intro, sections }) => {
  const contact = useSiteContact();

  useEffect(() => {
    document.title = `${title} — Foodio`;
  }, [title]);

  return (
    <div className="bg-neutral-50 min-h-screen py-10 sm:py-14">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-[#FF3B14] mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Foodio
        </Link>

        <div className="flex flex-wrap gap-2 mb-6">
          {LEGAL_LINKS.map(l => (
            <Link
              key={l.to}
              to={l.to}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                l.label === title
                  ? 'bg-[#FF3B14] text-white border-[#FF3B14]'
                  : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-300'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <article className="bg-white rounded-3xl border border-neutral-100 shadow-sm p-6 sm:p-10">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-900">{title}</h1>
          <p className="text-xs text-neutral-400 mt-1.5">Last updated: {LAST_UPDATED}</p>
          <p className="text-sm text-neutral-600 leading-relaxed mt-5">{intro}</p>

          <div className="mt-8 space-y-8">
            {sections.map((s, i) => (
              <section key={s.title}>
                <h2 className="text-base sm:text-lg font-bold text-neutral-900 mb-2.5">
                  {i + 1}. {s.title}
                </h2>
                {s.paragraphs?.map((p, j) => (
                  <p key={j} className="text-sm text-neutral-600 leading-relaxed mb-2.5">
                    {p}
                  </p>
                ))}
                {s.bullets && (
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-neutral-600 leading-relaxed">
                    {s.bullets.map((b, j) => (
                      <li key={j}>{b}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}

            <section>
              <h2 className="text-base sm:text-lg font-bold text-neutral-900 mb-2.5">
                {sections.length + 1}. Contact Us
              </h2>
              <p className="text-sm text-neutral-600 leading-relaxed mb-2.5">
                If you have any question about this page, please contact us:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-neutral-600">
                <li>
                  Email:{' '}
                  <a href={`mailto:${contact.supportEmail}`} className="font-semibold text-[#FF3B14]">
                    {contact.supportEmail}
                  </a>
                </li>
                <li>Phone: {contact.supportPhone}</li>
                <li>Operated by: MABC Technologies, Bangladesh</li>
              </ul>
            </section>
          </div>
        </article>
      </div>
    </div>
  );
};
