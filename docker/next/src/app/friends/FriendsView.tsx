"use client";

import { useState } from "react";
import FriendsList from "./FriendsList";
import FriendProfilePanel from "./FriendProfilePanel";
import type { FriendItem } from "./types";

type FriendsViewProps = {
	friends: FriendItem[];
};

export default function FriendsView({ friends: initialFriends }: FriendsViewProps) {
	const [friends, setFriends] = useState<FriendItem[]>(initialFriends);
	const [selectedFriendId, setSelectedFriendId] = useState<number | null>(
		initialFriends[0]?.id ?? null
	);

	const selectedFriend =
		friends.find((friend) => friend.id === selectedFriendId) ?? null;

	function handleFriendAdded(newFriend: FriendItem) {
		setFriends((prev) => {
			if (prev.some((friend) => friend.id === newFriend.id)) {
				return prev;
			}
			return [...prev, newFriend];
		});
		setSelectedFriendId(newFriend.id);
	}

	function handleFriendRemoved(removedId: number) {
		const updatedFriends = friends.filter((friend) => friend.id !== removedId);
		setFriends(updatedFriends);

		if (selectedFriendId === removedId) {
			setSelectedFriendId(updatedFriends[0]?.id ?? null);
		}
	}

	return (
		<main className="mx-auto flex w-full flex-1 items-center justify-center px-6 py-8">
			<div className="flex w-full max-w-7xl flex-col gap-8 lg:h-[70vh] lg:flex-row">
				<FriendsList
					friends={friends}
					selectedFriendId={selectedFriendId}
					onSelectFriend={setSelectedFriendId}
					onFriendAdded={handleFriendAdded}
				/>

				<FriendProfilePanel
					friend={selectedFriend}
					onFriendRemoved={handleFriendRemoved}
				/>
			</div>
		</main>
	);
}