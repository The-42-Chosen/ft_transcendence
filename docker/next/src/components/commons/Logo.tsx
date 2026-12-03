"use client";

import Image from "next/image";
import { useLanguage } from "@/i18n/LanguageContext";

export default function Logo() {
  const { t } = useLanguage();

  const handleClick = () => {
    window.location.href = "/";
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="cursor-pointer border-0 bg-transparent p-0 transition-transform hover:scale-105 active:scale-95"
      title={t.nav.homeTooltip}
    >
      <Image
        src="/assets/images/logo.png"
        width={60}
        height={60}
        className="size-10 sm:size-[60px]"
        alt={t.nav.logoAlt}
      />
    </button>
  );
}