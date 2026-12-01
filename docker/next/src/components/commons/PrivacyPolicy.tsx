"use client";

import LegalDocument, { legalSections, useLegalValues } from "@/components/commons/LegalDocument";
import { useLanguage } from "@/i18n/LanguageContext";

export default function PrivacyPolicy() {
  const { t } = useLanguage();
  const values = useLegalValues();

  return (
    <LegalDocument
      id="privacy"
      label={t.privacyPage.label}
      title={t.privacyPage.title}
      intro={t.privacyPage.intro}
      lastUpdated="01/12/2026"
      sections={legalSections(t.privacyPage.sections, values)}
    />
  );
}
