"use client";

import Footer from '@/components/commons/Footer';
import Header from '@/components/commons/Header';
import Game from '@/components/commons/Game';
import { useLanguage } from '@/i18n/LanguageContext';

export default function Home() {
  const { t } = useLanguage();

  return (
    <main className="flex min-h-dvh flex-col text-center">
      <Header/>
      <Game/>
      <Footer/>
    </main>
  );
}