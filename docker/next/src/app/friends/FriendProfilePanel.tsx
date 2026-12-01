"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Avatar from "@/app/components/User/Avatar";
import OnlineStatus from "@/app/components/User/OnlineStatus";
import { useLanguage } from "@/i18n/LanguageContext";
import type { FriendItem } from "./types";

type FriendProfilePanelProps = {
	friend: FriendItem | null;
	onFriendRemoved: (friendId: number) => void;
};

export default function FriendProfilePanel({
	friend,
	onFriendRemoved,
}: FriendProfilePanelProps) {
	const router = useRouter();
	const { t } = useLanguage();
	const [removing, setRemoving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function handleRemoveFriend() {
		if (!friend) return;

		setRemoving(true);
		setError(null);

		try {
			const response = await fetch("/api/friends", {
				method: "DELETE",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ friendId: friend.id }),
			});

			if (!response.ok) {
				const data = await response.json();
				setError(data.error ?? t.friends.removeError);
				return;
			}

			onFriendRemoved(friend.id);
			router.refresh();
		} catch {
			setError(t.friends.removeError);
		} finally {
			setRemoving(false);
		}
	}

	if (!friend) {
		return (
			<section className="flex flex-1 items-center justify-center rounded-3xl border-2 border-amber-400 bg-amber-100 p-8 shadow-md">
				<p className="font-agent text-sm uppercase tracking-wider text-amber-800/80">
					{t.friends.selectPrompt}
				</p>
			</section>
		);
	}

	return (
		<section className="flex flex-1 flex-col gap-5 rounded-3xl border-2 border-amber-400 bg-amber-100 p-6 shadow-md">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div className="flex items-center gap-4">
					<Avatar
						userId={friend.id}
						username={friend.username}
						avatarUrl={friend.avatarUrl}
						size={72}
					/>

					<div>
						<h2 className="font-agent text-2xl font-bold text-amber-950">
							{friend.displayName ?? friend.username}
						</h2>
						<p className="text-sm font-medium text-amber-800">
							@{friend.username}
						</p>
						<div className="mt-1 text-xs">
							<OnlineStatus userId={friend.id} />
						</div>
					</div>
				</div>

				<button
					type="button"
					onClick={handleRemoveFriend}
					disabled={removing}
					className="cursor-pointer rounded-2xl bg-(--color-brand-red) px-5 py-2.5 font-agent text-xs font-bold uppercase tracking-wider text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
				>
					{removing ? t.friends.removing : t.friends.remove}
				</button>
			</div>

			{error && (
				<p role="alert" className="font-agent text-xs text-(--color-brand-red)">
					{error}
				</p>
			)}

			<div className="rounded-2xl border-2 border-dashed border-amber-400 bg-white/70 p-4">
				<p className="mb-1 font-agent text-xs uppercase tracking-widest text-amber-800">
					{t.friends.bioLabel}
				</p>
				<p className="text-sm text-amber-950">
					{friend.bio?.trim() ? friend.bio : t.friends.noBio}
				</p>
			</div>
		</section>
	);
}