"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Avatar from "@/app/components/User/Avatar";
import OnlineStatus from "@/app/components/User/OnlineStatus";
import Button from "@/components/reusables/Button";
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
	const [showAddSearch, setShowAddSearch] = useState(false);

	const [addQuery, setAddQuery] = useState("");
	const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
	const [hasSearched, setHasSearched] = useState(false);
	const [addingId, setAddingId] = useState<number | null>(null);
	const [addError, setAddError] = useState<string | null>(null);

	useEffect(() => {
		const trimmed = addQuery.trim();
		if (!showAddSearch || !trimmed) {
			setSearchResults([]);
			setAddError(null);
			setHasSearched(false);
			return;
		}

		const timer = setTimeout(async () => {
			setAddError(null);

			try {
				const res = await fetch(
					`/api/users/search?q=${encodeURIComponent(trimmed)}`
				);
				if (!res.ok) {
					setSearchResults([]);
					return;
				}
				const data: SearchUser[] = await res.json();
				setSearchResults(data);
			} catch {
				setSearchResults([]);
			} finally {
				setHasSearched(true);
			}
		}, 250);

		return () => clearTimeout(timer);
	}, [addQuery, showAddSearch]);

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
				const data = await res.json().catch(() => ({}));
				setAddError(data.error ?? t.friends.addError);
				return;
			}

			onFriendAdded({
				id: user.id,
				username: user.username,
				displayName: user.displayName,
				bio: user.bio ?? null,
				avatarUrl: user.avatarUrl,
			});

			setSearchResults((prev) => prev.filter((item) => item.id !== user.id));
			router.refresh();
		} catch {
			setAddError(t.friends.addError);
		} finally {
			setAddingId(null);
		}
	}

	const friendIds = new Set(friends.map((friend) => friend.id));
	const visibleSearchResults = searchResults.filter(
		(user) => !friendIds.has(user.id)
	);

	const filteredFriends = friends.filter((friend) => {
		const query = search.trim().toLowerCase();
		if (!query) return true;

		const name = (friend.displayName ?? "").toLowerCase();
		const username = friend.username.toLowerCase();
		return name.includes(query) || username.includes(query);
	});

	return (
		<aside className="flex w-full flex-col gap-4 rounded-3xl border-2 border-amber-400 bg-amber-100 p-5 shadow-md lg:w-96">
			<div className="flex items-center justify-between gap-3">
				<h1 className="font-agent text-xl font-bold uppercase tracking-wider text-amber-900">
					{t.friends.title}
				</h1>

				<Button
					type="button"
					variant="action"
					onClick={() => {
						setShowAddSearch((prev) => !prev);
						setAddQuery("");
						setSearchResults([]);
						setHasSearched(false);
						setAddError(null);
					}}
					className="px-4 py-2 text-xs uppercase"
				>
					{showAddSearch ? t.friends.close : t.friends.add}
				</Button>
			</div>

			{showAddSearch ? (
				<div className="flex flex-col gap-3 border-b border-amber-300/70 pb-3">
					<input
						type="text"
						autoFocus
						value={addQuery}
						onChange={(event) => setAddQuery(event.target.value)}
						placeholder={t.friends.searchPlaceholder}
						className="w-full rounded-2xl border-2 border-dashed border-amber-400 bg-white/70 px-4 py-2.5 text-sm text-amber-950 placeholder:text-amber-800/60 focus:border-solid focus:border-amber-600 focus:bg-white focus:outline-none"
					/>

					{addError && (
						<p role="alert" className="text-xs text-(--color-brand-red)">
							{addError}
						</p>
					)}

					{addQuery.trim() !== "" &&
						hasSearched &&
						visibleSearchResults.length === 0 && (
							<p className="py-1 text-center text-xs text-amber-800/80">
								{t.friends.noResults}
							</p>
						)}

					{visibleSearchResults.length > 0 && (
						<div className="flex flex-col gap-2">
							{visibleSearchResults.map((user) => (
								<div
									key={user.id}
									className="flex items-center justify-between gap-3 rounded-2xl border-2 border-amber-300/80 bg-white/80 p-2.5"
								>
									<div className="flex min-w-0 items-center gap-2.5">
										<Avatar
											userId={user.id}
											username={user.username}
											avatarUrl={user.avatarUrl}
											size={36}
										/>
										<div className="min-w-0">
											<p className="truncate text-sm font-semibold text-amber-950">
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
				</div>
			) : (
				<input
					type="text"
					value={search}
					onChange={(event) => setSearch(event.target.value)}
					placeholder={t.friends.searchPlaceholder}
					className="w-full rounded-2xl border-2 border-dashed border-amber-400 bg-white/70 px-4 py-2.5 text-sm text-amber-950 placeholder:text-amber-800/60 focus:border-solid focus:border-amber-600 focus:bg-white focus:outline-none"
				/>
			)}

			{filteredFriends.length === 0 ? (
				<p className="py-6 text-center font-agent text-sm text-amber-800/80">
					{friends.length === 0
						? t.friends.emptyList
						: t.friends.noResults}
				</p>
			) : (
				<div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto">
					{filteredFriends.map((friend) => {
						const isSelected = friend.id === selectedFriendId;

						return (
							<button
								key={friend.id}
								type="button"
								onClick={() => onSelectFriend(friend.id)}
								className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition ${
									isSelected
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
				</div>
			)}
		</aside>
	);
}