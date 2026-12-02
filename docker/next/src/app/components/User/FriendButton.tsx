"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/i18n/LanguageContext";

type FriendButtonProps = {
	profileUserId: number;
	isFriend: boolean;
};

export default function FriendButton({
	profileUserId,
	isFriend,
}: FriendButtonProps) {
	const router = useRouter();
	const { t } = useLanguage();

	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function handleClick() {
		setLoading(true);
		setError(null);

		try {
			const response = await fetch("/api/friends", {
				method: isFriend ? "DELETE" : "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ friendId: profileUserId }),
			});

			if (!response.ok) {
				const data = await response.json().catch(() => ({}));
				setError(data.error ?? t.auth.errorDefault);
				return;
			}

			router.refresh();
		} catch (error) {
			console.error(error);
			setError(t.auth.errorDefault);
		} finally {
			setLoading(false);
		}
	}

	return (
		<div>
			<button
				type="button"
				onClick={handleClick}
				disabled={loading}
				className={`cursor-pointer rounded-2xl px-7 py-3.5 font-agent text-sm font-bold uppercase tracking-wider text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${isFriend
						? "bg-(--color-brand-red) hover:opacity-90"
						: "bg-amber-500 shadow-sm hover:bg-amber-600"
					}`}
			>
				{loading
					? isFriend
						? t.friends.removing
						: t.profile.adding
					: isFriend
						? t.friends.remove
						: t.profile.addFriend}
			</button>

			{error && (
				<p
					role="alert"
					className="mt-2 font-agent text-xs text-(--color-brand-red)"
				>
					{error}
				</p>
			)}
		</div>
	);
}