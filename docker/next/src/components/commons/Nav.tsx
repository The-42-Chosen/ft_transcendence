"use client";

import { useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import UserCard from "@/components/reusables/UserCard";
import {
  LanguageContext,
  type Language,
} from "@/i18n/LanguageContext";

type SessionUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

export default function Nav() {
  const context = useContext(LanguageContext);
  const pathname = usePathname();

  const [isOpen, setIsOpen] = useState(false);
  const [isLogged, setIsLogged] = useState(false);
  const [user, setUser] = useState<{ name: string; avatarUrl: string | null } | null>(null);
  const [enableTransition, setEnableTransition] = useState(false);

  const [user, setUser] = useState<SessionUser | null>(null);

  /*
   * Permet de forcer le navigateur à recharger l'avatar
   * au lieu d'utiliser une ancienne image en cache.
   */
  const [avatarVersion, setAvatarVersion] = useState(0);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setEnableTransition(true);
    });

    return () => window.cancelAnimationFrame(id);
  }, []);

  /*
   * Recharge la session à chaque changement de page.
   *
   * Exemple :
   *
   * /users/gpollast/edit
   *          ↓
   * /users/gpollast
   *
   * Cela permet notamment de récupérer les nouvelles
   * informations de l'utilisateur après une modification.
   */
  useEffect(() => {
    async function loadSession() {
      try {
        const response = await fetch("/api/auth/session", {
          cache: "no-store",
        });

        if (!response.ok) {
          setUser(null);
          return;
        }

        const session = await response.json();

        setUser(session?.user ?? null);

        /*
         * Nouvelle version de l'avatar.
         * Cela change son URL et évite le cache navigateur.
         */
        setAvatarVersion(Date.now());
      } catch (error) {
        console.error("Unable to load session:", error);
        setUser(null);
      }
    }

    loadSession();
  }, [pathname]);

  const changeLanguage = (lang: Language) => {
    setEnableTransition(true);

    if (context) {
      context.setLang(lang);
    }
  };

  const toggleMenu = () => {
    setIsOpen((prev) => !prev);
  };

  const closeMenu = () => {
    setIsOpen(false);
  };

  const { lang } = context || {
    lang: "fr",
  };

  const t = context?.t?.nav || {
    play: "Play",
    ranking: "Ranking",
    friends: "Friends",
    login: "Login",
  };

  const navLinkClass =
    "cursor-pointer rounded-lg px-3 py-1.5 text-sm uppercase tracking-wider text-(--color-text-primary) transition-colors hover:bg-(--color-bg-elevated) hover:text-(--color-accent-gold) font-agent";

  const flagButtonClass = (targetLang: Language) =>
    `!rounded-md px-1.5 py-0.5 text-lg ${
      enableTransition
        ? "transition duration-150"
        : "transition-none"
    } hover:scale-110 ${
      lang === targetLang
        ? "!bg-(--color-bg-subtle) ring-1 ring-(--color-accent-gold)"
        : "!bg-transparent opacity-60 hover:!bg-white/10 hover:opacity-100"
    }`;

  /*
   * user.image vient de auth.ts.
   *
   * Exemple :
   * /api/users/1/avatar
   *
   * On ajoute ?v=... pour empêcher le navigateur
   * de conserver l'ancien avatar en cache.
   */
  const currentAvatarUrl = user?.image
    ? `${user.image}?v=${avatarVersion}`
    : null;

  return (
    <nav className="relative flex min-w-0 items-center justify-end gap-2">
      {isLogged && user && (
        <Link href="/login" onClick={closeMenu} aria-label={user.name} className="flex rounded-full md:hidden">
          <UserCard username={user.name} avatarUrl={user.avatarUrl} size={40} />
        </Link>
      )}

      <button
        type="button"
        onClick={toggleMenu}
        aria-label="Toggle navigation menu"
        aria-expanded={isOpen}
        className="flex h-10 w-10 items-center justify-center !rounded-xl border border-(--color-border-default) !bg-(--color-bg-elevated) text-xl text-(--color-text-primary) transition hover:!bg-(--color-bg-subtle) hover:text-(--color-accent-gold) md:hidden"
      >
        {isOpen ? "✕" : "☰"}
      </button>

      {/* MENU DESKTOP */}
      <ul className="hidden items-center justify-end gap-x-2 md:flex lg:gap-x-5">
        <li>
          <Link
            href="/"
            className={navLinkClass}
          >
            {t.play}
          </Link>
        </li>

        <li>
          <Link
            href="#ranking"
            className={navLinkClass}
          >
            {t.ranking}
          </Link>
        </li>

        <li>
          <Link
            href="#friends"
            className={navLinkClass}
          >
            {t.friends}
          </Link>
        </li>

        <li>
          <ul className="flex items-center gap-1 rounded-full border border-(--color-border-default) bg-(--color-bg-surface) px-2 py-1">
            <li>
              <button
                type="button"
                onClick={() => changeLanguage("fr")}
                className={flagButtonClass("fr")}
              >
                🇫🇷
              </button>
            </li>

            <li>
              <button
                type="button"
                onClick={() => changeLanguage("en")}
                className={flagButtonClass("en")}
              >
                🇬🇧
              </button>
            </li>

            <li>
              <button
                type="button"
                onClick={() => changeLanguage("es")}
                className={flagButtonClass("es")}
              >
                🇪🇸
              </button>
            </li>
          </ul>
        </li>

        <li>
          {user?.name ? (
            <Link
              href={`/users/${user.name}`}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-(--color-border-default) bg-(--color-bg-elevated) px-3 py-1 text-(--color-text-primary) transition hover:border-(--color-accent-gold) hover:text-(--color-accent-gold)"
            >
              <UserCard
                username={user.name}
                avatarUrl={currentAvatarUrl}
                size={32}
              />

              <span className="pr-1 font-agent text-sm">
                {user.name}
              </span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="flex cursor-pointer items-center rounded-full border border-(--color-border-default) bg-(--color-bg-elevated) px-4 py-2 text-(--color-text-primary) transition hover:border-(--color-accent-gold) hover:text-(--color-accent-gold)"
            >
              <span className="font-agent text-sm">
                {t.login}
              </span>
            </Link>
          )}
        </li>
      </ul>

      {/* MENU MOBILE */}
      {isOpen && (
        <div className="absolute top-13 right-0 z-50 w-64 rounded-2xl border border-(--color-border-default) bg-(--color-bg-surface) p-4 text-(--color-text-primary) shadow-2xl md:hidden">
          <ul className="flex flex-col gap-2 text-left">
            <li>
              <Link
                href="/"
                onClick={closeMenu}
                className="block w-full rounded-lg px-3 py-2 text-sm font-semibold uppercase tracking-wider transition hover:bg-(--color-bg-elevated) hover:text-(--color-accent-gold)"
              >
                {t.play}
              </Link>
            </li>

            <li>
              <Link
                href="#ranking"
                onClick={closeMenu}
                className="block w-full rounded-lg px-3 py-2 font-sans text-sm font-semibold uppercase tracking-wider transition hover:bg-(--color-bg-elevated) hover:text-(--color-accent-gold)"
              >
                {t.ranking}
              </Link>
            </li>

            <li>
              {isLogged && (
                <Link
                href="#friends"
                onClick={closeMenu}
                className="block w-full rounded-lg px-3 py-2 font-sans text-sm font-semibold uppercase tracking-wider transition hover:bg-(--color-bg-elevated) hover:text-(--color-accent-gold)"
              >
                {t.friends}
              </Link>
              )}
            </li>

            <hr className="my-1 border-(--color-border-default)" />

            <li className="flex items-center justify-center gap-4 py-1">
              <button
                type="button"
                onClick={() => changeLanguage("fr")}
                className={flagButtonClass("fr")}
              >
                🇫🇷
              </button>

              <button
                type="button"
                onClick={() => changeLanguage("en")}
                className={flagButtonClass("en")}
              >
                🇬🇧
              </button>

              <button
                type="button"
                onClick={() => changeLanguage("es")}
                className={flagButtonClass("es")}
              >
                🇪🇸
              </button>
            </li>

            <hr className="my-1 border-(--color-border-default)" />

            <li>
              {user?.name ? (
                <Link
                  href={`/users/${user.name}`}
                  onClick={closeMenu}
                  className="flex items-center justify-center gap-2 rounded-xl border border-(--color-border-default) bg-(--color-bg-elevated) py-2 font-sans text-sm font-semibold transition hover:border-(--color-accent-gold) hover:text-(--color-accent-gold)"
                >
                  <UserCard
                    username={user.name}
                    avatarUrl={currentAvatarUrl}
                    size={28}
                  />

                  <span>{user.name}</span>
                </Link>
              ) : (
                <Link
                  href="/login"
                  onClick={closeMenu}
                  className="flex items-center justify-center rounded-xl border border-(--color-border-default) bg-(--color-bg-elevated) py-2 font-sans text-sm font-semibold transition hover:border-(--color-accent-gold) hover:text-(--color-accent-gold)"
                >
                  <span>{t.login}</span>
                </Link>
              )}
            </li>
          </ul>
        </div>
      )}
    </nav>
  );
}