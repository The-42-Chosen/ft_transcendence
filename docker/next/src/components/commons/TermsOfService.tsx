"use client";

import LegalDocument, { legalSections, useLegalValues } from "@/components/commons/LegalDocument";
import { useLanguage } from "@/i18n/LanguageContext";

export default function TermsOfService() {
  const { t } = useLanguage();
  const terms = t.terms;
  const values = useLegalValues();

  return (
    <LegalDocument
      id="terms"
      label={terms.label}
      title={terms.title}
      intro={terms.intro}
      lastUpdated="01/12/2026"
      lastUpdatedLabel={terms.lastUpdated}
      tableOfContentsLabel={terms.tableOfContents}
      sections={legalSections(terms.sections, values)}
    />
  );
}
