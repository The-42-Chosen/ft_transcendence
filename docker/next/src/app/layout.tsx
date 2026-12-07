import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { Audiowide, Bebas_Neue, Manrope, Special_Elite } from "next/font/google";
import ResumeGame from "@/components/commons/ResumeGame";
import { LanguageProvider, type Language } from "@/i18n/LanguageContext";
import "./globals.css";

const bebas = Bebas_Neue({ weight: "400", subsets: ["latin"], variable: "--font-bebas", preload: false });
const specialElite = Special_Elite({ weight: "400", subsets: ["latin"], variable: "--font-special-elite", preload: false });
const audiowide = Audiowide({ weight: "400", subsets: ["latin"], variable: "--font-audiowide", preload: false });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL("https://synclues.com"),
  title: "SynClues",
  description: "SynClues : le jeu d'espions multijoueur en ligne. Serez-vous assez synchro pour trouver les bons indices ?",
  applicationName: "SynClues",
  openGraph: {
    title: "SynClues",
    description: "Le jeu d'espions multijoueur en ligne : deux équipes, vingt-cinq mots de code, un assassin.",
    url: "https://synclues.com",
    siteName: "SynClues",
    type: "website",
  },
};

const VALID_LANGUAGES: Language[] = ["fr", "en", "es"];

export default async function RootLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const cookieLang = cookieStore.get("lang")?.value as Language | undefined;
  const initialLang: Language =
    cookieLang && VALID_LANGUAGES.includes(cookieLang) ? cookieLang : "fr";

  return (
    <html lang={initialLang} className={`${bebas.variable} ${specialElite.variable} ${manrope.variable} ${audiowide.variable}`}>
      <body className="font-sans antialiased">
        <LanguageProvider initialLang={initialLang}>
          {children}
          <ResumeGame/>
        </LanguageProvider>
      </body>
    </html>
  );
}