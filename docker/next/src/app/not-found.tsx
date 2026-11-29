"use client";

import { useRouter } from "next/navigation";
import Footer from '@/components/commons/Footer';
import Header from '@/components/commons/Header';
import Button from '@/components/reusables/Button';
import { useLanguage } from '@/i18n/LanguageContext';

export default function NotFound() {
  const router = useRouter();
  const { t } = useLanguage();

  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="flex flex-1 items-center justify-center pt-6">
        <article className="page-narrow flex flex-col items-center gap-4 rounded-2xl border border-(--color-border-default) bg-(--color-bg-surface) p-6 text-center shadow-2xl sm:p-12">
          <span className="font-agent text-xs uppercase tracking-[0.2em] text-(--color-accent-gold)">404</span>
          <h1 className="font-display text-4xl tracking-wide sm:text-5xl">{t.notFound.title}</h1>
          <p className="text-(--color-text-secondary)">{t.notFound.message}</p>
          <Button variant="action" className="mt-4" onClick={() => router.push("/")}>
            {t.notFound.back}
          </Button>
        </article>
      </main>
      <Footer />
    </div>
  );
}
