"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "./Button";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/i18n/LanguageContext";

type Parameters = {
	roomCode: string;
	className?: string;
}

export default function Leave({ roomCode, className }: Parameters) {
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
			className={cn("rounded-full border-2 border-(--color-brand-red) bg-white/70 font-agent text-sm text-(--color-brand-red) hover:bg-red-100", className)}
			disabled={leaving}
			onClick={leave}
		>
			{t.game.leave}
		</Button>
	);
}
