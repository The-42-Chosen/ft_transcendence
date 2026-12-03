"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/i18n/LanguageContext";

type Parameters = {
	code: string;
	className?: string;
};

export default function RoomCodeChip({ code, className }: Parameters) {
	const [copied, setCopied] = useState(false);
	const { t } = useLanguage();
	const wr = t.waitingRoom;

	async function copyCode() {
		const ok = await navigator.clipboard?.writeText(code).then(() => true, () => false);
		if (ok) {
			setCopied(true);
			setTimeout(() => setCopied(false), 1500);
		}
	}

	return (
		<button
			type="button"
			onClick={copyCode}
			title={copied ? wr.copied : wr.copyTitle}
			aria-label={`${wr.roomCode} ${code}`}
			className={cn(
				"group inline-flex h-6 items-center overflow-hidden rounded-full bg-white/60 shadow-sm ring-1 ring-amber-300 transition",
				"hover:bg-white hover:ring-amber-500 active:scale-95",
				copied && "ring-(--color-status-online) hover:ring-(--color-status-online)",
				className
			)}
		>
			<span
				aria-hidden
				className={cn(
					"flex h-full w-6 items-center justify-center bg-amber-200 font-display text-sm text-amber-800 transition-colors",
					copied && "bg-(--color-status-online) text-white"
				)}
			>
				{copied ? "✓" : "#"}
			</span>
			<span className="pr-2.5 pl-2 font-display text-sm leading-none tracking-[0.3em] text-amber-900">{code}</span>
		</button>
	);
}
