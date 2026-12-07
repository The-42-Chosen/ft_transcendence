import type { Metadata } from 'next';
import Footer from '@/components/commons/Footer';
import Header from '@/components/commons/Header';
import PrivacyPolicy from '@/components/commons/PrivacyPolicy';

export const metadata: Metadata = {
  title: "Privacy Policy - SynClues",
};

export default function PolicyPage() {
  return (
    <main className="min-h-screen">
      <Header/>
      <div>
        <PrivacyPolicy/>
      </div>
      <Footer/>
    </main>
  );
}
