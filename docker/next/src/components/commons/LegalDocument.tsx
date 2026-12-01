"use client";

import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { useLanguage } from "@/i18n/LanguageContext";

export type LegalSection = {
  title: string;
  content: ReactNode;
};

// Shape of a legal text in the i18n dictionaries: paragraphs and bullet lists
export type LegalBlock = { p: string } | { ul: string[] };
export type LegalText = { title: string; blocks: LegalBlock[] };

type Parameters = {
  // Prefix of the section anchors, so two documents never share an id
  id: string;
  label: string;
  title: string;
  intro: string;
  lastUpdated: string;
  sections: LegalSection[];
  lastUpdatedLabel?: string;
  tableOfContentsLabel?: string;
  // The table of contents can be hidden on a short page
  tableOfContents?: boolean;
  children?: ReactNode;
};

export const LEGAL_CONTACT = {
  company: "The 42 Chosen",
  address: "96 boulevard Bessières, 75017 Paris, France",
  email: "the42chosen@complain.fr",
};

export function ContactEmail() {
  return <a href={`mailto:${LEGAL_CONTACT.email}`}>{LEGAL_CONTACT.email}</a>;
}

// Values every legal text can use: {company}, {address}, {email} and a link to each legal page
export function useLegalValues(): Record<string, ReactNode> {
  const { t } = useLanguage();

  return {
    company: LEGAL_CONTACT.company,
    address: LEGAL_CONTACT.address,
    email: <ContactEmail/>,
    termsOfService: <Link href="/terms">{t.terms.title}</Link>,
    privacyPolicy: <Link href="/policy">{t.terms.privacyPolicy}</Link>,
    gdprPolicy: <Link href="/gdpr">{t.terms.gdprPolicy}</Link>,
  };
}

// Replaces {placeholder} with its node, **text** with <strong>text</strong> and `text` with <code>text</code>
function rich(text: string, values: Record<string, ReactNode>): ReactNode[] {
  return text.split(/(\{\w+\}|\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (/^\{\w+\}$/.test(part)) {
      return <Fragment key={i}>{values[part.slice(1, -1)] ?? part}</Fragment>;
    }
    if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) {
      return <code key={i}>{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

// Turns the sections of a dictionary into the sections of a LegalDocument
export function legalSections(sections: LegalText[], values: Record<string, ReactNode>): LegalSection[] {
  return sections.map((section) => ({
    title: section.title,
    content: (
      <>
        {section.blocks.map((block, i) =>
          "ul" in block ? (
            <ul key={i}>
              {block.ul.map((item, j) => <li key={j}>{rich(item, values)}</li>)}
            </ul>
          ) : (
            <p key={i}>{rich(block.p, values)}</p>
          )
        )}
      </>
    ),
  }));
}

export default function LegalDocument({
  id,
  label,
  title,
  intro,
  lastUpdated,
  sections,
  children,
  lastUpdatedLabel,
  tableOfContentsLabel,
  tableOfContents = true,
}: Parameters) {
  const { t } = useLanguage();
  const resolvedLastUpdatedLabel =
    t.commons?.lastUpdated ?? t.terms?.lastUpdated ?? lastUpdatedLabel ?? "Last updated";
  const resolvedTocLabel =
    t.commons?.tableOfContents ?? t.terms?.tableOfContents ?? tableOfContentsLabel ?? "Table of Contents";

  return (
    <article className="page-narrow my-8 rounded-2xl border border-(--color-border-default) bg-(--color-bg-surface) p-6 text-left leading-relaxed shadow-2xl sm:my-16 sm:p-12">
      <header className="p-6 border-b border-(--color-border-default) pb-8 !bg-transparent">
        <span className="font-agent text-xs uppercase tracking-[0.2em] text-(--color-accent-gold)">{label}</span>
        <h1 className="my-4 font-display text-4xl tracking-wide sm:text-5xl">{title}</h1>
        <p className="text-(--color-text-secondary)">{intro}</p>
        <p className="mt-5 text-sm text-(--color-text-muted)">
          {resolvedLastUpdatedLabel} {lastUpdated}
        </p>
      </header>

      {tableOfContents && sections.length > 0 && (
      <nav aria-label={resolvedTocLabel} className="my-8 rounded-xl bg-(--color-bg-elevated) p-6">
        <h2 className="mb-3 font-display text-2xl tracking-wide">{resolvedTocLabel}</h2>
        <ol className="grid list-decimal gap-x-6 gap-y-2 pl-5 sm:grid-cols-2">
          {sections.map((section, index) => (
            <li key={section.title}>
              <a
                href={`#${id}-section-${index + 1}`}
                className="text-(--color-text-secondary) underline decoration-(--color-border-default) underline-offset-4 transition-colors hover:text-(--color-accent-gold) hover:decoration-current"
              >
                {section.title.replace(/^\d+\.\s*/, "")}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      )}

      {sections.map((section, index) => (
        <section
          key={section.title}
          id={`${id}-section-${index + 1}`}
          className="scroll-mt-24 border-b border-(--color-border-default) py-7 text-(--color-text-secondary) last:border-b-0 [&_a]:break-words [&_a]:text-(--color-text-primary) [&_a]:underline [&_a]:decoration-(--color-border-default) [&_a]:underline-offset-4 [&_a:hover]:text-(--color-accent-gold) [&_li]:my-2 [&_p]:my-3 [&_strong]:text-(--color-text-primary) [&_ul]:list-disc [&_ul]:pl-6 [&_code]:break-words [&_code]:rounded [&_code]:bg-(--color-bg-elevated) [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-sm [&_code]:text-(--color-text-primary)"
        >
          <h2 className="mb-4 font-display text-2xl tracking-wide text-(--color-text-primary)">{section.title}</h2>
          {section.content}
        </section>
      ))}

      {children}
    </article>
  );
}