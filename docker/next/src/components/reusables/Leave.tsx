"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "./Button";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/i18n/LanguageContext";

type Parameters = {
	roomCode: string;
	className?: string;
	labelClassName?: string;
}

export default function Leave({ roomCode, className, labelClassName }: Parameters) {
	const router = useRouter();
	const { t } = useLanguage();
	const [leaving, setLeaving] = useState(false);

	async function leave() {
		if (!window.confirm(t.game.leaveConfirm)) {
			return;
		}
		setLeaving(true);
		await fetch(`/api/rooms/${roomCode}/leave`, { method: "POST" }).catch(() => null);
		router.push("/");
	}

	return (
		<Button
			variant="secondary"
			className={cn("flex h-11 items-center gap-2 rounded-full border border-(--color-brand-red)/40 bg-white/60 px-5 py-0 font-agent text-sm text-(--color-brand-red) shadow-sm hover:border-(--color-brand-red) hover:bg-red-50", className)}
			disabled={leaving}
			title={t.game.leave}
			onClick={leave}
		>
			<svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
				<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>
			</svg>
			<span className={labelClassName}>{t.game.leave}</span>
		</Button>
	);
}
