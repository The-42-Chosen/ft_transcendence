"use client";

import { signOut } from "next-auth/react";
import { useLanguage } from "@/i18n/LanguageContext";

export default function LogOutButton() {
    const { t } = useLanguage();

    async function handleLogout() {
        await signOut({
            redirect: false,
        });

        window.location.href = "/login";
    }

    return (
        <button
            type="button"
            onClick={handleLogout}
            className="cursor-pointer rounded-2xl bg-(--color-brand-red) px-7 py-3.5 font-agent text-sm font-bold uppercase tracking-wider text-white transition hover:opacity-90"        >
            {t.profile.logout}
        </button>
    );
}