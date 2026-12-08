"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Avatar from "@/app/components/User/Avatar";
import OnlineStatus from "@/app/components/User/OnlineStatus";
import { useLanguage } from "@/i18n/LanguageContext";
import type { FriendItem } from "./types";

type SearchUser = {
	id: number;
	username: string;
	displayName: string | null;
	bio?: string | null;
	avatarUrl: string | null;
};

type FriendsListProps = {
	friends: FriendItem[];
	selectedFriendId: number | null;
	onSelectFriend: (friendId: number) => void;
	onFriendAdded: (newFriend: FriendItem) => void;
};

export default function FriendsList({
	friends,
	selectedFriendId,
	onSelectFriend,
	onFriendAdded,
}: FriendsListProps) {
	const router = useRouter();
	const { t } = useLanguage();

	const [search, setSearch] = useState("");
	const [searchState, setSearchState] = useState<{
		query: string;
		results: SearchUser[];
	}>({ query: "", results: [] });
	const [addingId, setAddingId] = useState<number | null>(null);
	const [addError, setAddError] = useState<string | null>(null);

	useEffect(() => {
		const trimmed = search.trim();
		if (!trimmed) {
			return;
		}

		const controller = new AbortController();

		const timer = setTimeout(async () => {
			try {
				const res = await fetch(
					`/api/users/search?q=${encodeURIComponent(trimmed)}`,
					{ signal: controller.signal }
				);
				if (!res.ok) {
					if (!controller.signal.aborted) {
						setSearchState({ query: trimmed, results: [] });
					}
					return;
				}
				const data: SearchUser[] = await res.json();
				if (!controller.signal.aborted) {
					setSearchState({ query: trimmed, results: data });
				}
			} catch (error) {
				if (error instanceof DOMException && error.name === "AbortError") {
					return;
				}
				if (!controller.signal.aborted) {
					setSearchState({ query: trimmed, results: [] });
				}
			}
		}, 250);

		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	}, [search]);

	async function handleAddFriend(user: SearchUser) {
		setAddingId(user.id);
		setAddError(null);

		try {
			const res = await fetch("/api/friends", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ friendId: user.id }),
			});

			if (!res.ok) {
				setAddError(t.friends.addError);
				return;
			}

			onFriendAdded({
				id: user.id,
				username: user.username,
				displayName: user.displayName,
				bio: user.bio ?? null,
				avatarUrl: user.avatarUrl,
			});

			router.refresh();
		} catch {
			setAddError(t.friends.addError);
		} finally {
			setAddingId(null);
		}
	}

	const trimmedSearch = search.trim();
	const isQueryActive = trimmedSearch !== "";
	const hasSearched = isQueryActive && searchState.query === trimmedSearch;
	const friendIds = new Set(friends.map((friend) => friend.id));

	const filteredFriends = friends.filter((friend) => {
		if (!isQueryActive) return true;

		const query = trimmedSearch.toLowerCase();
		const name = (friend.displayName ?? "").toLowerCase();
		const username = friend.username.toLowerCase();
		return name.includes(query) || username.includes(query);
	});

	const nonFriendResults = hasSearched
		? searchState.results.filter((user) => !friendIds.has(user.id))
		: [];

	const hasAnyVisibleItem =
		filteredFriends.length > 0 || nonFriendResults.length > 0;

	return (
		<aside className="flex w-full flex-col gap-4 rounded-3xl border-2 border-amber-400 bg-amber-100 p-5 shadow-md lg:w-96">
			<h1 className="font-agent text-xl font-bold uppercase tracking-wider text-amber-900">
				{t.friends.title}
			</h1>

			<input
				type="text"
				name="q"
				value={search}
				onChange={(event) => {
					setSearch(event.target.value);
					setAddError(null);
				}}
				placeholder={t.friends.searchPlaceholder}
				className="w-full rounded-2xl border-2 border-dashed border-amber-400 bg-white/70 px-4 py-2.5 text-sm text-amber-950 placeholder:text-amber-800/60 focus:border-solid focus:border-amber-600 focus:bg-white focus:outline-none"
			/>

			{addError && (
				<p role="alert" className="text-xs text-(--color-brand-red)">
					{addError}
				</p>
			)}

			{!hasAnyVisibleItem ? (
				(!isQueryActive || hasSearched) && (
					<p className="py-6 text-center font-agent text-sm text-amber-800/80">
						{!isQueryActive
							? t.friends.emptyList
							: t.friends.noResults}
					</p>
				)
			) : (
				<div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto">
					{filteredFriends.map((friend) => {
						const isSelected = friend.id === selectedFriendId;

						return (
							<button
								key={friend.id}
								type="button"
								onClick={() => onSelectFriend(friend.id)}
								className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 text-left transition ${isSelected
									? "border-amber-600 bg-amber-200/80 shadow-sm"
									: "border-amber-300/80 bg-white/60 hover:border-amber-500 hover:bg-white/90"
									}`}
							>
								<Avatar
									userId={friend.id}
									username={friend.username}
									avatarUrl={friend.avatarUrl}
									size={44}
								/>

								<div className="min-w-0 flex-1">
									<p className="truncate font-semibold text-amber-950">
										{friend.displayName ?? friend.username}
									</p>
									<div className="text-xs">
										<OnlineStatus userId={friend.id} />
									</div>
								</div>
							</button>
						);
					})}

					{nonFriendResults.map((user) => (
						<div
							key={user.id}
							className="flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-amber-300/80 bg-white/60 p-3"
						>
							<div className="flex min-w-0 items-center gap-3">
								<Avatar
									userId={user.id}
									username={user.username}
									avatarUrl={user.avatarUrl}
									size={44}
								/>
								<div className="min-w-0">
									<p className="truncate font-semibold text-amber-950">
										{user.displayName ?? user.username}
									</p>
									<p className="truncate text-xs text-amber-800/80">
										@{user.username}
									</p>
								</div>
							</div>

							<button
								type="button"
								onClick={() => handleAddFriend(user)}
								disabled={addingId === user.id}
								aria-label={t.friends.add}
								className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-amber-500 font-bold text-white shadow-sm transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
							>
								{addingId === user.id ? "…" : "+"}
							</button>
						</div>
					))}
				</div>
			)}
		</aside>
	);
}