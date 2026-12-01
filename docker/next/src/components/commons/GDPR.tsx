"use client";

import LegalDocument, { legalSections, useLegalValues } from "@/components/commons/LegalDocument";
import { useLanguage } from "@/i18n/LanguageContext";

export default function GDPRPolicy() {
  const { t } = useLanguage();
  const values = useLegalValues();

  return (
    <LegalDocument
      id="gdpr"
      label={t.gdprPage.label}
      title={t.gdprPage.title}
      intro={t.gdprPage.intro}
      lastUpdated="01/12/2026"
      sections={legalSections(t.gdprPage.sections, values)}
    />
  );
}
